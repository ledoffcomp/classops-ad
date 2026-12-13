import React, { useState } from 'react';
import { AlertCircle, Cpu, Monitor, Presentation, User } from 'lucide-react';
import type { ComplianceReport, Computer } from '../../types/domain';

export type FloorLayerMode = 'status' | 'cpu' | 'compliance';

interface ClassroomFloorPlanProps {
  computers: Computer[];
  issues: ComplianceReport[];
  accentColor?: string;
  layer?: FloorLayerMode;
  onSelectComputer: (computerId: string) => void;
}

export const ClassroomFloorPlan: React.FC<ClassroomFloorPlanProps> = React.memo(
  ({
    computers,
    issues,
    accentColor = 'var(--accent-primary)',
    layer = 'status',
    onSelectComputer,
  }) => {
    const [hoveredPc, setHoveredPc] = useState<Computer | null>(null);

    // 4 ряда по 5 мест: 2 слева + проход + 3 справа (20 ПК)
    const rows = [0, 1, 2, 3].map((rowIndex) =>
      computers.slice(rowIndex * 5, rowIndex * 5 + 5)
    );

    const renderSeat = (pc: Computer) => {
      const pcIssues = issues.filter((r) => r.computerId === pc.id);
      const hasIssue = pcIssues.length > 0 && pc.status !== 'offline';
      const isOffline = pc.status === 'offline';
      const isRunning = pc.status === 'running_task';
      const cpu = isOffline ? 0 : pc.specs.cpuLoad;

      let screenCls =
        'bg-gradient-to-br from-emerald-400 to-teal-600 shadow-[0_0_10px_rgba(16,185,129,0.55)] border-emerald-300/70';
      let deskGlowCls = 'group-hover:border-emerald-400/70';

      if (isOffline) {
        screenCls = 'bg-slate-700/80 dark:bg-slate-900 border-slate-600/40 shadow-none';
        deskGlowCls = 'group-hover:border-slate-400/60';
      } else if (layer === 'cpu') {
        if (cpu >= 75) {
          screenCls =
            'bg-gradient-to-br from-rose-400 to-orange-600 shadow-[0_0_11px_rgba(244,63,94,0.65)] border-rose-300/80';
          deskGlowCls = 'group-hover:border-rose-400/80';
        } else if (cpu >= 45) {
          screenCls =
            'bg-gradient-to-br from-sky-400 to-blue-600 shadow-[0_0_10px_rgba(56,189,248,0.6)] border-sky-300/80';
          deskGlowCls = 'group-hover:border-sky-400/80';
        } else {
          screenCls =
            'bg-gradient-to-br from-emerald-400 to-cyan-600 shadow-[0_0_9px_rgba(52,211,153,0.5)] border-emerald-300/70';
        }
      } else if (layer === 'compliance') {
        if (hasIssue) {
          screenCls =
            'bg-gradient-to-br from-amber-300 to-orange-500 shadow-[0_0_11px_rgba(245,158,11,0.7)] border-amber-200';
          deskGlowCls = 'group-hover:border-amber-400';
        } else {
          screenCls =
            'bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-[0_0_8px_rgba(16,185,129,0.5)] border-emerald-300/60';
        }
      } else {
        if (isRunning) {
          screenCls =
            'animate-pulse bg-gradient-to-br from-cyan-400 to-blue-600 shadow-[0_0_12px_rgba(56,189,248,0.85)] border-cyan-200';
          deskGlowCls = 'group-hover:border-cyan-400';
        } else if (hasIssue) {
          screenCls =
            'bg-gradient-to-br from-amber-300 to-amber-500 shadow-[0_0_10px_rgba(251,191,36,0.65)] border-amber-200';
          deskGlowCls = 'group-hover:border-amber-400';
        }
      }

      const pcShortNum = pc.hostname.split('-PC')[1] ?? '';

      return (
        <button
          key={pc.id}
          type="button"
          onClick={() => onSelectComputer(pc.id)}
          onMouseEnter={() => setHoveredPc(pc)}
          onMouseLeave={() => setHoveredPc(null)}
          aria-label={`${pc.hostname} (${pc.ipAddress})`}
          className="group relative flex min-h-[34px] flex-col items-center rounded-md p-0.5 transition duration-150 hover:-translate-y-0.5 hover:scale-[1.06] focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] focus-visible:outline-none"
        >
          {/* Объёмный 3D-стол (верхняя плоскость + передняя кромка) */}
          <div
            className={`relative flex w-full flex-col items-center rounded-[5px] border border-[var(--border-strong)] bg-[var(--bg-surface-solid)] px-1 pt-1 pb-1 shadow-[0_3px_0_0_rgba(15,23,42,0.22)] transition dark:shadow-[0_3px_0_0_rgba(2,6,23,0.9),0_6px_12px_-4px_rgba(0,0,0,0.6)] ${deskGlowCls}`}
          >
            {/* Приподнятый изометрический монитор */}
            <div className="relative h-3.5 w-full rounded-[3px] bg-slate-900 p-[1.5px] ring-1 ring-white/10">
              <div className={`relative h-full w-full overflow-hidden rounded-[2px] border ${screenCls}`}>
                {/* Стеклянный диагональный блик экрана */}
                {!isOffline && (
                  <span
                    className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-white/30"
                    aria-hidden="true"
                  />
                )}
              </div>
              {hasIssue && layer !== 'cpu' && (
                <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5 items-center justify-center rounded-full bg-amber-500 text-[7px] font-bold text-white ring-1 ring-slate-950">
                  !
                </span>
              )}
            </div>

            {/* Подпись места, % CPU или количество ПО в зависимости от слоя */}
            <div className="mt-0.5 flex w-full items-center justify-between px-0.5">
              <span className="font-mono text-[9px] leading-none font-semibold text-[var(--text-secondary)]">
                {pcShortNum}
              </span>
              {layer === 'cpu' && !isOffline ? (
                <span className="font-mono text-[8px] leading-none font-bold text-sky-400">
                  {cpu}%
                </span>
              ) : layer === 'compliance' && !isOffline ? (
                hasIssue ? (
                  <span className="font-mono text-[8px] leading-none font-bold text-amber-400">
                    -{pcIssues[0]?.missingSoftware.length ?? 1}
                  </span>
                ) : (
                  <span className="font-mono text-[8px] leading-none font-semibold text-emerald-400">
                    {pc.installedSoftware.length}п
                  </span>
                )
              ) : (
                <span
                  className={`h-1 w-1 rounded-full ${
                    isOffline
                      ? 'bg-slate-600'
                      : isRunning
                      ? 'bg-sky-400'
                      : hasIssue
                      ? 'bg-amber-400'
                      : 'bg-emerald-400'
                  }`}
                />
              )}
            </div>
          </div>

          {/* Объёмное кресло ученика */}
          <div
            className={`mt-1 h-1 w-3/5 rounded-b-full transition ${
              pc.currentUser && !isOffline
                ? 'bg-cyan-500/80 shadow-[0_0_6px_rgba(34,211,238,0.6)]'
                : 'bg-slate-400/50 dark:bg-slate-700/80'
            }`}
          />
        </button>
      );
    };

    const hoveredIssues = hoveredPc
      ? issues.filter((r) => r.computerId === hoveredPc.id)
      : [];

    return (
      <div className="overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--floor-bg)]">
        <div className="classroom-floor-grid relative px-3 pt-2.5 pb-2.5">
          {/* Мягкая подсветка зоны доски */}
          <div
            className="pointer-events-none absolute top-0 right-6 left-6 h-10 opacity-20 blur-xl"
            style={{ backgroundColor: accentColor }}
            aria-hidden="true"
          />

          {/* Линия окон по левой стене */}
          <div
            className="absolute top-7 bottom-6 left-0 flex w-1 flex-col justify-around py-1"
            aria-hidden="true"
          >
            <span className="h-5 w-1 rounded-r bg-sky-400/60 dark:bg-cyan-400/45" />
            <span className="h-5 w-1 rounded-r bg-sky-400/60 dark:bg-cyan-400/45" />
            <span className="h-5 w-1 rounded-r bg-sky-400/60 dark:bg-cyan-400/45" />
          </div>

          {/* Дверь по правой верхней стене */}
          <div
            className="absolute top-2 right-0 h-5 w-1 rounded-l bg-amber-500/70"
            title="Вход в аудиторию"
            aria-hidden="true"
          />

          {/* Зона интерактивной доски и стола преподавателя */}
          <div className="relative z-10 mb-2.5 flex items-center justify-between gap-1.5 px-1">
            <div className="flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)]/90 px-2 py-1 shadow-xs">
              <span
                className="h-2 w-2 shrink-0 rounded-full shadow-[0_0_6px_currentColor]"
                style={{ backgroundColor: accentColor, color: accentColor }}
              />
              <Presentation className="h-3 w-3 shrink-0 text-[var(--text-secondary)]" />
              <span className="truncate text-[10px] font-medium tracking-tight text-[var(--text-secondary)]">
                Доска / Проектор
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-[10px] font-medium text-amber-800 dark:text-amber-300">
              <Monitor className="h-2.5 w-2.5 shrink-0" />
              <span>Преп.</span>
            </div>
          </div>

          {/* 4 ряда парт: 2 слева + проход + 3 справа */}
          <div className="relative z-10 space-y-1.5">
            {rows.map((rowPcs, rIdx) => {
              const leftSeats = rowPcs.slice(0, 2);
              const rightSeats = rowPcs.slice(2, 5);
              return (
                <div key={rIdx} className="grid grid-cols-[2fr_10px_3fr] items-center gap-1.5">
                  <div className="grid grid-cols-2 gap-1.5">
                    {leftSeats.map((pc) => renderSeat(pc))}
                  </div>
                  <div className="h-full border-x border-dashed border-slate-400/30 dark:border-cyan-500/20" />
                  <div className="grid grid-cols-3 gap-1.5">
                    {rightSeats.map((pc) => renderSeat(pc))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Нижняя панель живой телеметрии при наведении */}
        <div className="flex h-7 items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2.5 text-[11px]">
          {hoveredPc ? (
            <>
              <span className="flex items-center gap-1.5 font-mono font-semibold text-[var(--text-primary)]">
                <Monitor className="h-3 w-3 text-[var(--accent-cyan)]" />
                {hoveredPc.hostname}
                <span className="font-normal text-[var(--text-muted)]">
                  ({hoveredPc.ipAddress})
                </span>
              </span>
              <span className="flex items-center gap-1.5 truncate text-[var(--text-secondary)]">
                {hoveredPc.status === 'offline' ? (
                  'Питание выключено'
                ) : layer === 'cpu' ? (
                  <span className="inline-flex items-center gap-1 font-mono text-sky-400">
                    <Cpu className="h-3 w-3" /> CPU {hoveredPc.specs.cpuLoad}% · RAM{' '}
                    {hoveredPc.specs.ramUsedGb}/{hoveredPc.specs.ramTotalGb}G
                  </span>
                ) : hoveredIssues.length > 0 ? (
                  <span className="inline-flex items-center gap-1 font-medium text-amber-600 dark:text-amber-400">
                    <AlertCircle className="h-3 w-3" />
                    Нет ПО: {hoveredIssues[0].missingSoftware.join(', ')}
                  </span>
                ) : hoveredPc.currentUser ? (
                  <span className="inline-flex items-center gap-1">
                    <User className="h-3 w-3 text-emerald-500" />
                    EDU\{hoveredPc.currentUser}
                  </span>
                ) : (
                  'Готов к занятию'
                )}
              </span>
            </>
          ) : (
            <span className="text-[11px] text-[var(--text-muted)]">
              Наведите на парту для телеметрии · клик открывает ПК
            </span>
          )}
        </div>
      </div>
    );
  }
);
ClassroomFloorPlan.displayName = 'ClassroomFloorPlan';
