<?php

declare(strict_types=1);

namespace App\Actions\Erp;

use App\Models\Image;
use App\Models\Product;
use App\Models\Service;
use Illuminate\Contracts\Pagination\Paginator;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use stdClass;

final readonly class SaleCatalog
{
    public function __construct(private IssueStock $stock) {}

    /** @return Paginator<int, stdClass> */
    public function search(string $term): Paginator
    {
        $products = Product::query()->where('products.is_active', true)
            ->join('unit_of_measures', 'unit_of_measures.id', '=', 'products.unit_of_measure_id')
            ->select('products.id', 'products.name', 'products.sku as code', 'products.sale_price_cents', 'products.cost_price_cents',
                'unit_of_measures.code as unit', 'unit_of_measures.quantity_decimals')
            ->selectRaw("'product' AS type")->toBase();

        $services = Service::query()->where('is_active', true)
            ->select('id', 'name', 'code', 'sale_price_cents', 'cost_price_cents')
            ->selectRaw("NULL AS unit, 0 AS quantity_decimals, 'service' AS type")->toBase();

        $page = DB::query()->fromSub($products->unionAll($services), 'catalog')
            ->when($term !== '', fn (Builder $query) => $query->whereLike('name', "%$term%")->orWhereLike('code', "%$term%"))
            ->orderBy('name')->orderBy('type')->orderBy('id')
            ->simplePaginate(24)->withQueryString();

        $productIds = [];
        foreach ($page->items() as $row) {
            if ($row->type === 'product') {
                $productIds[] = (int) $row->id;
            }
        }
        $stock = $this->stock->balances($productIds);
        $images = Image::query()->where('imageable_type', (new Product)->getMorphClass())
            ->whereIn('imageable_id', $productIds)->where('disk', 'public')
            ->orderBy('sort_order')->orderBy('id')->get(['imageable_id', 'path'])->unique('imageable_id')->keyBy('imageable_id');

        foreach ($page->items() as $row) {
            $product = $row->type === 'product';
            $row->stock_milliunits = $product ? ($stock[$row->id] ?? 0) : null;
            $row->image_url = $product && isset($images[$row->id]) ? Storage::disk('public')->url($images[$row->id]->path) : null;
        }

        return $page;
    }
}
