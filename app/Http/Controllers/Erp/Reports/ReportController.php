<?php

declare(strict_types=1);

namespace App\Http\Controllers\Erp\Reports;

use App\Actions\Erp\BestSellingProducts;
use App\Actions\Erp\InventoryReport;
use App\Actions\Erp\SalesReport;
use App\Http\Requests\Erp\DataTableRequest;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Routing\Controller;
use Inertia\Inertia;
use Inertia\Response;

use function in_array;

final class ReportController extends Controller
{
    public function __invoke(DataTableRequest $request, InventoryReport $inventory, BestSellingProducts $products): Response
    {
        $user = $request->user();
        $canReadSales = $user->can('sale-order.index');
        $reports = [
            ...($user->can('product.index') && $user->can('stock-movement.index') ? ['inventory'] : []),
            ...($canReadSales && $user->can('cash-entry.index') ? ['financial'] : []),
            ...($canReadSales ? ['products', 'sales'] : []),
        ];
        $report = $request->validated('report', $reports[0] ?? null);
        throw_unless(in_array($report, $reports, true), AuthorizationException::class);

        $period = $request->reportPeriod('month');
        $sales = new SalesReport($period);

        return Inertia::render('erp/reports/index', [
            'period' => $period->dates(),
            'interval' => $period->interval,
            'reports' => $reports,
            'report' => $report,
            'result' => fn (): array => match ($report) {
                'inventory' => $inventory->overview($period),
                'financial' => $sales->financial(),
                'products' => $products->handle($sales),
                'sales' => $sales->sales(),
            },
        ]);
    }
}
