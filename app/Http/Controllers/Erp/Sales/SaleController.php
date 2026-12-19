<?php

declare(strict_types=1);

namespace App\Http\Controllers\Erp\Sales;

use App\Actions\Erp\CompleteSale;
use App\Actions\Erp\SaleCatalog;
use App\Enums\FeeType;
use App\Http\Requests\Erp\Sales\SaleRequest;
use App\Models\DeliveryFeeSetting;
use App\Models\PaymentMethod;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Inertia\Inertia;
use Inertia\Response;

final class SaleController extends Controller
{
    public function index(Request $request, SaleCatalog $catalog): Response
    {
        $search = $request->string('search')->trim()->substr(0, 200)->toString();

        return Inertia::render('erp/sales/index', [
            'search' => $search,
            'catalog' => Inertia::scroll(fn () => $catalog->search($search)),
            'deliveryFee' => fn () => DeliveryFeeSetting::current(),
            'paymentMethods' => fn () => PaymentMethod::query()->where('is_active', true)
                ->where(fn ($query) => $query->where('fee_type', FeeType::Fixed)->orWhere('fee_rate', '<', FeeType::MAX_PERCENTAGE_RATE))
                ->orderBy('name')->get(['id', 'name', 'fee_type', 'fee_rate']),
        ]);
    }

    public function store(SaleRequest $request, CompleteSale $complete): RedirectResponse
    {
        $order = $complete->handle($request->validated(), $request->user()->id);
        Inertia::flash('toast', ['type' => 'success', 'message' => __('Sale :reference completed.', ['reference' => $order->external_reference])]);

        return to_route('erp.sales.index');
    }
}
