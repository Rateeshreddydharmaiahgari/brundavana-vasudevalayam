import { useEffect, useState } from 'react';
import { Calendar, Clock, Sparkles, MapPin, Users, CheckCircle2 } from 'lucide-react';
import PageHero from '@/components/common/PageHero';
import SectionHeader from '@/components/common/SectionHeader';
import { CardSkeletonGrid, EmptyState } from '@/components/common/LoadingState';
import { fetchPublishedEvents, fetchPublishedFestivals } from '@/services/templeService';
import type { Festival, TempleEvent } from '@/types/database';
import { formatDate, resolveAssetUrl } from '@/utils/formatters';

export default function FestivalsPage() {
  const [festivals, setFestivals] = useState<Festival[]>([]);
  const [events, setEvents] = useState<TempleEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');

  useEffect(() => {
    Promise.all([fetchPublishedFestivals(), fetchPublishedEvents()])
      .then(([f, e]) => {
        setFestivals(f);
        setEvents(e);
      })
      .finally(() => setLoading(false));
  }, []);

  const upcomingFestivals = festivals.filter((f) => f.status !== 'completed');
  const pastFestivals = festivals.filter((f) => f.status === 'completed');
  const upcomingEvents = events.filter((e) => e.status === 'upcoming');
  const pastEvents = events.filter((e) => e.status === 'completed');

  const visibleFestivals = tab === 'upcoming' ? upcomingFestivals : pastFestivals;
  const visibleEvents = tab === 'upcoming' ? upcomingEvents : pastEvents;

  return (
    <div>
      <PageHero
        eyebrow="Sacred Calendar"
        title="Festivals & Temple Events"
        description="Stay informed of upcoming Utsavams, Ekadashi celebrations, special poojas, and devotional gatherings managed directly by the temple administration."
        backgroundImage="/images/festival-deepotsavam.jpg"
      />

      <section className="py-16 bg-[#FFF9ED]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Tab Switcher */}
          <div className="flex justify-center mb-12">
            <div className="inline-flex rounded-2xl bg-[#F6ECD7] p-1.5 border border-[#D5A34B]/30">
              <button
                type="button"
                onClick={() => setTab('upcoming')}
                className={`rounded-xl px-6 py-2.5 text-sm font-semibold transition cursor-pointer ${
                  tab === 'upcoming'
                    ? 'bg-[#49301D] text-[#FFF9ED] shadow'
                    : 'text-[#49301D] hover:text-[#2D1B10]'
                }`}
              >
                Upcoming Festivals ({upcomingFestivals.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('past')}
                className={`rounded-xl px-6 py-2.5 text-sm font-semibold transition cursor-pointer ${
                  tab === 'past'
                    ? 'bg-[#49301D] text-[#FFF9ED] shadow'
                    : 'text-[#49301D] hover:text-[#2D1B10]'
                }`}
              >
                Past Events Archive ({pastFestivals.length})
              </button>
            </div>
          </div>

          <SectionHeader
            eyebrow={tab === 'upcoming' ? 'Upcoming Utsavams' : 'Sacred Memories'}
            title={tab === 'upcoming' ? 'Major Temple Festivals' : 'Completed Festivals Gallery'}
          />

          {loading ? (
            <CardSkeletonGrid count={3} />
          ) : visibleFestivals.length === 0 ? (
            <EmptyState
              title={tab === 'upcoming' ? 'No Upcoming Festivals Listed' : 'No Past Festivals Yet'}
              description="Temple administrators can publish new festival schedules anytime from the Admin Portal."
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {visibleFestivals.map((fest) => (
                <article
                  key={fest.id}
                  className="temple-card rounded-2xl overflow-hidden flex flex-col"
                >
                  <div className="relative h-60 bg-[#2D1B10]">
                    <img
                      src={resolveAssetUrl(fest.image_url, '/images/festival-deepotsavam.jpg')}
                      alt={fest.title}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute top-3 left-3 flex flex-wrap gap-2">
                      <span className="rounded-lg bg-[#2D1B10]/90 border border-[#D5A34B]/50 px-3 py-1 text-xs font-semibold text-[#D5A34B] inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatDate(fest.start_date)}
                        {fest.end_date && fest.end_date !== fest.start_date
                          ? ` – ${formatDate(fest.end_date)}`
                          : ''}
                      </span>
                      <span className="rounded-lg bg-white/90 px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-[#49301D]">
                        {fest.status}
                      </span>
                    </div>
                  </div>
                  <div className="p-6 sm:p-7 flex-1 flex flex-col space-y-4">
                    <h3 className="font-serif text-2xl font-bold text-[#2D1B10]">{fest.title}</h3>
                    <p className="text-sm text-[#49301D]/85 leading-relaxed">{fest.description}</p>

                    <div className="space-y-2.5 pt-2 text-xs sm:text-sm text-[#49301D]/85 border-t border-[#D5A34B]/20">
                      {fest.timings && (
                        <div className="flex items-start gap-2">
                          <Clock className="h-4 w-4 text-[#B88945] shrink-0 mt-0.5" />
                          <span>
                            <strong>Timings:</strong> {fest.timings}
                          </span>
                        </div>
                      )}
                      {fest.special_pooja_info && (
                        <div className="flex items-start gap-2">
                          <Sparkles className="h-4 w-4 text-[#B88945] shrink-0 mt-0.5" />
                          <span>
                            <strong>Special Pooja:</strong> {fest.special_pooja_info}
                          </span>
                        </div>
                      )}
                      {fest.participation_info && (
                        <div className="flex items-start gap-2">
                          <Users className="h-4 w-4 text-[#B88945] shrink-0 mt-0.5" />
                          <span>
                            <strong>Participation:</strong> {fest.participation_info}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Devotional Events Schedule */}
      <section className="py-16 bg-[#F6ECD7]/55 border-t border-[#D5A34B]/20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Community Programs"
            title={tab === 'upcoming' ? 'Upcoming Devotional Events' : 'Past Devotional Events'}
            subtitle="Bhajans, Annadanam drives, and special worship gatherings."
          />

          {visibleEvents.length === 0 ? (
            <EmptyState
              title="No Events in This View"
              description="Check back soon for updated temple event announcements."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {visibleEvents.map((ev) => (
                <div key={ev.id} className="temple-card rounded-2xl p-6 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF9ED] border border-[#D5A34B]/40 px-3 py-1 text-xs font-semibold text-[#49301D]">
                      <Calendar className="h-3.5 w-3.5 text-[#B88945]" />
                      {formatDate(ev.event_date)}
                    </span>
                    {ev.registration_required && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Registration / Coordination
                      </span>
                    )}
                  </div>
                  <h3 className="font-serif text-xl font-bold text-[#2D1B10]">{ev.title}</h3>
                  <p className="text-sm text-[#49301D]/80">{ev.description}</p>
                  <div className="mt-1 space-y-1.5 text-xs text-[#49301D]/80">
                    {ev.event_timings && (
                      <div className="flex items-center gap-2">
                        <Clock className="h-3.5 w-3.5 text-[#B88945]" />
                        <span>{ev.event_timings}</span>
                      </div>
                    )}
                    {ev.location && (
                      <div className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 text-[#B88945]" />
                        <span>{ev.location}</span>
                      </div>
                    )}
                    {ev.registration_info && (
                      <p className="pt-1 text-[#49301D]/75 italic">{ev.registration_info}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
