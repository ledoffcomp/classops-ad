import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Bot,
  ChevronRight,
  Command,
  Eye,
  GraduationCap,
  LogOut,
  Menu,
  Monitor,
  Moon,
  Radio,
  RotateCcw,
  Search,
  Server,
  Shield,
  Sun,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useApp, useTelemetry } from '../../store/AppContext';
import type { NavSection } from '../../types/domain';
import { StudentAvatar } from '../common/BrandIcons';
import { ItTopLogo } from '../common/ItTopLogo';

const PollingStatusBadge: React.FC<{
  pollingActive: boolean;
  onToggle: () => void;
}> = ({ pollingActive, onToggle }) => {
  const { lastPollAt } = useTelemetry();

  return (
    <button
      type="button"
      onClick={onToggle}
      title="Включить/приостановить фоновый опрос WinRM"
      className={`hidden h-8 items-center gap-1.5 rounded border px-2.5 text-xs font-medium transition lg:inline-flex ${
        pollingActive
          ? 'border-emerald-600/25 bg-emerald-500/10 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
          : 'border-[var(--border-subtle)] bg-[var(--bg-recessed)] text-[var(--text-muted)]'
      }`}
    >
      <span className="relative flex h-2 w-2">
        {pollingActive && (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
        )}
        <span
          className={`relative inline-flex h-2 w-2 rounded-full ${
            pollingActive ? 'bg-emerald-500' : 'bg-slate-400'
          }`}
        />
      </span>
      <Radio className="h-3.5 w-3.5" />
      <span className="tabular-nums font-mono text-[11px]">WinRM {lastPollAt}</span>
    </button>
  );
};

