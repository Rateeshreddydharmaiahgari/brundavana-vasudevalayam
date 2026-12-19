import { Link } from 'react-router-dom';
import { BookOpen, Compass, Eye, Sparkles, Building2, ArrowRight } from 'lucide-react';
import PageHero from '@/components/common/PageHero';
import SectionHeader from '@/components/common/SectionHeader';
import { useTemple } from '@/context/TempleContext';
import { resolveAssetUrl } from '@/utils/formatters';

export default function AboutPage() {
  const { settings } = useTemple();
  const facilities = Array.isArray(settings?.about_facilities) ? settings.about_facilities : [];

  return (
    <div>
      <PageHero
        eyebrow="About the Sanctuary"
        title={settings?.temple_name || 'Brundavana Vasudevalayam'}
        description="Discover the spiritual traditions, mission, vision, and devotee facilities of our temple. All content is maintained directly by the temple administration."
        backgroundImage={settings?.about_image_url || '/images/about-temple.jpg'}
      />

      {/* Introduction & History */}
      <section className="py-16 sm:py-20 bg-[#FFF9ED]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-7 space-y-8">
              <div>
                <SectionHeader
                  eyebrow="Introduction"
                  title="A Place of Peace & Devotion"
                  align="left"
                />
                <p className="text-[#49301D]/90 leading-relaxed whitespace-pre-line">
                  {settings?.about_intro}
                </p>
              </div>

              <div className="temple-card rounded-2xl p-7">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF9ED] border border-[#D5A34B]/40 text-[#49301D]">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <h3 className="font-serif text-2xl font-bold text-[#2D1B10]">
                    History & Background
                  </h3>
                </div>
                <p className="mt-4 text-sm sm:text-base text-[#49301D]/85 leading-relaxed whitespace-pre-line">
                  {settings?.about_history}
                </p>
              </div>

              <div className="temple-card rounded-2xl p-7">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF9ED] border border-[#D5A34B]/40 text-[#49301D]">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <h3 className="font-serif text-2xl font-bold text-[#2D1B10]">
                    Spiritual Significance
                  </h3>
                </div>
                <p className="mt-4 text-sm sm:text-base text-[#49301D]/85 leading-relaxed whitespace-pre-line">
                  {settings?.about_significance}
                </p>
              </div>
            </div>

            {/* Temple Photography Showcase */}
            <div className="lg:col-span-5 space-y-6">
              <div className="overflow-hidden rounded-2xl border border-[#D5A34B]/30 shadow-lg">
                <img
                  src={resolveAssetUrl(settings?.about_image_url, '/images/about-temple.jpg')}
                  alt="Temple Mandapam"
                  className="w-full h-72 object-cover"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="overflow-hidden rounded-2xl border border-[#D5A34B]/30 shadow-md">
                  <img
                    src={resolveAssetUrl('/images/temple-darshanam.jpg')}
                    alt="Temple Sanctum Entrance"
                    loading="lazy"
                    className="w-full h-44 object-cover"
                  />
                </div>
                <div className="overflow-hidden rounded-2xl border border-[#D5A34B]/30 shadow-md">
                  <img
                    src={resolveAssetUrl('/images/festival-deepotsavam.jpg')}
                    alt="Evening Lamp Illumination"
                    loading="lazy"
                    className="w-full h-44 object-cover"
                  />
                </div>
              </div>
              <div className="rounded-2xl bg-[#2D1B10] text-[#FFF9ED] p-6 border border-[#D5A34B]/35">
                <h4 className="font-serif text-lg font-semibold text-[#D5A34B]">
                  Plan Your Visit
                </h4>
                <p className="mt-2 text-sm text-[#FFF9ED]/80">
                  Explore daily Darshanam timings, participate in sacred Sevas, or reach out to our
                  temple office for family pilgrimage guidance.
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link
                    to="/darshanam"
                    className="btn-primary-gold rounded-xl px-4 py-2 text-xs inline-flex items-center gap-1.5"
                  >
                    <span>Book Darshanam</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    to="/seva"
                    className="rounded-xl border border-[#D5A34B]/50 px-4 py-2 text-xs text-[#FFF9ED] hover:bg-[#D5A34B]/15 transition"
                  >
                    Explore Seva
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="py-16 bg-[#F6ECD7]/60 border-y border-[#D5A34B]/20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader eyebrow="Guiding Purpose" title="Our Mission & Vision" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="temple-card rounded-2xl p-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#49301D] text-[#D5A34B]">
                <Compass className="h-6 w-6" />
              </div>
              <h3 className="mt-5 font-serif text-2xl font-bold text-[#2D1B10]">Temple Mission</h3>
              <p className="mt-3 text-sm sm:text-base text-[#49301D]/85 leading-relaxed">
                {settings?.about_mission}
              </p>
            </div>
            <div className="temple-card rounded-2xl p-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#49301D] text-[#D5A34B]">
                <Eye className="h-6 w-6" />
              </div>
              <h3 className="mt-5 font-serif text-2xl font-bold text-[#2D1B10]">Temple Vision</h3>
              <p className="mt-3 text-sm sm:text-base text-[#49301D]/85 leading-relaxed">
                {settings?.about_vision}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Temple Facilities */}
      <section className="py-16 sm:py-20 bg-[#FFF9ED]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Devotee Comfort"
            title="Temple Facilities & Amenities"
            subtitle="Designed to ensure a peaceful, accessible, and welcoming experience for every pilgrim."
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {facilities.map((facility, idx) => (
              <div key={idx} className="temple-card rounded-2xl p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF9ED] border border-[#D5A34B]/40 text-[#B88945]">
                  <Building2 className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-serif text-lg font-bold text-[#2D1B10]">
                  {facility.title}
                </h3>
                <p className="mt-2 text-sm text-[#49301D]/80 leading-relaxed">
                  {facility.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
