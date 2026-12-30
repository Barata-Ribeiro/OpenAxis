<?php

declare(strict_types=1);

use App\Enums\CashEntryType;
use App\Enums\FinancialAccountType;
use App\Http\Controllers\Erp\Administrative\RoleController;
use App\Http\Controllers\Erp\Administrative\UserController;
use App\Http\Controllers\Erp\CashFlow\CashEntryController;
use App\Http\Controllers\Erp\CashFlow\CashFlowController;
use App\Http\Controllers\Erp\CashFlow\PayableController;
use App\Http\Controllers\Erp\CashFlow\PayablePaymentController;
use App\Http\Controllers\Erp\Inventory\InventoryController;
use App\Http\Controllers\Erp\Inventory\ProductController;
use App\Http\Controllers\Erp\Inventory\StockMovementController;
use App\Http\Controllers\Erp\Reports\ReportController;
use App\Http\Controllers\Erp\Sales\SaleController;
use App\Http\Controllers\Erp\Services\AppointmentController;
use App\Http\Controllers\Erp\Settings\CategoryController;
use App\Http\Controllers\Erp\Settings\CustomerController;
use App\Http\Controllers\Erp\Settings\ExpenseCategoryController;
use App\Http\Controllers\Erp\Settings\PaymentMethodController;
use App\Http\Controllers\Erp\Settings\ServiceController;
use App\Http\Controllers\Erp\Settings\StorageLocationController;
use App\Http\Controllers\Erp\Settings\SupplierController;
use App\Http\Controllers\Erp\Settings\UnitOfMeasureController;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified'])->prefix('erp')->name('erp.')->group(function (): void {
    Route::get('reports', ReportController::class)->name('reports.index');

    Route::controller(SaleController::class)->prefix('sales')->name('sales.')->middleware('permission:sale-order.create')->group(function (): void {
        Route::get('/', 'index')->name('index');
        Route::post('/', 'store')->middleware(['permission:sale-order.confirm', 'permission:sale-order.complete'])->name('store');
    });

    Route::controller(AppointmentController::class)->prefix('services')->name('services.')->group(function (): void {
        Route::get('/', 'index')->middleware('permission:appointment.index')->name('index');
        Route::get('appointments/create', 'create')->middleware('permission:appointment.create')->name('appointments.create');
        Route::post('appointments', 'store')->middleware('permission:appointment.create')->name('appointments.store');
        Route::patch('appointments/{appointment}', 'update')->whereNumber('appointment')
            ->middleware('permission:appointment.edit')->name('appointments.update');
    });

    Route::prefix('inventory')->name('inventory.')->group(function (): void {
        Route::get('/', InventoryController::class)->middleware('permission:product.index')->name('index');

        foreach (['index' => '', 'create' => '/create', 'show' => '/{supplier}', 'edit' => '/{supplier}/edit'] as $action => $path) {
            Route::get("suppliers$path", static fn (Request $request): RedirectResponse => to_route(
                "erp.settings.suppliers.$action", [...$request->query(), ...$request->route()->parameters()],
            ))->whereNumber('supplier')->middleware("permission:supplier.$action")->name("suppliers.$action");
        }

        Route::controller(ProductController::class)->prefix('products')->name('products.')->group(function (): void {
            Route::get('/', 'index')->middleware('permission:product.index')->name('index');
            Route::get('create', 'create')->middleware('permission:product.create')->name('create');
            Route::post('/', 'store')->middleware('permission:product.create')->name('store');
            Route::get('{product}', 'show')->withTrashed()->middleware('permission:product.show')->name('show');
            Route::get('{product}/edit', 'edit')->middleware('permission:product.edit')->name('edit');
            Route::patch('{product}', 'update')->middleware('permission:product.edit')->name('update');
            Route::patch('{product}/restore', 'restore')->withTrashed()->middleware('permission:product.destroy')->name('restore');
            Route::delete('{product}', 'destroy')->middleware('permission:product.destroy')->name('destroy');
        });

        Route::controller(StockMovementController::class)->prefix('movements')->name('movements.')->group(function (): void {
            Route::get('/', 'index')->middleware('permission:stock-movement.index')->name('index');
            Route::middleware('permission:stock-movement.create')->group(function (): void {
                Route::get('receipt', 'create')->defaults('direction', 'receipt')->name('receipt');
                Route::post('receipt', 'store')->defaults('direction', 'receipt')->name('store-receipt');
                Route::get('issue', 'create')->defaults('direction', 'issue')->name('issue');
                Route::post('issue', 'store')->defaults('direction', 'issue')->name('store-issue');
                Route::get('return', 'create')->defaults('direction', 'return')->name('return-stock');
                Route::post('return', 'store')->defaults('direction', 'return')->name('store-return');
            });
            Route::get('{stockMovement}', 'show')->middleware('permission:stock-movement.show')->name('show');
        });
    });

    Route::prefix('cash-flow')->name('cash-flow.')->group(function (): void {
        Route::get('/', [CashFlowController::class, 'index'])->middleware('permission:cash-entry.index|financial-account.index')->name('index');

        Route::controller(CashEntryController::class)->group(function (): void {
            Route::middleware('permission:cash-entry.create')->group(function (): void {
                Route::get('receipts/create', 'create')->defaults('kind', CashEntryType::Receipt->value)->name('create-receipt');
                Route::post('receipts', 'store')->defaults('kind', CashEntryType::Receipt->value)->name('store-receipt');
                Route::get('expenses/create', 'create')->defaults('kind', CashEntryType::Expense->value)->name('create-expense');
                Route::post('expenses', 'store')->defaults('kind', CashEntryType::Expense->value)->name('store-expense');
            });
            Route::get('entries/{cashEntry}', 'show')->middleware('permission:cash-entry.show')->name('show-entry');
        });

        Route::controller(PayableController::class)->prefix('payables')->name('payables.')->group(function (): void {
            Route::get('create', 'create')->middleware('permission:financial-account.create')->name('create');
            Route::post('/', 'store')->middleware('permission:financial-account.create')->defaults('kind', FinancialAccountType::Payable->value)->name('store');
            Route::get('{financialAccount}', 'show')->middleware('permission:financial-account.show')->name('show');
            Route::get('{financialAccount}/edit', 'edit')->middleware('permission:financial-account.edit')->name('edit');
            Route::patch('{financialAccount}', 'update')->middleware('permission:financial-account.edit')->defaults('kind', FinancialAccountType::Payable->value)->name('update');
            Route::delete('{financialAccount}', 'destroy')->middleware('permission:financial-account.cancel')->name('destroy');
            Route::controller(PayablePaymentController::class)->middleware(['permission:cash-entry.create', 'permission:financial-account.show'])->group(function (): void {
                Route::get('{financialAccount}/payment', 'create')->name('confirm-payment');
                Route::post('{financialAccount}/payment', 'store')->defaults('kind', 'payment')->name('pay');
            });
        });
    });

    Route::prefix('settings')->name('settings.')->group(function (): void {
        Route::put('payment-methods/delivery-fee', [PaymentMethodController::class, 'updateDeliveryFee'])
            ->middleware(['permission:payment-method.index', 'permission:payment-method.edit'])->name('payment-methods.delivery-fee');

        $resources = [
            'customers' => [CustomerController::class, 'customer', 'customer'],
            'suppliers' => [SupplierController::class, 'supplier', 'supplier'],
            'services' => [ServiceController::class, 'service', 'service'],
            'payment-methods' => [PaymentMethodController::class, 'paymentMethod', 'payment-method'],
            'expense-categories' => [ExpenseCategoryController::class, 'expenseCategory', 'expense-category'],
            'categories' => [CategoryController::class, 'category', 'category'],
            'units' => [UnitOfMeasureController::class, 'unit', 'unit-of-measure'],
            'locations' => [StorageLocationController::class, 'location', 'storage-location'],
        ];

        foreach ($resources as $resource => [$controller, $parameter, $permission]) {
            $record = "$resource/{{$parameter}}";
            $canDestroy = "permission:$permission.destroy";

            Route::patch("$record/restore", [$controller, 'restore'])
                ->whereNumber($parameter)->name("$resource.restore")->withTrashed()->middleware($canDestroy);

            Route::resource($resource, $controller)
                ->parameters([$resource => $parameter])
                ->where([$parameter => '[0-9]+'])
                ->middlewareFor('index', "permission:$permission.index")
                ->middlewareFor(['create', 'store'], "permission:$permission.create")
                ->middlewareFor('show', "permission:$permission.show")
                ->middlewareFor(['edit', 'update'], "permission:$permission.edit")
                ->middlewareFor('destroy', $canDestroy)
                ->withTrashed(['show'])
                ->register();
        }
    });

    Route::prefix('administrative')->name('administrative.')->group(function (): void {
        foreach (['user' => UserController::class, 'role' => RoleController::class] as $permission => $controller) {
            $resource = $permission.'s';

            Route::resource($resource, $controller)
                ->parameters([$resource => $permission])
                ->where([$permission => '[0-9]+'])
                ->middlewareFor('index', "permission:$permission.index")
                ->middlewareFor(['create', 'store'], "permission:$permission.create")
                ->middlewareFor('show', "permission:$permission.show")
                ->middlewareFor(['edit', 'update'], "permission:$permission.edit")
                ->middlewareFor('destroy', "permission:$permission.destroy")
                ->register();
        }
    });
});
