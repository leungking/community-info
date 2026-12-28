# community-info

Flarum extension: community info ticker + page at `/info`.

- Top marquee on every page, in order: Gregorian date + lunar date +
  Beijing time (live seconds, lunar computed locally), local weather
  (current / today / tomorrow: condition, temperature, humidity, wind,
  rain) for a configurable place/coordinate, then utility notices
  (water / power / gas / weather warnings).
- Weather from Open-Meteo (no key, attributed on the page), server-side
  cached; stale cache is served if the upstream fails.
- Notices are admin-entered (one per line:
  `type|title|expiry|url`), expired ones disappear automatically.
  Official query links for water/power/gas/warnings are configurable.
- Marquee pauses on hover/touch, click opens `/info` with everything.
- Admin: marquee/weather/notices switches, speed, place name,
  coordinates, cache minutes, notice entry, official links.

## 后台配置

后台 → 扩展 → 便民信息：跑马灯/天气/通知开关、速度、地点名称、
经纬度、缓存、通知录入（一行一条）、官方查询链接。
