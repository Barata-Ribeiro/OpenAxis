<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\FeeType;
use App\Models\CashEntry;
use App\Models\ExpenseCategory;
use App\Models\FinancialAccount;
use App\Models\PaymentMethod;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

use function count;
use function sprintf;

class ErpCashFlowDemoSeeder extends Seeder
{
    private const string PREFIX = 'Demo cash flow · ';

    public function run(): void
    {
        if (! app()->environment('local', 'testing')) {
            return;
        }

        DB::transaction(function (): void {
            $card = PaymentMethod::withTrashed()->firstOrCreate(
                ['name' => 'Demo card terminal'],
                ['fee_type' => FeeType::Percentage, 'fee_rate' => 255],
            );
            $card = PaymentMethod::withTrashed()->whereKey($card->id)->lockForUpdate()->firstOrFail();

            if (CashEntry::query()->where('description', self::PREFIX.'Counter sales #001')->sharedLock()->first(['id']) !== null) {
                return;
            }

            $bank = PaymentMethod::query()->firstOrCreate(
                ['name' => 'Demo bank transfer'],
                ['fee_type' => FeeType::Fixed, 'fee_rate' => 175],
            );
            $referenceMethods = PaymentMethod::query()->where('is_active', true)
                ->whereIn('name', ['Cash', 'Pix'])->get()->keyBy('name');
            $cash = $referenceMethods->get('Cash') ?? $bank;
            $pix = $referenceMethods->get('Pix') ?? $bank;
            $categories = ExpenseCategory::withTrashed()->get(['id', 'name']);
            $recordedBy = User::query()->where('email', config('app.admin_email'))->first(['id'])->id ?? null;
            $asOf = now()->toImmutable();

            $this->seedManualEntries($asOf, $cash, $pix, $card, $bank, $categories, $recordedBy);
            $this->seedObligations($asOf, $bank, $pix, $categories, $recordedBy);
        }, attempts: 3);
    }

    /** @param Collection<int, ExpenseCategory> $categories */
    private function seedManualEntries(
        CarbonImmutable $asOf,
        PaymentMethod $cash,
        PaymentMethod $pix,
        PaymentMethod $card,
        PaymentMethod $bank,
        Collection $categories,
        ?int $recordedBy,
    ): void {
        $receipts = [
            ['Counter sales', $cash, 38_000],
            ['Online store sales', $pix, 68_000],
            ['Card sales batch', $card, 96_000],
            ['Wholesale payment', $bank, 128_000],
        ];
        $expenses = [
            ['Warehouse lease installment', 'Rent', 135_000],
            ['Packing materials', 'Suppliers', 27_500],
            ['Electrical service', 'Electricity', 42_000],
            ['Equipment service', 'Maintenance', 62_500],
            ['Warehouse water bill', 'Water', 12_700],
            ['Local business taxes', 'Taxes', 84_000],
        ];

        for ($week = 0; $week < 12; $week++) {
            foreach ([0, 1, 3, 5] as $slot => $offset) {
                $day = $asOf->subDays($week * 7 + $offset);
                $number = $week * count($receipts) + $slot + 1;
                [$label, $method, $amount] = $receipts[($week + $slot) % count($receipts)];
                CashEntry::factory()->for($method)->create([
                    'description' => self::PREFIX.sprintf('%s #%03d', $label, $number),
                    'amount_cents' => $amount + ($number * 1739) % 45_000,
                    'occurred_at' => $day->setTime(9, 30)->min($asOf),
                    'created_by_id' => $recordedBy,
                ]);

                if ($slot === 1) {
                    continue;
                }

                [$label, $category, $amount] = $expenses[($week + $slot) % count($expenses)];
                CashEntry::factory()->expense($categories->firstOrFail('name', $category))->for($slot === 0 ? $bank : $pix)->create([
                    'description' => self::PREFIX.sprintf('%s #%03d', $label, $number),
                    'amount_cents' => $amount + ($number * 947) % 18_000,
                    'occurred_at' => $day->setTime(15, 0)->min($asOf),
                    'created_by_id' => $recordedBy,
                ]);
            }
        }
    }

    /** @param Collection<int, ExpenseCategory> $categories */
    private function seedObligations(
        CarbonImmutable $asOf,
        PaymentMethod $bank,
        PaymentMethod $pix,
        Collection $categories,
        ?int $recordedBy,
    ): void {
        $today = $asOf->startOfDay();
        $payables = [
            ['Office materials invoice', 'Suppliers', 48_500, 0, null, []],
            ['Packaging supplier invoice', 'Suppliers', 78_000, 7, null, [[-6, 19_400], [-1, 9_600]]],
            ['Utilities invoice', 'Electricity', 61_350, -2, null, [[-2, 61_350]]],
            ['Warehouse rent invoice', 'Rent', 192_000, -12, null, []],
            ['Duplicate equipment inspection invoice', 'Maintenance', 42_900, 4, -2, []],
            ['Dispatch supplies invoice', 'Suppliers', 113_900, 21, null, []],
            ['Freight invoice', 'Other', 54_700, -32, null, [[-33, 54_700]]],
            ['Workshop maintenance invoice', 'Maintenance', 81_500, -8, null, [[-15, 24_500]]],
        ];

        foreach ($payables as [$label, $category, $amount, $dueOffset, $cancelOffset, $payments]) {
            $payable = FinancialAccount::factory()->payable($categories->firstOrFail('name', $category))->create([
                'description' => self::PREFIX.$label,
                'amount_cents' => $amount,
                'due_on' => $today->addDays($dueOffset),
                'cancelled_at' => $cancelOffset === null ? null : $today->addDays($cancelOffset)->setTime(13, 0),
                'created_by_id' => $recordedBy,
                'created_at' => $today->addDays($dueOffset - 30),
            ]);

            foreach ($payments as $index => [$paymentOffset, $paidAmount]) {
                CashEntry::factory()->forAccount($payable)->for($bank)->create([
                    'description' => self::PREFIX.sprintf('%s payment %d', $label, $index + 1),
                    'amount_cents' => $paidAmount,
                    'occurred_at' => $today->addDays($paymentOffset)->setTime(11, 0),
                    'created_by_id' => $recordedBy,
                ]);
            }
        }

        $receivable = FinancialAccount::factory()->create([
            'description' => self::PREFIX.'Wholesale customer installments',
            'contact_name' => 'Demo Riverside Workshop',
            'contact_phone' => '+55 11 5555-0112',
            'amount_cents' => 139_000,
            'due_on' => $today->addDays(10),
            'created_by_id' => $recordedBy,
            'created_at' => $today->subDays(24),
        ]);
        foreach ([[-20, 48_000], [0, 42_000]] as $index => [$paymentOffset, $amount]) {
            CashEntry::factory()->forAccount($receivable)->for($pix)->create([
                'description' => self::PREFIX.sprintf('Wholesale customer installment %d', $index + 1),
                'amount_cents' => $amount,
                'occurred_at' => $today->addDays($paymentOffset)->setTime(14, 0)->min($asOf),
                'created_by_id' => $recordedBy,
            ]);
        }
    }
}
