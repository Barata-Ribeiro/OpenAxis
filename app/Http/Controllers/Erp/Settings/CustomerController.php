<?php

declare(strict_types=1);

namespace App\Http\Controllers\Erp\Settings;

use App\Concerns\Erp\ErpResourceResponses;
use App\Http\Requests\Erp\DataTableRequest;
use App\Http\Requests\Erp\Settings\ContactRequest;
use App\Models\Customer;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Inertia\Response;
use InertiaUI\Modal\Modal;

final class CustomerController extends Controller
{
    use ErpResourceResponses;

    private const string PAGE = 'erp/settings/customers';

    private const string INDEX_ROUTE = 'erp.settings.customers.index';

    private const string INDEX_PERMISSION = 'customer.index';

    public function index(DataTableRequest $request): Response
    {
        $query = Customer::query();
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
            'title' => 'New customer',
            'values' => [],
        ]);
    }

    public function store(ContactRequest $request): RedirectResponse
    {
        $this->writeResource(fn () => Customer::query()->create($request->validated()));

        return $this->resourceRedirect($request, self::INDEX_ROUTE, self::INDEX_PERMISSION, __('Customer created.'));
    }

    public function show(Request $request, Customer $customer): Modal|Response
    {
        return $this->renderResource($request, self::PAGE.'/show', self::INDEX_ROUTE, self::INDEX_PERMISSION, [
            'title' => $customer->name,
            'details' => [
                'Name' => $customer->name,
                'Phone' => $customer->phone,
                'Email' => $customer->email,
                'Archive status' => $customer->trashed() ? 'Archived' : 'Current',
            ],
        ]);
    }

    public function edit(Request $request, Customer $customer): Modal|Response
    {
        return $this->renderResource($request, self::PAGE.'/edit', self::INDEX_ROUTE, self::INDEX_PERMISSION, [
            'title' => 'Edit customer',
            'id' => $customer->getKey(),
            'values' => $customer->only(['name', 'phone', 'email']),
        ]);
    }

    public function update(ContactRequest $request, Customer $customer): RedirectResponse
    {
        $this->writeResource(fn () => Customer::query()->whereKey($customer->getKey())->lockForUpdate()->firstOrFail()->update($request->validated()));

        return $this->resourceRedirect($request, self::INDEX_ROUTE, self::INDEX_PERMISSION, __('Customer updated.'));
    }

    public function destroy(Request $request, Customer $customer): RedirectResponse
    {
        $this->writeResource(fn () => Customer::query()->whereKey($customer->getKey())->lockForUpdate()->firstOrFail()->delete());

        return $this->resourceRedirect($request, self::INDEX_ROUTE, self::INDEX_PERMISSION, __('Customer archived.'));
    }

    public function restore(Request $request, Customer $customer): RedirectResponse
    {
        $this->writeResource(fn () => Customer::onlyTrashed()->whereKey($customer->getKey())->lockForUpdate()->firstOrFail()->restore());

        return $this->resourceRedirect($request, self::INDEX_ROUTE, self::INDEX_PERMISSION, __('Customer restored.'));
    }
}
