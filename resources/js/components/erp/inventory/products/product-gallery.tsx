import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import type { ProductImage } from '@/types/erp/products';
import { ImageOffIcon } from 'lucide-react';
import { Activity, useState } from 'react';

export function ProductGallery({ name, images }: Readonly<{ name: string; images: ProductImage[] }>) {
    const photos = images.filter((image): image is ProductImage & { url: string } => Boolean(image.url));

    if (photos.length === 0) {
        return (
            <div className="h-full overflow-hidden border bg-muted">
                <PhotoPlaceholder>No product images</PhotoPlaceholder>
            </div>
        );
    }

    return (
        <Carousel
            aria-label={`Photos of ${name}`}
            opts={{ breakpoints: { '(prefers-reduced-motion: reduce)': { duration: 0 } } }}
            className="relative flex h-full flex-col justify-center gap-3 overflow-hidden border bg-muted"
        >
            <CarouselContent>
                {photos.map(({ id, url }, index) => (
                    <CarouselItem key={id} aria-label={`${index + 1} of ${photos.length}`}>
                        <ProductPhoto key={url} src={url} name={name} first={index === 0} />
                    </CarouselItem>
                ))}
            </CarouselContent>

            <Activity mode={photos.length > 1 ? 'visible' : 'hidden'}>
                <div className="pointer-events-none absolute inset-0 z-10">
                    <CarouselPrevious className="pointer-events-auto left-3" size="icon" />
                    <CarouselNext className="pointer-events-auto right-3" size="icon" />
                </div>
            </Activity>
        </Carousel>
    );
}

function ProductPhoto({ src, name, first }: Readonly<{ src: string; name: string; first: boolean }>) {
    const [failed, setFailed] = useState(false);

    if (failed) return <PhotoPlaceholder>Image unavailable</PhotoPlaceholder>;

    return (
        <img
            className="aspect-square w-full object-contain"
            src={src}
            alt={name}
            loading={first ? 'eager' : 'lazy'}
            onError={() => setFailed(true)}
        />
    );
}

function PhotoPlaceholder({ children }: Readonly<{ children: string }>) {
    return (
        <Empty className="h-full bg-muted py-16">
            <EmptyHeader>
                <EmptyMedia variant="icon">
                    <ImageOffIcon aria-hidden="true" className="size-8" />
                </EmptyMedia>
                <EmptyTitle>Oops!</EmptyTitle>
                <EmptyDescription>{children}</EmptyDescription>
            </EmptyHeader>
        </Empty>
    );
}
