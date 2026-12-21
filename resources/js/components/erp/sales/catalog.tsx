import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group';
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@/components/ui/item';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Spinner } from '@/components/ui/spinner';
import { Tooltip, TooltipTrigger } from '@/components/ui/tooltip';
import { useErpFormatting } from '@/hooks/erp/use-erp-formatting';
import { itemKey, milliunits } from '@/lib/erp/sales';
import { index } from '@/routes/erp/sales';
import type { CatalogItem, SaleLine } from '@/types/erp/sales';
import { InfiniteScroll, router } from '@inertiajs/react';
import { Package, Plus, RefreshCw, Search, Toolbox } from 'lucide-react';
import { Activity, createContext, useContext, useMemo, useState, type SubmitEvent } from 'react';
import { GridList, GridListItem, ListLayout, Virtualizer } from 'react-aria-components';

type Props = {
    items: CatalogItem[];
    lines: SaleLine[];
    search: string;
    onAdd: (item: CatalogItem) => void;
};

const CatalogContext = createContext<{
    quantities: Map<string, number>;
    onAdd: Props['onAdd'];
    money: Intl.NumberFormat;
    quantity: Intl.NumberFormat;
} | null>(null);

function CatalogRow({ item }: Readonly<{ item: CatalogItem }>) {
    const catalog = useContext(CatalogContext);
    if (!catalog) throw new Error('CatalogRow must be used within Catalog.');

    const { quantities, onAdd, money, quantity } = catalog;
    const stock = item.stock_milliunits;
    const unavailable = stock !== null && (quantities.get(itemKey(item)) ?? 0) >= stock;
    const stockStatus = stock && stock > 0 ? 'secondary' : 'destructive';
    const stockStatusVariant = stock === null ? 'outline' : stockStatus;

    const stockAvailability = stock === null ? 'Service' : `${quantity.format(stock / 1000)} ${item.unit} in stock`;

    return (
        <Item className="flex-nowrap rounded-none px-0 py-3">
            {item.image_url ? (
                <ItemMedia variant="image">
                    <img loading="lazy" src={item.image_url} alt={`Small preview of ${item.name}`} />
                </ItemMedia>
            ) : (
                <ItemMedia variant="icon" className="size-10 rounded-md bg-muted text-muted-foreground">
                    {item.type === 'service' ? <Toolbox aria-hidden /> : <Package aria-hidden />}
                </ItemMedia>
            )}
            <ItemContent className="min-w-0">
                <ItemTitle className="wrap-anywhere">{item.name}</ItemTitle>
                <ItemDescription className="text-xs wrap-anywhere">{item.code}</ItemDescription>
                <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-base tabular-nums">{money.format(item.sale_price_cents / 100)}</strong>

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
}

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

    const catalogContext = useMemo(
        () => ({ quantities, onAdd, money, quantity }),
        [quantities, onAdd, money, quantity],
    );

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

            <CardContent key={search}>
                {items.length === 0 ? (
                    <p role="status" className="py-8 text-center text-muted-foreground">
                        No products or services found.
                    </p>
                ) : (
                    <CatalogContext value={catalogContext}>
                        <Virtualizer layout={ListLayout} layoutOptions={{ estimatedRowSize: 96 }} shouldObserveItemSize>
                            <GridList
                                aria-label="Products and services"
                                items={items}
                                className="max-h-80 lg:max-h-128 xl:max-h-160"
                                render={({ children, ...props }) => (
                                    <ScrollArea {...props}>
                                        <InfiniteScroll
                                            data="catalog"
                                            preserveUrl
                                            onlyNext
                                            buffer={250}
                                            loading={<Spinner className="mx-auto my-3" />}
                                        >
                                            {children}
                                        </InfiniteScroll>
                                    </ScrollArea>
                                )}
                            >
                                {(item) => (
                                    <GridListItem
                                        id={itemKey(item)}
                                        textValue={item.name}
                                        focusMode="child"
                                        className="border-t aria-[rowindex=1]:border-t-0"
                                    >
                                        <CatalogRow item={item} />
                                    </GridListItem>
                                )}
                            </GridList>
                        </Virtualizer>
                    </CatalogContext>
                )}
            </CardContent>
        </Card>
    );
}
