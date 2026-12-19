<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('delivery_fee_settings', function (Blueprint $table): void {
            $table->unsignedTinyInteger('id')->primary();
            $table->enum('fee_type', ['fixed', 'percentage']);
            $table->unsignedBigInteger('fee_rate');
            $table->boolean('is_active');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('delivery_fee_settings');
    }
};
