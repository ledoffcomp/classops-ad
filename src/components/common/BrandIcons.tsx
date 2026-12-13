import React from 'react';
import {
  AlertTriangle,
  Box,
  Code2,
  Container,
  FolderLock,
  Gamepad2,
  Globe,
  Lock,
  MonitorOff,
  PackageX,
  Palette,
  ShieldAlert,
  Terminal,
  WifiOff,
} from 'lucide-react';
import type { ComplianceDiscrepancy } from '../../types/domain';

interface IconProps {
  catalogId?: string;
  name?: string;
  size?: number;
  className?: string;
}

export const SoftwareIcon: React.FC<IconProps> = ({
  catalogId = '',
  name = '',
  size = 20,
  className = '',
}) => {
  const key = `${catalogId} ${name}`.toLowerCase();

  // Visual Studio Code
  if (key.includes('vscode') || key.includes('visual studio')) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
      >
        <rect width="24" height="24" rx="6" fill="#007ACC" />
        <path
          d="M16.8 5.2L19 6.3V17.7L16.8 18.8L8.4 12.1L5.6 14.3L4.5 13.4L7 11.1L4.5 8.8L5.6 7.9L8.4 10.1L16.8 5.2ZM16.5 8.6L11.4 12L16.5 15.4V8.6Z"
          fill="white"
        />
      </svg>
    );
  }

  // Python
  if (key.includes('python')) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
      >
        <rect width="24" height="24" rx="6" fill="#1E293B" />
        <path
          d="M11.9 4.5C8.9 4.5 9.1 5.8 9.1 5.8V7.6H12V8.2H7.7C7.7 8.2 5.5 8 5.5 11C5.5 14 7.4 13.9 7.4 13.9H8.6V12.2C8.6 12.2 8.5 10.3 10.5 10.3H13.6C13.6 10.3 15.2 10.3 15.2 8.7V6.1C15.2 6.1 15.4 4.5 11.9 4.5ZM10.3 5.5C10.7 5.5 11 5.8 11 6.2C11 6.6 10.7 6.9 10.3 6.9C9.9 6.9 9.6 6.6 9.6 6.2C9.6 5.8 9.9 5.5 10.3 5.5Z"
          fill="#3776AB"
        />
        <path
          d="M12.1 19.5C15.1 19.5 14.9 18.2 14.9 18.2V16.4H12V15.8H16.3C16.3 15.8 18.5 16 18.5 13C18.5 10 16.6 10.1 16.6 10.1H15.4V11.8C15.4 11.8 15.5 13.7 13.5 13.7H10.4C10.4 13.7 8.8 13.7 8.8 15.3V17.9C8.8 17.9 8.6 19.5 12.1 19.5ZM13.7 18.5C13.3 18.5 13 18.2 13 17.8C13 17.4 13.3 17.1 13.7 17.1C14.1 17.1 14.4 17.4 14.4 17.8C14.4 18.2 14.1 18.5 13.7 18.5Z"
          fill="#FFD43B"
        />
      </svg>
    );
  }

  // Git
  if (key.includes('git')) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
      >
        <rect width="24" height="24" rx="6" fill="#F05032" />
        <circle cx="9.5" cy="8.5" r="1.6" fill="white" />
        <circle cx="9.5" cy="15.5" r="1.6" fill="white" />
        <circle cx="15" cy="12" r="1.6" fill="white" />
        <path d="M9.5 10.1V13.9M10.8 9.2L13.7 11.2" stroke="white" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    );
  }

  // Docker
  if (key.includes('docker')) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
      >
        <rect width="24" height="24" rx="6" fill="#0DB7ED" />
        <rect x="6" y="10.5" width="2.5" height="2.2" rx="0.4" fill="white" />
        <rect x="9.2" y="10.5" width="2.5" height="2.2" rx="0.4" fill="white" />
        <rect x="12.4" y="10.5" width="2.5" height="2.2" rx="0.4" fill="white" />
        <rect x="9.2" y="7.7" width="2.5" height="2.2" rx="0.4" fill="white" />
        <rect x="12.4" y="7.7" width="2.5" height="2.2" rx="0.4" fill="white" />
        <path
          d="M5 13.5H17.5C18.5 13.5 19.3 12.7 19.6 12C19.6 12 20 14.5 17.5 16.5C15.8 17.8 12.5 18 10 17.8C6.6 17.5 5 15.3 5 13.5Z"
          fill="white"
        />
      </svg>
    );
  }

  // PostgreSQL
  if (key.includes('postgres')) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
      >
        <rect width="24" height="24" rx="6" fill="#336791" />
        <ellipse cx="12" cy="8.2" rx="5.2" ry="2.2" stroke="white" strokeWidth="1.6" />
        <path
          d="M6.8 8.2V15.5C6.8 16.7 9.1 17.7 12 17.7C14.9 17.7 17.2 16.7 17.2 15.5V8.2"
          stroke="white"
          strokeWidth="1.6"
        />
        <path d="M6.8 11.8C6.8 13 9.1 14 12 14C14.9 14 17.2 13 17.2 11.8" stroke="white" strokeWidth="1.4" />
      </svg>
    );
  }

  // Figma
  if (key.includes('figma')) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
      >
        <rect width="24" height="24" rx="6" fill="#1E1E1E" />
        <path d="M9 6.5C9 5.4 9.9 4.5 11 4.5H12.5V8.5H11C9.9 8.5 9 7.6 9 6.5Z" fill="#F24E1E" />
        <path d="M12.5 4.5H14C15.1 4.5 16 5.4 16 6.5C16 7.6 15.1 8.5 14 8.5H12.5V4.5Z" fill="#FF7262" />
        <path d="M9 10.5C9 9.4 9.9 8.5 11 8.5H12.5V12.5H11C9.9 12.5 9 11.6 9 10.5Z" fill="#A259FF" />
        <circle cx="14.25" cy="10.5" r="2" fill="#1ABCFE" />
        <path d="M9 14.5C9 13.4 9.9 12.5 11 12.5H12.5V14.5C12.5 15.6 11.6 16.5 10.5 16.5C9.6 16.5 9 15.6 9 14.5Z" fill="#0ACF83" />
      </svg>
    );
  }

  // Chrome Design Extensions
  if (key.includes('chrome')) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
      >
        <rect width="24" height="24" rx="6" fill="#FFFFFF" stroke="#E2E8F0" />
        <circle cx="12" cy="12" r="7" fill="#FBBC05" />
        <path d="M12 5A7 7 0 0 1 18.2 8.7H12V5Z" fill="#EA4335" />
        <path d="M5.8 8.7A7 7 0 0 0 12 19L15 13.8L12 12L5.8 8.7Z" fill="#34A853" />
        <circle cx="12" cy="12" r="3.2" fill="white" />
        <circle cx="12" cy="12" r="2.3" fill="#4285F4" />
      </svg>
    );
  }

  // Adobe Photoshop CC
  if (key.includes('photoshop')) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
      >
        <rect width="24" height="24" rx="6" fill="#001E36" />
        <rect x="1.5" y="1.5" width="21" height="21" rx="4.5" stroke="#31A8FF" strokeWidth="1.2" />
        <text
          x="12"
          y="15.5"
          textAnchor="middle"
          fill="#31A8FF"
          fontSize="10.5"
          fontWeight="700"
          fontFamily="system-ui, sans-serif"
        >
          Ps
        </text>
      </svg>
    );
  }

  // Node.js
  if (key.includes('node')) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
      >
        <rect width="24" height="24" rx="6" fill="#339933" />
        <path d="M12 5L18 8.5V15.5L12 19L6 15.5V8.5L12 5Z" stroke="white" strokeWidth="1.6" />
        <text
          x="12"
          y="14.5"
          textAnchor="middle"
          fill="white"
          fontSize="7"
          fontWeight="700"
          fontFamily="monospace"
        >
          JS
        </text>
      </svg>
    );
  }

  // Blender
  if (key.includes('blender')) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
      >
        <rect width="24" height="24" rx="6" fill="#EA7600" />
        <circle cx="13" cy="13" r="4.5" fill="white" />
        <circle cx="13" cy="13" r="2.2" fill="#265787" />
        <path d="M7.5 9.5L13 8.5M6.5 13L10 11.5" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  // Unity Hub
  if (key.includes('unity')) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
      >
        <rect width="24" height="24" rx="6" fill="#171717" />
        <path
          d="M12 5.5L17.5 8.7V15.3L12 18.5L6.5 15.3V8.7L12 5.5Z"
          stroke="white"
          strokeWidth="1.6"
        />
        <path d="M12 12V18.5M12 12L17.5 8.7M12 12L6.5 8.7" stroke="white" strokeWidth="1.4" />
      </svg>
    );
  }

  // Scratch 3
  if (key.includes('scratch')) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
      >
        <rect width="24" height="24" rx="6" fill="#FFAB19" />
        <text
          x="12"
          y="16"
          textAnchor="middle"
          fill="white"
          fontSize="12"
          fontWeight="800"
          fontFamily="system-ui, sans-serif"
        >
          S
        </text>
      </svg>
    );
  }

  // Fallback иконка для добавленного вручную ПО
  return (
    <span
      style={{ width: size, height: size }}
      className={`inline-flex shrink-0 items-center justify-center rounded-md bg-slate-600 text-white ${className}`}
    >
      <Terminal style={{ width: Math.round(size * 0.6), height: Math.round(size * 0.6) }} />
    </span>
  );
};

