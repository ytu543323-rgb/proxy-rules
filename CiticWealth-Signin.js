// 信银理财自动签到脚本 v3（Loon / QX / Surge 通用）
// v3（2026-12-09）：抓取范围加宽到 wechat.citic-wealth.com 下的所有请求。
// 2026-12-09 00:01/00:05 两次实测都报“登录态失效”，存的 JSESSIONID
// （2026-12-06 抓的）已过期。对着 2026-12-08 的抓包核对过：
// wechat 域的 JSESSIONID 在一次打开里是稳定的，签到 POST 用的就是它；
// 而 app.citic-wealth.com 的 JSESSIONID 是另一个会话，22 秒内换了
// 8 次，抓回来会把签到用的覆盖错，所以 v3 只认 wechat 域，不碰主站。
// 积分页一打开会连发 banner/initInfo/getUserInfo 等多个请求，v3 在
// 其中任何一个上都能刷新凭证，不用再等 initThisFrequency 触发；
// 凭证没变时不弹通知，免得打开一次积分页刷屏。
// 来源：用户 2026-12-08 00:01 抓包（114_1796659242188.har，134 条）
// 终于抓到了真正的点签到请求：
//   POST https://wechat.citic-wealth.com/cms.marketing/api/signEvent/sign
//   body: {"event_id":"1438845907141984258","page_id":"1416001374227402753","user_id":"202211050444474960082"}
//   返回 {"code":"0000","msg":"签到成功","data":{"isAward":"true","prizeValue":"10积分","isSign":"true",...}}
// 当天手动点签后，积分记录 INTEGRAL2026120800010002878ADD，+10 积分，第 3 天，连续签到 3 天。
// v1 只调了 GET initThisFrequency，那个接口是只读的（只查状态不签到），
// 所以 v1 只能在签到前报“今天还没签上”，不能真的签上。
// todayValue 的含义（以 2026-12-08 实测为准）：
//   签到前 todayValue = "3"，签到后 todayValue = "1"；
//   resultList 里当天那条的 value 同样是签前 "3"、签后 "1"。
//   所以 todayValue == "1" = 已签到，"3" = 还没签。
// 签名问题：App 的每个请求都带 x-api-request-signature /
// x-api-request-timestamp / x-api-request-nonce（64 位 hex，
// 像 SHA256，但简单拼接 timestamp+nonce+body 算不出这个值，
// 应该是带密钥的 HMAC，抓包里没有 JS，算不出算法）。
// v1 的 GET 不带签名也能返回 200，说明这个接口不强制验签，
// 所以 v2 的 POST 先不带签名直接发，带上现算的 timestamp 和
// 随机 nonce、channel、appclienttoken 和 Cookie（JSESSIONID）。
// 如果服务端其实强制验签，POST 会失败，脚本会立刻再调一次
// GET initThisFrequency 核对，签上了就报成功，没签上就通知
// 你手动点一下，不会丢一天，明天再看失败原因改。

const STORE_KEY = "citic_signin_params";
const DEFAULT_PAGE_ID = "1416001374227402753";

const $env = (function () {
  const isLoon = typeof $loon !== "undefined";
  const isSurge = typeof $httpClient !== "undefined" && !isLoon;
  const isQX = typeof $task !== "undefined";
  return { isLoon, isSurge, isQX };
})();

function readStore() {
  let v = null;
  if ($env.isQX) v = $prefs.valueForKey(STORE_KEY);
  else v = $persistentStore.read(STORE_KEY);
  if (!v) return null;
  try { return JSON.parse(v); } catch (e) { return null; }
}

function writeStore(obj) {
  const s = JSON.stringify(obj);
  if ($env.isQX) return $prefs.setValueForKey(s, STORE_KEY);
  return $persistentStore.write(s, STORE_KEY);
}

function notify(title, sub, body) {
  if ($env.isQX && typeof $notify === "function") {
    $notify(title, sub, body);
  } else if (typeof $notification !== "undefined" && $notification.post) {
    $notification.post(title, sub, body);
  } else if (typeof $notify === "function") {
    $notify(title, sub, body);
  }
}

function finish() { $done(); }

function passthrough() {
  if (typeof $done === "function") $done({});
}

function getQuery(url, key) {
  const m = url.match(new RegExp("[?&]" + key + "=([^&]*)"));
  return m ? decodeURIComponent(m[1]) : "";
}

