import React from 'react';

interface ItTopLogoProps {
  theme?: 'on-dark' | 'on-light';
  variant?: 'academy' | 'college';
  compact?: boolean;
  className?: string;
}

/**
 * Векторный логотип брендбука IT TOP:
 * - Фирменный фиолетовый квадрат IT (#8E00D5)
 * - Жирное начертание top
 * - Фирменный верхне-правый уголок (#D71940 для Академии, #8E00D5 для Колледжа)
 * - Подпись КОМПЬЮТЕРНАЯ АКАДЕМИЯ или COLLEGE
 */
export const ItTopLogo: React.FC<ItTopLogoProps> = ({
  theme = 'on-light',
  variant = 'academy',
  compact = false,
  className = '',
}) => {
  const isDarkBg = theme === 'on-dark';
  const mainTextColor = isDarkBg ? '#FFFFFF' : '#18181B';
  const subTextColor = isDarkBg ? 'rgba(255, 255, 255, 0.82)' : '#18181B';
  const bracketColor = variant === 'academy' ? '#D71940' : isDarkBg ? '#C084FC' : '#8E00D5';
  const itBoxBg = isDarkBg ? 'rgba(142, 0, 213, 0.92)' : '#8E00D5';

  return (
    <div className={`inline-flex flex-col select-none ${className}`}>
      <div className="inline-flex items-center gap-2.5">
        {/* Фиолетовый квадрат IT */}
        <div
          className={`flex items-center justify-center rounded-[4px] font-sans font-extrabold tracking-tight text-white shadow-sm ${
            compact ? 'h-8 w-8 text-sm' : 'h-11 w-11 text-lg'
          }`}
          style={{ backgroundColor: itBoxBg }}
        >
          IT
        </div>

        {/* Слово top + фирменный уголок справа сверху */}
        <div className="relative inline-flex items-baseline pr-3 pt-1">
          <span
            className={`font-sans font-extrabold leading-none tracking-[-0.04em] ${
              compact ? 'text-[24px]' : 'text-[34px]'
            }`}
            style={{ color: mainTextColor }}
          >
            top
          </span>
          {/* Фирменный уголок брендбука IT TOP */}
          <svg
            aria-hidden="true"
            viewBox="0 0 28 24"
            className={`pointer-events-none absolute top-0 right-0 ${
              compact ? 'h-4 w-5' : 'h-6 w-7'
            }`}
            fill="none"
          >
            <path
              d="M2 3H25V22"
              stroke={bracketColor}
              strokeWidth="4.2"
              strokeLinecap="square"
              strokeLinejoin="miter"
            />
          </svg>
        </div>
      </div>

      {!compact && (
        <div
          className="mt-1.5 font-sans text-[10px] font-bold tracking-[0.22em] uppercase"
          style={{ color: subTextColor }}
        >
          {variant === 'academy' ? 'КОМПЬЮТЕРНАЯ АКАДЕМИЯ' : 'COLLEGE · IT TOP'}
        </div>
      )}
    </div>
  );
};
