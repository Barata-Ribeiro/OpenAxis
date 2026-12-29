<?php

declare(strict_types=1);

namespace App\Http\Controllers\Erp\Settings;

use App\Concerns\Erp\ErpResourceResponses;
use App\Http\Requests\Erp\DataTableRequest;
use App\Http\Requests\Erp\Settings\ContactRequest;
use App\Models\Supplier;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Inertia\Response;
use InertiaUI\Modal\Modal;

final class SupplierController extends Controller
{
    use ErpResourceResponses;

    private const string PAGE = 'erp/settings/suppliers';

    private const string INDEX_ROUTE = 'erp.settings.suppliers.index';

    private const string INDEX_PERMISSION = 'supplier.index';

    public function index(DataTableRequest $request): Response
    {
        $query = Supplier::query();
        $archived = $request->validated('trashed') === 'only';

        if ($archived) {
            $query->onlyTrashed();
        }

        return $this->renderResourceIndex($request, self::PAGE, $query->toBase(), [
            'name' => 'text', 'phone' => 'text', 'email' => 'text',
        ], archived: $archived);
    }

    public function create(Request $request): Modal|Response
    {
        return $this->renderResource($request, self::PAGE.'/create', self::INDEX_ROUTE, self::INDEX_PERMISSION, [
            'title' => 'New supplier',
            'values' => [],
        ]);
    }

    public function store(ContactRequest $request): RedirectResponse
    {
        $this->writeResource(fn () => Supplier::query()->create($request->validated()));

        return $this->resourceRedirect($request, self::INDEX_ROUTE, self::INDEX_PERMISSION, __('Supplier created.'));
    }

    public function show(Request $request, Supplier $supplier): Modal|Response
    {
        return $this->renderResource($request, self::PAGE.'/show', self::INDEX_ROUTE, self::INDEX_PERMISSION, [
            'title' => $supplier->name,
            'details' => [
                'Name' => $supplier->name,
                'Phone' => $supplier->phone,
                'Email' => $supplier->email,
                'Archive status' => $supplier->trashed() ? 'Archived' : 'Current',
            ],
        ]);
    }

    public function edit(Request $request, Supplier $supplier): Modal|Response
    {
        return $this->renderResource($request, self::PAGE.'/edit', self::INDEX_ROUTE, self::INDEX_PERMISSION, [
            'title' => 'Edit supplier',
            'id' => $supplier->getKey(),
            'values' => $supplier->only(['name', 'phone', 'email']),
        ]);
    }

    public function update(ContactRequest $request, Supplier $supplier): RedirectResponse
    {
        $this->writeResource(fn () => Supplier::query()->whereKey($supplier->getKey())->lockForUpdate()->firstOrFail()->update($request->validated()));

        return $this->resourceRedirect($request, self::INDEX_ROUTE, self::INDEX_PERMISSION, __('Supplier updated.'));
    }

    public function destroy(Request $request, Supplier $supplier): RedirectResponse
    {
        $this->writeResource(fn () => Supplier::query()->whereKey($supplier->getKey())->lockForUpdate()->firstOrFail()->delete());

        return $this->resourceRedirect($request, self::INDEX_ROUTE, self::INDEX_PERMISSION, __('Supplier archived.'));
    }

    public function restore(Request $request, Supplier $supplier): RedirectResponse
    {
        $this->writeResource(fn () => Supplier::onlyTrashed()->whereKey($supplier->getKey())->lockForUpdate()->firstOrFail()->restore());

        return $this->resourceRedirect($request, self::INDEX_ROUTE, self::INDEX_PERMISSION, __('Supplier restored.'));
    }
}
