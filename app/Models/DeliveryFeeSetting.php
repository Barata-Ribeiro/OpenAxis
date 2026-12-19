<?php

namespace App\Models;

use App\Enums\FeeType;
use Database\Factories\DeliveryFeeSettingFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use OwenIt\Auditing\Contracts\Auditable;

/**
 * @mixin IdeHelperDeliveryFeeSetting
 */
#[Fillable(['id', 'fee_type', 'fee_rate', 'is_active'])]
class DeliveryFeeSetting extends Model implements Auditable
{
    /** @use HasFactory<DeliveryFeeSettingFactory> */
    use HasFactory, \OwenIt\Auditing\Auditable;

    public $incrementing = false;

    protected $attributes = ['id' => 1, 'fee_type' => FeeType::Fixed->value, 'fee_rate' => 0, 'is_active' => false];

    public static function current(): self
    {
        return self::query()->find(1) ?? new self;
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'fee_type' => FeeType::class,
            'fee_rate' => 'integer',
            'is_active' => 'boolean',
        ];
    }
}
