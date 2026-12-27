<?php
use Flarum\Database\Migration;
use Illuminate\Database\Schema\Blueprint;
return Migration::createTable('hooey_education_subscriptions', function (Blueprint $table) {
    $table->increments('id');
    $table->integer('user_id')->unsigned();
    $table->string('keyword', 100)->default('');
    $table->string('stage', 20)->default('全部');
    $table->timestamps();
    $table->unique(['user_id', 'keyword', 'stage'], 'hooey_edu_sub_unique');
    $table->foreign('user_id')->references('id')->on('users')->onDelete('cascade');
});
