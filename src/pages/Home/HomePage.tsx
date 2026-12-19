import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Calendar,
  Clock,
  Flame,
  Heart,
  MapPin,
  Phone,
  Mail,
  Sparkles,
  CheckCircle2,
  Images,
  ExternalLink,
} from 'lucide-react';
import SectionHeader from '@/components/common/SectionHeader';
import { CardSkeletonGrid } from '@/components/common/LoadingState';
import { useTemple } from '@/context/TempleContext';
import {
  fetchActiveDarshanam,
  fetchActiveSevas,
  fetchPublishedFestivals,
  fetchPublishedGallery,
} from '@/services/templeService';
import type { DarshanamCategory, Festival, GalleryItem, SevaService } from '@/types/database';
import { formatDate, formatINR, resolveAssetUrl } from '@/utils/formatters';

export default function HomePage() {
  const { settings, timings } = useTemple();
  const [sevas, setSevas] = useState<SevaService[]>([]);
  const [darshanamList, setDarshanamList] = useState<DarshanamCategory[]>([]);
  const [festivals, setFestivals] = useState<Festival[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchActiveSevas().catch(() => []),
      fetchActiveDarshanam().catch(() => []),
      fetchPublishedFestivals().catch(() => []),
      fetchPublishedGallery(6).catch(() => []),
    ]).then(([sevaData, darData, festData, galData]) => {
      if (!active) return;
      setSevas(sevaData);
      setDarshanamList(darData);
      setFestivals(festData.filter((f) => f.status !== 'completed').slice(0, 3));
      setGallery(galData);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const featuredSevas = sevas.filter((s) => s.is_featured).slice(0, 4);
  const displaySevas = featuredSevas.length > 0 ? featuredSevas : sevas.slice(0, 4);

  return (
    <div>
      {/* 1. HERO SECTION */}
      <section className="relative min-h-[82vh] flex items-center overflow-hidden bg-[#2D1B10]">
        <img
          src={resolveAssetUrl(settings?.hero_image_url, '/images/hero-temple.jpg')}
          alt={settings?.temple_name || 'Brundavana Vasudevalayam'}
          className="absolute inset-0 h-full w-full object-cover object-center scale-[1.01]"
        />
        <div className="temple-hero-overlay absolute inset-0" />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 lg:py-28 w-full">
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65 }}
            className="max-w-3xl"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-[#D5A34B]/45 bg-[#2D1B10]/60 backdrop-blur-md px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#D5A34B]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{settings?.hero_subheading || 'BRUNDAVANA VASUDEVALAYAM'}</span>
            </div>

            <h1 className="mt-6 font-serif text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.12] text-[#FFF9ED]">
              {settings?.hero_heading || 'Experience Divine Peace & Blessings'}
            </h1>

            <p className="mt-5 text-base sm:text-lg text-[#FFF9ED]/88 leading-relaxed max-w-2xl">
              {settings?.hero_welcome_message}
            </p>

            {/* Primary Action Buttons */}
            <div className="mt-9 flex flex-wrap gap-3.5">
              <Link
                to="/seva"
                className="btn-primary-gold inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm sm:text-base"
              >
                <Flame className="h-4 w-4" />
                <span>Explore Seva</span>
              </Link>
              <Link
                to="/darshanam"
                className="inline-flex items-center gap-2 rounded-xl border border-[#D5A34B]/70 bg-[#2D1B10]/55 backdrop-blur-sm px-6 py-3.5 text-sm sm:text-base font-medium text-[#FFF9ED] hover:bg-[#D5A34B]/20 transition"
              >
                <span>Book Darshanam</span>
                <ArrowRight className="h-4 w-4 text-[#D5A34B]" />
              </Link>
              <Link
                to="/festivals"
                className="inline-flex items-center gap-2 rounded-xl border border-[#FFF9ED]/30 bg-white/10 backdrop-blur-sm px-5 py-3.5 text-sm sm:text-base font-medium text-[#FFF9ED] hover:bg-white/20 transition"
              >
                <span>View Festivals</span>
              </Link>
              <Link
                to="/donate"
                className="inline-flex items-center gap-2 rounded-xl border border-[#FFF9ED]/30 bg-white/10 backdrop-blur-sm px-5 py-3.5 text-sm sm:text-base font-medium text-[#FFF9ED] hover:bg-[#D5A34B]/25 hover:border-[#D5A34B] transition"
              >
                <Heart className="h-4 w-4 text-[#D5A34B]" />
                <span>Donate Now</span>
              </Link>
            </div>
          </motion.div>

          {/* Subtle Temple Highlights Strip */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="mt-14 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-4xl"
          >
            {[
              {
                label: 'Daily Worship & Timings',
                value: timings[0]
                  ? `${timings[0].start_time}${timings[0].end_time ? ` – ${timings[0].end_time}` : ''}`
                  : 'Managed Live',
                to: '/darshanam',
              },
              {
                label: 'Sacred Sevas & Poojas',
                value: `${sevas.length || 5} Active Offerings`,
                to: '/seva',
              },
              {
                label: 'Temple Office & Directions',
                value: 'Plan Your Visit',
                to: '/contact',
              },
            ].map((item) => (
              <Link
                key={item.label}
                to={item.to}
                className="group rounded-2xl border border-[#D5A34B]/30 bg-[#2D1B10]/65 backdrop-blur-md p-4 hover:border-[#D5A34B] transition"
              >
                <div className="text-[11px] uppercase tracking-[0.2em] text-[#D5A34B]">
                  {item.label}
                </div>
                <div className="mt-1 flex items-center justify-between text-sm font-medium text-[#FFF9ED]">
                  <span>{item.value}</span>
                  <ArrowRight className="h-4 w-4 text-[#D5A34B] group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            ))}
          </motion.div>
        </div>
      </section>

      {/* 2. ABOUT TEMPLE INTRODUCTION */}
      <section className="py-20 bg-[#FFF9ED]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6">
              <div className="relative">
                <div className="absolute -inset-3 rounded-3xl border border-[#D5A34B]/35 -z-0 hidden sm:block" />
                <img
                  src={resolveAssetUrl(settings?.about_image_url, '/images/about-temple.jpg')}
                  alt="Brundavana Vasudevalayam Mandapam"
                  loading="lazy"
                  className="relative z-10 w-full h-[380px] sm:h-[440px] object-cover rounded-2xl shadow-xl"
                />
              </div>
            </div>

            <div className="lg:col-span-6">
              <SectionHeader
                eyebrow="Sacred Heritage"
                title={`About ${settings?.temple_name || 'Brundavana Vasudevalayam'}`}
                align="left"
              />
              <p className="text-[#49301D]/90 leading-relaxed text-base">
                {settings?.about_intro}
              </p>
              <p className="mt-4 text-[#49301D]/80 leading-relaxed text-sm sm:text-base">
                {settings?.about_mission}
              </p>
              <div className="mt-8 flex flex-wrap gap-3.5">
                <Link
                  to="/about"
                  className="btn-primary-brown inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm"
                >
                  <span>Read Full Temple Heritage</span>
                  <ArrowRight className="h-4 w-4 text-[#D5A34B]" />
                </Link>
                <Link
                  to="/contact"
                  className="btn-outline-gold inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm"
                >
                  <span>Contact Us</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. FEATURED SEVA & POOJA SERVICES */}
      <section className="py-20 bg-[#F6ECD7]/55 border-y border-[#D5A34B]/20 temple-pattern-bg">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Sacred Offerings"
            title="Featured Seva & Pooja Services"
            subtitle="Participate in traditional temple rituals performed with devotion. All seva offerings and contributions are managed directly by the temple administration."
          />

          {loading ? (
            <CardSkeletonGrid count={4} />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {displaySevas.map((seva) => (
                <div
                  key={seva.id}
                  className="temple-card rounded-2xl overflow-hidden flex flex-col"
                >
                  <div className="relative h-44 overflow-hidden bg-[#2D1B10]">
                    <img
                      src={resolveAssetUrl(seva.image_url, '/images/seva-pooja.jpg')}
                      alt={seva.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                    />
                    <div className="absolute top-3 right-3 rounded-full bg-[#2D1B10]/85 backdrop-blur-sm border border-[#D5A34B]/50 px-3 py-1 text-xs font-semibold text-[#D5A34B]">
                      {formatINR(Number(seva.contribution_amount))}
                    </div>
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <h3 className="font-serif text-xl font-bold text-[#2D1B10]">{seva.name}</h3>
                    <p className="mt-2 text-sm text-[#49301D]/80 line-clamp-3 flex-1">
                      {seva.short_description}
                    </p>
                    <Link
                      to={`/seva?select=${seva.slug}`}
                      className="mt-5 btn-primary-brown rounded-xl px-4 py-2.5 text-sm text-center inline-flex items-center justify-center gap-1.5"
                    >
                      <span>Book Seva</span>
                      <ArrowRight className="h-4 w-4 text-[#D5A34B]" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-10 text-center">
            <Link
              to="/seva"
              className="btn-outline-gold inline-flex items-center gap-2 rounded-xl px-7 py-3 text-sm font-semibold"
            >
              <span>Explore All Seva & Pooja Services</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 4. TODAY'S TEMPLE TIMINGS & 5. DARSHANAM INFORMATION */}
      <section className="py-20 bg-[#FFF9ED]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Timings Column */}
            <div className="lg:col-span-5">
              <SectionHeader
                eyebrow="Daily Schedule"
                title="Today's Temple Timings"
                subtitle="Updated dynamically by the temple administration."
                align="left"
              />
              <div className="rounded-2xl bg-[#2D1B10] text-[#FFF9ED] p-6 sm:p-8 shadow-xl border border-[#D5A34B]/35">
                <div className="space-y-4">
                  {timings.map((slot) => (
                    <div
                      key={slot.id}
                      className="flex items-start justify-between gap-4 pb-4 border-b border-[#D5A34B]/20 last:border-b-0 last:pb-0"
                    >
                      <div className="flex items-start gap-3">
                        <Clock className="h-4 w-4 text-[#D5A34B] shrink-0 mt-1" />
                        <div>
                          <div className="font-semibold text-sm text-[#FFF9ED]">{slot.title}</div>
                          <div className="text-xs text-[#FFF9ED]/65 mt-0.5">
                            {slot.days_applicable}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0 text-xs sm:text-sm font-semibold text-[#D5A34B]">
                        {slot.start_time}
                        {slot.end_time ? ` – ${slot.end_time}` : ''}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Darshanam Column */}
            <div className="lg:col-span-7">
              <SectionHeader
                eyebrow="Sacred Darshanam"
                title="Darshanam Categories & Contributions"
                subtitle="Plan a peaceful visit by reserving an available Darshanam slot online."
                align="left"
              />
              <div className="space-y-4">
                {darshanamList.map((cat) => (
                  <div
                    key={cat.id}
                    className="temple-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <h3 className="font-serif text-xl font-bold text-[#2D1B10]">{cat.name}</h3>
                        <span className="rounded-full bg-[#FFF9ED] border border-[#D5A34B]/45 px-3 py-0.5 text-xs font-semibold text-[#49301D]">
                          {formatINR(Number(cat.contribution_amount))}
                        </span>
                      </div>
                      <p className="text-sm text-[#49301D]/80">{cat.description}</p>
                      <p className="text-xs text-[#B88945] font-medium flex items-center gap-1.5 pt-1">
                        <Clock className="h-3.5 w-3.5" />
                        {cat.timings}
                      </p>
                    </div>
                    <Link
                      to={`/darshanam?category=${cat.slug}`}
                      className="btn-primary-gold shrink-0 rounded-xl px-5 py-2.5 text-sm text-center"
                    >
                      Book Darshanam
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. UPCOMING FESTIVALS & EVENTS */}
      <section className="py-20 bg-[#2D1B10] text-[#FFF9ED]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Sacred Calendar"
            title="Upcoming Festivals & Utsavams"
            subtitle="Celebrate sacred traditions and community gatherings at Brundavana Vasudevalayam."
            light
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {festivals.map((fest) => (
              <div
                key={fest.id}
                className="rounded-2xl overflow-hidden bg-[#49301D]/45 border border-[#D5A34B]/30 flex flex-col"
              >
                <div className="relative h-48 overflow-hidden">
                  <img
                    src={resolveAssetUrl(fest.image_url, '/images/festival-deepotsavam.jpg')}
                    alt={fest.title}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute top-3 left-3 rounded-lg bg-[#2D1B10]/85 border border-[#D5A34B]/50 px-3 py-1 text-xs font-semibold text-[#D5A34B] inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDate(fest.start_date)}
                  </div>
                </div>
                <div className="p-6 flex-1 flex flex-col">
                  <h3 className="font-serif text-xl font-bold text-[#FFF9ED]">{fest.title}</h3>
                  <p className="mt-2 text-sm text-[#FFF9ED]/75 line-clamp-3 flex-1">
                    {fest.description}
                  </p>
                  {fest.timings && (
                    <p className="mt-3 text-xs text-[#D5A34B] flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" />
                      {fest.timings}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Link
              to="/festivals"
              className="btn-primary-gold inline-flex items-center gap-2 rounded-xl px-7 py-3 text-sm"
            >
              <span>View All Festivals & Events</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 7. LATEST TEMPLE GALLERY */}
      <section className="py-20 bg-[#FFF9ED]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Visual Darshan"
            title="Latest Temple Gallery"
            subtitle="Glimpses of sacred architecture, daily rituals, and festival illuminations."
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {gallery.map((item) => (
              <Link
                key={item.id}
                to="/gallery"
                className="group relative overflow-hidden rounded-2xl border border-[#D5A34B]/25 aspect-[4/3] bg-[#2D1B10]"
              >
                <img
                  src={resolveAssetUrl(item.thumbnail_url || item.media_url, '/images/hero-temple.jpg')}
                  alt={item.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#2D1B10]/90 via-[#2D1B10]/20 to-transparent flex flex-col justify-end p-5">
                  <span className="text-[11px] uppercase tracking-[0.2em] text-[#D5A34B]">
                    {item.category}
                  </span>
                  <h3 className="mt-1 font-serif text-lg font-semibold text-[#FFF9ED]">
                    {item.title}
                  </h3>
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Link
              to="/gallery"
              className="btn-outline-gold inline-flex items-center gap-2 rounded-xl px-7 py-3 text-sm font-semibold"
            >
              <Images className="h-4 w-4" />
              <span>Explore Complete Gallery</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 8. DONATION CALL-TO-ACTION */}
      <section className="py-20 bg-gradient-to-br from-[#49301D] via-[#2D1B10] to-[#49301D] text-[#FFF9ED] relative overflow-hidden">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#D5A34B]/40 bg-[#D5A34B]/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#D5A34B]">
            <Heart className="h-3.5 w-3.5" />
            <span>Support Sacred Service</span>
          </div>
          <h2 className="mt-5 font-serif text-3xl sm:text-5xl font-bold text-[#FFF9ED]">
            Contribute to Annadanam, Poojas & Temple Upkeep
          </h2>
          <p className="mt-4 max-w-2xl mx-auto text-sm sm:text-base text-[#FFF9ED]/80 leading-relaxed">
            {settings?.donation_note}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-4 text-xs sm:text-sm text-[#FFF9ED]/80">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[#D5A34B]" /> Pay via Mobile +91{' '}
              {settings?.payment_mobile_number || '8790258615'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[#D5A34B]" /> PhonePe · Google Pay · Paytm · UPI
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[#D5A34B]" /> Verified Temple Office Receipts
            </span>
          </div>
          <div className="mt-9 flex flex-wrap justify-center gap-4">
            <Link
              to="/donate"
              className="btn-primary-gold inline-flex items-center gap-2 rounded-xl px-8 py-4 text-base"
            >
              <Heart className="h-5 w-5" />
              <span>Donate Now</span>
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 rounded-xl border border-[#D5A34B]/50 px-7 py-4 text-base font-medium text-[#FFF9ED] hover:bg-[#D5A34B]/15 transition"
            >
              <span>Contact Temple Office</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 9. CONTACT & GOOGLE MAPS LOCATION SECTION */}
      <section className="py-20 bg-[#FFF9ED]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Visit the Temple"
            title="Location & Contact Information"
            subtitle="Reach out to the temple office for Seva inquiries, festival schedules, or visitor guidance."
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-5 temple-card rounded-2xl p-7 flex flex-col justify-between">
              <div className="space-y-5">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF9ED] border border-[#D5A34B]/40 text-[#49301D]">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-serif text-lg font-semibold text-[#2D1B10]">
                      Temple Address
                    </h3>
                    <p className="mt-1 text-sm text-[#49301D]/80">
                      {settings?.address}
                      {settings?.city_state ? `, ${settings.city_state}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF9ED] border border-[#D5A34B]/40 text-[#49301D]">
                    <Phone className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-serif text-lg font-semibold text-[#2D1B10]">
                      Phone Numbers
                    </h3>
                    <p className="mt-1 text-sm text-[#49301D]/80">{settings?.phone}</p>
                    {settings?.secondary_phone && (
                      <p className="text-sm text-[#49301D]/75">{settings.secondary_phone}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF9ED] border border-[#D5A34B]/40 text-[#49301D]">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-serif text-lg font-semibold text-[#2D1B10]">
                      Official Email
                    </h3>
                    <p className="mt-1 text-sm text-[#49301D]/80 break-all">{settings?.email}</p>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-[#D5A34B]/20 flex flex-wrap gap-3">
                <Link
                  to="/contact"
                  className="btn-primary-brown rounded-xl px-5 py-2.5 text-sm inline-flex items-center gap-2"
                >
                  <span>Send a Message</span>
                  <ArrowRight className="h-4 w-4 text-[#D5A34B]" />
                </Link>
                {settings?.google_maps_link && (
                  <a
                    href={settings.google_maps_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-outline-gold rounded-xl px-5 py-2.5 text-sm inline-flex items-center gap-1.5"
                  >
                    <span>Open in Maps</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>

            <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-[#D5A34B]/30 bg-white shadow-sm min-h-[320px] flex items-center justify-center">
              {settings?.google_maps_embed_url ? (
                <iframe
                  title="Brundavana Vasudevalayam Google Maps Location"
                  src={settings.google_maps_embed_url}
                  className="w-full h-full min-h-[340px] border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              ) : (
                <div className="p-10 text-center max-w-md">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FFF9ED] border border-[#D5A34B]/40 text-[#B88945]">
                    <MapPin className="h-7 w-7" />
                  </div>
                  <h3 className="mt-4 font-serif text-xl font-bold text-[#2D1B10]">
                    Verified Google Maps Pin Pending
                  </h3>
                  <p className="mt-2 text-sm text-[#49301D]/75 leading-relaxed">
                    Temple administrators can add the verified Google Maps embed URL in{' '}
                    <span className="font-semibold text-[#49301D]">
                      Admin Portal → Website Content
                    </span>{' '}
                    to display an interactive temple map here.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
