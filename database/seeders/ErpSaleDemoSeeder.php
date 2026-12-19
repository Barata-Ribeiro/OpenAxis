<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Actions\Erp\CompleteSale;
use App\Models\DeliveryFeeSetting;
use App\Models\Order;
use App\Models\PaymentMethod;
use App\Models\Product;
use App\Models\Service;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class ErpSaleDemoSeeder extends ErpSeeder
{
    public function run(CompleteSale $complete): void
    {
        if (! app()->environment('local', 'testing')) {
            return;
        }

        DB::transaction(function () use ($complete): void {
            $seller = User::query()->where('email', 'service.desk@example.test')->lockForUpdate()->firstOrFail();
            $product = Product::query()->where('sku', 'DEMO-CLEANER')->where('is_active', true)->first();
            $service = Service::withTrashed()->firstOrCreate(['code' => 'DEMO-CLEANING'], [
                'name' => 'Floor cleaning', 'description' => 'On-site cleaning per room.',
                'sale_price_cents' => 7500, 'cost_price_cents' => 3000, 'is_active' => true,
            ]);
            $methods = PaymentMethod::query()->where('is_active', true)->get()->keyBy('name');
            $delivery = DeliveryFeeSetting::current();

            $examples = [
                ['DEMO-SALE-01', 'Demo card terminal', 2000, 1, 500, $delivery->is_active ? null : 850, 'Deliver supplies and clean the reception area.'],
                ['DEMO-SALE-02', 'Demo bank transfer', 0, 2, 1000, null, 'Cleaning for two rooms.'],
                ['DEMO-SALE-03', 'Pix', 1500, 0, 0, null, 'Counter pickup.'],
            ];

            foreach ($examples as [$reference, $payment, $quantity, $visits, $discount, $fee, $notes]) {
                $method = $methods->get($payment);
                if (! $method || Order::query()->where('external_reference', $reference)->exists()) {
                    continue;
                }

                $items = [];
                if ($quantity > 0) {
                    if (! $product || $product->currentStockMilliunits() < $quantity) {
                        continue;
                    }
                    $items[] = ['type' => 'product', 'id' => $product->id, 'quantity_milliunits' => $quantity];
                }
                if ($visits > 0) {
                    if ($service->trashed() || ! $service->is_active) {
                        continue;
                    }
                    $items[] = ['type' => 'service', 'id' => $service->id, 'quantity_milliunits' => $visits * 1000];
                }

                $withDelivery = $reference === 'DEMO-SALE-01';
                $complete->handle([
                    'reference' => $reference,
                    'notes' => $notes,
                    'items' => $items,
                    'delivery' => $withDelivery,
                    'delivery_address' => $withDelivery ? '120 Example Avenue, Suite 3' : null,
                    'delivery_fee_cents' => $fee,
                    'discount_cents' => $discount,
                    'payment_method_id' => $method->id,
                ], $seller->id);
            }
        }, attempts: 3);
    }
}
