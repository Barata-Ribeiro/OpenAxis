import { ErpDate } from '@/components/erp/format';
import { ProductGallery } from '@/components/erp/inventory/products/product-gallery';
import type { RecordScreenProps } from '@/components/erp/records/record-screen';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { useErpFormatting } from '@/hooks/erp/use-erp-formatting';
import { recordLayout } from '@/lib/erp/navigation';
import { index as inventory } from '@/routes/erp/inventory';
import type { Product, ProductImage } from '@/types/erp/products';
import { Head } from '@inertiajs/react';
import { Modal } from '@inertiaui/modal-react';
import { Calendar, Clock, DollarSignIcon, FileText, LayersIcon, LinkIcon, PackageIcon, TagIcon } from 'lucide-react';
import { Activity } from 'react';

type ShowProductProps = RecordScreenProps & { details: Product; images: ProductImage[] };

export default function ShowProduct({ title, modal, details: product, images }: Readonly<ShowProductProps>) {
    const { money: currency } = useErpFormatting();

    const profit = product.sale_price_cents - product.cost_price_cents;
    const profitMargin = product.sale_price_cents === 0 ? null : (profit / product.sale_price_cents) * 100;
    const productStatus = product.is_active ? 'Active' : 'Inactive';
    const status = product.deleted_at ? 'Archived' : productStatus;

    const overview = (
        <div className="flex min-w-0 flex-col gap-4">
            <Card>
                <CardContent className="grid gap-4 lg:grid-cols-2">
                    <div className="min-w-0">
                        <ProductGallery name={product.name} images={images} />
                    </div>

                    <div className="flex min-w-0 flex-col gap-4">
                        <Card>
                            <CardHeader>
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex min-w-0 flex-col gap-1">
                                        <CardTitle className="text-2xl wrap-break-word">{product.name}</CardTitle>
                                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                            <TagIcon aria-hidden data-icon="inline-start" className="size-4" />
                                            <span className="wrap-anywhere">SKU: {product.sku}</span>
                                        </div>
                                    </div>
                                    <Badge
                                        className="select-none"
                                        variant={status === 'Active' ? 'secondary' : 'outline'}
                                    >
                                        {status}
                                    </Badge>
                                </div>
                            </CardHeader>

                            <CardContent className="flex flex-col gap-6">
                                {product.categories.length > 0 && (
                                    <>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <LayersIcon
                                                aria-hidden
                                                data-icon="inline-start"
                                                className="size-4 text-muted-foreground"
                                            />
                                            <span className="text-sm text-muted-foreground">Categories:</span>
                                            {product.categories.map((category) => (
                                                <Badge key={category.id} variant="outline">
                                                    {category.name}
                                                </Badge>
                                            ))}
                                        </div>
                                        <Separator />
                                    </>
                                )}

                                <div className="flex flex-col gap-3">
                                    <h2 className="flex items-center gap-2 font-medium">
                                        <DollarSignIcon aria-hidden data-icon="inline-start" className="size-4" />
                                        Pricing
                                    </h2>

                                    <dl className="grid grid-cols-2 gap-4">
                                        <div>
                                            <dt className="text-xs text-muted-foreground">Cost Price</dt>
                                            <dd className="text-lg font-semibold">
                                                {currency.format(product.cost_price_cents / 100)}
                                            </dd>
                                        </div>
                                        <div>
                                            <dt className="text-xs text-muted-foreground">Selling Price</dt>
                                            <dd className="text-lg font-semibold">
                                                {currency.format(product.sale_price_cents / 100)}
                                            </dd>
                                        </div>
                                        <div>
                                            <dt className="text-xs text-muted-foreground">Profit</dt>
                                            <dd className="text-lg font-semibold">{currency.format(profit / 100)}</dd>
                                        </div>
                                        <div>
                                            <dt className="text-xs text-muted-foreground">Margin</dt>
                                            <dd className="text-lg font-semibold">
                                                {profitMargin === null ? '—' : `${profitMargin.toFixed(1)}%`}
                                            </dd>
                                        </div>
                                    </dl>
                                </div>

                                <Separator />

                                <ProductInventory product={product} />
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base">Metadata</CardTitle>
                            </CardHeader>
                            <CardContent className="flex flex-col gap-4">
                                <div className="flex items-center gap-3">
                                    <div className="flex size-8 items-center justify-center rounded-md bg-muted">
                                        <LinkIcon
                                            aria-hidden
                                            data-icon="inline-start"
                                            className="size-4 text-muted-foreground"
                                        />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-xs text-muted-foreground">Slug</p>
                                        <p className="font-mono text-sm wrap-anywhere">{product.slug}</p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3">
                                    <div className="flex size-8 items-center justify-center rounded-md bg-muted">
                                        <Calendar
                                            aria-hidden
                                            data-icon="inline-start"
                                            className="size-4 text-muted-foreground"
                                        />
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">Created</p>
                                        <ErpDate className="text-sm" value={product.created_at} withTime />
                                    </div>
                                </div>

                                <div className="flex items-center gap-3">
                                    <div className="flex size-8 items-center justify-center rounded-md bg-muted">
                                        <Clock
                                            aria-hidden
                                            data-icon="inline-start"
                                            className="size-4 text-muted-foreground"
                                        />
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">Last Updated</p>
                                        <ErpDate className="text-sm" value={product.updated_at} withTime />
                                    </div>
                                </div>

                                {product.deleted_at && (
                                    <div className="rounded-md bg-destructive/10 p-3">
                                        <p className="text-xs text-destructive">Archived at</p>
                                        <ErpDate
                                            className="text-sm text-destructive"
                                            value={product.deleted_at}
                                            withTime
                                        />
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                        <FileText aria-hidden data-icon="inline-start" className="size-4" />
                        Description
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap text-muted-foreground">
                        {product.description.trim() || 'No description provided.'}
                    </p>
                </CardContent>
            </Card>
        </div>
    );

    return (
        <>
            <Head title={`Viewing ${title}`}>
                <meta name="description" content={`SKU: ${product.sku} | Product details for ${product.name}`} />
            </Head>
            {modal ? (
                <Modal
                    title="Product Overview"
                    scroll="inside"
                    maxWidth="7xl"
                    partClasses={{ closeButton: buttonVariants({ size: 'icon-sm', variant: 'outline' }) }}
                >
                    {overview}
                </Modal>
            ) : (
                <section className="mx-auto flex w-full max-w-7xl flex-col gap-4 p-4 sm:p-6">
                    <h1 className="text-2xl font-semibold tracking-tight">Product Overview</h1>
                    {overview}
                </section>
            )}
        </>
    );
}

function ProductInventory({ product }: Readonly<{ product: Product }>) {
    const { quantity } = useErpFormatting();

    const unit = product.unit_of_measure;
    const preferredLocation = product.storage_location;
    const stock = product.current_stock_milliunits;
    const minimum = product.minimum_stock_milliunits;
    const minimumStockNotice = stock <= minimum ? 'At or below minimum stock' : null;
    const stockNotice = stock <= 0 ? 'Out of stock' : minimumStockNotice;
    const formatStock = (milliunits: number) => `${quantity.format(milliunits / 1000)} ${unit.code}`;

    return (
        <section className="flex flex-col gap-3">
            <h2 className="flex items-center gap-2 font-medium">
                <PackageIcon aria-hidden data-icon="inline-start" className="size-4" />
                Inventory
            </h2>

            <dl className="grid grid-cols-2 gap-4">
                <div>
                    <dt className="text-xs text-muted-foreground">Current Stock</dt>
                    <dd className="text-lg font-semibold wrap-anywhere tabular-nums">{formatStock(stock)}</dd>
                </div>
                <div>
                    <dt className="text-xs text-muted-foreground">Minimum Stock</dt>
                    <dd className="text-lg font-semibold wrap-anywhere tabular-nums">{formatStock(minimum)}</dd>
                </div>
                <div>
                    <dt className="text-xs text-muted-foreground">Unit of Measure</dt>
                    <dd className="text-sm wrap-anywhere">
                        {unit.name} ({unit.code})
                    </dd>
                </div>
                <div>
                    <dt className="text-xs text-muted-foreground">Preferred Storage Location</dt>
                    <dd className="text-sm wrap-anywhere">
                        {preferredLocation ? `${preferredLocation.name} (${preferredLocation.code})` : 'None assigned'}
                    </dd>
                </div>
            </dl>

            {stockNotice && (
                <Badge className="self-start" variant="destructive">
                    {stockNotice}
                </Badge>
            )}

            <Activity mode={product.stock_by_location.length > 0 ? 'visible' : 'hidden'}>
                <div className="flex flex-col gap-2">
                    <h3 className="text-sm font-medium">Stock by Location</h3>
                    <dl className="flex flex-col divide-y rounded-md border text-sm">
                        {product.stock_by_location.map((location) => (
                            <div key={location.id} className="grid grid-cols-2 items-baseline gap-3 px-3 py-2">
                                <dt className="min-w-0 wrap-anywhere">
                                    {location.name} <span className="text-muted-foreground">({location.code})</span>
                                </dt>
                                <dd className="text-right font-medium wrap-anywhere tabular-nums">
                                    {formatStock(location.quantity_milliunits)}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </div>
            </Activity>
        </section>
    );
}

ShowProduct.layout = recordLayout({ title: 'Inventory', href: inventory() }, 'product.index');
