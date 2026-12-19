<?php

namespace Database\Seeders;

use App\Actions\Erp\IssueStock;
use App\Enums\FeeType;
use App\Enums\RoleEnum;
use App\Models\CashEntry;
use App\Models\Category;
use App\Models\Customer;
use App\Models\ExpenseCategory;
use App\Models\FinancialAccount;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\PaymentMethod;
use App\Models\Product;
use App\Models\ProductBatch;
use App\Models\StockMovement;
use App\Models\StorageLocation;
use App\Models\Supplier;
use App\Models\UnitOfMeasure;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ErpDemoSeeder extends ErpSeeder
{
    public function run(IssueStock $issueStock): void
    {
        if (! app()->environment('local', 'testing')) {
            return;
        }

        DB::transaction(function (): void {
            $sku = 'DEMO-CLEANER';

            if (Product::withTrashed()->where('sku', $sku)->exists()) {
                return;
            }

            $location = StorageLocation::factory()->create(['code' => 'DEMO-A1', 'name' => 'Demo Warehouse A1']);
            $liter = UnitOfMeasure::where('code', 'L')->firstOrFail();
            $category = Category::factory()->create(['name' => 'Cleaning Supplies']);
            $product = Product::factory()->for($liter)->for($location)->create([
                'sku' => $sku,
                'name' => 'Neutral Floor Cleaner',
                'description' => 'Concentrated cleaner sold by the liter.',
                'cost_price_cents' => 800,
                'sale_price_cents' => 1_250,
            ]);
            $product->categories()->attach($category);

            $openingBatch = ProductBatch::factory()->for($product)->create();
            StockMovement::factory()->for($openingBatch)->for($location)->opening(60_000)->create([
                'quantity_milliunits' => 75_000,
                'occurred_at' => now()->subDays(7),
            ]);

            $supplier = Supplier::factory()->create(['name' => 'Demo Supply Company']);
            $purchase = Order::factory()->purchase($supplier)->confirmed()->create([
                'ordered_at' => now()->subDays(3),
                'external_reference' => 'DEMO-INVOICE-01',
            ]);
            $purchaseItem = OrderItem::factory()->for($purchase)->for($product)->create([
                'quantity_milliunits' => 25_000,
                'unit_price_cents' => 800,
            ]);

            $receivedBatch = ProductBatch::factory()->for($product)->create(['expires_on' => today()->addYear()]);
            StockMovement::factory()->for($receivedBatch)->for($location)->for($purchaseItem)->create([
                'quantity_milliunits' => $purchaseItem->quantity_milliunits,
                'cost_cents' => $purchaseItem->line_total_cents,
                'occurred_at' => $purchase->ordered_at,
            ]);

            $supplierCategory = ExpenseCategory::where('name', 'Suppliers')->firstOrFail();
            FinancialAccount::factory()->payable($supplierCategory)->for($purchase)->create([
                'description' => 'Demo supplier invoice',
                'amount_cents' => $purchase->totalCents(),
            ]);

            $customer = Customer::factory()->create(['name' => 'Demo Customer', 'phone' => '+55 11 5555-0100']);
            $sale = Order::factory()->confirmed()->for($customer)->create([
                'delivery_fee_type' => FeeType::Fixed,
                'delivery_fee_rate' => 500,
            ]);

            $saleItem = OrderItem::factory()->for($sale)->for($product)->create([
                'quantity_milliunits' => 5_000,
                'unit_price_cents' => 1_250,
            ]);
            StockMovement::factory()->for($openingBatch)->for($location)->for($saleItem)->create([
                'type' => StockMovement::TYPE_ISSUE,
                'quantity_milliunits' => -$saleItem->quantity_milliunits,
            ]);

            $receivable = FinancialAccount::factory()->for($sale)->create([
                'description' => 'Demo sale on credit',
                'amount_cents' => $sale->totalCents(),
            ]);

            $pix = PaymentMethod::where('name', 'Pix')->firstOrFail();
            CashEntry::factory()->forAccount($receivable)->for($pix)->create([
                'description' => 'Partial payment for demo sale',
                'amount_cents' => 2_000,
            ]);

            $rent = ExpenseCategory::where('name', 'Rent')->firstOrFail();
            CashEntry::factory()->expense($rent)->for($pix)->create([
                'description' => 'Demo warehouse rent expense',
                'amount_cents' => 45_000,
            ]);
        });

        DB::transaction(fn () => $this->seedInventoryExamples($issueStock), attempts: 3);

        $this->call([ErpCashFlowDemoSeeder::class, ErpServiceDemoSeeder::class, ErpSaleDemoSeeder::class]);
    }

    private function seedInventoryExamples(IssueStock $issueStock): void
    {
        $responsible = User::query()->firstOrCreate(['email' => 'warehouse.lead@example.test'], [
            'name' => 'Demo Warehouse Lead', 'password' => Str::random(40), 'email_verified_at' => now(),
        ]);
        $responsible->assignRole(RoleEnum::Inventory);
        $requester = User::query()->firstOrCreate(['email' => 'warehouse.requester@example.test'], [
            'name' => 'Demo Operations Requester', 'password' => Str::random(40), 'email_verified_at' => now(),
        ]);
        $requester->assignRole(RoleEnum::User);

        $catalog = [
            ['DEMO-NITRILE-GLOVES', 'Nitrile Gloves', 'EA', 640, ['Safety Equipment', 'Cleaning Supplies']],
            ['DEMO-THERMAL-LABELS', 'Thermal Labels', 'EA', 350, ['Shipping Materials']],
            ['DEMO-COFFEE-BEANS', 'Roasted Coffee Beans', 'KG', 5400, ['Breakroom Supplies']],
            ['DEMO-PACKING-TAPE', 'Packing Tape', 'EA', 790, ['Shipping Materials', 'Office Supplies']],
            ['DEMO-SOCKET-SET', 'Metric Socket Set', 'EA', 16400, ['Tools']],
            ['DEMO-SANITIZER', 'Hand Sanitizer', 'L', 2150, ['Cleaning Supplies', 'Breakroom Supplies']],
            ['DEMO-USB-C-CABLE', 'USB-C Charging Cable', 'EA', 2800, ['Electronics']],
            ['DEMO-PRINTER-PAPER', 'A4 Printer Paper', 'EA', 2310, ['Office Supplies']],
            ['DEMO-EDGE-TRIM', 'Rubber Edge Trim', 'M', 950, ['Maintenance Materials']],
            ['DEMO-EXTENSION-LEAD', 'Workshop Extension Lead', 'EA', 6600, ['Electronics', 'Tools']],
            ['DEMO-SAFETY-GLASSES', 'Safety Glasses', 'EA', 1840, ['Safety Equipment']],
        ];
        $skus = array_column($catalog, 0);
        if (Product::withTrashed()->where('sku', $skus[0])->exists()) {
            return;
        }

        $today = today()->toImmutable();
        $mainWarehouse = StorageLocation::where('code', 'DEMO-A1')->firstOrFail();
        $dispatchWarehouse = StorageLocation::withTrashed()->firstOrCreate(
            ['code' => 'DEMO-B2'],
            ['name' => 'Demo Dispatch B2'],
        );
        $units = UnitOfMeasure::withTrashed()->whereIn('code', array_column($catalog, 2))->get()->keyBy('code');
        $categories = [];
        foreach (array_unique(array_merge(...array_column($catalog, 4))) as $name) {
            $categories[$name] = Category::withTrashed()->firstOrCreate(['name' => $name])->id;
        }

        $suppliers = [];
        foreach ([
            'Vila Nova Industrial', 'Costa Office Supply', 'Serra Food Service', 'Estação Components',
            'Ponte Distribution', 'Litoral Packaging',
        ] as $name) {
            $suppliers[] = Supplier::withTrashed()->firstOrCreate(
                ['email' => Str::slug($name).'@suppliers.example.test'],
                ['name' => $name],
            );
        }

        $recordedBy = User::query()->where('email', config('app.admin_email'))->first(['id'])->id ?? $responsible->id;

        foreach ($catalog as $index => [$sku, $name, $unit, $cost, $assignedCategories]) {
            $location = $index % 3 === 0 ? $dispatchWarehouse : $mainWarehouse;
            $product = Product::factory()->for($units->get($unit))->for($location)->create([
                'sku' => $sku,
                'name' => $name,
                'description' => '',
                'cost_price_cents' => $cost,
                'sale_price_cents' => (int) round($cost * 1.4),
                'minimum_stock_milliunits' => ($index % 4 === 0 ? 60 : 8) * 1000,
            ]);
            $product->categories()->attach(array_values(array_intersect_key($categories, array_flip($assignedCategories))));

            $ageInDays = [329 - $index * 5, 167 - $index * 3, 82 - $index * 3, 25 - $index];
            foreach ($ageInDays as $cycle => $age) {
                $supplier = $suppliers[($index + 2 * $cycle) % count($suppliers)];
                $receivedAt = $today->subDays($age)->setTime(9, 0);
                $received = 18 + (($index + 3) * ($cycle + 2) * 7) % 62;
                $issued = intdiv($received * (5 + $index % 4), 10);
                $document = sprintf('DEMO-NF-%02d-%02d', $index + 1, $cycle + 1);
                $expiry = match ($unit) {
                    'KG' => $today->addDays(12 + $cycle * 5),
                    'L' => $today->addDays(-4 + $cycle * 10),
                    default => null,
                };

                $batch = $product->batches()->create([
                    'supplier_lot_code' => str_replace('NF', 'LOT', $document),
                    'expires_on' => $expiry?->toDateString(),
                ]);
                $metadata = [
                    'created_by_id' => $recordedBy,
                    'responsible_id' => $responsible->id,
                    'storage_location_id' => $location->id,
                ];
                $batch->stockMovements()->create([
                    ...$metadata,
                    'type' => StockMovement::TYPE_RECEIPT,
                    'supplier_id' => $supplier->id,
                    'external_reference' => $cycle % 2 === 0 ? $document : null,
                    'occurred_at' => $receivedAt,
                    'quantity_milliunits' => $received * 1000,
                    'cost_cents' => $cost * $received,
                ]);
                $issuedAt = $receivedAt->addDays(2 + $index % 5)->setTime(14, 0)->toMutable();
                $issueStock->handle($product, $issued * 1000, [
                    ...$metadata,
                    'requester_id' => $requester->id,
                    'occurred_at' => $issuedAt,
                    'notes' => 'Issued for routine operations.',
                ]);

                if (($index + $cycle) % 3 === 0) {
                    $issue = $product->stockMovements()->where('type', StockMovement::TYPE_ISSUE)
                        ->where('occurred_at', $issuedAt)->orderBy('stock_movements.id')->firstOrFail();
                    $issuedFromBatch = intdiv(-$issue->quantity_milliunits, 1000);
                    $issue->productBatch->stockMovements()->create([
                        ...$metadata,
                        'type' => StockMovement::TYPE_RETURN,
                        'requester_id' => $requester->id,
                        'return_of_id' => $issue->id,
                        'occurred_at' => $issue->occurred_at->copy()->addDays(2)->setTime(10, 0),
                        'quantity_milliunits' => max(1, intdiv($issuedFromBatch, 3)) * 1000,
                        'notes' => 'Unused stock returned after the task.',
                    ]);
                }
            }
        }
    }
}
