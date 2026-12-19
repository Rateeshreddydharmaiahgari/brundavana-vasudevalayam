interface TempleLogoProps {
  variant?: 'light' | 'dark';
  compact?: boolean;
}

export default function TempleLogo({ variant = 'dark', compact = false }: TempleLogoProps) {
  const primaryText = variant === 'light' ? 'text-[#FFF9ED]' : 'text-[#2D1B10]';
  const subText = variant === 'light' ? 'text-[#D5A34B]' : 'text-[#B88945]';

  return (
    <div className="flex items-center gap-3 select-none">
      <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#49301D] to-[#2D1B10] border border-[#D5A34B]/60 shadow-md">
        <svg
          viewBox="0 0 64 64"
          className="h-7 w-7 text-[#D5A34B]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          {/* Traditional South Indian Gopuram Silhouette */}
          <path
            d="M32 7L36 14H28L32 7Z"
            fill="currentColor"
          />
          <path
            d="M25 18H39L41 25H23L25 18Z"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M20 28H44L47 36H17L20 28Z"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M14 39H50V54H14V39Z"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M27 54V45C27 42.2 29.2 40 32 40C34.8 40 37 42.2 37 45V54"
            stroke="currentColor"
            strokeWidth="2.2"
          />
          <line x1="10" y1="54" x2="54" y2="54" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </div>

      {!compact && (
        <div className="leading-tight">
          <div className={`font-serif text-base sm:text-lg font-bold tracking-wide ${primaryText}`}>
            BRUNDAVANA
          </div>
          <div className={`text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.22em] ${subText}`}>
            VASUDEVALAYAM
          </div>
        </div>
      )}
    </div>
  );
}
