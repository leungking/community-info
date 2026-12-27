(function () {
  var app = flarum.reg.get('core', 'admin/app');
  app.initializers.add('leungking-community-info-admin', function () {
    var S = function (key, type, label, help) {
      return { setting: 'leungking-community-info.' + key, type: type, label: label, help: help };
    };
    app.registry.for('leungking-community-info')
      // 手工录入（最上面）
      .registerSetting(S('notices', 'textarea', '手工·便民通知录入', '一行一条：类型|标题|到期时间(可选,YYYY-MM-DD HH:MM)|链接(可选)。例：停水|x栋停水抢修|2026-12-28 18:00|'))
      .registerSetting(S('notices_enabled', 'bool', '手工·开启便民通知', '上方人工录入的停水/停电/燃气/预警，过期自动消失。'))
      .registerSetting(S('place_name', 'text', '手工·地点名称', '跑马灯左侧固定显示，如小区名。'))
      .registerSetting(S('lat', 'text', '手工·纬度', 'WGS84，如 22.784044。'))
      .registerSetting(S('lng', 'text', '手工·经度', 'WGS84，如 113.819958。'))
      .registerSetting(S('water_url', 'text', '手工·停水查询链接', '官方链接。'))
      .registerSetting(S('power_url', 'text', '手工·停电查询链接', '官方链接。'))
      .registerSetting(S('gas_url', 'text', '手工·停气查询链接', '官方链接。'))
      .registerSetting(S('weather_url', 'text', '手工·气象预警链接', '官方链接。'))
      .registerSetting(S('health_url', 'text', '手工·卫健委链接', '官方链接。'))
      .registerSetting(S('housing_url', 'text', '手工·住建局链接', '官方链接。'))
      .registerSetting(S('gjj_url', 'text', '手工·住房公积金专题链接', '默认住建局住房公积金专题页。'))
      .registerSetting(S('housing_keywords', 'text', '手工·住建局通知关键词', '逗号分隔，地点名称自动加入；只抓相关通知。'))
      .registerSetting(S('education_url', 'text', '手工·宝安教育链接', '官方链接。'))
      .registerSetting(S('education_bureau_url', 'text', '手工·深圳教育局链接', '官方链接。'))
      .registerSetting(S('gd_education_url', 'text', '手工·广东教育厅链接', '官方链接。'))
      .registerSetting(S('traffic_url', 'text', '手工·深圳交警链接', '官方链接。'))
      .registerSetting(S('metro_url', 'text', '手工·深圳地铁链接', '官方链接。'))
      .registerSetting(S('bus_group_url', 'text', '手工·深圳巴士集团链接', '官方链接。'))
      .registerSetting(S('east_bus_url', 'text', '手工·东部公交链接', '官方链接。'))
      .registerSetting(S('west_bus_url', 'text', '手工·西部公汽链接', '官方链接。'))
      .registerSetting(S('airport_url', 'text', '手工·深圳机场链接', '官方链接。'))
      .registerSetting(S('railway_url', 'text', '手工·铁路12306链接', '官方链接。'))
      .registerSetting(S('speed', 'number', '手工·跑马灯速度（像素/秒）', '默认 60，越大越快。'))
      .registerSetting(S('marquee_notice_days', 'number', '手工·跑马灯官方通知天数', '近多少天内的官方通知进跑马灯，默认 30。'))
      .registerSetting(S('clothing_thresholds', 'text', '手工·穿衣分档阈值（℃）', '7个逗号分隔：羽绒+帽围/羽绒/厚外套/外套/薄外套/长袖/短袖/短袖防晒。默认 0,5,10,15,20,25,28'))
      // 自动获取（下面）
      .registerSetting(S('marquee_enabled', 'bool', '自动·开启顶部跑马灯', '全站顶部滚动：日期农历北京时间、天气、便民通知。点击进便民信息页。'))
      .registerSetting(S('marquee_sticky', 'bool', '自动·跑马灯顶部固定', '滚动时常驻导航下方。'))
      .registerSetting(S('weather_enabled', 'bool', '自动·开启天气', 'Open-Meteo 实时+今天+明天，按上方坐标。'))
      .registerSetting(S('warnings_enabled', 'bool', '自动·开启预警', '台风（距离）、深圳气象预警、周边地震。无则不显示。'))
      .registerSetting(S('air_enabled', 'bool', '自动·开启空气质量', 'PM2.5/PM10/AQI，按坐标。'))
      .registerSetting(S('rates_enabled', 'bool', '自动·开启房贷利率', 'LPR + 公积金贷款利率，自动更新。'))
      .registerSetting(S('feeds_enabled', 'bool', '自动·开启官方通知', '卫健委/住建局（地点相关+通用关键词）/公积金/医保局/人社局/教育局（入学招生）/巴士集团/机场最新通知，按上方天数进跑马灯。'))
      .registerSetting(S('clothing_enabled', 'bool', '自动·开启穿衣建议', '按室外体感温度分档，跑马灯与便民页天气卡显示。'))
      .registerSetting(S('education_subscribe_enabled', 'bool', '自动·开启学位提醒订阅', '教育卡可订阅关键词/学段，匹配教育通知时在便民页高亮提醒，可退订。'))
      .registerSetting(S('cache_minutes', 'number', '自动·天气缓存（分钟）', '默认 30。'));
  });
})();
module.exports = {};