export const CourseIcon: React.FC<{ courseId: string; size?: number }> = ({
  courseId,
  size = 14,
}) => {
  switch (courseId) {
    case 'course-python':
      return <Terminal style={{ width: size, height: size }} className="text-blue-600 dark:text-blue-400" />;
    case 'course-webdesign':
      return <Palette style={{ width: size, height: size }} className="text-violet-600 dark:text-violet-400" />;
    case 'course-frontend':
      return <Code2 style={{ width: size, height: size }} className="text-cyan-600 dark:text-cyan-400" />;
    case 'course-3d':
      return <Box style={{ width: size, height: size }} className="text-amber-600 dark:text-amber-400" />;
    case 'course-basics':
      return <Globe style={{ width: size, height: size }} className="text-emerald-600 dark:text-emerald-400" />;
    case 'course-robotics':
      return <Gamepad2 style={{ width: size, height: size }} className="text-rose-600 dark:text-rose-400" />;
    default:
      return <Container style={{ width: size, height: size }} className="text-slate-500" />;
  }
};

const AVATAR_TONES = [
  'bg-blue-600',
  'bg-violet-600',
  'bg-emerald-600',
  'bg-amber-600',
  'bg-cyan-600',
  'bg-rose-600',
  'bg-indigo-600',
];

