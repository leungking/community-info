<?php
use Flarum\Extend;
use Hooey\CommunityInfo\Controller\InfoController;
return [
    (new Extend\Frontend('forum'))->js(__DIR__.'/js/forum.js')->route('/info', 'hooey.info'),
    (new Extend\Frontend('admin'))->js(__DIR__.'/js/admin.js')->css(__DIR__.'/less/admin.less'),
    (new Extend\Routes('api'))
        ->get('/hooey/info', 'hooey.info.data', InfoController::class),
    (new Extend\Settings())
        ->default('leungking-community-info.marquee_enabled', '1')
        ->default('leungking-community-info.marquee_sticky', '1')
        ->default('leungking-community-info.weather_enabled', '1')
        ->default('leungking-community-info.notices_enabled', '1')
        ->default('leungking-community-info.warnings_enabled', '1')
        ->default('leungking-community-info.air_enabled', '1')
        ->default('leungking-community-info.rates_enabled', '1')
        ->default('leungking-community-info.feeds_enabled', '1')
        ->default('leungking-community-info.clothing_enabled', '1')
        ->default('leungking-community-info.clothing_thresholds', '0,5,10,15,20,25,28')
        ->default('leungking-community-info.speed', '60')
        ->default('leungking-community-info.marquee_notice_days', '30')
        ->default('leungking-community-info.place_name', '')
        ->default('leungking-community-info.lat', '22.784044')
        ->default('leungking-community-info.lng', '113.819958')
        ->default('leungking-community-info.cache_minutes', '30')
        ->default('leungking-community-info.notices', '')
        ->default('leungking-community-info.water_url', 'https://www.sz-water.com.cn/')
        ->default('leungking-community-info.power_url', 'https://www.95598.cn/')
        ->default('leungking-community-info.gas_url', 'https://www.szgas.com.cn/')
        ->default('leungking-community-info.weather_url', 'https://weather.sz.gov.cn/')
        ->default('leungking-community-info.health_url', 'https://wjw.sz.gov.cn/')
        ->default('leungking-community-info.housing_url', 'https://zjj.sz.gov.cn/')
        ->default('leungking-community-info.gjj_url', 'https://zjj.sz.gov.cn/ztfw/zfgjj/')
        ->default('leungking-community-info.housing_keywords', '公积金,房贷,物业,装修,维修资金,房屋租赁')
        ->default('leungking-community-info.education_url', 'https://www.baoan.gov.cn/jyj/')
        ->default('leungking-community-info.education_bureau_url', 'https://szeb.sz.gov.cn/')
        ->default('leungking-community-info.traffic_url', 'https://ga.sz.gov.cn/')
        ->default('leungking-community-info.metro_url', 'https://www.szmc.net/')
        ->serializeToForum('infoMarqueeEnabled', 'leungking-community-info.marquee_enabled')
        ->serializeToForum('infoMarqueeSticky', 'leungking-community-info.marquee_sticky')
        ->serializeToForum('infoSpeed', 'leungking-community-info.speed')
        ->serializeToForum('infoPlaceName', 'leungking-community-info.place_name')
        ->serializeToForum('infoClothingEnabled', 'leungking-community-info.clothing_enabled')
        ->serializeToForum('infoClothingThresholds', 'leungking-community-info.clothing_thresholds'),
    (new Extend\Locales(__DIR__.'/locale')),
];
