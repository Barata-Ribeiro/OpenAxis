<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            $table->string('delivery_address', 500)->nullable();
            $table->unsignedBigInteger('discount_cents')->default(0);
        });

        Schema::table('order_items', function (Blueprint $table): void {
            $table->unsignedBigInteger('product_id')->nullable()->change();
            $table->string('product_name')->change();
            $table->unsignedBigInteger('unit_price_cents')->change();
            $table->foreignId('service_id')->nullable()->constrained()->restrictOnDelete();
            $table->unsignedBigInteger('unit_cost_cents')->default(0);
            $table->unsignedBigInteger('line_cost_cents')->default(0);
        });

        Schema::table('cash_entries', function (Blueprint $table): void {
            $table->foreignId('order_id')->nullable()->unique()->constrained()->restrictOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('cash_entries', function (Blueprint $table): void {
            $table->dropUnique(['order_id']);
            $table->dropConstrainedForeignId('order_id');
        });

        Schema::table('order_items', function (Blueprint $table): void {
            $table->unsignedBigInteger('product_id')->nullable(false)->change();
            $table->string('product_name', 180)->change();
            $table->unsignedInteger('unit_price_cents')->change();
            $table->dropConstrainedForeignId('service_id');
            $table->dropColumn(['unit_cost_cents', 'line_cost_cents']);
        });

        Schema::table('orders', function (Blueprint $table): void {
            $table->dropColumn(['delivery_address', 'discount_cents']);
        });
    }
};