interface TopNavbarProps {
  onOpenCommandPalette?: () => void;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({ onOpenCommandPalette }) => {
  const {
    section,
    selectedClassroomId,
    selectedComputerId,
    selectedStudentId,
    classrooms,
    computers,
    students,
    staff,
    courses,
    tasks,
    authUser,
    currentRole,
    getSectionPermission,
    logoutUser,
    openHome,
    openSection,
    openDashboard,
    openClassroom,
    openComputer,
    openStudent,
    theme,
    toggleTheme,
    aiOpen,
    setAiOpen,
    mobileMenuOpen,
    setMobileMenuOpen,
    pollingActive,
    setPollingActive,
    resetDemo,
  } = useApp();

  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [activeSearchIdx, setActiveSearchIdx] = useState(-1);

  const selectedClassroom = classrooms.find((c) => c.id === selectedClassroomId);
  const selectedComputer = computers.find((c) => c.id === selectedComputerId);
  const selectedStudent = students.find((s) => s.id === selectedStudentId);

  const onlinePcsCount = computers.filter((c) => c.status !== 'offline').length;
  const overdueStudentsCount = students.filter((s) => s.paymentStatus === 'overdue').length;
  const activeTasksCount = tasks.filter(
    (t) => t.status === 'running' || t.status === 'queued' || t.status === 'pending_offline'
  ).length;

  const navItems: Array<{
    id: NavSection;
    label: string;
    icon: React.FC<{ className?: string }>;
    badge?: string | number;
    badgeTone?: 'blue' | 'amber' | 'green' | 'slate';
  }> = (
    [
      { id: 'home' as NavSection, label: 'Главная', icon: BarChart3 },
      {
        id: 'infrastructure' as NavSection,
        label: 'Инфраструктура',
        icon: Server,
        badge: `${onlinePcsCount}/${computers.length}`,
        badgeTone: 'green' as const,
      },
      {
        id: 'finance' as NavSection,
        label: 'Финансы',
        icon: Wallet,
        badge: overdueStudentsCount > 0 ? overdueStudentsCount : undefined,
        badgeTone: 'amber' as const,
      },
      {
        id: 'programs' as NavSection,
        label: 'Программы обучения',
        icon: GraduationCap,
        badge: courses.length,
        badgeTone: 'slate' as const,
      },
      {
        id: 'users' as NavSection,
        label: 'Пользователи',
        icon: Users,
        badge: students.length + staff.length,
        badgeTone: 'slate' as const,
      },
      {
        id: 'admin' as NavSection,
        label: 'Администрирование',
        icon: Shield,
        badge: activeTasksCount > 0 ? activeTasksCount : undefined,
        badgeTone: 'blue' as const,
      },
    ]
  ).filter((item) => getSectionPermission(item.id) !== 'none');

  const canUseAi =
    getSectionPermission('admin') === 'full' ||
    getSectionPermission('infrastructure') === 'full';

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { pcs: [], studs: [] };
    return {
      pcs: computers
        .filter(
          (c) =>
            c.hostname.toLowerCase().includes(q) ||
            c.ipAddress.includes(q) ||
            (c.currentUser ?? '').toLowerCase().includes(q)
        )
        .slice(0, 6),
      studs: students
        .filter(
          (s) =>
            s.fullName.toLowerCase().includes(q) ||
            s.samAccountName.toLowerCase().includes(q) ||
            s.anonymizedCode.toLowerCase().includes(q)
        )
        .slice(0, 5),
    };
  }, [query, computers, students]);

  const flatSearchItems = useMemo(
    () => [
      ...searchResults.pcs.map((pc) => ({ kind: 'pc' as const, pc })),
      ...searchResults.studs.map((st) => ({ kind: 'student' as const, st })),
    ],
    [searchResults]
  );

  const selectSearchItem = (item: (typeof flatSearchItems)[number]) => {
    if (item.kind === 'pc') {
      openComputer(item.pc.id);
    } else {
      openStudent(item.st.id);
    }
    setQuery('');
    setActiveSearchIdx(-1);
    setSearchFocused(false);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setSearchFocused(false);
      setActiveSearchIdx(-1);
      return;
    }
    if (flatSearchItems.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSearchFocused(true);
      setActiveSearchIdx((prev) => (prev + 1) % flatSearchItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSearchFocused(true);
      setActiveSearchIdx((prev) => (prev <= 0 ? flatSearchItems.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeSearchIdx >= 0 && flatSearchItems[activeSearchIdx]) {
      e.preventDefault();
      selectSearchItem(flatSearchItems[activeSearchIdx]);
    }
  };

  const sectionLabelMap: Record<NavSection, string> = {
    home: 'Главная',
    infrastructure: 'Инфраструктура',
    finance: 'Финансы',
    programs: 'Программы обучения',
    users: 'Пользователи',
    admin: 'Администрирование',
  };

  const badgeToneClass = (tone?: 'blue' | 'amber' | 'green' | 'slate') => {
    if (tone === 'amber') {
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30';
    }
    if (tone === 'green') {
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
    }
    if (tone === 'blue') {
      return 'bg-[var(--accent-soft)] text-[var(--accent-primary)] border-[var(--accent-primary)]/30';
    }
    return 'bg-[var(--bg-recessed)] text-[var(--text-muted)] border-[var(--border-subtle)]';
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 backdrop-blur-md shadow-sm">
      {/* Фирменная градиентная линия брендбука IT TOP */}
      <div className="h-[3px] w-full bg-gradient-to-r from-[#8E00D5] via-[#C026D3] to-[#D71940]" />

      {/* Верхняя утилитарная строка */}
      <div className="mx-auto flex h-15 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Открыть меню навигации"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-recessed)] md:hidden"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={openHome}
            className="flex items-center gap-3 text-left transition hover:opacity-90"
          >
            <ItTopLogo theme={theme === 'dark' ? 'on-dark' : 'on-light'} compact />
            <span className="hidden h-6 w-px bg-[var(--border-subtle)] sm:inline-block" />
            <div className="hidden leading-tight sm:block">
              <div className="flex items-center gap-1.5">
                <span className="rounded bg-[#8E00D5]/12 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#8E00D5] dark:text-purple-300">
                  ClassOps
                </span>
                <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Admin NOC
                </span>
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                OU=Classrooms · DC=edu.local
              </div>
            </div>
          </button>
        </div>

        {/* Глобальный поиск */}
        <div className="relative hidden max-w-md flex-1 md:block">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={query}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveSearchIdx(-1);
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder="Поиск ПК, IP или ученика…"
              className="h-9 w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-recessed)]/80 pr-14 pl-9 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition focus:border-[#8E00D5] focus:bg-[var(--bg-surface)] focus:ring-2 focus:ring-[#8E00D5]/15 focus:outline-none"
            />
            {onOpenCommandPalette && (
              <button
                type="button"
                onClick={onOpenCommandPalette}
                title="Быстрый переход (Ctrl+K)"
                className="absolute top-1/2 right-2 flex -translate-y-1/2 items-center gap-0.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <Command className="h-2.5 w-2.5" />K
              </button>
            )}
          </div>

          {searchFocused && query.trim().length > 0 && (
            <div className="absolute top-full right-0 left-0 z-50 mt-1.5 overflow-hidden rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-xl">
              {flatSearchItems.length === 0 ? (
                <div className="p-3 text-center text-xs text-[var(--text-muted)]">
                  Ничего не найдено по запросу «{query}»
                </div>
              ) : (
                <div className="max-h-72 divide-y divide-[var(--border-subtle)] overflow-y-auto">
                  {searchResults.pcs.map((pc, idx) => (
                    <button
                      key={pc.id}
                      type="button"
                      onMouseDown={() => selectSearchItem({ kind: 'pc', pc })}
                      className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs ${
                        activeSearchIdx === idx
                          ? 'bg-[var(--accent-soft)]'
                          : 'hover:bg-[var(--bg-recessed)]'
                      }`}
                    >
                      <span className="flex items-center gap-2 font-medium text-[var(--text-primary)]">
                        <Monitor className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                        <span className="font-mono">{pc.hostname}</span>
                      </span>
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">
                        {pc.ipAddress}
                      </span>
                    </button>
                  ))}
                  {searchResults.studs.map((st, idx) => {
                    const flatIdx = searchResults.pcs.length + idx;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onMouseDown={() => selectSearchItem({ kind: 'student', st })}
                        className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs ${
                          activeSearchIdx === flatIdx
                            ? 'bg-[var(--accent-soft)]'
                            : 'hover:bg-[var(--bg-recessed)]'
                        }`}
                      >
                        <span className="flex items-center gap-2 font-medium text-[var(--text-primary)]">
                          <StudentAvatar fullName={st.fullName} size="sm" />
                          <span>{st.fullName}</span>
                        </span>
                        <span className="font-mono text-[11px] text-[var(--text-muted)]">
                          {st.samAccountName}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Правые контролы */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <PollingStatusBadge
            pollingActive={pollingActive}
            onToggle={() => setPollingActive(!pollingActive)}
          />

          {canUseAi && (
            <button
              type="button"
              onClick={() => setAiOpen(!aiOpen)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition ${
                aiOpen
                  ? 'border-transparent bg-gradient-to-r from-[#8E00D5] to-[#D71940] text-white shadow-sm'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[#8E00D5]/50 hover:bg-[var(--bg-recessed)]'
              }`}
            >
              <Bot className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">ИИ-ассистент</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Светлая тема Tabler' : 'Тёмная тема Tabler'}
            aria-label="Переключить тему"
            className="inline-flex h-8 w-8 items-center justify-center rounded border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-recessed)] hover:text-[var(--text-primary)]"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={resetDemo}
            title="Сбросить демо-состояние"
            aria-label="Сбросить демо"
            className="inline-flex h-8 w-8 items-center justify-center rounded border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-recessed)] hover:text-[var(--text-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <div className="hidden items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-recessed)]/60 py-1 pr-3 pl-1 xl:flex">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#8E00D5] to-[#D71940] font-mono text-[11px] font-bold text-white shadow-xs">
              {authUser?.initials ?? 'СВ'}
            </div>
            <div className="leading-tight">
              <div className="text-xs font-semibold text-[var(--text-primary)]">
                {authUser?.fullName ?? 'Сергей Власов'}
              </div>
              <div className="font-mono text-[10px] text-[var(--text-muted)]">
                {currentRole?.name ?? authUser?.roleTitle ?? 'Супер-администратор'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={logoutUser}
            title="Выйти из аккаунта"
            aria-label="Выйти из аккаунта"
            className="inline-flex h-8 w-8 items-center justify-center rounded border border-[var(--border-subtle)] text-[var(--text-secondary)] transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Горизонтальная панель навигации Tabler (строго в заданном порядке) */}
      <nav
        aria-label="Основная навигация"
        className={`border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] ${
          mobileMenuOpen ? 'block' : 'hidden md:block'
        }`}
      >
        <div className="mx-auto flex max-w-[1440px] flex-col gap-0.5 px-4 py-1.5 md:flex-row md:items-center md:gap-1 md:overflow-x-auto md:px-6 md:py-0">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => openSection(item.id)}
                className={`relative flex h-10 shrink-0 items-center justify-between gap-2 rounded-md px-3.5 text-xs font-medium transition md:h-11 md:rounded-none ${
                  isActive
                    ? 'bg-[#8E00D5]/8 text-[#8E00D5] dark:bg-purple-500/15 dark:text-purple-300 md:bg-[#8E00D5]/5'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-recessed)]/70 hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                  {getSectionPermission(item.id) === 'read' && (
                    <span title="Только чтение (RBAC)">
                      <Eye className="h-3 w-3 text-blue-500" />
                    </span>
                  )}
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`tabular-nums rounded-full border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${badgeToneClass(
                      item.badgeTone
                    )}`}
                  >
                    {item.badge}
                  </span>
                )}
                {isActive && (
                  <span className="hidden md:block absolute right-0 bottom-0 left-0 h-[2.5px] bg-gradient-to-r from-[#8E00D5] to-[#D71940]" />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Контекстные хлебные крошки при углублении в аудиторию / ПК / ученика */}
      {(selectedClassroom || selectedComputer || selectedStudent) && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-recessed)]/50">
          <div className="mx-auto flex max-w-[1440px] items-center gap-1.5 overflow-x-auto px-4 py-1.5 text-xs sm:px-6">
            <button
              type="button"
              onClick={() =>
                section === 'infrastructure' ? openDashboard() : openSection(section)
              }
              className="font-medium text-[var(--text-muted)] hover:text-[var(--accent-primary)]"
            >
              {sectionLabelMap[section]}
            </button>
            {selectedClassroom && (
              <>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                <button
                  type="button"
                  onClick={() => openClassroom(selectedClassroom.id)}
                  className={`font-medium ${
                    !selectedComputer && !selectedStudent
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--accent-primary)]'
                  }`}
                >
                  {selectedClassroom.name}
                </button>
              </>
            )}
            {selectedComputer && (
              <>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                <button
                  type="button"
                  onClick={() => openComputer(selectedComputer.id)}
                  className={`font-mono font-medium ${
                    !selectedStudent
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--accent-primary)]'
                  }`}
                >
                  {selectedComputer.hostname}
                </button>
              </>
            )}
            {selectedStudent && (
              <>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                <span className="font-medium text-[var(--text-primary)]">
                  {selectedStudent.fullName}
                </span>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
