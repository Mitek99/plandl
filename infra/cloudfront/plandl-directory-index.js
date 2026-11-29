// CloudFront Function (viewer request) for the plandl.org distribution, published as
// "plandl-directory-index". Edit here, then publish with: node scripts/publish-cloudfront-function.mjs
function queryString(querystring) {
  return Object.keys(querystring).map(function (key) {
    var item = querystring[key];
    return item.multiValue
      ? item.multiValue.map(function (v) { return key + "=" + v.value; }).join("&")
      : key + (item.value ? "=" + item.value : "");
  }).join("&");
}

function redirect(location) {
  return { statusCode: 301, statusDescription: "Moved Permanently", headers: { location: { value: location } } };
}

function handler(event) {
  var request = event.request;
  var host = request.headers.host && request.headers.host.value;
  var query = queryString(request.querystring);
  var suffix = query ? "?" + query : "";
  // One canonical host: send www.plandl.org to plandl.org, keeping the path and query.
  if (host === "www.plandl.org") {
    return redirect("https://plandl.org" + request.uri + suffix);
  }
  var uri = request.uri;
  if (uri.endsWith("/")) {
    request.uri = uri + "index.html";
    return request;
  }
  // A page URL without its trailing slash (/history) redirects to /history/, so relative links on the
  // page resolve against the right folder instead of the site root.
  if (!uri.split("/").pop().includes(".")) {
    return redirect(uri + "/" + suffix);
  }
  return request;
}
