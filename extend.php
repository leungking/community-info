<?php
use Flarum\Extend;
use Hooey\CommunityInfo\Controller\InfoController;
return [
    (new Extend\Frontend('forum'))->js(__DIR__.'/js/forum.js')->route('/info', 'hooey.info'),
    (new Extend\Frontend('admin'))->js(__DIR__.'/js/admin.js'),
    (new Extend\Routes('api'))
        ->get('/hooey/info', 'hooey.info.data', InfoController::class),
    (new Extend\Settings())
        ->default('leungking-community-info.marquee_enabled', '1')
        ->default('leungking-community-info.weather_enabled', '1')
        ->default('leungking-community-info.notices_enabled', '1')
        ->default('leungking-community-info.warnings_enabled', '1')
        ->default('leungking-community-info.speed', '60')
        ->default('leungking-community-info.place_name', '')
        ->default('leungking-community-info.lat', '22.784044')
        ->default('leungking-community-info.lng', '113.819958')
        ->default('leungking-community-info.cache_minutes', '30')
        ->default('leungking-community-info.notices', '')
        ->default('leungking-community-info.water_url', 'https://www.sz-water.com.cn/')
        ->default('leungking-community-info.power_url', 'https://www.95598.cn/')
        ->default('leungking-community-info.gas_url', 'https://www.szgas.com.cn/')
        ->default('leungking-community-info.weather_url', 'https://weather.sz.gov.cn/')
        ->serializeToForum('infoMarqueeEnabled', 'leungking-community-info.marquee_enabled')
        ->serializeToForum('infoSpeed', 'leungking-community-info.speed')
        ->serializeToForum('infoPlaceName', 'leungking-community-info.place_name'),
    (new Extend\Locales(__DIR__.'/locale')),
];
