// Loon 版：由 ZenmoFeiShi/Qx 的 Quantumult X 脚本转换，逻辑未改，
// 只加了一层兼容垫片：$task.fetch -> $httpClient，
// $prefs -> $persistentStore，$notify -> $notification.post。
// 原作者 TG@ZenMoFiShi，转换 Muse。
(function () {
  if (typeof $task === "undefined") {
    globalThis.$task = {
      fetch: function (opts) {
        return new Promise(function (resolve, reject) {
          var method = String(opts.method || "GET").toLowerCase();
          var req = { url: opts.url, headers: opts.headers || {} };
          if (opts.body !== undefined && opts.body !== null) req.body = opts.body;
          $httpClient[method](req, function (err, resp, body) {
            if (err) { reject(err); return; }
            resolve({ statusCode: resp && resp.status, headers: resp && resp.headers, body: body || "" });
          });
        });
      }
    };
  }
  if (typeof $prefs === "undefined") {
    globalThis.$prefs = {
      valueForKey: function (k) { return $persistentStore.read(k); },
      setValueForKey: function (v, k) { return $persistentStore.write(v, k); }
    };
  }
  if (typeof $notify === "undefined") {
    globalThis.$notify = function (t, s, b) { $notification.post(t, s || "", b || ""); };
  }
})();

var headers = $request.headers || {};
var hasClientKey = false;
try {
  var config = JSON.parse($prefs.valueForKey("YouTubeConfig") || "{}");
  var platform = Object.keys(headers).some(function (name) {
    return name.toLowerCase() === "user-agent" && /music/i.test(headers[name]);
  }) ? "youtubeMusic" : "youtube";
  hasClientKey = !!(config[platform] && config[platform].clientKey);
} catch (e) {}
if (!hasClientKey) {
  Object.keys(headers).forEach(function (name) {
    if (name.toLowerCase() === "x-youtube-hot-hash-data") delete headers[name];
  });
  $done({ headers: headers });
} else {
  $done({});
}
