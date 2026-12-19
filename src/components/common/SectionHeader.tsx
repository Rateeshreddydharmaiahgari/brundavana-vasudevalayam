interface SectionHeaderProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  align?: 'center' | 'left';
  light?: boolean;
}

export default function SectionHeader({
  eyebrow,
  title,
  subtitle,
  align = 'center',
  light = false,
}: SectionHeaderProps) {
  const isCenter = align === 'center';

  return (
    <div className={`mb-10 ${isCenter ? 'text-center mx-auto max-w-2xl' : 'text-left max-w-3xl'}`}>
      <div
        className={`inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.24em] ${
          light ? 'text-[#D5A34B]' : 'text-[#B88945]'
        }`}
      >
        <span className="h-px w-6 bg-[#D5A34B]" />
        <span>{eyebrow}</span>
        {isCenter && <span className="h-px w-6 bg-[#D5A34B]" />}
      </div>
      <h2
        className={`mt-3 font-serif text-3xl sm:text-4xl font-bold tracking-tight ${
          light ? 'text-[#FFF9ED]' : 'text-[#2D1B10]'
        }`}
      >
        {title}
      </h2>
      {subtitle && (
        <p
          className={`mt-3 text-sm sm:text-base leading-relaxed ${
            light ? 'text-[#FFF9ED]/80' : 'text-[#49301D]/80'
          }`}
        >
          {subtitle}
        </p>
      )}
      <div className={`mt-5 flex items-center gap-2 ${isCenter ? 'justify-center' : 'justify-start'}`}>
        <span className="h-[2px] w-12 rounded-full bg-gradient-to-r from-transparent via-[#D5A34B] to-[#D5A34B]" />
        <span className="h-2 w-2 rotate-45 bg-[#D5A34B]" />
        <span className="h-[2px] w-12 rounded-full bg-gradient-to-l from-transparent via-[#D5A34B] to-[#D5A34B]" />
      </div>
    </div>
  );
}
