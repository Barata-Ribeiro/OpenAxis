import { type RecordViewProps } from '@/components/erp/records/record-view';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { useErpFormatting } from '@/hooks/erp/use-erp-formatting';
import { recordLayout } from '@/lib/erp/navigation';
import { index as inventory } from '@/routes/erp/inventory';
import type { Product } from '@/types/erp/products';
import { Head } from '@inertiajs/react';
import { Modal } from '@inertiaui/modal-react';
import { Calendar, Clock, DollarSignIcon, FileText, LayersIcon, LinkIcon, PackageIcon, TagIcon } from 'lucide-react';

export default function ShowProduct(props: Readonly<RecordViewProps>) {
    const { money: currency, date } = useErpFormatting();
    const product = props.details as unknown as Product;

    const profit = product.sale_price_cents - product.cost_price_cents;
    const profitMargin = (profit / product.sale_price_cents) * 100;

    return (
        <>
            <Head title={`Viewing ${props.title}`}>
                <meta
                    name="description"
                    content={`SKU: ${product.sku} | You are viewing the details for product "${product.name}"`}
                />
            </Head>

            <Modal
                title="Product Overview"
                scroll="inside"
                maxWidth="7xl"
                partClasses={{ closeButton: buttonVariants({ size: 'icon-sm', variant: 'outline' }) }}
            >
                <Card>
                    <CardContent className="grid gap-4 lg:grid-cols-2">
                        <div className="space-y-4">
                            <div className="relative size-full overflow-hidden rounded-lg border bg-muted"></div>
                        </div>

                        <div className="space-y-6">
                            {/* Product Details Section */}
                            <Card>
                                <CardHeader>
                                    <div className="flex items-start justify-between">
                                        <div className="space-y-1">
                                            <CardTitle className="text-2xl">{product.name}</CardTitle>
                                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                                <TagIcon aria-hidden data-icon="inline-start" className="size-4" />
                                                <span>SKU: {product.sku}</span>
                                            </div>
                                        </div>
                                        <Badge
                                            className="select-none"
                                            variant={product.is_active ? 'secondary' : 'destructive'}
                                        >
                                            {product.is_active ? 'Active' : 'Inactive'}
                                        </Badge>
                                    </div>
                                </CardHeader>

                                <CardContent className="space-y-6">
                                    {/* Categories */}
                                    {product.categories && product.categories.length > 0 && (
                                        <div className="flex items-center gap-2">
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
                                    )}

                                    <Separator />

                                    {/* Pricing Section */}
                                    <div className="space-y-3">
                                        <h4 className="flex items-center gap-2 font-medium">
                                            <DollarSignIcon aria-hidden data-icon="inline-start" className="size-4" />
                                            Pricing
                                        </h4>

                                        <dl className="grid grid-cols-2 gap-4">
                                            <div className="space-y-1">
                                                <dt className="text-xs text-muted-foreground">Cost Price</dt>
                                                <dd className="text-lg font-semibold">
                                                    {currency.format(product.cost_price_cents)}
                                                </dd>
                                            </div>
                                            <div className="space-y-1">
                                                <dt className="text-xs text-muted-foreground">Selling Price</dt>
                                                <dd className="text-lg font-semibold text-green-600">
                                                    {currency.format(product.sale_price_cents)}
                                                </dd>
                                            </div>
                                            <div className="space-y-1">
                                                <dt className="text-xs text-muted-foreground">Profit</dt>
                                                <dd className="text-lg font-semibold">{currency.format(profit)}</dd>
                                            </div>
                                            <div className="space-y-1">
                                                <dt className="text-xs text-muted-foreground">Margin</dt>
                                                <dd className="text-lg font-semibold">{profitMargin.toFixed(1)}%</dd>
                                            </div>
                                        </dl>
                                    </div>

                                    <Separator />

                                    {/* Stock Section */}
                                    <div className="space-y-3">
                                        <h4 className="flex items-center gap-2 font-medium">
                                            <PackageIcon aria-hidden data-icon="inline-start" className="size-4" />
                                            Inventory
                                        </h4>
                                        {/* <dl className="grid grid-cols-2 gap-4">
                                            <div className="space-y-1">
                                                <dt className="text-xs text-muted-foreground">Current Stock</dt>
                                                <dd className="flex items-center gap-2">
                                                    <p
                                                        className={cn(
                                                            'text-lg font-semibold',
                                                            isLowStock ? 'text-destructive' : '',
                                                        )}
                                                    >
                                                        {product.current_stock_milliunits}
                                                    </p>
                                                    <Activity mode={isLowStock ? 'visible' : 'hidden'}>
                                                    <AlertTriangleIcon
                                                        aria-hidden
                                                        className='size-4 text-destructive'
                                                    />
                                                    </Activity>
                                                </dd>
                                            </div>
                                            {product.minimum_stock_milliunits !== undefined && (
                                                <div className="space-y-1">
                                                    <dt className="text-xs text-muted-foreground">Minimum Stock</dt>
                                                    <dd className="text-lg font-semibold">
                                                        {product.minimum_stock_milliunits}
                                                    </dd>
                                                </div>
                                            )}
                                        </dl>
                                        <Activity mode={isLowStock ? 'visible' : 'hidden'}>
                                            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                                                <div className="flex items-center gap-2">
                                                    <AlertTriangleIcon aria-hidden data-icon='inline-start' className='size-4' />
                                                    <span>Stock is below minimum level!</span>
                                                </div>
                                            </div>
                                        </Activity> */}
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Product Metadata Section */}
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-base">Metadata</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="flex items-center gap-3">
                                        <div className="flex size-8 items-center justify-center rounded-md bg-muted">
                                            <LinkIcon
                                                aria-hidden
                                                data-icon="inline-start"
                                                className="size-4 text-muted-foreground"
                                            />
                                        </div>
                                        <div className="space-y-0.5">
                                            <p className="text-xs text-muted-foreground">Slug</p>
                                            <p className="font-mono text-sm">{product.slug}</p>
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
                                        <div className="space-y-0.5">
                                            <p className="text-xs text-muted-foreground">Created</p>
                                            <p className="text-sm">{date(product.created_at, { withTime: true })}</p>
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
                                        <div className="space-y-0.5">
                                            <p className="text-xs text-muted-foreground">Last Updated</p>
                                            <p className="text-sm">{date(product.updated_at, { withTime: true })}</p>
                                        </div>
                                    </div>

                                    {product.deleted_at && (
                                        <div className="rounded-md bg-destructive/10 p-3">
                                            <p className="text-xs text-destructive">Deleted at</p>
                                            <p className="text-sm text-destructive">
                                                {date(product.deleted_at, { withTime: true })}
                                            </p>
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
                            {product.description}
                        </p>
                    </CardContent>
                </Card>
            </Modal>
        </>
    );
}

ShowProduct.layout = recordLayout({ title: 'Inventory', href: inventory() }, 'product.index');
