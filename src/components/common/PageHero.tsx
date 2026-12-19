import { motion } from 'framer-motion';
import { resolveAssetUrl } from '@/utils/formatters';

interface PageHeroProps {
  eyebrow: string;
  title: string;
  description: string;
  backgroundImage?: string;
}

export default function PageHero({
  eyebrow,
  title,
  description,
  backgroundImage = '/images/about-temple.jpg',
}: PageHeroProps) {
  return (
    <section className="relative overflow-hidden bg-[#2D1B10] text-[#FFF9ED]">
      <img
        src={resolveAssetUrl(backgroundImage, '/images/about-temple.jpg')}
        alt=""
        className="absolute inset-0 h-full w-full object-cover opacity-35"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#2D1B10]/80 via-[#49301D]/70 to-[#2D1B10]/95" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20 text-center">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.26em] text-[#D5A34B]">
            <span className="h-px w-6 bg-[#D5A34B]" />
            <span>{eyebrow}</span>
            <span className="h-px w-6 bg-[#D5A34B]" />
          </div>
          <h1 className="mt-3 font-serif text-3xl sm:text-5xl font-bold tracking-tight text-[#FFF9ED]">
            {title}
          </h1>
          <p className="mt-4 max-w-2xl mx-auto text-sm sm:text-base text-[#FFF9ED]/85 leading-relaxed">
            {description}
          </p>
        </motion.div>
      </div>
    </section>
  );
}
