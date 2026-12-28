<?php

use Illuminate\Database\Capsule\Manager as DB;

/**
 * Education reminder subscriptions were removed entirely: drop the
 * subscriptions table, its admin setting and the record of the
 * (deleted) create-table migration.
 */
return [
    'up' => function () {
        DB::schema()->dropIfExists('hooey_education_subscriptions');
        $db = DB::connection();
        if (DB::schema()->hasTable('settings')) {
            $db->table('settings')
                ->where('key', 'leungking-community-info.education_subscribe_enabled')
                ->delete();
        }
        if (DB::schema()->hasTable('migrations')) {
            $db->table('migrations')
                ->where('extension', 'leungking-community-info')
                ->where('migration', '2026_12_27_000001_create_hooey_education_subscriptions_table')
                ->delete();
        }
    },
    'down' => function () {
        // The feature is removed; nothing to restore.
    },
];
