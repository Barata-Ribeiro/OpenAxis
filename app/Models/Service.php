<?php

namespace App\Models;

use Database\Factories\ServiceFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Contracts\Auditable;

/**
 * @mixin IdeHelperService
 */
#[Fillable(['code', 'name', 'description', 'cost_price_cents', 'sale_price_cents', 'is_active'])]
class Service extends Model implements Auditable
{
    /** @use HasFactory<ServiceFactory> */
    use HasFactory, \OwenIt\Auditing\Auditable, SoftDeletes;

    /** @return HasMany<OrderItem, $this> */
    public function orderItems(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    /** @return HasMany<Appointment, $this> */
    public function appointments(): HasMany
    {
        return $this->hasMany(Appointment::class);
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'cost_price_cents' => 'integer',
            'sale_price_cents' => 'integer',
            'is_active' => 'boolean',
        ];
    }
}
