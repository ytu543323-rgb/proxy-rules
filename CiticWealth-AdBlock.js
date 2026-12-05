// 信银理财开屏广告去除脚本（Loon 版）
// 只处理开屏广告接口 queryInfo.json，把展示开关关掉，
// 其他接口一律原样放行，不动任何业务数据。
// 接口来源：用户提供的抓包记录，
// GET https://app.citic-wealth.com/appServer/api/startupAd/queryInfo.json
// 返回 data.startupAdDisplayFlag = "1" 表示展示开屏，
// adPicLink 是开屏图，adDisplayTime = 3 对应截图里的“跳过 3 秒”。

(function () {
  try {
    var body = $response.body;
    if (!body) {
      $done({});
      return;
    }
    var obj = JSON.parse(body);
    if (obj && obj.data) {
      obj.data.startupAdDisplayFlag = "0";
      obj.data.adPicLink = "";
      obj.data.linkAddress = "";
      obj.data.adDisplayTime = 0;
      obj.data.startupAdCode = "";
    }
    $done({ body: JSON.stringify(obj) });
  } catch (e) {
    // 解析失败就原样放行，绝不能因为脚本出错把业务接口弄坏
    $done({});
  }
})();
