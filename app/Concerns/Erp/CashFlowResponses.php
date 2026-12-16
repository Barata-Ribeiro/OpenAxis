<?php

declare(strict_types=1);

namespace App\Concerns\Erp;

use App\Enums\CashEntryType;
use App\Enums\FinancialAccountType;
use App\Models\FinancialAccount;
use App\Models\PaymentMethod;
use Closure;
use DomainException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use InertiaUI\Modal\Modal;

trait CashFlowResponses
{
    private function ensurePayable(FinancialAccount $account): void
    {
        throw_unless($account->type === FinancialAccountType::Payable, ModelNotFoundException::class, 'Payable account not found.');
    }

    private function write(Closure $write): void
    {
        try {
            $write();
        } catch (DomainException $exception) {
            throw ValidationException::withMessages(['record' => $exception->getMessage()]);
        }
    }

    /** @return Collection<int, PaymentMethod> */
    private function paymentMethods(): Collection
    {
        return PaymentMethod::query()->where('is_active', true)->orderBy('name')->get(['id', 'name']);
    }

    /** @param array<string, mixed> $props */
    private function modal(Request $request, string $page, array $props): Modal|Response
    {
        return $request->user()->canAny(['cash-entry.index', 'financial-account.index'])
            ? Inertia::modal($page, [...$props, 'modal' => true])->baseRoute('erp.cash-flow.index')
            : Inertia::render($page, $props);
    }

    private function redirect(Request $request, string $kind, string $message): RedirectResponse
    {
        Inertia::flash('toast', ['type' => 'success', 'message' => $message]);

        $canReadCash = $request->user()->can('cash-entry.index');
        $canReadPayables = $request->user()->can('financial-account.index');

        if (! $canReadCash && ! $canReadPayables) {
            return to_route('dashboard');
        }

        if (strtok(url()->previous(), '?') === route('erp.cash-flow.index')) {
            return back()->closeModal();
        }

        return to_route('erp.cash-flow.index', ['tab' => match (true) {
            $kind === FinancialAccountType::Payable->value && $canReadPayables, ! $canReadCash => 'payables',
            $kind === CashEntryType::Receipt->value => 'receipts',
            default => 'expenses',
        }]);
    }
}
