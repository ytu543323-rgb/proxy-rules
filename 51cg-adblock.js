// 51吃瓜去广告 · Loon 版 v4（2026-12-06 全部重做）
// Loon 原生格式：$request / $response.body / $done()。
// 只做去广告，不动正文、视频、图片和 18+ 年龄确认。

function removeBalancedDiv(html, marker) {
  // 按 <div ...marker...> 定位，再按 <div / </div> 计数，整块删掉，不怕嵌套
  var start = html.indexOf(marker);
  while (start !== -1) {
    var divStart = html.lastIndexOf('<div', start);
    if (divStart === -1) return html;
    var depth = 0;
    var re = /<div[^>]*>|<\/div>/g;
    re.lastIndex = divStart;
    var m;
    var end = -1;
    while ((m = re.exec(html)) !== null) {
      if (m[0].indexOf('</') === 0) depth--;
      else depth++;
      if (depth === 0) { end = re.lastIndex; break; }
    }
    if (end === -1) return html;
    html = html.slice(0, divStart) + html.slice(end);
    start = html.indexOf(marker);
  }
  return html;
}

(function () {
  // --- 第 1 关：只处理网页，图片 / 视频 / CSS / JS / 字体等一律原样放过 ---
  // 图片走 pic.ksfwni.cn 图床，正文图和广告图共用一个图床，绝不能按域名拦，
  // 也绝不能改它们的 body，否则图片刷不出来。
  var url = ($request && $request.url) || '';
  if (/\.(png|jpe?g|gif|webp|svg|ico|css|js|mjs|mp4|m3u8|ts|woff2?|ttf|otf|mp3|json|xml)(\?|$)/i.test(url)) {
    $done({});
    return;
  }
  var body = $response.body;
  if (!body) { $done({}); return; }
  var headers = $response.headers || {};
  var ct = headers['Content-Type'] || headers['content-type'] || '';
  if (ct && ct.toLowerCase().indexOf('text/html') === -1) { $done({}); return; }
  if (body.indexOf('<html') === -1 && body.indexOf('<!DOCTYPE') === -1 && body.indexOf('home-pop-ads-data') === -1) { $done({}); return; }

  var html = body;

  // 1. 首页弹窗：把弹窗广告数据清空，弹窗无数据可渲染
  html = html.replace(
    /<script type="application\/json" id="home-pop-ads-data">[\s\S]*?<\/script>/,
    '<script type="application/json" id="home-pop-ads-data">[]</script>'
  );

  // 2. 浮标广告：先删轮播图，再把整个悬浮横幅按嵌套 div 整块删掉
  html = html.replace(/<div class="swiper-slide">[\s\S]*?<\/div>/g, '');
  html = removeBalancedDiv(html, 'xqbj-component-adfloat');

  // 3. 首页底部 APP 下载条：“51吃瓜APP内打开”
  html = removeBalancedDiv(html, 'class="addbox"');

  // 4. 列表广告：首页的 <article> 全是广告，正文不是 article
  html = html.replace(/<article class="ad-item"[^>]*>[\s\S]*?<\/article>/g, '');

  // 5. 横幅 section：首页底部 banner、文章页顶部 banner、文章页底部广告
  html = html.replace(/<section class="horizontal-block"[^>]*>[\s\S]*?<\/section>/g, '');

  // 6. 文章页顶部文字按钮
  html = html.replace(/<div class="txt-apps"[^>]*>[\s\S]*?<\/div>/g, '');

  // 7. 文章页底部图标广告（含“热门应用”标题）
  html = html.replace(/<div class="ads-title"[^>]*>[\s\S]*?<\/div>\s*<div class="article-bottom-apps"[^>]*>[\s\S]*?<\/div>/g, '');

  // 8. 文章页推广块：只删“下载app / 福利导航”两个，
  //    保留“最新地址 / 备用地址 / 回家的路PDF / 官方TG群”
  html = removeBalancedDiv(html, 'class="app-download row-link"');
  html = removeBalancedDiv(html, 'class="navigation-link row-link"');

  // 9. 兜底：删掉所有带 data-page_name 的广告链接（标记最稳，不怕域名轮换）
  html = html.replace(/<a[^>]*data-page_name="[^"]*"[^>]*>[\s\S]*?<\/a>/g, '');

  // 10. 兜底：删掉所有 rel="sponsored nofollow" 的广告链接
  html = html.replace(/<a[^>]*rel="sponsored nofollow"[^>]*>[\s\S]*?<\/a>/g, '');

  // 11. 视频贴片广告：清空 DPlayer 配置里的 video_player_ads
  html = html.replace(/"video_player_ads":\[[\s\S]*?\]/g, '"video_player_ads":[]');
  html = html.replace(/"video_ads_url":"[^"]*"/g, '"video_ads_url":""');
  html = html.replace(/"ads_jump_url":"[^"]*"/g, '"ads_jump_url":""');

  $done({ body: html });
})();
