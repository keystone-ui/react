"use client";

import useEmblaCarousel, {
  type UseEmblaCarouselType,
} from "embla-carousel-react";
import {
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
} from "lucide-react";
import {
  type ComponentProps,
  type CSSProperties,
  createContext,
  type KeyboardEvent,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Button } from "./button";
import { cn, mergeClassName } from "./utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type CarouselApi = UseEmblaCarouselType[1];
type UseCarouselParameters = Parameters<typeof useEmblaCarousel>;
type CarouselOptions = UseCarouselParameters[0];
type CarouselPlugin = UseCarouselParameters[1];

interface CarouselProps {
  /**
   * When true, prev/next buttons are hidden by default and revealed on hover.
   * Arrow components read this from context and apply the appropriate classes.
   */
  autoHideArrows?: boolean;
  /**
   * Gap between slides. Accepts any CSS length value.
   * Set as `--carousel-gap` custom property on the root element.
   * @default "1rem"
   */
  gap?: string;
  /** Callback fired with the selected snap index when the active slide changes */
  onSlideChange?: (index: number) => void;
  opts?: CarouselOptions;
  orientation?: "horizontal" | "vertical";
  plugins?: CarouselPlugin;
  setApi?: (api: CarouselApi) => void;
}

type CarouselContextProps = {
  carouselRef: ReturnType<typeof useEmblaCarousel>[0];
  api: ReturnType<typeof useEmblaCarousel>[1];
  scrollPrev: () => void;
  scrollNext: () => void;
  canScrollPrev: boolean;
  canScrollNext: boolean;
  selectedIndex: number;
  slideCount: number;
  autoHideArrows: boolean;
} & Pick<CarouselProps, "orientation">;

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

const CarouselContext = createContext<CarouselContextProps | null>(null);

/**
 * Arrows are absolutely positioned against the first grid row of the root, which is
 * `CarouselContent`. That keeps them centered on the slide viewport when `CarouselDots`
 * or `CarouselCounter` adds height below. All four grid lines are required: an `auto`
 * end line on an absolutely positioned grid child resolves to the container's padding
 * edge, not to a single track.
 */
const CAROUSEL_ARROW_BASE =
  "absolute z-10 touch-manipulation rounded-full [grid-area:1/1/2/2]";

/**
 * `autoHideArrows`: hidden until the carousel is hovered or the arrow is
 * focused, and always shown where `hover:` cannot reveal it. The media query
 * is the exact opposite of base.css's hover gate (a mouse or trackpad), so a
 * phone, a pen and a hover-capable touch screen all get the arrows. The
 * space after `not` is required: `not(` is a function, and never matches.
 */
const AUTO_HIDE_ARROW =
  "opacity-0 [@media(not_((hover:hover)_and_(pointer:fine)))]:opacity-100 transition-[opacity,scale,background-color,color,border-color,box-shadow,outline-color] duration-(--duration-fast,125ms) focus-visible:opacity-100 group-hover/carousel:opacity-100";

/**
 * Whether a slide change should jump instead of glide. Embla scrolls with
 * its own physics, which the CSS `scroll-behavior` reset in base.css cannot
 * reach, so the arrows, the arrow keys and the dots pass Embla's `jump`
 * flag under reduced motion. A drag still follows the finger.
 */
