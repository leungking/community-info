(function () {
  function payload() { try { return JSON.parse(document.getElementById('flarum-json-payload').textContent) || {}; } catch (e) { return {}; } }
  function attr(n) { var p = payload(); var r = (p.resources || [])[0] || {}; return (r.attributes && r.attributes[n]) || ''; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // --- Lunar calendar (local algorithm, 1900-2100) ---
  var LUNAR_INFO = [0x04bd8,0x04ae0,0x0a570,0x054d5,0x0d260,0x0d950,0x16554,0x056a0,0x09ad0,0x055d2,0x04ae0,0x0a5b6,0x0a4d0,0x0d250,0x1d255,0x0b540,0x0d6a0,0x0ada2,0x095b0,0x14977,0x04970,0x0a4b0,0x0b4b5,0x06a50,0x06d40,0x1ab54,0x02b60,0x09570,0x052f2,0x04970,0x06566,0x0d4a0,0x0ea50,0x06e95,0x05ad0,0x02b60,0x186e3,0x092e0,0x1c8d7,0x0c950,0x0d4a0,0x1d8a6,0x0b550,0x056a0,0x1a5b4,0x025d0,0x092d0,0x0d2b2,0x0a950,0x0b557,0x06ca0,0x0b550,0x15355,0x04da0,0x0a5b0,0x14573,0x052b0,0x0a9a8,0x0e950,0x06aa0,0x0aea6,0x0ab50,0x04b60,0x0aae4,0x0a570,0x05260,0x0f263,0x0d950,0x05b57,0x056a0,0x096d0,0x04dd5,0x04ad0,0x0a4d0,0x0d4d4,0x0d250,0x0d558,0x0b540,0x0b6a0,0x195a6,0x095b0,0x049b0,0x0a974,0x0a4b0,0x0b27a,0x06a50,0x06d40,0x0af46,0x0ab60,0x09570,0x04af5,0x04970,0x064b0,0x074a3,0x0ea50,0x06b58,0x055c0,0x0ab60,0x096d5,0x092e0,0x0c960,0x0d954,0x0d4a0,0x0da50,0x07552,0x056a0,0x0abb7,0x025d0,0x092d0,0x0cab5,0x0a950,0x0b4a0,0x0baa4,0x0ad50,0x055d9,0x04ba0,0x0a5b0,0x15176,0x052b0,0x0a930,0x07954,0x06aa0,0x0ad50,0x05b52,0x04b60,0x0a6e6,0x0a4e0,0x0d260,0x0ea65,0x0d530,0x05aa0,0x076a3,0x096d0,0x04afb,0x04ad0,0x0a4d0,0x1d0b6,0x0d250,0x0d520,0x0dd45,0x0b5a0,0x056d0,0x055b2,0x049b0,0x0a577,0x0a4b0,0x0aa50,0x1b255,0x06d20,0x0ada0,0x14b63,0x09370,0x049f8,0x04970,0x064b0,0x168a6,0x0ea50,0x06aa0,0x1a6c4,0x0aae0,0x0a2e0,0x0d2e3,0x0c960,0x0d557,0x0d4a0,0x0da50,0x05d55,0x056a0,0x0a6d0,0x055d4,0x052d0,0x0a9b8,0x0a950,0x0b4a0,0x0b6a6,0x0ad50,0x055a0,0x0aba4,0x0a5b0,0x052b0,0x0b273,0x06930,0x07337,0x06aa0,0x0ad50,0x14b55,0x04b60,0x0a570,0x054e4,0x0d160,0x0e968,0x0d520,0x0daa0,0x16aa6,0x056d0,0x04ae0,0x0a9d4,0x0a2d0,0x0d150,0x0f252,0x0d520];
  function lunarYearDays(y) { var i, s = 348; for (i = 0x8000; i > 0x8; i >>= 1) s += (LUNAR_INFO[y - 1900] & i) ? 1 : 0; return s + leapDays(y); }
  function leapMonth(y) { return LUNAR_INFO[y - 1900] & 0xf; }
  function leapDays(y) { if (leapMonth(y)) return (LUNAR_INFO[y - 1900] & 0x10000) ? 30 : 29; return 0; }
  function monthDays(y, m) { return (LUNAR_INFO[y - 1900] & (0x10000 >> m)) ? 30 : 29; }
  function lunar(date) {
    var base = Date.UTC(1900, 0, 31);
    var offset = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - base) / 86400000);
    var y, temp = 0;
    for (y = 1900; y < 2101 && offset > 0; y++) { temp = lunarYearDays(y); offset -= temp; }
    if (offset < 0) { offset += temp; y--; }
    var leap = leapMonth(y), isLeap = false, m;
    for (m = 1; m < 13 && offset > 0; m++) {
      if (leap > 0 && m === leap + 1 && !isLeap) { m--; isLeap = true; temp = leapDays(y); }
      else temp = monthDays(y, m);
      if (isLeap && m === leap + 1) isLeap = false;
      offset -= temp;
    }
    if (offset === 0 && leap > 0 && m === leap + 1) { if (isLeap) isLeap = false; else { isLeap = true; m--; } }
    if (offset < 0) { offset += temp; m--; }
    var months = ['正','二','三','四','五','六','七','八','九','十','冬','腊'];
    var days = ['初一','初二','初三','初四','初五','初六','初七','初八','初九','初十','十一','十二','十三','十四','十五','十六','十七','十八','十九','二十','廿一','廿二','廿三','廿四','廿五','廿六','廿七','廿八','廿九','三十'];
    var stems = ['甲','乙','丙','丁','戊','己','庚','辛','壬','癸'];
    var branches = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'];
    var ganzhi = stems[(y - 4) % 10] + branches[(y - 4) % 12];
    var day = offset + 1;
    var fest = '';
    if (!isLeap) {
      var LF = { '1-1': '春节', '1-15': '元宵节', '2-2': '龙抬头', '3-3': '上巳节', '5-5': '端午节', '7-7': '七夕', '7-15': '中元节', '8-15': '中秋节', '9-9': '重阳节', '10-1': '寒衣节', '12-8': '腊八节', '12-23': '小年' };
      fest = LF[m + '-' + day] || '';
      if (m === 12 && day === monthDays(y, 12)) fest = '除夕';
    }
    return ganzhi + '年' + (isLeap ? '闰' : '') + months[m - 1] + '月' + days[offset] + (fest ? ' ' + fest : '');
  }
  function solarFestival(y, mo, d) {
    var SF = { '1-1': '元旦', '2-14': '情人节', '3-8': '妇女节', '3-12': '植树节', '4-1': '愚人节', '5-1': '劳动节', '5-4': '青年节', '6-1': '儿童节', '7-1': '建党节', '8-1': '建军节', '9-10': '教师节', '10-1': '国庆节', '12-25': '圣诞节' };
    var f = SF[mo + '-' + d] || '';
    var yy = y % 100;
    var qingming = Math.floor(yy * 0.2422 + 4.81) - Math.floor(yy / 4);
    var dongzhi = Math.floor(yy * 0.2422 + 21.94) - Math.floor(yy / 4);
    if (mo === 4 && d === qingming) f = '清明节';
    if (mo === 12 && d === dongzhi) f = '冬至';
    return f;
  }
  function beijingParts() {
    var parts = {};
    try {
      new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, weekday: 'short' })
        .formatToParts(new Date()).forEach(function (p) { parts[p.type] = p.value; });
    } catch (e) { var d = new Date(); parts = { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate(), hour: d.getHours(), minute: d.getMinutes(), second: d.getSeconds(), weekday: '' }; }
    return parts;
  }
  function pad(n) { return String(n).padStart(2, '0'); }
  function dateText() {
    var p = beijingParts();
    var wd = { Mon: '星期一', Tue: '星期二', Wed: '星期三', Thu: '星期四', Fri: '星期五', Sat: '星期六', Sun: '星期日' }[p.weekday] || '';
    var d = new Date(+p.year, +p.month - 1, +p.day);
    var sf = solarFestival(+p.year, +p.month, +p.day);
    return lunar(d) + ' ' + p.year + '年' + (+p.month) + '月' + (+p.day) + '日' + (sf ? ' ' + sf : '') +
      ' ' + wd + ' 北京时间 ' + pad(+p.hour % 24) + ':' + pad(+p.minute) + ':' + pad(+p.second);
  }
  var WMO = { 0: '晴', 1: '晴间多云', 2: '多云', 3: '阴', 45: '雾', 48: '雾', 51: '毛毛雨', 53: '毛毛雨', 55: '毛毛雨', 56: '冻雨', 57: '冻雨', 61: '小雨', 63: '中雨', 65: '大雨', 66: '冻雨', 67: '冻雨', 71: '小雪', 73: '中雪', 75: '大雪', 77: '雪', 80: '阵雨', 81: '阵雨', 82: '暴雨', 85: '阵雪', 86: '阵雪', 95: '雷阵雨', 96: '雷阵雨伴冰雹', 99: '雷阵雨伴冰雹' };
  function wmo(c) { return WMO[c] || '天气'; }
  function windDir(deg) {
    if (deg == null) return '';
    var dirs = ['北风','东北风','东风','东南风','南风','西南风','西风','西北风'];
    return dirs[Math.round(deg / 45) % 8];
  }
  function windLevel(kmh) {
    if (kmh == null) return '';
    var lv = [1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118];
    for (var i = 0; i < lv.length; i++) if (kmh < lv[i]) return i + '级';
    return '12级以上';
  }
  function num(v, unit) { return v == null ? '' : (Math.round(v * 10) / 10) + unit; }
  var dataCache = null, dataPromise = null;
  function loadData() {
    if (dataCache) return Promise.resolve(dataCache);
    if (!dataPromise) dataPromise = fetch('/api/hooey/info').then(function (r) { return r.json(); }).then(function (j) { dataCache = j; return j; });
    return dataPromise;
  }
  function weatherItems(j) {
    var items = [];
    var w = j && j.weather;
    if (!w) return items;
    var c = w.current || {};
    items.push(wmo(c.code) + ' ' + num(c.temp, '℃') +
      (c.feels != null ? ' 体感' + num(c.feels, '℃') : '') +
      (c.humidity != null ? ' 湿度' + Math.round(c.humidity) + '%' : '') +
      (c.wind != null ? ' ' + windDir(c.wind_dir) + windLevel(c.wind) : '') +
      (c.precip > 0 ? ' 降雨' + num(c.precip, 'mm') : ''));
    var labels = ['今天', '明天'];
    (w.daily || []).forEach(function (d, i) {
      items.push(labels[i] + ' ' + wmo(d.code) + ' ' + num(d.min, '') + '~' + num(d.max, '℃') +
        (d.rain_prob != null ? ' 降雨概率' + Math.round(d.rain_prob) + '%' : '') +
        (d.wind_max != null ? ' 最大风' + windLevel(d.wind_max) : ''));
    });
    return items;
  }
  function warningItems(j) {
    return ((j && j.warnings) || []).map(function (w) {
      return '【' + w.kind + '】' + w.text + (w.time ? ' ' + w.time : '');
    });
  }
  function pmLevel(v) {
    if (v == null) return '';
    if (v <= 35) return '优'; if (v <= 75) return '良'; if (v <= 115) return '轻度污染';
    if (v <= 150) return '中度污染'; if (v <= 250) return '重度污染'; return '严重污染';
  }
  function clothingAdvice(j) {
    if (String(attr('infoClothingEnabled')) === '0') return '';
    var c = j.weather && j.weather.current;
    if (!c || c.feels == null) return '';
    var th = String(attr('infoClothingThresholds') || '0,5,10,15,20,25,28').split(',').map(Number);
    if (th.length !== 7 || th.some(isNaN)) th = [0, 5, 10, 15, 20, 25, 28];
    var bands = ['羽绒服+帽子围巾', '羽绒服', '厚外套', '外套+长裤', '薄外套', '长袖', '短袖', '短袖透气+防晒'];
    var i = 0; while (i < 7 && c.feels >= th[i]) i++;
    var rain = c.precip > 0 || ((j.weather.daily || [])[0] && j.weather.daily[0].rain_prob >= 40);
    return '室外体感 ' + num(c.feels, '℃') + ' · 穿衣：' + bands[i] + (rain ? ' · 带伞' : '');
  }
  function extraItems(j) {
    var items = [];
    if (j.air && j.air.pm25 != null) items.push('空气 PM2.5 ' + Math.round(j.air.pm25) + ' ' + pmLevel(j.air.pm25));
    if (j.rates && j.rates.lpr) items.push('LPR 1年期 ' + j.rates.lpr.y1 + '% 5年期以上 ' + j.rates.lpr.y5 + '%');
    if (j.rates && j.rates.gjj) items.push('公积金贷款利率 首套 ' + j.rates.gjj.first_gt5 + '% 二套 ' + j.rates.gjj.second_gt5 + '%（5年以上）');
    (j.feeds || []).forEach(function (g) {
      (g.items || []).forEach(function (it) { if (it.recent) items.push('【' + g.label + '】' + it.title); });
    });
    return items;
  }
  function noticeItems(j) {
    return ((j && j.notices) || []).map(function (n) {
      return '【' + n.type + '】' + n.title + (n.expire ? '（至 ' + n.expire + '）' : '');
    });
  }
  var CSS = '.ci-bar{position:relative;overflow:hidden;z-index:90}' +
    '.ci-bar.ci-sticky{position:fixed;left:0;right:0;top:52px;z-index:1002}' +
    '.ci-bar{box-sizing:border-box}html.ci-has-bar .App{padding-top:calc(var(--header-height) + 36px)}body:has(#app.drawerOpen) .ci-bar{display:none}html.ci-has-bar .App.drawerOpen{padding-top:var(--header-height)}' +
    '@media (max-width:767px){.ci-bar{height:32px;line-height:32px;font-size:13px}.ci-bar.ci-sticky{top:46px}html.ci-has-bar .App{padding-top:calc(var(--header-height-phone) + 32px)}html.ci-has-bar .App.drawerOpen{padding-top:var(--header-height-phone)}}' +
    '.ci-bar{background:var(--body-bg,#fff);border-bottom:1px solid rgba(128,128,128,.25);font-size:14px;line-height:36px;height:36px;cursor:pointer}' +
    '.ci-bar{display:flex;align-items:stretch}' +
    '.ci-label{flex:0 0 auto;padding:0 12px;font-weight:600;border-right:1px solid rgba(128,128,128,.25);background:var(--body-bg,#fff);z-index:2}' +
    '.ci-scroll{flex:1 1 auto;overflow:hidden;position:relative}' +
    '.ci-track{display:inline-block;white-space:nowrap;will-change:transform;animation:ci-scroll 60s linear infinite}' +
    '.ci-bar:hover .ci-track,.ci-bar.ci-paused .ci-track{animation-play-state:paused}' +
    '@keyframes ci-scroll{from{transform:translateX(0)}to{transform:translateX(-50%)}}' +
    '.ci-seg{padding:0 18px}.ci-sep{opacity:.45}' +
    '.ci-wrap{max-width:860px;margin:0 auto;padding:16px}' +
    '.ci-card{border:1px solid rgba(128,128,128,.3);border-radius:12px;padding:16px;margin:12px 0}' +
    '.ci-card h3{margin:0 0 10px}.ci-note{opacity:.75;font-size:13px}' +
    '.ci-links a{display:inline-block;margin:4px 8px 4px 0;padding:8px 14px;border:1px solid rgba(128,128,128,.4);border-radius:999px}' +
    '.LogInModal .Modal-header h3,.SignUpModal .Modal-header h3,.ForgotPasswordModal .Modal-header h3{position:static !important;inset:auto !important;margin:0 !important;width:auto !important;height:auto !important;color:#fff !important;line-height:1.4 !important}' +
    '.ci-big{font-size:20px;font-weight:600}.ci-pm{font-size:16px;font-weight:700}';
  function ensureCss() {
    if (document.getElementById('ci-css')) return;
    var s = document.createElement('style'); s.id = 'ci-css'; s.textContent = CSS; document.head.appendChild(s);
  }
  var clockTimer = null;
  function injectBar() {
    ensureCss();
    if (String(attr('infoMarqueeEnabled')) === '0') return;
    if (document.getElementById('ci-bar')) return;
    var header = document.querySelector('header.App-header, header#header, .App-header');
    if (!header || !header.parentNode) return;
    ensureCss();
    var bar = document.createElement('div');
    bar.id = 'ci-bar'; bar.className = 'ci-bar' + (String(attr('infoMarqueeSticky')) === '0' ? '' : ' ci-sticky'); bar.title = '便民信息';
    var placeLabel = attr('infoPlaceName') || '';
    bar.innerHTML = (placeLabel ? '<div class="ci-label">' + esc(placeLabel) + '</div>' : '') +
      '<div class="ci-scroll"><div class="ci-track" id="ci-track"><span class="ci-seg" data-ci-clock></span></div></div>';
    document.body.appendChild(bar);
    if (bar.classList.contains('ci-sticky')) {
      document.documentElement.classList.add('ci-has-bar');
      var place = function () {
        var nav = document.querySelector('.App-navigation');
        var h = 0;
        if (nav && getComputedStyle(nav).display !== 'none') {
          var r = nav.getBoundingClientRect();
          if (r.bottom > 0 && r.top < 120) h = Math.max(h, r.bottom);
        }
        if (window.innerWidth > 767 && header) {
          var hr = header.getBoundingClientRect();
          if (hr.bottom > 0 && hr.top < 120) h = Math.max(h, hr.bottom);
        }
        if (!h) h = window.innerWidth <= 767 ? 46 : 52;
        bar.style.top = Math.round(h) + 'px';
      };
      place(); window.addEventListener('resize', place);
      var placeQueued = false;
      window.addEventListener('scroll', function () {
        if (placeQueued) return; placeQueued = true;
        requestAnimationFrame(function () { placeQueued = false; place(); });
      }, { passive: true });
      setTimeout(place, 300); setTimeout(place, 1000);
    }
    bar.addEventListener('click', function () { window.location.href = '/info'; });
    bar.addEventListener('touchstart', function () { bar.classList.add('ci-paused'); }, { passive: true });
    bar.addEventListener('touchend', function () { setTimeout(function () { bar.classList.remove('ci-paused'); }, 3000); }, { passive: true });
    function tick() {
      document.querySelectorAll('[data-ci-clock]').forEach(function (el) { el.textContent = dateText(); });
    }
    tick();
    if (clockTimer) clearInterval(clockTimer);
    clockTimer = setInterval(tick, 1000);
    function fillMarquee(j) {
      var track = document.getElementById('ci-track');
      if (!track) return;
      var segs = ['<span class="ci-seg" data-ci-clock></span>'];
      if (j) {
        weatherItems(j).forEach(function (t) { segs.push('<span class="ci-seg">' + esc(t) + '</span>'); });
        if (clothingAdvice(j)) segs.push('<span class="ci-seg">' + esc(clothingAdvice(j)) + '</span>');
        warningItems(j).forEach(function (t) { segs.push('<span class="ci-seg">' + esc(t) + '</span>'); });
        extraItems(j).forEach(function (t) { segs.push('<span class="ci-seg">' + esc(t) + '</span>'); });
        noticeItems(j).forEach(function (t) { segs.push('<span class="ci-seg">' + esc(t) + '</span>'); });
      }
      var copy = segs.join('<span class="ci-sep">·</span>');
      track.innerHTML = copy + '<span class="ci-sep">·</span>' + copy + '<span class="ci-sep">·</span>';
      tick();
      var speed = parseFloat(attr('infoSpeed')) || 60;
      requestAnimationFrame(function () {
        var half = track.scrollWidth / 2;
        if (half > 0 && speed > 0) track.style.animationDuration = (half / speed) + 's';
      });
    }
    var startLoad = function () { loadData().then(function (j) {
      fillMarquee(j);
      var body = document.getElementById('ci-page-body');
      if (!body) return;
      var html = ''; var links = j.links || {};
      var feeds = {};
      (j.feeds || []).forEach(function (g) { feeds[g.label] = g; });
      function feedCard(label, linkUrl, linkLabel) {
        var g = feeds[label];
        var items = ((g && g.items) || []).slice().sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
        if (!g && !linkUrl) return '';
        var h = '<div class="ci-card"><h3>' + esc(g ? g.source : linkLabel) + '</h3>' + items.map(function (it) {
          return '<div><a href="' + esc(it.url) + '" target="_blank" rel="noopener">' + esc(it.title) + '</a>' +
            (it.date ? ' <span class="ci-note">' + esc(it.date) + '</span>' : '') + '</div>';
        }).join('');
        if (!items.length && linkUrl) h += '<div class="ci-links"><a href="' + esc(linkUrl) + '" target="_blank" rel="noopener">' + esc(linkLabel) + '</a></div>';
        return h + '</div>';
      }
      // 天气
      var w = j.weather;
      if (w) {
        var c = w.current || {};
        html += '<div class="ci-card">' +
          '<h3>' + esc(wmo(c.code)) + ' ' + esc(num(c.temp, '℃')) + '</h3>' +
          '<div>体感 ' + esc(num(c.feels, '℃')) + ' · 湿度 ' + esc(c.humidity != null ? Math.round(c.humidity) + '%' : '') +
          ' · ' + esc(windDir(c.wind_dir)) + esc(windLevel(c.wind)) +
          (c.precip > 0 ? ' · 降雨 ' + esc(num(c.precip, 'mm')) : '') + '</div>';
        var labels = ['今天', '明天'];
        (w.daily || []).forEach(function (d, i) {
          html += '<div>' + labels[i] + ' ' + esc(wmo(d.code)) + ' ' + esc(num(d.min, '')) + '~' + esc(num(d.max, '℃')) +
            (d.rain_prob != null ? ' · 降雨概率 ' + Math.round(d.rain_prob) + '%' : '') +
            (d.rain_sum > 0 ? ' · 雨量 ' + esc(num(d.rain_sum, 'mm')) : '') +
            (d.wind_max != null ? ' · 最大风 ' + esc(windLevel(d.wind_max)) : '') + '</div>';
        });
        if (clothingAdvice(j)) html += '<div>' + esc(clothingAdvice(j)) + '</div>';
        if (j.air && j.air.pm25 != null) {
          html += '<div class="ci-pm">PM2.5 ' + Math.round(j.air.pm25) + ' μg/m³ ' + esc(pmLevel(j.air.pm25)) +
            (j.air.pm10 != null ? ' · PM10 ' + Math.round(j.air.pm10) + ' μg/m³' : '') +
            (j.air.us_aqi != null ? ' · AQI ' + Math.round(j.air.us_aqi) : '') + '</div>';
        }
        html += '<div class="ci-note">数据来源：' + esc(w.source || '') + (w.updated ? ' · 更新：' + esc(String(w.updated).replace('T', ' ')) : '') + '</div>' +
          '<div class="ci-links">' + (links.weather ? '<a href="' + esc(links.weather) + '" target="_blank" rel="noopener">气象预警</a>' : '') + '<a href="https://typhoon.nmc.cn/web.html" target="_blank" rel="noopener">台风路径</a></div></div>';
      }
      // 预警
      var warnings = j.warnings || [];
      if (warnings.length) {
        html += '<div class="ci-card"><h3>预警</h3>' + warnings.map(function (w) {
          var t = '【' + esc(w.kind) + '】' + esc(w.text);
          return '<div>' + (w.url ? '<a href="' + esc(w.url) + '" target="_blank" rel="noopener">' + t + '</a>' : t) +
            '<div class="ci-note">' + esc(w.source || '') + (w.time ? ' · ' + esc(w.time) : '') + '</div></div>';
        }).join('') + '</div>';
      }
      // 停水停电燃气
      var notices = j.notices || [];
      html += '<div class="ci-card"><h3>停水 / 停电 / 燃气</h3>';
      if (notices.length) {
        html += notices.map(function (n) {
          var t = '【' + esc(n.type) + '】' + esc(n.title) + (n.expire ? '（至 ' + esc(n.expire) + '）' : '');
          return '<div>' + (n.url ? '<a href="' + esc(n.url) + '" target="_blank" rel="noopener">' + t + '</a>' : t) + '</div>';
        }).join('');
      } else {
        html += '<div>暂无</div>';
      }
      html += '<div class="ci-links">' +
        (links.water ? '<a href="' + esc(links.water) + '" target="_blank" rel="noopener">停水查询</a>' : '') +
        (links.power ? '<a href="' + esc(links.power) + '" target="_blank" rel="noopener">停电查询</a>' : '') +
        (links.gas ? '<a href="' + esc(links.gas) + '" target="_blank" rel="noopener">停气查询</a>' : '') +
        '</div></div>';
      // 房贷利率
      if (j.rates && (j.rates.lpr || j.rates.gjj)) {
        html += '<div class="ci-card"><h3>房贷利率</h3>';
        if (j.rates.lpr) html += '<div>商业贷款 LPR：1年期 ' + esc(j.rates.lpr.y1) + '% · 5年期以上 ' + esc(j.rates.lpr.y5) + '%（加点以银行为准）</div>' +
          '<div class="ci-note">数据来源：' + esc(j.rates.lpr.source || '') + (j.rates.lpr.date ? ' · ' + esc(j.rates.lpr.date) : '') + '</div>';
        if (j.rates.gjj) html += '<div>公积金贷款：首套 5年以下 ' + esc(j.rates.gjj.first_le5) + '% · 5年以上 ' + esc(j.rates.gjj.first_gt5) +
          '%；二套 5年以下 ' + esc(j.rates.gjj.second_le5) + '% · 5年以上 ' + esc(j.rates.gjj.second_gt5) + '%</div>' +
          '<div class="ci-note">数据来源：' + esc(j.rates.gjj.source || '') + '</div>';
        html += '<div class="ci-links"><a href="/mortgage">房贷计算器</a></div></div>';
      }
      // 住建/公积金 → 卫健 → 医保社保
      html += feedCard('住建局', links.housing, '深圳市住房和建设局');
      html += feedCard('公积金', links.gjj, '住房公积金专题');
      html += feedCard('卫健委', '', '');
      html += feedCard('医保局', '', '');
      html += feedCard('人社局', '', '');
      // 教育（广东教育厅 + 深圳教育局通知合并倒序，宝安教育链接）
      var eduItems = [];
      ['广东教育厅', '教育局'].forEach(function (lb) { var g = feeds[lb]; (g ? g.items || [] : []).forEach(function (it) { eduItems.push({ lb: lb, it: it }); }); });
      eduItems.sort(function (a, b) { return String(b.it.date || '').localeCompare(String(a.it.date || '')); });
      html += '<div class="ci-card"><h3>教育</h3>' +
        eduItems.map(function (x) { var it = x.it;
          return '<div>【' + x.lb + '】<a href="' + esc(it.url) + '" target="_blank" rel="noopener">' + esc(it.title) + '</a>' +
            (it.date ? ' <span class="ci-note">' + esc(it.date) + '</span>' : '') + '</div>'; }).join('') +
        '<div class="ci-links">' +
        (links.education ? '<a href="' + esc(links.education) + '" target="_blank" rel="noopener">宝安教育</a>' : '') +
        (!feeds['教育局'] && links.education_bureau ? '<a href="' + esc(links.education_bureau) + '" target="_blank" rel="noopener">深圳教育局</a>' : '') +
        (!feeds['广东教育厅'] && links.gd_education ? '<a href="' + esc(links.gd_education) + '" target="_blank" rel="noopener">广东教育厅</a>' : '') +
        '</div></div>';
      // 出行
      var travelItems = [];
      ['巴士集团', '机场'].forEach(function (lb) { var g = feeds[lb]; (g ? g.items || [] : []).forEach(function (it) { travelItems.push({ lb: lb, it: it }); }); });
      travelItems.sort(function (a, b) { return String(b.it.date || '').localeCompare(String(a.it.date || '')); });
      html += '<div class="ci-card"><h3>出行</h3>' +
        travelItems.map(function (x) { var it = x.it;
          return '<div>【' + x.lb + '】<a href="' + esc(it.url) + '" target="_blank" rel="noopener">' + esc(it.title) + '</a>' +
            (it.date ? ' <span class="ci-note">' + esc(it.date) + '</span>' : '') + '</div>'; }).join('') +
        '<div class="ci-links">' +
        (links.traffic ? '<a href="' + esc(links.traffic) + '" target="_blank" rel="noopener">深圳交警</a>' : '') +
        (links.metro ? '<a href="' + esc(links.metro) + '" target="_blank" rel="noopener">深圳地铁</a>' : '') +
        (links.bus_group ? '<a href="' + esc(links.bus_group) + '" target="_blank" rel="noopener">深圳巴士集团</a>' : '') +
        (links.east_bus ? '<a href="' + esc(links.east_bus) + '" target="_blank" rel="noopener">东部公交</a>' : '') +
        (links.west_bus ? '<a href="' + esc(links.west_bus) + '" target="_blank" rel="noopener">西部公汽</a>' : '') +
        (links.airport ? '<a href="' + esc(links.airport) + '" target="_blank" rel="noopener">深圳机场</a>' : '') +
        (links.railway ? '<a href="' + esc(links.railway) + '" target="_blank" rel="noopener">铁路12306</a>' : '') +
        '</div></div>';
      body.innerHTML = html;
    }).catch(function () { fillMarquee(null); });
  }
  function renderPage(container) {
    if (!container || container.dataset.ciDone) return;
    if (window.location.pathname.replace(/\/$/, '') !== '/info') return;
    container.dataset.ciDone = '1';
    ensureCss();
    container.innerHTML = '<div class="ci-wrap">' +
      '<div class="ci-card"><div class="ci-big" data-ci-clock>' + esc(dateText()) + '</div></div>' +
      '<div id="ci-page-body"><div class="ci-card">加载中…</div></div></div>';
    if (clockTimer) clearInterval(clockTimer);
    clockTimer = setInterval(function () {
      document.querySelectorAll('[data-ci-clock]').forEach(function (el) { el.textContent = dateText(); });
    }, 1000);
    loadData().then(function (j) {
      var body = document.getElementById('ci-page-body');
      if (!body) return;
      var html = ''; var links0 = j.links || {};
      var w = j.weather;
      if (w) {
        var c = w.current || {};
        html += '<div class="ci-card">' +
          '<h3>' + esc(wmo(c.code)) + ' ' + esc(num(c.temp, '℃')) + '</h3>' +
          '<div>体感 ' + esc(num(c.feels, '℃')) + ' · 湿度 ' + esc(c.humidity != null ? Math.round(c.humidity) + '%' : '') +
          ' · ' + esc(windDir(c.wind_dir)) + esc(windLevel(c.wind)) +
          (c.precip > 0 ? ' · 降雨 ' + esc(num(c.precip, 'mm')) : '') + '</div>';
        var labels = ['今天', '明天'];
        (w.daily || []).forEach(function (d, i) {
          html += '<div>' + labels[i] + ' ' + esc(wmo(d.code)) + ' ' + esc(num(d.min, '')) + '~' + esc(num(d.max, '℃')) +
            (d.rain_prob != null ? ' · 降雨概率 ' + Math.round(d.rain_prob) + '%' : '') +
            (d.rain_sum > 0 ? ' · 雨量 ' + esc(num(d.rain_sum, 'mm')) : '') +
            (d.wind_max != null ? ' · 最大风 ' + esc(windLevel(d.wind_max)) : '') + '</div>';
        });
        if (clothingAdvice(j)) html += '<div>' + esc(clothingAdvice(j)) + '</div>';
        if (j.air && j.air.pm25 != null) {
          html += '<div>PM2.5 ' + Math.round(j.air.pm25) + ' μg/m³ ' + esc(pmLevel(j.air.pm25)) +
            (j.air.pm10 != null ? ' · PM10 ' + Math.round(j.air.pm10) + ' μg/m³' : '') +
            (j.air.us_aqi != null ? ' · AQI ' + Math.round(j.air.us_aqi) : '') + '</div>';
        }
        html += '<div class="ci-note">数据来源：' + esc(w.source || '') + (w.updated ? ' · 更新：' + esc(String(w.updated).replace('T', ' ')) : '') + '</div>' +
          (links0.weather ? '<div class="ci-links"><a href="' + esc(links0.weather) + '" target="_blank" rel="noopener">气象预警</a></div>' : '') + '</div>';
      }
      var warnings = j.warnings || [];
      if (warnings.length) {
        html += '<div class="ci-card"><h3>预警</h3>' + warnings.map(function (w) {
          var t = '【' + esc(w.kind) + '】' + esc(w.text);
          return '<div>' + (w.url ? '<a href="' + esc(w.url) + '" target="_blank" rel="noopener">' + t + '</a>' : t) +
            '<div class="ci-note">' + esc(w.source || '') + (w.time ? ' · ' + esc(w.time) : '') + '</div></div>';
        }).join('') + '</div>';
      }
      if (j.rates && (j.rates.lpr || j.rates.gjj)) {
        html += '<div class="ci-card"><h3>房贷利率</h3>';
        if (j.rates.lpr) html += '<div>商业贷款 LPR：1年期 ' + esc(j.rates.lpr.y1) + '% · 5年期以上 ' + esc(j.rates.lpr.y5) + '%（加点以银行为准）</div>' +
          '<div class="ci-note">数据来源：' + esc(j.rates.lpr.source || '') + (j.rates.lpr.date ? ' · ' + esc(j.rates.lpr.date) : '') + '</div>';
        if (j.rates.gjj) html += '<div>公积金贷款：首套 5年以下 ' + esc(j.rates.gjj.first_le5) + '% · 5年以上 ' + esc(j.rates.gjj.first_gt5) +
          '%；二套 5年以下 ' + esc(j.rates.gjj.second_le5) + '% · 5年以上 ' + esc(j.rates.gjj.second_gt5) + '%</div>' +
          '<div class="ci-note">数据来源：' + esc(j.rates.gjj.source || '') + '</div>';
        html += '<div class="ci-links"><a href="/mortgage">房贷计算器</a></div></div>';
      }
      var eduFeed = null;
      (j.feeds || []).forEach(function (g) {
        if (g.label === '教育局') { eduFeed = g; return; }
        html += '<div class="ci-card"><h3>' + esc(g.source) + '</h3>' + (g.items || []).map(function (it) {
          return '<div><a href="' + esc(it.url) + '" target="_blank" rel="noopener">' + esc(it.title) + '</a>' +
            (it.date ? ' <span class="ci-note">' + esc(it.date) + '</span>' : '') + '</div>';
        }).join('') + '</div>';
      });
      var notices = j.notices || [];
      html += '<div class="ci-card"><h3>停水 / 停电 / 燃气 / 预警</h3>';
      if (notices.length) {
        html += notices.map(function (n) {
          var t = '【' + esc(n.type) + '】' + esc(n.title) + (n.expire ? '（至 ' + esc(n.expire) + '）' : '');
          return '<div>' + (n.url ? '<a href="' + esc(n.url) + '" target="_blank" rel="noopener">' + t + '</a>' : t) + '</div>';
        }).join('');
      } else {
        html += '<div>暂无</div>';
      }
      var links = j.links || {};
      html += '<div class="ci-links">' +
        (links.water ? '<a href="' + esc(links.water) + '" target="_blank" rel="noopener">停水查询</a>' : '') +
        (links.power ? '<a href="' + esc(links.power) + '" target="_blank" rel="noopener">停电查询</a>' : '') +
        (links.gas ? '<a href="' + esc(links.gas) + '" target="_blank" rel="noopener">停气查询</a>' : '') +
        '</div></div>';
      html += '<div class="ci-card"><h3>出行</h3>' +
        '<div class="ci-links">' +
        (links.traffic ? '<a href="' + esc(links.traffic) + '" target="_blank" rel="noopener">深圳交警</a>' : '') +
        (links.metro ? '<a href="' + esc(links.metro) + '" target="_blank" rel="noopener">深圳地铁</a>' : '') +
        (links.bus_group ? '<a href="' + esc(links.bus_group) + '" target="_blank" rel="noopener">深圳巴士集团</a>' : '') +
        (links.east_bus ? '<a href="' + esc(links.east_bus) + '" target="_blank" rel="noopener">东部公交</a>' : '') +
        (links.west_bus ? '<a href="' + esc(links.west_bus) + '" target="_blank" rel="noopener">西部公汽</a>' : '') +
        (links.airport ? '<a href="' + esc(links.airport) + '" target="_blank" rel="noopener">深圳机场</a>' : '') +
        (links.railway ? '<a href="' + esc(links.railway) + '" target="_blank" rel="noopener">铁路12306</a>' : '') +
        '</div></div>';
      html += '<div class="ci-card"><h3>教育</h3>' +
        (eduFeed ? (eduFeed.items || []).map(function (it) {
          return '<div><a href="' + esc(it.url) + '" target="_blank" rel="noopener">' + esc(it.title) + '</a>' +
            (it.date ? ' <span class="ci-note">' + esc(it.date) + '</span>' : '') + '</div>';
        }).join('') : '') +
        '<div class="ci-links">' +
        (links.education ? '<a href="' + esc(links.education) + '" target="_blank" rel="noopener">宝安教育</a>' : '') +
        (!eduFeed && links.education_bureau ? '<a href="' + esc(links.education_bureau) + '" target="_blank" rel="noopener">深圳教育局</a>' : '') +
        '</div></div>';
      body.innerHTML = html;
    }).catch(function () {
      var body = document.getElementById('ci-page-body');
      if (body) body.innerHTML = '<div class="ci-card">加载失败</div>';
    }); };
    if (window.location.pathname === '/info') startLoad();
    else if (window.requestIdleCallback) requestIdleCallback(startLoad, { timeout: 2500 });
    else setTimeout(startLoad, 1200);
  }
  try {
    var reg = window.flarum && window.flarum.reg;
    var appMod = reg && reg.get('core', 'forum/app');
    var compMod = reg && reg.get('core', 'common/Component');
    var flarumApp = appMod && (appMod.default || appMod);
    var BaseComponent = compMod && (compMod.default || compMod);
    if (flarumApp && flarumApp.initializers && BaseComponent) {
      flarumApp.initializers.add('leungking-community-info', function () {
        class InfoPage extends BaseComponent {
          view() { return window.m('div', { oncreate: function (vnode) { renderPage(vnode.dom); } }); }
        }
        flarumApp.routes['hooey.info'] = { path: '/info', component: InfoPage };
      });
    }
  } catch (e) { /* never break boot */ }
  function init() {
    injectBar();
    new MutationObserver(function () { injectBar(); }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
module.exports = {};
