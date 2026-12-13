import React from 'react';

interface AnimatedPortalBackdropProps {
  variant: 'admin' | 'teacher' | 'student';
}

const STUDENT_FLOATING_TOKENS: Array<{
  label: string;
  posClass: string;
  delay: string;
  duration: string;
}> = [
  { label: '</>', posClass: 'top-[14%] left-[7%] text-3xl', delay: '0s', duration: '11s' },
  { label: '{ }', posClass: 'top-[22%] right-[9%] text-4xl', delay: '2.2s', duration: '13s' },
  { label: '★', posClass: 'top-[54%] left-[5%] text-3xl', delay: '1.1s', duration: '10s' },
  { label: 'XP', posClass: 'bottom-[18%] right-[7%] text-3xl', delay: '3.4s', duration: '12s' },
  { label: 'top]', posClass: 'bottom-[12%] left-[18%] text-2xl', delay: '0.8s', duration: '14s' },
  { label: '01', posClass: 'top-[42%] right-[16%] text-2xl', delay: '4.1s', duration: '9.5s' },
];

/**
 * Тематический анимированный фон (IT TOP Brand Aurora & Tech Mesh)
 * Разграничивает визуальные пространства Администратора, Преподавателя и Ученика.
 */
export const AnimatedPortalBackdrop: React.FC<AnimatedPortalBackdropProps> = ({ variant }) => {
  if (variant === 'admin') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-gradient-to-br from-[#eef3fb] via-[#f5f7fc] to-[#f3effb] dark:from-[#0e1726] dark:via-[#141f30] dark:to-[#17162b]"
      >
        <div className="bg-noc-dots absolute inset-0 opacity-65 dark:opacity-55" />

        {/* Световые сферы NOC */}
        <div className="animate-aurora absolute -top-28 -left-24 h-[420px] w-[420px] rounded-full bg-[#206bc4]/18 blur-3xl dark:bg-[#3b82f6]/22" />
        <div className="animate-aurora-reverse absolute -right-24 bottom-[-80px] h-[440px] w-[440px] rounded-full bg-[#8E00D5]/14 blur-3xl dark:bg-[#8E00D5]/22" />

        {/* Тонкий луч сканирования NOC */}
        <div className="animate-noc-sweep absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-transparent via-[#206bc4]/8 to-transparent dark:via-[#38bdf8]/10" />
      </div>
    );
  }

  if (variant === 'teacher') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-gradient-to-br from-[#f1f5fd] via-[#f6f9fb] to-[#edf8f5] dark:from-[#111a2b] dark:via-[#142030] dark:to-[#112428]"
      >
        <div className="bg-academic-grid absolute inset-0 opacity-70 dark:opacity-50" />

        {/* Академические световые переливы */}
        <div className="animate-aurora absolute -top-24 right-[10%] h-[380px] w-[380px] rounded-full bg-[#6366f1]/16 blur-3xl dark:bg-[#6366f1]/22" />
        <div className="animate-aurora-reverse absolute bottom-[-100px] -left-20 h-[420px] w-[420px] rounded-full bg-[#10b981]/14 blur-3xl dark:bg-[#10b981]/18" />

        {/* Медленно вращающиеся геометрические орбиты */}
        <svg
          viewBox="0 0 400 400"
          className="animate-orbit-spin absolute -top-28 -right-28 h-[460px] w-[460px] text-[#8E00D5]/10 dark:text-[#38bdf8]/12"
          fill="none"
        >
          <circle cx="200" cy="200" r="180" stroke="currentColor" strokeWidth="1" strokeDasharray="8 8" />
          <circle cx="200" cy="200" r="135" stroke="currentColor" strokeWidth="1" />
          <circle cx="200" cy="200" r="90" stroke="currentColor" strokeWidth="1" strokeDasharray="4 6" />
        </svg>
      </div>
    );
  }

  // student
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-gradient-to-br from-[#f6effd] via-[#faf8fc] to-[#fdf0f5] dark:from-[#161026] dark:via-[#1a142c] dark:to-[#231226]"
    >
      <div className="bg-noc-dots absolute inset-0 opacity-50 dark:opacity-40" />

      {/* Три сферы брендбука IT TOP */}
      <div className="animate-aurora absolute -top-24 -left-20 h-[420px] w-[420px] rounded-full bg-[#8E00D5]/18 blur-3xl dark:bg-[#8E00D5]/28" />
      <div className="animate-aurora-reverse absolute top-[35%] -right-24 h-[380px] w-[380px] rounded-full bg-[#D71940]/14 blur-3xl dark:bg-[#D71940]/22" />
      <div className="animate-aurora absolute -bottom-28 left-[35%] h-[360px] w-[360px] rounded-full bg-[#38bdf8]/14 blur-3xl dark:bg-[#38bdf8]/18" />

      {/* Парящие символы кода и геймификации */}
      {STUDENT_FLOATING_TOKENS.map((token) => (
        <span
          key={token.label}
          style={{
            animationDelay: token.delay,
            animationDuration: token.duration,
          }}
          className={`animate-float-symbol absolute font-mono font-extrabold text-[#8E00D5]/[0.07] select-none dark:text-white/[0.08] ${token.posClass}`}
        >
          {token.label}
        </span>
      ))}
    </div>
  );
};
