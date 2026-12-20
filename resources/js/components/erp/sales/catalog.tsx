import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from '@/components/ui/item';
import { Spinner } from '@/components/ui/spinner';
import { Tooltip, TooltipTrigger } from '@/components/ui/tooltip';
import { useErpFormatting } from '@/hooks/erp/use-erp-formatting';
import { itemKey, milliunits } from '@/lib/erp/sales';
import { index } from '@/routes/erp/sales';
import type { CatalogItem, SaleLine } from '@/types/erp/sales';
import { InfiniteScroll, router } from '@inertiajs/react';
import { Package, Plus, RefreshCw, Search, Toolbox } from 'lucide-react';
import { Activity, useState, type SubmitEvent } from 'react';

type Props = {
    items: CatalogItem[];
    lines: SaleLine[];
    search: string;
    onAdd: (item: CatalogItem) => void;
};

function resetSearch() {
    router.get(
        index.url(),
        {},
        {
            only: ['catalog', 'search'],
            reset: ['catalog'],
            preserveState: true,
            preserveScroll: true,
            replace: true,
        },
    );
}
export function Catalog({ items, lines, search, onAdd }: Readonly<Props>) {
    const { money, quantity } = useErpFormatting();
    const [searching, setSearching] = useState(false);
    const quantities = new Map(lines.map((line) => [itemKey(line), milliunits(line)]));

    function submit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        const input = new FormData(event.currentTarget).get('search');
        const term = typeof input === 'string' ? input.trim() : '';
        router.get(index.url(), term ? { search: term } : {}, {
            only: ['catalog', 'search'],
            reset: ['catalog'],
            preserveState: true,
            preserveScroll: true,
            replace: true,
            onStart: () => setSearching(true),
            onFinish: () => setSearching(false),
        });
    }

    return (
        <Card className="min-w-0 lg:sticky lg:top-4">
            <CardHeader className="gap-3">
                <CardTitle>Products and services</CardTitle>
                <form role="search" onSubmit={submit} inert={searching} className="inert:opacity-50">
                    <InputGroup>
                        <InputGroupAddon>
                            <Search aria-hidden />
                        </InputGroupAddon>
                        <InputGroupInput
                            key={search}
                            type="search"
                            name="search"
                            aria-label="Search products and services"
                            maxLength={200}
                            defaultValue={search}
                            placeholder="Name or code"
                        />
                        <InputGroupAddon align="inline-end">
                            <InputGroupButton type="submit" variant="secondary" isDisabled={searching}>
                                <Activity mode={searching ? 'visible' : 'hidden'}>
                                    <Spinner />
                                </Activity>
                                Search
                            </InputGroupButton>
                            <InputGroupButton
                                type="button"
                                variant="secondary"
                                onClick={resetSearch}
                                size="icon-xs"
                                isDisabled={searching || !search?.length}
                                aria-label="Reset search"
                            >
                                <RefreshCw aria-hidden />
                            </InputGroupButton>
                        </InputGroupAddon>
                    </InputGroup>
                </form>
            </CardHeader>

            <CardContent key={search} className="max-h-80 overflow-y-auto lg:max-h-128 xl:max-h-160">
                {items.length === 0 ? (
                    <p role="status" className="py-8 text-center text-muted-foreground">
                        No products or services found.
                    </p>
                ) : (
                    <InfiniteScroll
                        data="catalog"
                        itemsElement="#sale-catalog"
                        preserveUrl
                        onlyNext
                        buffer={250}
                        loading={<Spinner className="mx-auto my-3" />}
                    >
                        <ItemGroup id="sale-catalog" className="gap-0 divide-y">
                            {items.map((item) => {
                                const key = itemKey(item);
                                const stock = item.stock_milliunits;
                                const unavailable = stock !== null && (quantities.get(key) ?? 0) >= stock;
                                const stockStatus = stock && stock > 0 ? 'secondary' : 'destructive';
                                const stockStatusVariant = stock === null ? 'outline' : stockStatus;

                                const stockAvailability =
                                    stock === null
                                        ? 'Service'
                                        : `${quantity.format(stock / 1000)} ${item.unit} in stock`;

                                return (
                                    <Item role="listitem" key={key} className="flex-nowrap rounded-none px-0 py-3">
                                        {item.image_url ? (
                                            <ItemMedia variant="image">
                                                <img
                                                    loading="lazy"
                                                    src={item.image_url}
                                                    alt={`Small preview of ${item.name}`}
                                                />
                                            </ItemMedia>
                                        ) : (
                                            <ItemMedia
                                                variant="icon"
                                                className="size-10 rounded-md bg-muted text-muted-foreground"
                                            >
                                                {item.type === 'service' ? (
                                                    <Toolbox aria-hidden />
                                                ) : (
                                                    <Package aria-hidden />
                                                )}
                                            </ItemMedia>
                                        )}
                                        <ItemContent className="min-w-0">
                                            <ItemTitle className="wrap-anywhere">{item.name}</ItemTitle>
                                            <ItemDescription className="text-xs wrap-anywhere">
                                                {item.code}
                                            </ItemDescription>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <strong className="text-base tabular-nums">
                                                    {money.format(item.sale_price_cents / 100)}
                                                </strong>

                                                <Badge variant={stockStatusVariant}>{stockAvailability}</Badge>
                                            </div>
                                        </ItemContent>
                                        <ItemActions>
                                            <TooltipTrigger>
                                                <Button
                                                    size="icon"
                                                    variant="outline"
                                                    aria-label={`Add ${item.name}`}
                                                    isDisabled={unavailable}
                                                    onPress={() => onAdd(item)}
                                                >
                                                    <Plus aria-hidden />
                                                </Button>
                                                <Tooltip>Add {item.name} to cart</Tooltip>
                                            </TooltipTrigger>
                                        </ItemActions>
                                    </Item>
                                );
                            })}
                        </ItemGroup>
                    </InfiniteScroll>
                )}
            </CardContent>
        </Card>
    );
}
