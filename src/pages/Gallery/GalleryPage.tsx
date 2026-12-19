import { useEffect, useState, useCallback } from 'react';
import { X, ChevronLeft, ChevronRight, PlayCircle, ZoomIn } from 'lucide-react';
import PageHero from '@/components/common/PageHero';
import { CardSkeletonGrid, EmptyState } from '@/components/common/LoadingState';
import { fetchPublishedGallery } from '@/services/templeService';
import type { GalleryCategory, GalleryItem } from '@/types/database';
import { resolveAssetUrl } from '@/utils/formatters';

const CATEGORIES: Array<'All' | GalleryCategory> = [
  'All',
  'Temple',
  'Festivals',
  'Pooja',
  'Devotional Events',
  'Videos',
];

export default function GalleryPage() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<'All' | GalleryCategory>('All');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    fetchPublishedGallery()
      .then(setItems)
      .finally(() => setLoading(false));
  }, []);

  const filtered =
    selectedCategory === 'All'
      ? items
      : items.filter((item) => item.category === selectedCategory);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (lightboxIdx === null) return;
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight') {
        setLightboxIdx((prev) => (prev === null ? null : (prev + 1) % filtered.length));
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIdx((prev) =>
          prev === null ? null : (prev - 1 + filtered.length) % filtered.length,
        );
      }
    },
    [lightboxIdx, filtered.length],
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const activeItem = lightboxIdx !== null ? filtered[lightboxIdx] : null;

  return (
    <div>
      <PageHero
        eyebrow="Sacred Moments"
        title="Temple Photo & Video Gallery"
        description="Explore architectural photography, festival illuminations, pooja offerings, and devotional events uploaded by the temple administration."
        backgroundImage="/images/hero-temple.jpg"
      />

      <section className="py-16 bg-[#FFF9ED]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 mb-12">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  setLightboxIdx(null);
                }}
                className={`rounded-full px-5 py-2 text-sm font-medium transition cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-[#49301D] text-[#FFF9ED] shadow-md'
                    : 'bg-white border border-[#D5A34B]/35 text-[#49301D] hover:bg-[#D5A34B]/15'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {loading ? (
            <CardSkeletonGrid count={6} />
          ) : filtered.length === 0 ? (
            <EmptyState
              title="No Gallery Items in This Category"
              description="Temple administrators can upload new photographs or videos to this category from the Admin Portal."
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLightboxIdx(idx)}
                  className="group text-left temple-card rounded-2xl overflow-hidden cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#D5A34B]"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-[#2D1B10]">
                    <img
                      src={resolveAssetUrl(item.thumbnail_url || item.media_url, '/images/hero-temple.jpg')}
                      alt={item.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-[#2D1B10]/0 group-hover:bg-[#2D1B10]/35 transition flex items-center justify-center">
                      {item.media_type === 'video' ? (
                        <PlayCircle className="h-12 w-12 text-[#FFF9ED] opacity-90 drop-shadow-lg" />
                      ) : (
                        <ZoomIn className="h-9 w-9 text-[#FFF9ED] opacity-0 group-hover:opacity-100 transition" />
                      )}
                    </div>
                    <span className="absolute top-3 left-3 rounded-full bg-[#2D1B10]/85 border border-[#D5A34B]/40 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#D5A34B]">
                      {item.category}
                    </span>
                  </div>
                  <div className="p-5">
                    <h3 className="font-serif text-lg font-bold text-[#2D1B10]">{item.title}</h3>
                    {item.description && (
                      <p className="mt-1.5 text-xs sm:text-sm text-[#49301D]/75 line-clamp-2">
                        {item.description}
                      </p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Lightbox Modal */}
      {activeItem && lightboxIdx !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            aria-label="Close lightbox"
            className="absolute top-5 right-5 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25 cursor-pointer"
          >
            <X className="h-6 w-6" />
          </button>

          {filtered.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setLightboxIdx((lightboxIdx - 1 + filtered.length) % filtered.length)
                }
                aria-label="Previous image"
                className="absolute left-4 sm:left-6 rounded-full bg-white/15 p-3 text-white hover:bg-white/25 cursor-pointer"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={() => setLightboxIdx((lightboxIdx + 1) % filtered.length)}
                aria-label="Next image"
                className="absolute right-4 sm:right-6 rounded-full bg-white/15 p-3 text-white hover:bg-white/25 cursor-pointer"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}

          <div className="max-w-4xl w-full flex flex-col items-center">
            {activeItem.media_type === 'video' ? (
              <div className="w-full aspect-video rounded-2xl overflow-hidden bg-black border border-[#D5A34B]/40">
                <iframe
                  title={activeItem.title}
                  src={activeItem.media_url}
                  className="w-full h-full"
                  allowFullScreen
                />
              </div>
            ) : (
              <img
                src={resolveAssetUrl(activeItem.media_url, '/images/hero-temple.jpg')}
                alt={activeItem.title}
                className="max-h-[75vh] w-auto rounded-2xl border border-[#D5A34B]/40 shadow-2xl object-contain"
              />
            )}
            <div className="mt-4 text-center max-w-2xl">
              <div className="text-xs uppercase tracking-[0.2em] text-[#D5A34B]">
                {activeItem.category} · {lightboxIdx + 1} / {filtered.length}
              </div>
              <h3 className="mt-1 font-serif text-xl sm:text-2xl font-bold text-[#FFF9ED]">
                {activeItem.title}
              </h3>
              {activeItem.description && (
                <p className="mt-1.5 text-sm text-[#FFF9ED]/80">{activeItem.description}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
