<?php

declare(strict_types=1);

namespace App\Actions\Erp;

use App\Enums\CashEntryType;
use App\Enums\FeeType;
use App\Enums\OrderStatus;
use App\Enums\OrderType;
use App\Models\DeliveryFeeSetting;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\PaymentMethod;
use App\Models\Product;
use App\Models\Service;
use Brick\Math\BigDecimal;
use Brick\Math\RoundingMode;
use DomainException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final readonly class CompleteSale
{
    public function __construct(private IssueStock $stock) {}

    /**
     * @param  array{reference: string, notes?: ?string, delivery: bool, delivery_address?: ?string, delivery_fee_cents?: ?int, discount_cents: int, payment_method_id: int, expected_total_cents?: int, items: list<array{type: string, id: int, quantity_milliunits: int}>}  $data
     */
    public function handle(array $data, int $sellerId): Order
    {
        return DB::transaction(function () use ($data, $sellerId): Order {
            $method = PaymentMethod::query()->where('is_active', true)->sharedLock()->find($data['payment_method_id']);
            if (! $method || ($method->fee_type === FeeType::Percentage && $method->fee_rate >= FeeType::MAX_PERCENTAGE_RATE)) {
                throw ValidationException::withMessages(['payment_method_id' => 'Choose an available payment method with a fee below 100%.']);
            }

            $order = Order::query()->create([
                'type' => OrderType::Sale,
                'status' => OrderStatus::Confirmed,
                'created_by_id' => $sellerId,
                'ordered_at' => now(),
                'external_reference' => $data['reference'],
                'notes' => $data['notes'] ?? null,
                'discount_cents' => $data['discount_cents'],
                'delivery_address' => $data['delivery_address'] ?? null,
            ]);

            $this->addItems($order, $data['items']);
            $subtotal = $order->subtotalCents();
            if ($order->discount_cents > $subtotal) {
                throw ValidationException::withMessages(['discount_cents' => 'The discount cannot exceed the subtotal.']);
            }

            if ($data['delivery']) {
                $this->setDeliveryFee($order, $data['delivery_fee_cents'] ?? null);
            }

            $net = $order->amountBeforePaymentFeeCents();
            if ($net <= 0) {
                throw ValidationException::withMessages(['discount_cents' => 'The amount due must be positive.']);
            }

            $total = $this->grossAmount($net, $method);
            if (isset($data['expected_total_cents']) && $total !== $data['expected_total_cents']) {
                throw ValidationException::withMessages(['items' => 'Prices or fees changed. Review the updated sale total before confirming.']);
            }

            $order->update(['status' => OrderStatus::Completed]);
            $order->receipt()->create([
                'type' => CashEntryType::Receipt,
                'created_by_id' => $sellerId,
                'payment_method_id' => $method->id,
                'description' => 'Sale '.$order->reference().' · '.$order->external_reference,
                'amount_cents' => $total,
                'occurred_at' => $order->ordered_at,
            ]);

            return $order;
        }, attempts: 3);
    }

    /** @param  list<array{type: string, id: int, quantity_milliunits: int}>  $items */
    private function addItems(Order $order, array $items): void
    {
        $lines = collect($items);
        $products = Product::query()->with('unitOfMeasure')->where('is_active', true)
            ->whereKey($lines->where('type', 'product')->pluck('id'))->orderBy('id')->lockForUpdate()->get()->keyBy('id');
        $services = Service::query()->where('is_active', true)
            ->whereKey($lines->where('type', 'service')->pluck('id'))->orderBy('id')->sharedLock()->get()->keyBy('id');

        if ($products->count() + $services->count() !== count($items)) {
            throw ValidationException::withMessages(['items' => 'Remove duplicate or unavailable items before completing the sale.']);
        }

        foreach ($items as $line) {
            $type = $line['type'];
            $source = ($type === 'product' ? $products : $services)->get($line['id']);
            $quantity = (int) $line['quantity_milliunits'];
            $item = new OrderItem(['quantity_milliunits' => $quantity, 'unit_price_cents' => $source->sale_price_cents]);
            $item->order()->associate($order);
            $item->{$type}()->associate($source);

            try {
                $item->save();
                if ($source instanceof Product) {
                    $this->stock->handle($source, $quantity, [
                        'order_item_id' => $item->id,
                        'created_by_id' => $order->created_by_id,
                        'responsible_id' => $order->created_by_id,
                        'requester_id' => $order->created_by_id,
                        'occurred_at' => $order->ordered_at,
                        'notes' => $order->external_reference,
                    ]);
                }
            } catch (DomainException $exception) {
                throw ValidationException::withMessages(['items' => $source->name.' — '.$exception->getMessage()]);
            }
        }
    }

    private function setDeliveryFee(Order $order, ?int $override): void
    {
        if ($override !== null) {
            $order->delivery_fee_type = FeeType::Fixed;
            $order->delivery_fee_rate = $override;

            return;
        }

        $setting = DeliveryFeeSetting::current();
        if (! $setting->is_active) {
            throw ValidationException::withMessages(['delivery_fee_cents' => 'Enter the delivery fee.']);
        }

        $order->delivery_fee_type = $setting->fee_type;
        $order->delivery_fee_rate = $setting->fee_rate;
    }

    private function grossAmount(int $net, PaymentMethod $method): int
    {
        if ($method->fee_type === FeeType::Fixed) {
            return $net + $method->fee_rate;
        }

        return BigDecimal::of($net)->multipliedBy(FeeType::MAX_PERCENTAGE_RATE)
            ->dividedBy(FeeType::MAX_PERCENTAGE_RATE - $method->fee_rate, 0, RoundingMode::HalfUp)->toInt();
    }
}
