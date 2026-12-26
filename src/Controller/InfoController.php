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
            'links' => [
                'water' => $this->get('water_url'),
                'power' => $this->get('power_url'),
                'gas' => $this->get('gas_url'),
                'weather' => $this->get('weather_url'),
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
