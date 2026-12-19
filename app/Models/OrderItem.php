<?php

namespace App\Models;

use App\Enums\OrderStatus;
use App\Enums\OrderType;
use Brick\Math\BigDecimal;
use Brick\Math\RoundingMode;
use Database\Factories\OrderItemFactory;
use DomainException;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use OwenIt\Auditing\Contracts\Auditable;

/**
 * @mixin IdeHelperOrderItem
 */
#[Fillable(['order_id', 'product_id', 'service_id', 'quantity_milliunits', 'unit_price_cents'])]
class OrderItem extends Model implements Auditable
{
    /** @use HasFactory<OrderItemFactory> */
    use HasFactory, \OwenIt\Auditing\Auditable;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'product_id' => 'integer',
            'service_id' => 'integer',
            'unit_cost_cents' => 'integer',
            'line_cost_cents' => 'integer',
            'quantity_milliunits' => 'integer',
            'unit_price_cents' => 'integer',
            'line_total_cents' => 'integer',
        ];
    }

    protected static function booted(): void
    {
        static::saving(function (self $item): void {
            if (($item->product_id === null) === ($item->service_id === null)) {
                throw new DomainException('An order item must identify exactly one product or service.');
            }

            if ($item->exists && $item->isDirty(['order_id', 'product_id', 'service_id', 'product_sku', 'product_name', 'unit_code', 'unit_cost_cents'])) {
                throw new DomainException('An existing order item retains its order and catalog details.');
            }

            $quantity = $item->getAttribute('quantity_milliunits');
            $unitPrice = $item->getAttribute('unit_price_cents');

            if (! is_int($quantity) || $quantity <= 0 || ! is_int($unitPrice) || $unitPrice < 0) {
                throw new DomainException('An order item must have a positive quantity and a non-negative unit price.');
            }

            if ($item->service_id !== null) {
                if ($quantity % 1000 !== 0 || $item->order->type !== OrderType::Sale) {
                    throw new DomainException('Services may only be sold in whole units.');
                }
                $source = $item->service;
                $code = $source->code;
                $unitCode = 'EA';
            } else {
                $source = $item->product;
                $unit = $source->unitOfMeasure;
                if (! $unit->allowsQuantity($quantity)) {
                    throw new DomainException('The quantity exceeds the precision of the product unit.');
                }
                $code = $source->sku;
                $unitCode = $unit->code;
            }

            if (! $item->exists) {
                $item->product_sku = $code;
                $item->product_name = $source->name;
                $item->unit_code = $unitCode;
                $item->unit_cost_cents = $source->cost_price_cents;
            }

            $item->line_total_cents = $item->extendedCents($unitPrice);
            $item->line_cost_cents = $item->extendedCents($item->unit_cost_cents);
        });
    }

    private function extendedCents(int $cents): int
    {
        return BigDecimal::of($cents)
            ->multipliedBy($this->quantity_milliunits)
            ->dividedBy(1000, 0, RoundingMode::HalfUp)
            ->toInt();
    }

    /** @param Builder<static> $query */
    protected function performUpdate(Builder $query): bool
    {
        if (! $this->isDirty(['quantity_milliunits', 'unit_price_cents'])) {
            return parent::performUpdate($query);
        }

        return $this->getConnection()->transaction(function () use ($query): bool {
            $current = $this->newQuery()->whereKey($this->getKey())->lockForUpdate()->firstOrFail();

            if ($current->order->status === OrderStatus::Completed || $current->stockMovements()->lockForUpdate()->first(['id']) !== null) {
                throw new DomainException('A posted order item retains its quantity and price.');
            }

            return parent::performUpdate($query);
        });
    }

    /** @return BelongsTo<Order, $this> */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    /** @return BelongsTo<Product, $this> */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class)->withTrashed();
    }

    /** @return BelongsTo<Service, $this> */
    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class)->withTrashed();
    }

    /** @return HasMany<StockMovement, $this> */
    public function stockMovements(): HasMany
    {
        return $this->hasMany(StockMovement::class);
    }
}
