<?php

namespace App\Models;

use App\Enums\FeeType;
use App\Enums\OrderStatus;
use App\Enums\OrderType;
use Database\Factories\OrderFactory;
use DomainException;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use OwenIt\Auditing\Contracts\Auditable;

/**
 * @mixin IdeHelperOrder
 */
#[Fillable(['type', 'status', 'customer_id', 'supplier_id', 'created_by_id', 'ordered_at', 'external_reference', 'delivery_address', 'delivery_fee_type', 'delivery_fee_rate', 'discount_cents', 'notes'])]
class Order extends Model implements Auditable
{
    /** @use HasFactory<OrderFactory> */
    use HasFactory, HasUlids, \OwenIt\Auditing\Auditable;

    protected $attributes = ['status' => OrderStatus::Draft->value, 'delivery_fee_rate' => 0, 'discount_cents' => 0];

    protected static function booted(): void
    {
        static::saving(function (self $order): void {
            $validParty = match ($order->getAttribute('type')) {
                OrderType::Purchase => $order->supplier_id !== null && $order->customer_id === null,
                OrderType::Sale => $order->supplier_id === null,
                default => false,
            };

            if (! $validParty) {
                throw new DomainException('Purchases require a supplier. Sales may identify a customer.');
            }

            if ($order->exists && $order->isDirty(['number', 'type'])) {
                throw new DomainException('The number and type of an existing order cannot change.');
            }

            if ($order->delivery_fee_type === null && $order->delivery_fee_rate !== 0) {
                throw new DomainException('A delivery fee rate requires a delivery fee type.');
            }

            $order->delivery_fee_type?->validateRate($order->delivery_fee_rate);
        });
    }

    /** @return list<string> */
    public function uniqueIds(): array
    {
        return ['number'];
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'type' => OrderType::class,
            'status' => OrderStatus::class,
            'ordered_at' => 'datetime',
            'delivery_fee_type' => FeeType::class,
            'delivery_fee_rate' => 'integer',
            'discount_cents' => 'integer',
        ];
    }

    /** @return BelongsTo<Customer, $this> */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class)->withTrashed();
    }

    /** @return BelongsTo<Supplier, $this> */
    public function supplier(): BelongsTo
    {
        return $this->belongsTo(Supplier::class)->withTrashed();
    }

    /** @return BelongsTo<User, $this> */
    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by_id');
    }

    /** @return HasMany<OrderItem, $this> */
    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    /** @return HasMany<FinancialAccount, $this> */
    public function financialAccounts(): HasMany
    {
        return $this->hasMany(FinancialAccount::class);
    }

    /** @return HasOne<CashEntry, $this> */
    public function receipt(): HasOne
    {
        return $this->hasOne(CashEntry::class);
    }

    public function reference(): string
    {
        return '#'.$this->number;
    }

    public function subtotalCents(): int
    {
        return (int) ($this->relationLoaded('items') ? $this->items : $this->items())->sum('line_total_cents');
    }

    public function deliveryFeeCents(): int
    {
        return $this->feeOn($this->subtotalCents());
    }

    public function amountBeforePaymentFeeCents(): int
    {
        $subtotal = $this->subtotalCents();

        return $subtotal - $this->discount_cents + $this->feeOn($subtotal);
    }

    public function totalCents(): int
    {
        return $this->amountBeforePaymentFeeCents() + ($this->receipt?->fee_cents ?? 0);
    }

    public function costCents(): int
    {
        return (int) ($this->relationLoaded('items') ? $this->items : $this->items())->sum('line_cost_cents') + $this->deliveryFeeCents();
    }

    public function netProfitCents(): int
    {
        return $this->amountBeforePaymentFeeCents() - $this->costCents();
    }

    private function feeOn(int $subtotalCents): int
    {
        return $this->delivery_fee_type?->calculateCents($subtotalCents, $this->delivery_fee_rate) ?? 0;
    }
}
