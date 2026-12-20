<?php

declare(strict_types=1);

namespace App\Http\Controllers\Erp\Settings;

use App\Concerns\Erp\ErpResourceResponses;
use App\Http\Requests\Erp\DataTableRequest;
use App\Http\Requests\Erp\Settings\ServiceRequest;
use App\Models\Service;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Inertia\Response;
use InertiaUI\Modal\Modal;

final class ServiceController extends Controller
{
    use ErpResourceResponses;

    private const string PAGE = 'erp/settings/services';

    private const string INDEX_ROUTE = 'erp.settings.services.index';

    private const string INDEX_PERMISSION = 'service.index';

    public function index(DataTableRequest $request): Response
    {
        $query = Service::query();
        $archived = $request->validated('trashed') === 'only';

        if ($archived) {
            $query->onlyTrashed();
        }

        return $this->renderResourceIndex(
            $request, self::PAGE, $query->toBase(),
            ['name' => 'text', 'code' => 'text', 'cost_price_cents' => 'number', 'sale_price_cents' => 'number', 'is_active' => 'number'], ['is_active'], archived: $archived,
        );
    }

    public function create(Request $request): Modal|Response
    {
        return $this->renderResource($request, self::PAGE.'/create', self::INDEX_ROUTE, self::INDEX_PERMISSION, [
            'title' => 'New service',
            'values' => ['cost_price_cents' => 0, 'is_active' => true],
        ]);
    }

    public function store(ServiceRequest $request): RedirectResponse
    {
        $this->writeResource(fn () => Service::query()->create($request->validated()));

        return $this->resourceRedirect($request, self::INDEX_ROUTE, self::INDEX_PERMISSION, __('Service created.'));
    }

    public function show(Request $request, Service $service): Modal|Response
    {
        return $this->renderResource($request, self::PAGE.'/show', self::INDEX_ROUTE, self::INDEX_PERMISSION, [
            'title' => $service->name,
            'details' => [
                'Name' => $service->name,
                'Archive status' => $service->trashed() ? 'Archived' : 'Current',
                'Code' => $service->code,
                'Description' => $service->description,
                'Cost price' => ['cents' => $service->cost_price_cents],
                'Sale price' => ['cents' => $service->sale_price_cents],
                'Status' => $service->is_active ? 'Active' : 'Inactive',
            ],
        ]);
    }

    public function edit(Request $request, Service $service): Modal|Response
    {
        return $this->renderResource($request, self::PAGE.'/edit', self::INDEX_ROUTE, self::INDEX_PERMISSION, [
            'title' => 'Edit service',
            'id' => $service->getKey(),
            'values' => $service->only(['name', 'code', 'description', 'cost_price_cents', 'sale_price_cents', 'is_active']),
        ]);
    }

    public function update(ServiceRequest $request, Service $service): RedirectResponse
    {
        $this->writeResource(fn () => Service::query()->whereKey($service->getKey())->lockForUpdate()->firstOrFail()->update($request->validated()));

        return $this->resourceRedirect($request, self::INDEX_ROUTE, self::INDEX_PERMISSION, __('Service updated.'));
    }

    public function destroy(Request $request, Service $service): RedirectResponse
    {
        $this->writeResource(fn () => Service::query()->whereKey($service->getKey())->lockForUpdate()->firstOrFail()->delete());

        return $this->resourceRedirect($request, self::INDEX_ROUTE, self::INDEX_PERMISSION, __('Service archived.'));
    }

    public function restore(Request $request, Service $service): RedirectResponse
    {
        $this->writeResource(fn () => Service::onlyTrashed()->whereKey($service->getKey())->lockForUpdate()->firstOrFail()->restore());

        return $this->resourceRedirect($request, self::INDEX_ROUTE, self::INDEX_PERMISSION, __('Service restored.'));
    }
}
