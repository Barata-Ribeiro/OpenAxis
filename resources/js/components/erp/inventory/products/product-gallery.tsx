import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import type { ProductImage } from '@/types/erp/products';
import { ImageOffIcon } from 'lucide-react';
import { useState } from 'react';

export function ProductGallery({ name, images }: Readonly<{ name: string; images: ProductImage[] }>) {
    const photos = images.filter((image): image is ProductImage & { url: string } => Boolean(image.url));

    if (photos.length === 0) {
        return (
            <div className="overflow-hidden rounded-lg border bg-muted">
                <PhotoPlaceholder>No product images</PhotoPlaceholder>
            </div>
        );
    }

    return (
        <Carousel
            aria-label={`Photos of ${name}`}
            opts={{ breakpoints: { '(prefers-reduced-motion: reduce)': { duration: 0 } } }}
            className="flex flex-col gap-3 overflow-hidden rounded-lg border bg-muted"
        >
            <CarouselContent>
                {photos.map(({ id, url }, index) => (
                    <CarouselItem key={id} aria-label={`${index + 1} of ${photos.length}`}>
                        <ProductPhoto key={url} src={url} name={name} first={index === 0} />
                    </CarouselItem>
                ))}
            </CarouselContent>
            {photos.length > 1 && (
                <div className="flex justify-center gap-2 px-3 pb-3">
                    <CarouselPrevious className="static" size="icon" />
                    <CarouselNext className="static" size="icon" />
                </div>
            )}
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
        <div className="flex aspect-square flex-col items-center justify-center gap-2 p-4 text-muted-foreground">
            <ImageOffIcon aria-hidden="true" className="size-8" />
            <p className="text-sm">{children}</p>
        </div>
    );
}
