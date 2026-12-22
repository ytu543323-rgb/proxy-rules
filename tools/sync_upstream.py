#!/usr/bin/env python3
# 自动同步上游脚本到本仓库。
# 插件全部引用本仓库自己的地址（jsDelivr 镜像），
# 本脚本每天由 GitHub Actions 运行，把原作者的更新同步进来，
# 这样上游改名/删库不会让插件失效，Loon/圈X 订阅地址永远不变。
import pathlib
import urllib.request

SHIM = """// Loon 版：由 Quantumult X 脚本转换，逻辑未改，
// 只加了一层兼容垫片：$task.fetch -> $httpClient，
// $prefs -> $persistentStore，$notify -> $notification.post。
// 由仓库自动同步机制生成，请勿手动编辑本文件。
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

"""

# (上游地址, 本仓库文件名, 是否加兼容垫片)
SOURCES = [
    ("https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/mixc_signin.js", "MixcSignin.js", False),
    ("https://raw.githubusercontent.com/Hey-sayiwanna/Surge-Modules/main/AppleNews/AppleNewsBilingual.v3.js", "AppleNewsBilingual.js", False),
    ("https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/GQSH.js", "GQSH.js", True),
    ("https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/pdddk.js", "PDDDK.js", True),
    ("https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/cmcc_sign.js", "CMCCSign.js", True),
    ("https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/yt-auto-header.js", "yt-auto-header.js", True),
    ("https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/yt-auto-request.js", "yt-auto-request.js", True),
    ("https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/yt-auto-response.js", "yt-auto-response.js", True),
]

root = pathlib.Path(__file__).resolve().parent.parent
changed = []
for url, name, shim in SOURCES:
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "proxy-rules-sync"})
        text = urllib.request.urlopen(req, timeout=30).read().decode("utf-8")
    except Exception as e:
        print(f"SKIP {name}: {e}")
        continue
    if len(text) < 100:
        print(f"SKIP {name}: 上游内容异常过短")
        continue
    new = (SHIM + text) if shim else text
    path = root / name
    old = path.read_text(encoding="utf-8") if path.exists() else ""
    # 忽略垫片头注释差异，只比较上游正文部分
    if old != new:
        path.write_text(new, encoding="utf-8")
        changed.append(name)
        print(f"UPDATED {name}")
    else:
        print(f"OK {name}")
print("changed:", ", ".join(changed) if changed else "none")