function getHeader(headers, name) {
  if (!headers) return "";
  const lower = name.toLowerCase();
  for (const k in headers) {
    if (k.toLowerCase() === lower) return headers[k];
  }
  return "";
}

function randomNonce() {
  const chars = "0123456789abcdef";
  let s = "";
  for (let i = 0; i < 32; i++) s += chars[Math.floor(Math.random() * 16)];
  return s;
}

function baseHeaders(cfg) {
  const h = {
    "Origin": "https://www.citic-wealth.com",
    "Referer": "https://www.citic-wealth.com/",
    "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148",
    "Accept": "application/json, text/plain, */*",
    "channel": "h5_trade_service",
    "x-api-request-timestamp": String(Date.now()),
    "x-api-request-nonce": randomNonce()
  };
  if (cfg.appclienttoken) h["appclienttoken"] = cfg.appclienttoken;
  if (cfg.cookie) h["Cookie"] = cfg.cookie;
  return h;
}

function httpGet(url, headers, cb) {
  if ($env.isQX) {
    $task.fetch({ url: url, method: "GET", headers: headers }).then(
      function (resp) { cb(null, resp.body); },
      function (err) { cb(err && (err.error || JSON.stringify(err)) || "fetch error", null); }
    );
  } else {
    $httpClient.get({ url: url, headers: headers }, function (err, resp, data) {
      if (err) cb(typeof err === "string" ? err : JSON.stringify(err), null);
      else cb(null, data);
    });
  }
}

function httpPost(url, headers, body, cb) {
  if ($env.isQX) {
    $task.fetch({ url: url, method: "POST", headers: headers, body: body }).then(
      function (resp) { cb(null, resp.body); },
      function (err) { cb(err && (err.error || JSON.stringify(err)) || "fetch error", null); }
    );
  } else {
    $httpClient.post({ url: url, headers: headers, body: body }, function (err, resp, data) {
      if (err) cb(typeof err === "string" ? err : JSON.stringify(err), null);
      else cb(null, data);
    });
  }
}

// 抓参数：v3 加宽到 wechat.citic-wealth.com 下的所有请求
// 注意：不要从 app.citic-wealth.com 抓，那边的 JSESSIONID 是
// 另一个会话、22 秒内就换了 8 次，抓回来会把签到用的覆盖错，
// 所以这里只认 wechat.citic-wealth.com。
function doCapture() {
  const url = $request.url || "";
  if (url.indexOf("wechat.citic-wealth.com") < 0) { passthrough(); return; }

  // 积分页 initInfo 的响应里带 page_id（data.pageInfo.id），签到 POST 要用
  if (typeof $response !== "undefined" && $response && $response.body && url.indexOf("/integral/marketing/initInfo") >= 0) {
    try {
      const r = JSON.parse($response.body);
      const pid = r && r.data && r.data.pageInfo && r.data.pageInfo.id;
      if (pid) {
        const cfg = readStore() || {};
        cfg.page_id = String(pid);
        writeStore(cfg);
      }
    } catch (e) { /* 解析失败就放过，不改响应 */ }
    passthrough();
    return;
  }

  const isSignStatus = url.indexOf("/signEvent/initThisFrequency") >= 0;
  const headers = $request.headers || {};
  const cookie = getHeader(headers, "Cookie");
  const appclienttoken = getHeader(headers, "appclienttoken");
  const prev = readStore() || {};
  const saved = {
    event_id: (isSignStatus ? getQuery(url, "event_id") : "") || prev.event_id || "",
    user_id: (isSignStatus ? getQuery(url, "user_id") : "") || prev.user_id || "",
    page_flag: (isSignStatus ? getQuery(url, "page_flag") : "") || prev.page_flag || "xywx_wzsy",
    page_id: prev.page_id || DEFAULT_PAGE_ID,
    cookie: cookie || prev.cookie || "",
    appclienttoken: appclienttoken || prev.appclienttoken || ""
  };
  // 只有签到状态接口能给 event_id/user_id；其他接口只刷新凭证，
  // 没带新凭证又不是签到状态接口就直接放过
  if (!cookie && !appclienttoken && !isSignStatus) { passthrough(); return; }
  if (isSignStatus && !saved.event_id) { passthrough(); return; }

  const changed = !prev.cookie || prev.cookie !== saved.cookie
    || prev.appclienttoken !== saved.appclienttoken
    || prev.event_id !== saved.event_id || prev.user_id !== saved.user_id;
  writeStore(saved);
  // 只有真变了才通知，不然打开一次积分页、banner 连发几个请求会刷屏
  if (changed) {
    notify("信银理财签到", prev.event_id ? "参数已更新 ✅" : "参数已捕获 ✅", "签到活动已保存，可定时签到");
  }
  passthrough();
}

