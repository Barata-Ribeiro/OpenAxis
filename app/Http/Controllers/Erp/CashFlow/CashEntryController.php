<?php

declare(strict_types=1);

namespace App\Http\Controllers\Erp\CashFlow;

use App\Concerns\Erp\CashFlowResponses;
use App\Enums\CashEntryType;
use App\Http\Requests\Erp\CashFlow\CashFlowEntryRequest;
use App\Models\CashEntry;
use App\Models\ExpenseCategory;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Carbon;
use Inertia\Response;
use InertiaUI\Modal\Modal;

final class CashEntryController extends Controller
{
    use CashFlowResponses;

    public function create(Request $request): Modal|Response
    {
        $kind = CashEntryType::from($request->route('kind'));
        $expense = $kind === CashEntryType::Expense;
        $choices = ['payment_method_id' => $this->paymentMethods()];

        if ($expense) {
            $choices['expense_category_id'] = ExpenseCategory::query()->orderBy('name')->get(['id', 'name']);
        }

        return $this->modal($request, 'erp/cash-flow/entries/create', [
            'title' => $expense ? 'New expense' : 'New manual receipt',
            'kind' => $kind->value,
            'values' => ['occurred_at' => now()->format('Y-m-d\TH:i')],
            'choices' => $choices,
        ]);
    }

    public function store(CashFlowEntryRequest $request): RedirectResponse
    {
        $data = $request->validated();
        $kind = CashEntryType::from($request->route('kind'));

        $this->write(fn () => CashEntry::query()->create([
            ...$data, 'type' => $kind, 'created_by_id' => $request->user()->id,
            'occurred_at' => Carbon::createFromFormat('Y-m-d\TH:i', $data['occurred_at'])->startOfMinute(),
        ]));

        return $this->redirect($request, $kind->value, $kind === CashEntryType::Expense ? __('Expense recorded.') : __('Receipt recorded.'));
    }

    public function show(Request $request, CashEntry $cashEntry): Modal|Response
    {
        $cashEntry->load(['paymentMethod', 'expenseCategory', 'financialAccount.expenseCategory']);

        return $this->modal($request, 'erp/cash-flow/entries/show', [
            'title' => $cashEntry->description,
            'details' => [
                'Type' => $cashEntry->type->label(),
                'Date and time' => ['date' => $cashEntry->occurred_at->toDateTimeString(), 'withTime' => true],
                'Payment method' => $cashEntry->paymentMethod->name,
                'Category' => $cashEntry->expenseCategory->name ?? $cashEntry->financialAccount?->expenseCategory?->name,
                'Amount' => ['cents' => $cashEntry->amount_cents],
                'Fee' => ['cents' => $cashEntry->fee_cents],
                'Notes' => $cashEntry->notes,
            ],
        ]);
    }
}