export const StudentAvatar: React.FC<{
  fullName: string;
  status?: 'active' | 'locked' | 'disabled';
  size?: 'xs' | 'sm' | 'md' | 'lg';
}> = ({ fullName, status = 'active', size = 'sm' }) => {
  const parts = fullName.trim().split(/\s+/);
  const initials =
    parts.length >= 2
      ? `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase()
      : fullName.slice(0, 2).toUpperCase();

  let hash = 0;
  for (let i = 0; i < fullName.length; i++) {
    hash = (hash * 31 + fullName.charCodeAt(i)) >>> 0;
  }
  const tone = AVATAR_TONES[hash % AVATAR_TONES.length];

  const sizeMap = {
    xs: 'h-5 w-5 text-[9px]',
    sm: 'h-7 w-7 text-[10px]',
    md: 'h-9 w-9 text-xs',
    lg: 'h-12 w-12 text-sm',
  };

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white shadow-xs ${tone} ${sizeMap[size]}`}
    >
      {initials}
      {status === 'locked' ? (
        <span
          title="Учётная запись заблокирована в AD"
          className="absolute -right-0.5 -bottom-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-red-600 ring-2 ring-[var(--bg-surface)]"
        >
          <Lock className="h-2 w-2 text-white" />
        </span>
      ) : (
        size !== 'xs' && (
          <span
            className="absolute right-0 bottom-0 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-[var(--bg-surface)]"
            aria-hidden="true"
          />
        )
      )}
    </span>
  );
};

export const DiscrepancyIcon: React.FC<{ type: ComplianceDiscrepancy['type'] }> = ({ type }) => {
  switch (type) {
    case 'missing_software':
      return <PackageX className="h-3.5 w-3.5 shrink-0 text-red-500" />;
    case 'missing_group':
      return <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-500" />;
    case 'missing_share':
      return <FolderLock className="h-3.5 w-3.5 shrink-0 text-amber-600" />;
    case 'extra_shortcut':
      return <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-500" />;
    case 'account_locked':
      return <Lock className="h-3.5 w-3.5 shrink-0 text-red-600" />;
    case 'computer_offline':
      return <WifiOff className="h-3.5 w-3.5 shrink-0 text-slate-400" />;
    default:
      return <MonitorOff className="h-3.5 w-3.5 shrink-0 text-slate-400" />;
  }
};
