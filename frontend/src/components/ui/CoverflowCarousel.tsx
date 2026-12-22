import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef, type ReactNode } from 'react';
import type { Swiper as SwiperInstance } from 'swiper';
import { Autoplay, EffectCoverflow, Keyboard, Mousewheel, Navigation, Pagination } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import 'swiper/css';
import 'swiper/css/effect-coverflow';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import { cn } from '@/lib/utils';

interface CoverflowCarouselProps<T> {
  items: T[];
  renderItem: (item: T, index: number) => ReactNode;
  keyExtractor: (item: T, index: number) => string | number;
  className?: string;
  slideWidth?: number;
  showPagination?: boolean;
  showNavigation?: boolean;
  loop?: boolean;
  autoplay?: boolean;
  onActiveIndexChange?: (realIndex: number) => void;
}

/**
 * 3D Coverflow Carousel with full Mousewheel scrolling, Keyboard arrows,
 * click-to-slide on side cards, grab cursor, and prev/next buttons.
 */
export function CoverflowCarousel<T>({
  items,
  renderItem,
  keyExtractor,
  className,
  slideWidth = 310,
  showPagination = true,
  showNavigation = true,
  loop = true,
  autoplay = false,
  onActiveIndexChange,
}: CoverflowCarouselProps<T>) {
  const swiperRef = useRef<SwiperInstance | null>(null);
  const canLoop = loop && items.length >= 4;

  const css = `
    .lingoverse-coverflow {
      width: 100%;
      padding-top: 16px !important;
      padding-bottom: 52px !important;
    }
    .lingoverse-coverflow .swiper-slide {
      width: ${slideWidth}px;
      height: auto;
      transition: transform 0.35s ease;
    }
    .lingoverse-coverflow .swiper-pagination-bullet {
      background-color: rgba(255, 255, 255, 0.3) !important;
      width: 8px;
      height: 8px;
      opacity: 1 !important;
      transition: all 0.25s ease;
    }
    .lingoverse-coverflow .swiper-pagination-bullet-active {
      background: linear-gradient(90deg, #8b5cf6, #ec4899, #f59e0b) !important;
      width: 24px;
      border-radius: 999px;
      box-shadow: 0 0 12px rgba(139, 92, 246, 0.7);
    }
    .lingoverse-coverflow .swiper-slide-shadow-left,
    .lingoverse-coverflow .swiper-slide-shadow-right {
      border-radius: 1.25rem;
    }
  `;

  return (
    <motion.div
      initial={{ opacity: 0, translateY: 16 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{ duration: 0.35 }}
      className={cn('relative mx-auto w-full px-2 sm:px-6', className)}
    >
      <style>{css}</style>

      <Swiper
        dir="ltr"
        onSwiper={(sw) => {
          swiperRef.current = sw;
        }}
        spaceBetween={18}
        autoplay={autoplay ? { delay: 2600, disableOnInteraction: true } : false}
        effect="coverflow"
        grabCursor={true}
        slideToClickedSlide={true}
        mousewheel={{ forceToAxis: false, sensitivity: 1, releaseOnEdges: true }}
        keyboard={{ enabled: true }}
        slidesPerView="auto"
        centeredSlides={true}
        loop={canLoop}
        coverflowEffect={{
          rotate: 34,
          stretch: 0,
          depth: 120,
          modifier: 1,
          slideShadows: true,
        }}
        pagination={showPagination ? { clickable: true } : false}
        onSlideChange={(swiper) => onActiveIndexChange?.(swiper.realIndex)}
        className="lingoverse-coverflow"
        modules={[EffectCoverflow, Autoplay, Pagination, Navigation, Mousewheel, Keyboard]}
      >
        {items.map((item, index) => (
          <SwiperSlide key={keyExtractor(item, index)}>{renderItem(item, index)}</SwiperSlide>
        ))}
      </Swiper>

      {showNavigation && items.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous slide"
            onClick={() => swiperRef.current?.slidePrev()}
            className="glass-panel absolute left-1 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-white transition hover:border-violet-400/60 hover:bg-violet-500/25"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            aria-label="Next slide"
            onClick={() => swiperRef.current?.slideNext()}
            className="glass-panel absolute right-1 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-white transition hover:border-violet-400/60 hover:bg-violet-500/25"
          >
            <ChevronRight size={20} />
          </button>
        </>
      )}
    </motion.div>
  );
}
