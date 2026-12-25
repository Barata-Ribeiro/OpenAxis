<?php

declare(strict_types=1);

namespace App\Http\Controllers\Erp\CashFlow;

use App\Actions\Erp\CashFlowReport;
use App\Events\ErpDataChanged;
use App\Http\Requests\Erp\DataTableRequest;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Routing\Controller;
use Inertia\Inertia;
use Inertia\Response;

use function in_array;

final class CashFlowController extends Controller
{
    public function index(DataTableRequest $request): Response
    {
        $canReadCash = $request->user()->can('cash-entry.index');
        $canReadPayables = $request->user()->can('financial-account.index');
        $availableTabs = [...($canReadCash ? ['summary', 'receipts', 'expenses'] : []), ...($canReadPayables ? ['payables'] : [])];
        $tab = $request->validated('tab', $canReadCash ? 'summary' : 'payables');

        throw_unless(in_array($tab, $availableTabs, true), AuthorizationException::class, 'You cannot access this cash flow tab.');

        $period = $request->reportPeriod();
        $report = new CashFlowReport($period->start, $period->end);
        $event = new ErpDataChanged('cash-flow');

        return Inertia::render('erp/cash-flow/index', [
            'summary' => Inertia::live(fn () => $report->summary($canReadCash, $canReadPayables), on: $event),
            'chartData' => $tab === 'summary' ? Inertia::live($report->chartData(...), on: $event) : null,
            'table' => $tab === 'summary' ? null : Inertia::live(fn () => $report->table($tab, $request->tableQuery()), on: $event),
            'period' => $period->dates(),
            'tab' => $tab,
            'tabs' => $availableTabs,
        ]);
    }
}
