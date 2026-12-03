---
title: AWS deployment
seoTitle: "Deploying the docs to AWS S3 and CloudFront"
description: "How the PlanDL documentation site is built with Hugo, published to Amazon S3 behind CloudFront at plandl.org, and redirected, cached, and secured."
weight: 8
---

The production documentation is available at [https://plandl.org/](https://plandl.org/).

## Architecture

- S3 bucket `plandl-pages-164620743841-us-west-2` in `us-west-2`, with encryption and all public access blocked.
- CloudFront distribution `EKCEZ0KPAOBOP` with HTTPS redirect and a managed caching policy. It serves `plandl.org` and `www.plandl.org` with an ACM certificate from `us-east-1`; its default domain is `d3eb034fkslao0.cloudfront.net`.
- DNS for `plandl.org` is hosted at Porkbun: an `ALIAS` record for the root domain and a `CNAME` for `www`, both pointing to the CloudFront domain, plus the ACM validation `CNAME` records.
- Origin access control allows only this distribution to read the bucket.
- CloudFront Function `plandl-directory-index` (viewer request) redirects `www.plandl.org` to `plandl.org` with a 301, keeping the path and query; redirects page URLs without a trailing slash (`/blog`) to the slash form (`/blog/`) so relative links on the page resolve correctly; and maps directory URLs to Hugo's `index.html` documents. Its source is `infra/cloudfront/plandl-directory-index.js`; publish changes with `node scripts/publish-cloudfront-function.mjs`, which runs as `app-deployer`.
- The `/u/*` route proxies analytics to Umami: a second origin, `samgovsearch.com` (HTTPS only), with the managed `CachingDisabled` cache policy, the `AllViewerExceptHostHeader` origin request policy so Umami sees each visitor's browser and address, all HTTP methods, and no CloudFront Function. Umami runs on the same host and serves its tracker at `/u` there too.
- The managed `SecurityHeadersPolicy` response headers policy adds `Strict-Transport-Security` (one year), `X-Content-Type-Options`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, and `X-XSS-Protection` to every response.

S3 and CloudFront usage can incur AWS charges.

## Analytics

Production builds include the [Umami](https://umami.is/) script, configured under `params.umami` in `docs/hugo.yaml`. Umami is self-hosted, and the site loads it first-party from `plandl.org/u`, the CloudFront route above. It sets no cookies, honours Do Not Track, and counts only visits on `plandl.org`. Local previews (`npm run site:serve`) leave the script out.

## Publish

With Node.js and Hugo Extended installed:

```sh
npm run site:deploy:aws
```

The command first confirms the AWS credentials work, then builds with the `plandl.org` base URL, validates and regenerates the examples, synchronizes `docs/public/` to S3, removes stale objects, and creates a `/*` CloudFront invalidation.

Each object is uploaded with a `Cache-Control` header, which CloudFront and browsers honour:

| Files | Cache-Control |
|---|---|
| Hugo's fingerprinted bundles (`css/compiled/*`, `js/*.min.*`) | `public, max-age=31536000, immutable` |
| Pages and documents (`.html`, `.xml`, `.txt`, `.json`, `.webmanifest`) | `public, max-age=300` |
| Everything else (unfingerprinted CSS and scripts, drawings, icons) | `public, max-age=3600` |

Deploys run as the `app-deployer` IAM user, from the `app-deployer` profile in `~/.aws/credentials`, so an expired personal sign-in does not get in the way. To use another profile, set `PLANDL_AWS_PROFILE` (or `AWS_PROFILE`). The deploy needs exactly these permissions:

| Service | Actions | Resource |
|---|---|---|
| S3 | `s3:ListBucket` | the bucket |
| S3 | `s3:GetObject`, `s3:PutObject`, `s3:DeleteObject` | objects in the bucket |
| CloudFront | `cloudfront:CreateInvalidation`, `cloudfront:GetInvalidation`, `cloudfront:ListInvalidations`, `cloudfront:GetDistribution` | the distribution |
| STS | `sts:GetCallerIdentity` | (always allowed) |

The inline policy `PlanDLDeployment` on `app-deployer` grants them, and also lets it maintain the edge setup:

| Service | Actions | Resource |
|---|---|---|
| CloudFront | `cloudfront:DescribeFunction`, `cloudfront:GetFunction`, `cloudfront:TestFunction`, `cloudfront:UpdateFunction`, `cloudfront:PublishFunction` | the `plandl-directory-index` function |
| CloudFront | `cloudfront:GetDistribution`, `cloudfront:GetDistributionConfig` | the distribution |
| CloudFront | `cloudfront:GetResponseHeadersPolicy`, `cloudfront:GetCachePolicy` | response headers and cache policies |
| CloudFront | `cloudfront:ListFunctions`, `cloudfront:ListDistributions`, `cloudfront:ListResponseHeadersPolicies`, `cloudfront:ListCachePolicies` | `*` (list actions take no resource) |

`app-deployer` can also set up new sites whose buckets are named `plandl-*`. The managed policy `PlanDLHosting` grants every S3 action on those buckets and requesting and deleting ACM certificates. An account-wide deploy policy lets it create and change CloudFront distributions, functions, and origin access controls. Changes to IAM itself, such as widening these policies, need an administrator sign-in.

The other defaults can be overridden with `PLANDL_AWS_BUCKET`, `PLANDL_AWS_DISTRIBUTION`, `PLANDL_AWS_DOMAIN`, and `PLANDL_AWS_REGION`.
