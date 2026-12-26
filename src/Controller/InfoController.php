<?php
namespace Hooey\CommunityInfo\Controller;
use Flarum\Settings\SettingsRepositoryInterface;
use Laminas\Diactoros\Response\JsonResponse;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Psr\Http\Server\RequestHandlerInterface;
/**
 * Weather (Open-Meteo, no key, attributed) + admin-entered utility
 * notices. Weather is file-cached; stale cache is served if the
 * upstream fails. Notices past their expiry are dropped.
 */
class InfoController implements RequestHandlerInterface
{
    public function __construct(private SettingsRepositoryInterface $settings) {}
    private function get(string $key, string $default = ''): string
    {
        $v = $this->settings->get('leungking-community-info.'.$key, $default);
        return $v === null ? $default : (string) $v;
    }
    private function on(string $key): bool { return $this->get($key, '1') !== '0'; }
    private function cacheDir(): string
    {
        $dir = dirname(__DIR__, 5).'/storage/community-info';
        if (!is_dir($dir)) @mkdir($dir, 0775, true);
        if (!is_dir($dir) || !is_writable($dir)) $dir = sys_get_temp_dir().'/community-info';
        if (!is_dir($dir)) @mkdir($dir, 0775, true);
        return $dir;
    }
    public function handle(ServerRequestInterface $request): ResponseInterface
    {
        $out = [
            'place' => $this->get('place_name'),
            'weather' => $this->on('weather_enabled') ? $this->weather() : null,
            'notices' => $this->on('notices_enabled') ? $this->notices() : [],
            'warnings' => $this->on('warnings_enabled') ? $this->warnings() : [],
            'air' => $this->on('air_enabled') ? $this->air() : null,
            'rates' => $this->on('rates_enabled') ? $this->rates() : null,
            'feeds' => $this->on('feeds_enabled') ? $this->feeds() : [],
            'links' => [
                'water' => $this->get('water_url'),
                'power' => $this->get('power_url'),
                'gas' => $this->get('gas_url'),
                'weather' => $this->get('weather_url'),
                'health' => $this->get('health_url'),
                'housing' => $this->get('housing_url'),
                'gjj' => $this->get('gjj_url'),
                'education' => $this->get('education_url'),
                'education_bureau' => $this->get('education_bureau_url'),
                'gd_education' => $this->get('gd_education_url'),
                'traffic' => $this->get('traffic_url'),
                'metro' => $this->get('metro_url'),
                'bus_group' => $this->get('bus_group_url'),
                'east_bus' => $this->get('east_bus_url'),
                'west_bus' => $this->get('west_bus_url'),
                'airport' => $this->get('airport_url'),
                'railway' => $this->get('railway_url'),
            ],
        ];
        return new JsonResponse($out);
    }
    private function notices(): array
    {
        $raw = trim($this->get('notices'));
        if ($raw === '') return [];
        $now = time();
        $list = [];
        foreach (preg_split('/\r?\n/', $raw) as $line) {
            $line = trim($line);
            if ($line === '' || str_starts_with($line, '#')) continue;
            // type|title|expire(YYYY-MM-DD HH:MM, optional)|url(optional)
            $p = array_map('trim', explode('|', $line));
            $type = $p[0] ?? '';
            $title = $p[1] ?? '';
            if ($title === '') { $title = $type; $type = '通知'; }
            $expire = $p[2] ?? '';
            $url = $p[3] ?? '';
            if ($expire !== '') {
                $ts = strtotime($expire.' +08:00');
                if ($ts !== false && $ts < $now) continue;
            }
            if ($url !== '' && !preg_match('#^https?://#', $url)) $url = '';
            $list[] = ['type' => $type, 'title' => $title, 'expire' => $expire, 'url' => $url];
        }
        return $list;
    }
    private function httpBody(string $url, ?string $referer = null): ?string
    {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 8, CURLOPT_CONNECTTIMEOUT => 4,
            CURLOPT_USERAGENT => 'Mozilla/5.0 community-info/1.1',
            CURLOPT_HTTPHEADER => $referer ? ['Referer: '.$referer] : [],
        ]);
        $body = curl_exec($ch);
        $code = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        curl_close($ch);
        return ($body === false || $code !== 200) ? null : (string) $body;
    }
    private function distanceKm(float $lat1, float $lng1, float $lat2, float $lng2): int
    {
        $r = 6371; $dLat = deg2rad($lat2 - $lat1); $dLng = deg2rad($lng2 - $lng1);
        $a = sin($dLat / 2) ** 2 + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLng / 2) ** 2;
        return (int) round(2 * $r * asin(sqrt($a)));
    }
    /** Typhoon (CMA), Shenzhen weather alarms (CMA), earthquakes (USGS). Empty when none. */
    private function warnings(): array
    {
        $file = $this->cacheDir().'/warnings.json';
        if (is_file($file) && time() - filemtime($file) < 600) {
            $j = json_decode((string) @file_get_contents($file), true);
            if (is_array($j)) return $j;
        }
        $lat = (float) $this->get('lat', '22.784044');
        $lng = (float) $this->get('lng', '113.819958');
        $out = [];
        // Shenzhen weather alarms (rainstorm, lightning, typhoon, heat, cold...)
        $body = $this->httpBody('https://www.nmc.cn/rest/findAlarm?pageNo=1&pageSize=200', 'https://www.nmc.cn/');
        if ($body) {
            $j = json_decode($body, true);
            foreach (($j['data']['page']['list'] ?? []) as $a) {
                $title = (string) ($a['title'] ?? '');
                if (!str_contains($title, '深圳')) continue;
                $out[] = ['kind' => '气象预警', 'text' => $title, 'time' => (string) ($a['issuetime'] ?? ''),
                    'source' => '中央气象台', 'url' => 'https://www.nmc.cn'.($a['url'] ?? '')];
                if (count($out) >= 5) break;
            }
        }
        // Active typhoons with distance to the place
        $body = $this->httpBody('https://typhoon.nmc.cn/weatherservice/typhoon/jsons/list_default', 'https://typhoon.nmc.cn/web.html');
        if ($body && preg_match('/\((\{.*\})\)\s*$/s', $body, $m)) {
            $j = json_decode($m[1], true);
            foreach (($j['typhoonList'] ?? []) as $t) {
                if (($t[7] ?? '') === 'stop') continue;
                $id = $t[0]; $name = $t[2] ?? $t[1] ?? '';
                $vb = $this->httpBody('https://typhoon.nmc.cn/weatherservice/typhoon/jsons/view_'.$id, 'https://typhoon.nmc.cn/web.html');
                if (!$vb || !preg_match('/\((\{.*\})\)\s*$/s', $vb, $vm)) continue;
                $vj = json_decode($vm[1], true);
                $points = $vj['typhoon'][8] ?? [];
                if (!$points) continue;
                $p = end($points);
                // point: [id, time, ts, level, lng, lat, pressure, wind m/s, dir, speed]
                $levels = ['TD' => '热带低压', 'TS' => '热带风暴', 'STS' => '强热带风暴', 'TY' => '台风', 'STY' => '强台风', 'SuperTY' => '超强台风'];
                $dist = $this->distanceKm($lat, $lng, (float) $p[5], (float) $p[4]);
                $time = (string) $p[1];
                $timeFmt = strlen($time) === 12 ? substr($time, 0, 4).'-'.substr($time, 4, 2).'-'.substr($time, 6, 2).' '.substr($time, 8, 2).':'.substr($time, 10, 2) : $time;
                $out[] = ['kind' => '台风', 'text' => '台风「'.$name.'」'.($levels[$p[3]] ?? $p[3]).' 中心距此约'.$dist.'公里 最大风速'.$p[7].'米/秒',
                    'time' => $timeFmt, 'source' => '中央气象台台风网', 'url' => 'https://typhoon.nmc.cn/'];
            }
        }
        // Earthquakes near the place, last 7 days, M>=3 (USGS; CENC unreachable from here)
        $start = gmdate('Y-m-d', time() - 7 * 86400);
        $url = 'https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&latitude='.$lat.'&longitude='.$lng
            .'&maxradiuskm=500&minmagnitude=3&starttime='.$start.'&orderby=time&limit=5';
        $body = $this->httpBody($url);
        if ($body) {
            $j = json_decode($body, true);
            foreach (($j['features'] ?? []) as $f) {
                $pr = $f['properties'] ?? []; $co = $f['geometry']['coordinates'] ?? [];
                if (count($co) < 2) continue;
                $dist = $this->distanceKm($lat, $lng, (float) $co[1], (float) $co[0]);
                $tz = new \DateTimeZone('Asia/Shanghai');
                $dt = (new \DateTimeImmutable('@'.intdiv((int) $pr['time'], 1000)))->setTimezone($tz);
                $out[] = ['kind' => '地震', 'text' => '地震 M'.$pr['mag'].' '.($pr['place'] ?? '').' 距此约'.$dist.'公里',
                    'time' => $dt->format('Y-m-d H:i'), 'source' => 'USGS', 'url' => (string) ($pr['url'] ?? '')];
            }
        }
        @file_put_contents($file, json_encode($out, JSON_UNESCAPED_UNICODE), LOCK_EX);
        return $out;
    }

    private function cachedJson(string $name, int $ttl, callable $fetch): mixed
    {
        $file = $this->cacheDir().'/'.$name.'.json';
        $cached = null;
        if (is_file($file)) {
            $j = json_decode((string) @file_get_contents($file), true);
            if (is_array($j)) $cached = $j;
            if ($cached !== null && time() - filemtime($file) < $ttl) return $cached;
        }
        $data = $fetch();
        if ($data === null) return $cached;
        @file_put_contents($file, json_encode($data, JSON_UNESCAPED_UNICODE), LOCK_EX);
        return $data;
    }
    /** Air quality (Open-Meteo, attributed). */
    private function air(): ?array
    {
        $lat = $this->get('lat', '22.784044'); $lng = $this->get('lng', '113.819958');
        return $this->cachedJson('air-'.sha1($lat.','.$lng), 1800, function () use ($lat, $lng) {
            $url = 'https://air-quality-api.open-meteo.com/v1/air-quality?latitude='.urlencode($lat)
                .'&longitude='.urlencode($lng).'&current=pm2_5,pm10,us_aqi&timezone=Asia%2FShanghai';
            $body = $this->httpBody($url);
            if (!$body) return null;
            $j = json_decode($body, true);
            if (empty($j['current'])) return null;
            return ['source' => 'Open-Meteo', 'updated' => str_replace('T', ' ', (string) ($j['current']['time'] ?? '')),
                'pm25' => $j['current']['pm2_5'] ?? null, 'pm10' => $j['current']['pm10'] ?? null,
                'us_aqi' => $j['current']['us_aqi'] ?? null];
        });
    }
    /** LPR (ChinaMoney/NIFC) + housing-fund loan rates (Shenzhen housing bureau page). */
    private function rates(): ?array
    {
        return $this->cachedJson('rates2', 43200, function () {
            $out = ['lpr' => null, 'gjj' => null];
            $end = gmdate('Y-m-d', time() + 8 * 3600);
            $start = gmdate('Y-m-d', time() + 8 * 3600 - 70 * 86400);
            $body = $this->httpBody('https://www.chinamoney.com.cn/ags/ms/cm-u-bk-currency/LprHis?lang=CN&strStartDate='.$start.'&strEndDate='.$end,
                'https://www.chinamoney.com.cn/');
            if ($body) {
                $j = json_decode($body, true);
                $recs = $j['records'] ?? [];
                if ($recs) {
                    $r = $recs[0];
                    $out['lpr'] = ['y1' => $r['1Y'] ?? null, 'y5' => $r['5Y'] ?? null,
                        'date' => $r['showDateCN'] ?? ($r['date'] ?? ''), 'source' => '全国银行间同业拆借中心'];
                }
            }
            $body = $this->httpBody('https://zjj.sz.gov.cn/ztfw/zfgjj/', 'https://zjj.sz.gov.cn/');
            if ($body && preg_match('/首套房.*?([0-9.]+)%.*?([0-9.]+)%.*?二套房.*?([0-9.]+)%.*?([0-9.]+)%/su', $body, $m)) {
                $out['gjj'] = ['first_le5' => $m[1], 'first_gt5' => $m[2], 'second_le5' => $m[3], 'second_gt5' => $m[4],
                    'source' => '深圳市住房和建设局住房公积金专题'];
            }
            return ($out['lpr'] || $out['gjj']) ? $out : null;
        });
    }
    /** Official notice lists. Only sources reachable from this server; filtered to resident-relevant items. */
    private function feeds(): array
    {
        // Housing bureau: only place-related (place_name setting) + generic
        // resident keywords (admin-configurable), never the whole site.
        $kw = array_filter(array_map('trim', preg_split('/[,，]/u', $this->get('housing_keywords'))));
        $place = trim($this->get('place_name'));
        if ($place !== '') array_unshift($kw, $place);
        $kw = array_merge($kw, ['住房公积金','物业','维修资金','保障性住房','人才住房','房地产','房屋租赁','装修','房贷']);
        $housingKeep = '/'.implode('|', array_map(fn ($k) => preg_quote($k, '/'), $kw)).'/u';
        $noticeDays = max(1, min(365, (int) $this->get('marquee_notice_days', '30')));
        $result = $this->cachedJson('feeds14-'.$noticeDays.'-'.sha1($housingKeep), 21600, function () use ($housingKeep, $place, $noticeDays) {
            $defs = [
                ['source' => '深圳市卫生健康委员会', 'label' => '卫健委', 'url' => 'http://wjw.sz.gov.cn/xxgk/tzgg/',
                    'keep' => '/健康|流感|疫苗|水质|蚊|登革热|积分|护理|游泳|餐饮具|抽检/u', 'drop' => '/考试|送达/u', 'max' => 5],
                ['source' => '深圳市住房和建设局', 'label' => '住建局', 'urls' => ['https://zjj.sz.gov.cn/xxgk/tzgg/', 'https://zjj.sz.gov.cn/xxgk/zcfgs/zcfg/index.html'],
                    'keep' => $housingKeep, 'drop' => '/送达|征集|采购|配售|选房|摇号|批次|认购|建筑市场|建筑废弃物|建设工程|工程建设|施工|废止/u', 'max' => 5, 'always' => true],
                ['source' => '深圳市住房公积金管理中心', 'label' => '公积金', 'url' => 'https://zjj.sz.gov.cn/ztfw/zfgjj/tzgg/',
                    'keep' => '/缴存|提取|贷款|利率|结息|利息|房地产|管理办法|管理规定|服务窗口/u', 'drop' => '/放假|征集|采购|送达|招聘|招标/u', 'max' => 4, 'max_age' => 365, 'always' => true],
                ['source' => '深圳市医疗保障局', 'label' => '医保局', 'url' => 'http://hsa.sz.gov.cn/xwzx/tzgg/',
                    'keep' => '/医保|社保|参保|缴费|生育/u', 'drop' => '/送达|调查|普法|倡议|提醒函/u', 'max' => 4],
                ['source' => '深圳市人力资源和社会保障局', 'label' => '人社局', 'url' => 'http://hrss.sz.gov.cn/tzgg/',
                    'keep' => '/社保|缴费|基数|养老|失业|工伤保险/u', 'drop' => '/送达|追回|保证金/u', 'max' => 4],
                ['source' => '广东省教育厅', 'label' => '广东教育厅', 'url' => 'https://edu.gd.gov.cn/zwgknew/gsgg/index.html',
                    'keep' => '/幼儿|幼儿园|小学|初中|高中|高等教育|大学|高校|入学|招生|学位|义务教育|学区|随迁子女|中考|高考|中招|高招|录取|转学|插班|学前/u', 'drop' => '/采购|招标|送达|终止办学|年检|公示名单/u', 'max' => 4, 'max_age' => 365],
                ['source' => '深圳市教育局', 'label' => '教育局', 'url' => 'http://szeb.sz.gov.cn/home/xxgk/flzy/wjtz/',
                    'keep' => '/幼儿|幼儿园|小学|初中|高中|高等教育|大学|高校|入学|招生|学位|义务教育|学区|随迁子女|中考|高考|中招|高招|录取|转学|插班|学前/u', 'drop' => '/采购|招标|送达|终止办学|年检/u', 'max' => 4, 'max_age' => 365],
                ['source' => '深圳巴士集团', 'label' => '巴士集团', 'url' => 'https://www.szbus.com.cn/', 'base' => 'https://www.szbus.com.cn',
                    'pattern' => '/href="(\/Busdynamicsdetails\/[^"]+\.html)"[^>]*>(.*?)<\/a>/su',
                    'keep' => '/线路|调整|开通|运营|专线|停运|恢复|首末班|站点|机场快线/u', 'drop' => '/采购|询价|公示|接访|党委|会议|调研|成交/u', 'max' => 4],
                ['source' => '深圳宝安国际机场', 'label' => '机场', 'url' => 'https://www.szairport.com/szairport/zytz/dlm_list.shtml', 'base' => 'https://www.szairport.com',
                    'pattern' => '/href="(\/szairport\/zytz\/[^"]+\.shtml)"[^>]*title="([^"]{6,120})"/u',
                    'keep' => '/航班|航站楼|登机|安检|充电宝|公告|旅客/u', 'drop' => '/清欠|采购|招标/u', 'max' => 4],
            ];
            $groups = [];
            foreach ($defs as $d) {
              $items = []; $seen = [];
              foreach (($d['urls'] ?? [$d['url']]) as $listUrl) {
                $d['url'] = $listUrl;
                $body = $this->httpBody($d['url'], $d['url']);
                if (!$body) continue;
                if (!empty($d['pattern'])) {
                    preg_match_all($d['pattern'], $body, $pm2, PREG_SET_ORDER | PREG_OFFSET_CAPTURE);
                    $mm = [];
                    foreach ($pm2 as $x) $mm[] = [$x[0], [($d['base'] ?? '').$x[1][0], $x[1][1]], ['', 0], [$x[2][0], $x[2][1]]];
                } else {
                    preg_match_all('/href="(https?:\/\/[^"]*post_[0-9]+\.html)"(?:[^>]*title="([^"]{6,120})")?[^>]*>(.*?)<\/a>/su', $body, $mm, PREG_SET_ORDER | PREG_OFFSET_CAPTURE);
                }
                preg_match_all('/(20[0-9]{2}-[0-9]{2}-[0-9]{2})/', $body, $dm);
                $dates = $dm[1] ?? [];
                foreach ($mm as $i => $m) {
                    $title = html_entity_decode(trim(strip_tags(($m[2][0] ?? '') !== '' ? $m[2][0] : ($m[3][0] ?? ''))), ENT_QUOTES, 'UTF-8'); $title = preg_replace('/\s+/u', ' ', $title);
                    if (mb_strlen($title) < 6) continue;
                    if (isset($seen[$title])) continue;
                    $seen[$title] = true;
                    $placeHit = $place !== '' && str_contains($title, $place);
                    if (!$placeHit && (!preg_match($d['keep'], $title) || preg_match($d['drop'], $title))) continue;
                    $date = '';
                    // Date usually sits right after the link; search there
                    // first so long titles don't push it out of the window.
                    if (empty($d['pattern'])) {
                        $after = substr($body, $m[0][1] + strlen($m[0][0]), 300);
                        if (preg_match('/(20[0-9]{2}-[0-9]{2}-[0-9]{2})/', $after, $nd)) $date = $nd[1];
                    }
                    if ($date === '' && preg_match('/(20[0-9]{2}-[0-9]{2}-[0-9]{2})/', substr($body, $m[0][1], 400), $nd)) $date = $nd[1];
                    if ($date === '') $date = $dates[$i] ?? '';
                    if ($date === '') {
                        $pb = $this->httpBody($m[1][0], $d['url']);
                        if ($pb && preg_match('/(20[0-9]{2})[-\/]([0-9]{1,2})[-\/]([0-9]{1,2})/', $pb, $pm)) {
                            $date = $pm[1].'-'.str_pad($pm[2], 2, '0', STR_PAD_LEFT).'-'.str_pad($pm[3], 2, '0', STR_PAD_LEFT);
                        }
                    }
                    if ($date === '' && preg_match('#/(20[0-9]{2})([0-9]{2})/#', $m[1][0], $ym)) $date = $ym[1].'-'.$ym[2].'-01';
                    if (!empty($d['max_age']) && ($date === '' || strtotime($date) < time() - $d['max_age'] * 86400)) continue;
                    $recent = $date !== '' && strtotime($date) > time() - $noticeDays * 86400;
                    $items[] = ['title' => $title, 'url' => $m[1][0], 'date' => $date, 'recent' => $recent];
                    // Collect extra candidates: source lists are not always
                    // chronological, so sort by date before trimming to max.
                    if (count($items) >= $d['max'] * 5) break;
                }
                if (count($items) >= $d['max'] * 5) break;
              }
                // Newest first; undated items last.
                usort($items, fn ($a, $b) => strcmp($b['date'] ?? '', $a['date'] ?? ''));
                $items = array_slice($items, 0, $d['max']);
                if ($items || !empty($d['always'])) $groups[] = ['source' => $d['source'], 'label' => $d['label'], 'items' => $items];
            }
            return $groups ?: null;
        });
        return is_array($result) ? $result : [];
    }
    private function weather(): ?array
    {
        $lat = $this->get('lat', '22.784044');
        $lng = $this->get('lng', '113.819958');
        $ttl = max(5, (int) $this->get('cache_minutes', '30')) * 60;
        $file = $this->cacheDir().'/weather-'.sha1($lat.','.$lng).'.json';
        $cached = null;
        if (is_file($file)) {
            $j = json_decode((string) @file_get_contents($file), true);
            if (is_array($j)) $cached = $j;
            if ($cached && time() - filemtime($file) < $ttl) return $cached;
        }
        $url = 'https://api.open-meteo.com/v1/forecast?latitude='.urlencode($lat)
            .'&longitude='.urlencode($lng)
            .'&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m'
            .'&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max'
            .'&timezone=Asia%2FShanghai&forecast_days=3';
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 8, CURLOPT_CONNECTTIMEOUT => 4,
            CURLOPT_USERAGENT => 'community-info/1.0',
        ]);
        $body = curl_exec($ch);
        $code = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        curl_close($ch);
        if ($body === false || $code !== 200) return $cached;
        $j = json_decode((string) $body, true);
        if (!is_array($j) || empty($j['current'])) return $cached;
        $data = [
            'source' => 'Open-Meteo',
            'updated' => $j['current']['time'] ?? '',
            'current' => [
                'temp' => $j['current']['temperature_2m'] ?? null,
                'feels' => $j['current']['apparent_temperature'] ?? null,
                'humidity' => $j['current']['relative_humidity_2m'] ?? null,
                'precip' => $j['current']['precipitation'] ?? null,
                'code' => $j['current']['weather_code'] ?? null,
                'wind' => $j['current']['wind_speed_10m'] ?? null,
                'wind_dir' => $j['current']['wind_direction_10m'] ?? null,
            ],
            'daily' => [],
        ];
        $d = $j['daily'] ?? [];
        $n = isset($d['time']) ? count($d['time']) : 0;
        for ($i = 0; $i < min(2, $n); $i++) {
            $data['daily'][] = [
                'date' => $d['time'][$i],
                'code' => $d['weather_code'][$i] ?? null,
                'max' => $d['temperature_2m_max'][$i] ?? null,
                'min' => $d['temperature_2m_min'][$i] ?? null,
                'rain_prob' => $d['precipitation_probability_max'][$i] ?? null,
                'rain_sum' => $d['precipitation_sum'][$i] ?? null,
                'wind_max' => $d['wind_speed_10m_max'][$i] ?? null,
            ];
        }
        @file_put_contents($file, json_encode($data, JSON_UNESCAPED_UNICODE), LOCK_EX);
        return $data;
    }
}
