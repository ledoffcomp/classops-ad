import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  ClipboardCheck,
  Command,
  CornerDownLeft,
  DoorOpen,
  LayoutGrid,
  ListChecks,
  Monitor,
  Moon,
  Package,
  Power,
  Search,
  Sun,
  User,
  Users,
} from 'lucide-react';
import { buildPowerActionProposal } from '../../engine/taskSimulator';
import { useApp } from '../../store/AppContext';

interface CommandItem {
  id: string;
  group: string;
  title: string;
  subtitle?: string;
  icon: React.FC<{ className?: string }>;
  onSelect: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ open, onClose }) => {
  const {
    classrooms,
    computers,
    students,
    theme,
    toggleTheme,
    aiOpen,
    setAiOpen,
    openDashboard,
    openSection,
    openClassroom,
    openComputer,
    openStudent,
    triggerComplianceScan,
    proposeAction,
    getSectionPermission,
  } = useApp();

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    const t = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(t);
  }, [open]);

  const allItems = useMemo<CommandItem[]>(() => {
    const q = query.trim().toLowerCase();

    const quickCommands: CommandItem[] = [
      ...(getSectionPermission('programs') === 'full'
        ? [
            {
              id: 'cmd-scan',
              group: 'Быстрые действия',
              title: 'Запустить Compliance-скан всех аудиторий',
              subtitle: 'Проверить готовность ПО и AD-групп к занятиям',
              icon: ClipboardCheck,
              onSelect: () => {
                triggerComplianceScan();
                openSection('programs');
              },
            },
          ]
        : []),
      ...(getSectionPermission('infrastructure') === 'full' ||
      getSectionPermission('admin') === 'full'
        ? [
            {
              id: 'cmd-wol-all',
              group: 'Быстрые действия',
              title: 'Wake-on-LAN для всех оффлайн-станций',
              subtitle: `Пробудить выключенные ПК (${computers.filter((c) => c.status === 'offline').length} шт.)`,
              icon: Power,
              onSelect: () => {
                const offline = computers.filter((c) => c.status === 'offline');
                if (offline.length > 0) {
                  const prop = buildPowerActionProposal(offline, 'wake_on_lan');
                  proposeAction({ ...prop, initiator: 'manual' });
                }
              },
            },
            {
              id: 'cmd-ai',
              group: 'Быстрые действия',
              title: aiOpen ? 'Скрыть ИИ-консоль PowerShell' : 'Открыть ИИ-консоль PowerShell',
              subtitle: 'Голосовой и текстовый ассистент с Guardrails',
              icon: Bot,
              onSelect: () => setAiOpen(!aiOpen),
            },
          ]
        : []),
      {
        id: 'cmd-theme',
        group: 'Быстрые действия',
        title: theme === 'dark' ? 'Переключить на светлую тему' : 'Переключить на тёмную тему (Obsidian NOC)',
        subtitle: 'Сменить цветовую схему интерфейса',
        icon: theme === 'dark' ? Sun : Moon,
        onSelect: () => toggleTheme(),
      },
      ...(getSectionPermission('home') !== 'none'
        ? [
            {
              id: 'nav-home',
              group: 'Навигация',
              title: 'Главная (графики и показатели)',
              icon: LayoutGrid,
              onSelect: () => openSection('home'),
            },
          ]
        : []),
      ...(getSectionPermission('infrastructure') !== 'none'
        ? [
            {
              id: 'nav-dashboard',
              group: 'Навигация',
              title: 'Инфраструктура (6 аудиторий / 120 ПК)',
              subtitle: 'Изометрические планы и топология WinRM',
              icon: LayoutGrid,
              onSelect: () => openDashboard(),
            },
          ]
        : []),
      ...(getSectionPermission('finance') !== 'none'
        ? [
            {
              id: 'nav-finance',
              group: 'Навигация',
              title: 'Финансы (оплаты, зарплаты, расходы)',
              icon: ClipboardCheck,
              onSelect: () => openSection('finance'),
            },
          ]
        : []),
      ...(getSectionPermission('programs') !== 'none'
        ? [
            {
              id: 'nav-programs',
              group: 'Навигация',
              title: 'Программы обучения и готовность',
              icon: Package,
              onSelect: () => openSection('programs'),
            },
          ]
        : []),
      ...(getSectionPermission('users') !== 'none'
        ? [
            {
              id: 'nav-users',
              group: 'Навигация',
              title: 'Пользователи и права доступа',
              icon: Users,
              onSelect: () => openSection('users'),
            },
          ]
        : []),
      ...(getSectionPermission('admin') !== 'none'
        ? [
            {
              id: 'nav-admin',
              group: 'Навигация',
              title: 'Администрирование (ПО, питание, WinRM, аудит)',
              icon: ListChecks,
              onSelect: () => openSection('admin'),
            },
          ]
        : []),
    ];

    const classroomItems: CommandItem[] = classrooms.map((cls) => ({
      id: `cls-${cls.id}`,
      group: 'Аудитории',
      title: cls.name,
      subtitle: `OU=Aud${cls.number} — ${cls.description}`,
      icon: DoorOpen,
      onSelect: () => openClassroom(cls.id),
    }));

    const pcLimit = q ? 8 : 4;
    const pcItems: CommandItem[] = computers
      .filter(
        (pc) =>
          !q ||
          pc.hostname.toLowerCase().includes(q) ||
          pc.ipAddress.includes(q) ||
          (pc.currentUser ?? '').toLowerCase().includes(q)
      )
      .slice(0, pcLimit)
      .map((pc) => ({
        id: `pc-${pc.id}`,
        group: 'Рабочие станции',
        title: pc.hostname,
        subtitle: `${pc.ipAddress} · ${pc.status === 'offline' ? 'Оффлайн' : `CPU ${pc.specs.cpuLoad}%`}${
          pc.currentUser ? ` · EDU\\${pc.currentUser}` : ''
        }`,
        icon: Monitor,
        onSelect: () => openComputer(pc.id),
      }));

    const studentItems: CommandItem[] = q
      ? students
          .filter(
            (st) =>
              st.fullName.toLowerCase().includes(q) ||
              st.samAccountName.toLowerCase().includes(q)
          )
          .slice(0, 5)
          .map((st) => ({
            id: `st-${st.id}`,
            group: 'Ученики AD',
            title: st.fullName,
            subtitle: `EDU\\${st.samAccountName} · ${st.anonymizedCode}`,
            icon: User,
            onSelect: () => openStudent(st.id),
          }))
      : [];

    const combined = [...quickCommands, ...classroomItems, ...pcItems, ...studentItems];
    if (!q) return combined;
    return combined.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        (item.subtitle ?? '').toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
    );
  }, [
    query,
    classrooms,
    computers,
    students,
    theme,
    aiOpen,
    toggleTheme,
    setAiOpen,
    openDashboard,
    openSection,
    openClassroom,
    openComputer,
    openStudent,
    triggerComplianceScan,
    proposeAction,
  ]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (allItems.length === 0 ? 0 : (prev + 1) % allItems.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          allItems.length === 0 ? 0 : prev <= 0 ? allItems.length - 1 : prev - 1
        );
      } else if (e.key === 'Enter' && allItems[activeIndex]) {
        e.preventDefault();
        allItems[activeIndex].onSelect();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, allItems, activeIndex, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/70 px-4 pt-[12vh] backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Палитра команд ClassOps AD"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface-solid)]/95 shadow-[0_28px_80px_-15px_rgba(0,0,0,0.8)] backdrop-blur-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-[var(--accent-cyan)]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Введите команду, ПК (AUD1-PC05), аудиторию или ученика..."
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <kbd className="hidden rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)] sm:inline-block">
            ESC
          </kbd>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2">
          {allItems.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--text-muted)]">
              Ничего не найдено по запросу «{query}»
            </div>
          ) : (
            <div className="space-y-1">
              {allItems.map((item, idx) => {
                const Icon = item.icon;
                const isActive = idx === activeIndex;
                const prevGroup = idx > 0 ? allItems[idx - 1].group : null;
                const showGroupHeader = item.group !== prevGroup;
                return (
                  <React.Fragment key={item.id}>
                    {showGroupHeader && (
                      <div className="px-2.5 pt-2 pb-1 font-mono text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                        {item.group}
                      </div>
                    )}
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        item.onSelect();
                        onClose();
                      }}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition ${
                        isActive
                          ? 'bg-[var(--accent-soft)] text-[var(--text-primary)] ring-1 ring-[var(--accent-primary)]/40'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-recessed)]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border ${
                            isActive
                              ? 'border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/15 text-[var(--accent-cyan)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-recessed)] text-[var(--text-muted)]'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-[var(--text-primary)]">
                            {item.title}
                          </div>
                          {item.subtitle && (
                            <div className="truncate text-[11px] text-[var(--text-muted)]">
                              {item.subtitle}
                            </div>
                          )}
                        </div>
                      </div>
                      {isActive && (
                        <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-[var(--accent-cyan)]" />
                      )}
                    </button>
                  </React.Fragment>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-recessed)]/60 px-4 py-2 text-[11px] text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <Command className="h-3 w-3" /> Палитра команд Raycast-style
          </span>
          <span className="font-mono text-[10px]">↑↓ навигация · Enter открыть</span>
        </div>
      </div>
    </div>
  );
};
