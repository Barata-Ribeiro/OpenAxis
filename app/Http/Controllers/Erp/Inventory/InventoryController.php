<?php

declare(strict_types=1);

namespace App\Http\Controllers\Erp\Inventory;

use App\Actions\Erp\InventoryCharts;
use App\Actions\Erp\InventoryReport;
use App\Events\ErpDataChanged;
use App\Http\Requests\Erp\DataTableRequest;
use App\Models\Category;
use Illuminate\Routing\Controller;
use Inertia\Inertia;
use Inertia\Response;

use function intval;

final class InventoryController extends Controller
{
    public function __invoke(DataTableRequest $request, InventoryReport $report, InventoryCharts $charts): Response
    {
        $event = new ErpDataChanged('inventory');

        return Inertia::render('erp/inventory/index', [
            'summary' => Inertia::live($report->summary(...), on: $event),
            'table' => Inertia::live(fn () => $report->table($request->tableQuery()), on: $event),
            'productChart' => Inertia::live(fn () => $charts->products(array_values(array_map(intval(...), $request->validated('category_ids', [])))), on: $event),
            'categoryChart' => Inertia::live($charts->categories(...), on: $event),
            'movementTotals' => Inertia::live($charts->totals(...), on: $event),
            'supplierChart' => Inertia::live($charts->suppliers(...), on: $event),
            'movementTrend' => Inertia::live(fn () => $charts->trend($request->validated('movement_period', '30')), on: $event),
            'categories' => Inertia::defer(fn () => Category::query()->orderBy('name')->orderBy('id')->get(['id', 'name']))->live(on: $event),
        ]);
    }
}