function shouldJump(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function useCarousel() {
  const context = useContext(CarouselContext);
  if (!context) {
    throw new Error("useCarousel must be used within a <Carousel />");
  }
  return context;
}

// ---------------------------------------------------------------------------
// Carousel (root)
// ---------------------------------------------------------------------------

function Carousel({
  orientation = "horizontal",
  opts,
  setApi,
  plugins,
  onSlideChange,
  autoHideArrows = false,
  gap = "1rem",
  className,
  children,
  style,
  ...props
}: ComponentProps<"div"> & CarouselProps) {
  const [carouselRef, api] = useEmblaCarousel(
    {
      ...opts,
      axis: orientation === "horizontal" ? "x" : "y",
    },
    plugins
  );

  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [slideCount, setSlideCount] = useState(0);

  const onSelect = useCallback(
    (emblaApi: CarouselApi) => {
      if (!emblaApi) {
        return;
      }
      const index = emblaApi.selectedScrollSnap();
      setSelectedIndex(index);
      setCanScrollPrev(emblaApi.canScrollPrev());
      setCanScrollNext(emblaApi.canScrollNext());
      onSlideChange?.(index);
    },
    [onSlideChange]
  );

  const scrollPrev = useCallback(() => {
    api?.scrollPrev(shouldJump());
  }, [api]);

  const scrollNext = useCallback(() => {
    api?.scrollNext(shouldJump());
  }, [api]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        scrollPrev();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        scrollNext();
      }
    },
    [scrollPrev, scrollNext]
  );

  useEffect(() => {
    if (!(api && setApi)) {
      return;
    }
    setApi(api);
  }, [api, setApi]);

  useEffect(() => {
    if (!api) {
      return;
    }

    // Named so the cleanup can hand embla the same function it registered.
    // An inline arrow here was never removed and kept firing after unmount.
    const onReInit = (emblaApi: CarouselApi) => {
      if (!emblaApi) {
        return;
      }
      setSlideCount(emblaApi.scrollSnapList().length);
      onSelect(emblaApi);
    };

    setSlideCount(api.scrollSnapList().length);
    onSelect(api);

    api.on("reInit", onReInit);
    api.on("select", onSelect);

    return () => {
      api.off("select", onSelect);
      api.off("reInit", onReInit);
    };
  }, [api, onSelect]);

  // Memoised so consumers of `useCarousel()` do not re-render every time the
  // root does; everything in it is state, a stable callback or a prop.
  const contextValue = useMemo<CarouselContextProps>(
    () => ({
      carouselRef,
      api,
      orientation,
      scrollPrev,
      scrollNext,
      canScrollPrev,
      canScrollNext,
      selectedIndex,
      slideCount,
      autoHideArrows,
    }),
    [
      carouselRef,
      api,
      orientation,
      scrollPrev,
      scrollNext,
      canScrollPrev,
      canScrollNext,
      selectedIndex,
      slideCount,
      autoHideArrows,
    ]
  );

  return (
    <CarouselContext.Provider value={contextValue}>
      {/* biome-ignore lint/a11y/useSemanticElements: carousel wrapper exposes role="region" with aria-roledescription */}
      <div
        aria-roledescription="carousel"
        className={cn("group/carousel relative grid grid-cols-1", className)}
        data-slot="carousel"
        onKeyDownCapture={handleKeyDown}
        role="region"
        style={{ "--carousel-gap": gap, ...style } as CSSProperties}
        {...props}
      >
        {children}
      </div>
    </CarouselContext.Provider>
  );
}

// ---------------------------------------------------------------------------
// CarouselContent
// ---------------------------------------------------------------------------