// GET initThisFrequency 核对当天到底签没签上
// todayValue "1" = 已签，"3" = 还没签（2026-12-08 实测）
function checkStatus(cfg, cb) {
  const url = "https://wechat.citic-wealth.com/cms.marketing/api/signEvent/initThisFrequency"
    + "?event_id=" + encodeURIComponent(cfg.event_id)
    + "&page_flag=" + encodeURIComponent(cfg.page_flag || "xywx_wzsy")
    + "&user_id=" + encodeURIComponent(cfg.user_id);
  httpGet(url, baseHeaders(cfg), function (err, body) {
    if (err) { cb(err, null); return; }
    let r = null;
    try { r = JSON.parse(body); } catch (e) { cb("解析失败", null); return; }
    if (!r || r.code !== "0000" || !r.data) { cb((r && r.msg) || ("code=" + (r && r.code)), null); return; }
    cb(null, r.data);
  });
}

// 定时签到：先 POST 真正的签到接口，再 GET 核对
function doSign() {
  const cfg = readStore();
  if (!cfg || !cfg.user_id || !cfg.event_id) {
    notify("信银理财签到", "未抓到参数 ❌", "请先打开信银理财进积分签到页，让代理捕获参数");
    finish();
    return;
  }

  const body = JSON.stringify({
    event_id: cfg.event_id,
    page_id: cfg.page_id || DEFAULT_PAGE_ID,
    user_id: cfg.user_id
  });
  const headers = baseHeaders(cfg);
  headers["Content-Type"] = "application/json";

  httpPost("https://wechat.citic-wealth.com/cms.marketing/api/signEvent/sign", headers, body, function (err, respBody) {
    if (err) {
      // POST 没发出去，用 GET 核对一下到底签没签上
      checkStatus(cfg, function (cerr, data) {
        if (!cerr && data && (data.todayValue === "1" || data.todayValue === 1)) {
          notify("信银理财签到", "签到成功 🎉", "连续签到 " + (data.continuousSignDay || "") + " 天");
        } else {
          notify("信银理财签到", "今天还没签上 ⚠️", "签到请求异常，请打开 App 手动点一下签到");
        }
        finish();
      });
      return;
    }

    let r = null;
    try { r = JSON.parse(respBody); } catch (e) {
      notify("信银理财签到", "签到结果不明 ⚠️", "请打开 App 看一下今天签上了没有");
      finish();
      return;
    }

    if (r && r.code === "0000" && r.data && (r.data.isSign === true || r.data.isSign === "true")) {
      notify("信银理财签到", "签到成功 🎉", "今日 +" + (r.data.prizeValue || "") + (r.data.thisWeekContinuous ? " · 本周连续 " + r.data.thisWeekContinuous + " 天" : ""));
      finish();
      return;
    }

    // POST 返回的不是成功：可能是已签过，也可能是签名被拒，
    // 用 GET 核对一次再下结论
    const failMsg = (r && r.msg) || ("code=" + (r && r.code));
    checkStatus(cfg, function (cerr, data) {
      if (!cerr && data && (data.todayValue === "1" || data.todayValue === 1)) {
        notify("信银理财签到", "签到成功 🎉", "连续签到 " + (data.continuousSignDay || "") + " 天");
      } else if (failMsg.indexOf("登录") >= 0 || failMsg.indexOf("过期") >= 0 || failMsg.indexOf("失效") >= 0) {
        notify("信银理财签到", "登录态失效 ❌", "请重新打开 App 进签到页刷新参数");
      } else {
        notify("信银理财签到", "今天还没签上 ⚠️", "请打开 App 手动点一下签到（" + String(failMsg).slice(0, 40) + "）");
      }
      finish();
    });
  });
}

if (typeof $request !== "undefined" && $request && $request.url) {
  doCapture();
} else {
  doSign();
}
