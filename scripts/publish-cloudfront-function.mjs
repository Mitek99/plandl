import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Updates and publishes the plandl.org CloudFront Function from infra/cloudfront/plandl-directory-index.js.
// Runs as the app-deployer profile unless PLANDL_AWS_PROFILE or AWS_PROFILE names another.
const name = "plandl-directory-index";
const env = { ...process.env, AWS_PROFILE: process.env.PLANDL_AWS_PROFILE ?? process.env.AWS_PROFILE ?? "app-deployer" };
const aws = (args) => execFileSync("aws", ["cloudfront", ...args], { encoding: "utf8", env });

const code = join(tmpdir(), `${name}.js`);
writeFileSync(code, readFileSync(`infra/cloudfront/${name}.js`, "utf8"));
const etag = JSON.parse(aws(["describe-function", "--name", name])).ETag;
const updated = JSON.parse(aws([
  "update-function", "--name", name, "--if-match", etag,
  "--function-config", "Comment=Directory index rewrite and www to apex redirect,Runtime=cloudfront-js-2.0",
  "--function-code", `fileb://${code}`
])).ETag;
aws(["publish-function", "--name", name, "--if-match", updated]);
console.log(`Published CloudFront function ${name}.`);