function CarouselContent({
  className,
  mask = false,
  style,
  ...props
}: ComponentProps<"div"> & {
  /**
   * When true, applies a CSS `mask-image` fade on edges that have
   * more content to scroll to. The fade width is controlled by the
   * `--carousel-mask-width` CSS variable (default `4rem`).
   */
  mask?: boolean;
}) {
  const { carouselRef, orientation, canScrollPrev, canScrollNext } =
    useCarousel();

  const maskStyle = useMemo<CSSProperties | undefined>(() => {
    if (!mask) {
      return;
    }
    const w = "var(--carousel-mask-width, 4rem)";
    const dir = orientation === "horizontal" ? "to right" : "to bottom";
    let value: string | undefined;

    if (canScrollPrev && canScrollNext) {
      value = `linear-gradient(${dir}, transparent, black ${w}, black calc(100% - ${w}), transparent)`;
    } else if (canScrollPrev) {
      value = `linear-gradient(${dir}, transparent, black ${w})`;
    } else if (canScrollNext) {
      value = `linear-gradient(${dir}, black calc(100% - ${w}), transparent)`;
    }

    if (!value) {
      return;
    }
    return {
      maskImage: value,
      WebkitMaskImage: value,
    };
  }, [mask, orientation, canScrollPrev, canScrollNext]);

  return (
    <div
      className="overflow-hidden"
      data-slot="carousel-content"
      ref={carouselRef}
      style={{ ...maskStyle, ...style }}
    >
      <div
        className={cn(
          "flex",
          // Embla owns the drag axis; hand the other axis (and pinch) back to
          // the browser so a swipe across the track still scrolls the page.
          orientation === "horizontal"
            ? "touch-pan-y touch-pinch-zoom [margin-inline-start:calc(var(--carousel-gap)*-1)]"
            : "touch-pan-x touch-pinch-zoom flex-col [margin-top:calc(var(--carousel-gap)*-1)]",
          className
        )}
        {...props}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// CarouselItem
// ---------------------------------------------------------------------------

function CarouselItem({ className, ...props }: ComponentProps<"div">) {
  const { orientation } = useCarousel();

  return (
    // biome-ignore lint/a11y/useSemanticElements: slide is a group, not a list/listitem
    <div
      aria-roledescription="slide"
      className={cn(
        "min-w-0 shrink-0 grow-0 basis-full",
        orientation === "horizontal"
          ? "[padding-inline-start:var(--carousel-gap)]"
          : "[padding-top:var(--carousel-gap)]",
        className
      )}
      data-slot="carousel-item"
      role="group"
      {...props}
    />
  );
}

// ---------------------------------------------------------------------------
// CarouselPrevious
// ---------------------------------------------------------------------------

function CarouselPrevious({
  className,
  variant = "outline",
  size = "icon-xs",
  ...props
}: ComponentProps<typeof Button>) {
  const { orientation, scrollPrev, canScrollPrev, autoHideArrows } =
    useCarousel();

  return (
    <Button
      className={mergeClassName(
        cn(
          CAROUSEL_ARROW_BASE,
          orientation === "horizontal"
            ? "top-1/2 -left-8 -translate-y-1/2"
            : "-top-8 left-1/2 -translate-x-1/2 rotate-90",
          autoHideArrows && AUTO_HIDE_ARROW
        ),
        className
      )}
      data-slot="carousel-previous"
      disabled={!canScrollPrev}
      onClick={scrollPrev}
      size={size}
      variant={variant}
      {...props}
    >
      <ChevronLeftIcon />
      <span className="sr-only">Previous slide</span>
    </Button>
  );
}

// ---------------------------------------------------------------------------
// CarouselNext
// ---------------------------------------------------------------------------

function CarouselNext({
  className,
  variant = "outline",
  size = "icon-xs",
  ...props
}: ComponentProps<typeof Button>) {
  const { orientation, scrollNext, canScrollNext, autoHideArrows } =
    useCarousel();

  return (
    <Button
      className={mergeClassName(
        cn(
          CAROUSEL_ARROW_BASE,
          orientation === "horizontal"
            ? "top-1/2 -right-8 -translate-y-1/2"
            : "-bottom-8 left-1/2 -translate-x-1/2 rotate-90",
          autoHideArrows && AUTO_HIDE_ARROW
        ),
        className
      )}
      data-slot="carousel-next"
      disabled={!canScrollNext}
      onClick={scrollNext}
      size={size}
      variant={variant}
      {...props}
    >
      <ChevronRightIcon />
      <span className="sr-only">Next slide</span>
    </Button>
  );
}

// ---------------------------------------------------------------------------
// CarouselDots
// ---------------------------------------------------------------------------

function CarouselDots({ className, ...props }: ComponentProps<"div">) {
  const { api, selectedIndex, slideCount } = useCarousel();

  // Embla counts the scroll snaps once it mounts: until then (the server
  // render included) `slideCount` is 0. The row is always there, one dot tall,
  // so the carousel neither grows when the dots arrive after hydration nor
  // shrinks when the slides all fit in view (one snap, which needs no dots).
  const dotCount = slideCount > 1 ? slideCount : 0;

  return (
    // A long gallery wraps its dots onto more rows instead of squeezing
    // them to slivers with overlapping hit areas. 16px between rows: each
    // dot's hit area reaches 8px above and below it.
    <div
      className={cn(
        "mt-3 flex min-h-2 flex-wrap items-center justify-center gap-x-1.5 gap-y-4",
        className
      )}
      data-slot="carousel-dots"
      {...props}
    >
      {Array.from({ length: dotCount }).map((_, index) => (
        <button
          aria-label={`Go to slide ${index + 1}`}
          className={cn(
            // 8px dot, 24px-tall hit area. Horizontally the pseudo stops at
            // the gap midpoint (3px each side) so a neighbour never steals
            // taps that land on this dot's visible pixels.
            // A press darkens the dot as hover does (the feedback on a
            // phone) in place of the browser's tap flash.
            "relative h-2 shrink-0 cursor-pointer touch-manipulation rounded-full transition-[width,background-color,outline-color] duration-(--duration-base,180ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1)) [-webkit-tap-highlight-color:transparent] after:absolute after:-inset-x-[3px] after:-inset-y-2 focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2",
            index === selectedIndex
              ? "w-4 bg-foreground"
              : "w-2 bg-foreground/25 hover:bg-foreground/50 active:bg-foreground/50"
          )}
          data-active={index === selectedIndex || undefined}
          // biome-ignore lint/suspicious/noArrayIndexKey: position is identity for slide dot indicators
          key={index}
          onClick={() => api?.scrollTo(index, shouldJump())}
          type="button"
        />
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// CarouselCounter
// ---------------------------------------------------------------------------

function CarouselCounter({ className, ...props }: ComponentProps<"div">) {
  const { selectedIndex, slideCount } = useCarousel();

  // As with the dots: until embla has counted the snaps, and when there is
  // only one, a non-breaking space holds the line the count takes.
  return (
    <div
      className={cn(
        "mt-3 text-center text-muted-foreground text-sm tabular-nums",
        className
      )}
      data-slot="carousel-counter"
      {...props}
    >
      {slideCount > 1 ? (
        <>
          {selectedIndex + 1} / {slideCount}
        </>
      ) : (
        " "
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

export {
  Carousel,
  type CarouselApi,
  CarouselContent,
  CarouselCounter,
  CarouselDots,
  CarouselItem,
  CarouselNext,
  type CarouselOptions,
  type CarouselPlugin,
  CarouselPrevious,
  useCarousel,
};
