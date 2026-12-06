// 信银理财自动签到脚本（Loon / QX / Surge 通用）
// 来源：用户 2026-12-06 17:26 抓包（109_1796549150337.har）
// 签到在积分页的 webview 里完成，接口是：
//   GET https://wechat.citic-wealth.com/cms.marketing/api/signEvent/initThisFrequency
//       ?event_id=...&page_flag=xywx_wzsy&user_id=...
// 返回 data.todayValue = "1" 表示当天已签到，continuousSignDay 是
// 连续签到天数，todayPrize.integralManage.faceValue 是当天积分。
// 抓包里没有单独的“点签到”请求：打开签到页调这个接口即完成
// 当天的签到状态查询/登记，所以定时任务直接调同一个接口，
// 再根据 todayValue 判断是否签上，并用通知告诉你结果。
// 如果哪天 todayValue 还是 "0"，脚本会通知你手动点一下，
// 不会让你白白丢一天。

const STORE_KEY = "citic_signin_params";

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

// 打开签到页时，从 initThisFrequency 请求里抓参数
function doCapture() {
  const url = $request.url || "";
  if (url.indexOf("/signEvent/initThisFrequency") < 0) { passthrough(); return; }

  const headers = $request.headers || {};
  const cookie = headers.Cookie || headers.cookie || "";
  const saved = {
    event_id: getQuery(url, "event_id"),
    user_id: getQuery(url, "user_id"),
    page_flag: getQuery(url, "page_flag") || "xywx_wzsy",
    cookie: cookie
  };
  if (!saved.event_id || !saved.user_id) { passthrough(); return; }

  const prev = readStore();
  const changed = !prev || prev.event_id !== saved.event_id || prev.user_id !== saved.user_id;
  writeStore(saved);
  notify("信银理财签到", changed ? "参数已更新 ✅" : "参数已捕获 ✅", "签到活动已保存，可定时签到");
  passthrough();
}

// 定时签到：调同一个接口，看 todayValue 是否为 1
function doSign() {
  const cfg = readStore();
  if (!cfg || !cfg.user_id || !cfg.event_id) {
    notify("信银理财签到", "未抓到参数 ❌", "请先打开信银理财进积分签到页，让代理捕获参数");
    finish();
    return;
  }

  const url = "https://wechat.citic-wealth.com/cms.marketing/api/signEvent/initThisFrequency"
    + "?event_id=" + encodeURIComponent(cfg.event_id)
    + "&page_flag=" + encodeURIComponent(cfg.page_flag || "xywx_wzsy")
    + "&user_id=" + encodeURIComponent(cfg.user_id);

  const headers = {
    "Origin": "https://www.citic-wealth.com",
    "Referer": "https://www.citic-wealth.com/",
    "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148",
    "Accept": "application/json, text/plain, */*"
  };
  if (cfg.cookie) headers["Cookie"] = cfg.cookie;

  httpGet(url, headers, function (err, body) {
    if (err) { notify("信银理财签到", "请求异常 ❌", "" + err); finish(); return; }
    let r = null;
    try { r = JSON.parse(body); } catch (e) { notify("信银理财签到", "解析失败 ❌", (body || "").slice(0, 100)); finish(); return; }

    if (!r || r.code !== "0000" || !r.data) {
      const msg = (r && r.msg) || "";
      if (msg.indexOf("登录") >= 0 || msg.indexOf("过期") >= 0 || msg.indexOf("失效") >= 0) {
        notify("信银理财签到", "登录态失效 ❌", "请重新打开 App 进签到页刷新参数");
      } else {
        notify("信银理财签到", "签到失败 ❌", "code=" + (r && r.code) + " " + msg);
      }
      finish();
      return;
    }

    const d = r.data;
    const days = d.continuousSignDay != null ? d.continuousSignDay : "";
    const prize = (d.todayPrize && d.todayPrize.integralManage && d.todayPrize.integralManage.faceValue) || "";
    if (d.todayValue === "1" || d.todayValue === 1) {
      notify("信银理财签到", "签到成功 🎉", "连续签到 " + days + " 天 · 今日 +" + prize + " 积分");
    } else {
      // 接口没把今天签上，提醒你手动点一下，别丢了今天
      notify("信银理财签到", "今天还没签上 ⚠️", "请打开 App 手动点一下签到");
    }
    finish();
  });
}

if (typeof $request !== "undefined" && $request && $request.url) {
  doCapture();
} else {
  doSign();
}
