<?php

namespace App\Models;

use App\Enums\FeeType;
use Database\Factories\PaymentMethodFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Contracts\Auditable;

/**
 * @mixin IdeHelperPaymentMethod
 */
#[Fillable(['name', 'fee_type', 'fee_rate', 'is_active'])]
class PaymentMethod extends Model implements Auditable
{
    /** @use HasFactory<PaymentMethodFactory> */
    use HasFactory, \OwenIt\Auditing\Auditable, SoftDeletes;

    protected $attributes = ['fee_type' => FeeType::Fixed->value, 'fee_rate' => 0, 'is_active' => true];

    protected static function booted(): void
    {
        static::saving(function (self $method): void {
            $method->fee_type->validateRate($method->fee_rate);
        });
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

    /** @return HasMany<CashEntry, $this> */
    public function cashEntries(): HasMany
    {
        return $this->hasMany(CashEntry::class);
    }
}
