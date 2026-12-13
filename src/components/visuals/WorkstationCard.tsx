import React from 'react';
import {
  ArrowRight,
  Cpu,
  Monitor,
  PowerOff,
  Terminal,
  UserCheck,
} from 'lucide-react';
import { useComputerCpuLoad } from '../../store/AppContext';
import type { ComplianceStatus, Computer, Student } from '../../types/domain';
import { ComplianceBadge, ComputerStatusBadge } from '../common/Badges';
import { SoftwareIcon, StudentAvatar } from '../common/BrandIcons';

interface WorkstationCardProps {
  computer: Computer;
  student?: Student;
  complianceStatus: ComplianceStatus | null;
  selected: boolean;
  onToggleSelect: () => void;
  onOpenComputer: () => void;
}

export const WorkstationCard: React.FC<WorkstationCardProps> = React.memo(
  ({ computer, student, complianceStatus, selected, onToggleSelect, onOpenComputer }) => {
    const liveCpuLoad = useComputerCpuLoad(computer.id, computer.specs.cpuLoad);
    const isOffline = computer.status === 'offline';
    const isRunning = computer.status === 'running_task';
    const displayCpuLoad = isOffline ? 0 : liveCpuLoad;

    const taskbarApps = computer.installedSoftware
      .filter((sw, idx, arr) => arr.findIndex((x) => x.catalogId === sw.catalogId) === idx)
      .slice(0, 4);

    const ledColor = isOffline
      ? 'bg-slate-600'
      : isRunning
      ? 'animate-pulse bg-sky-400 shadow-[0_0_8px_var(--led-running)]'
      : complianceStatus === 'Missing' || complianceStatus === 'Warning'
      ? 'bg-amber-400 shadow-[0_0_7px_var(--led-warning)]'
      : 'bg-emerald-400 shadow-[0_0_7px_var(--led-ok)]';

    return (
      <div
        className={`lab-panel lab-panel-interactive group flex flex-col justify-between rounded-xl border bg-[var(--bg-surface)] p-3 ${
          selected
            ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/30'
            : 'border-[var(--border-subtle)]'
        }`}
      >
        {/* Верхняя полоса: чекбокс + имя хоста + статус */}
        <div className="mb-2.5 flex items-center justify-between gap-1.5">
          <div className="flex min-w-0 items-center gap-1.5">
            <input
              id={`pc-select-${computer.id}`}
              name={`pc-select-${computer.id}`}
              type="checkbox"
              checked={selected}
              onChange={onToggleSelect}
              aria-label={`Выбрать ${computer.hostname}`}
              className="h-4 w-4 shrink-0 rounded border-slate-300 accent-[var(--accent-primary)]"
            />
            <button
              type="button"
              onClick={onOpenComputer}
              className="truncate whitespace-nowrap font-mono text-xs font-bold text-[var(--text-primary)] hover:text-[var(--accent-cyan)]"
            >
              {computer.hostname}
            </button>
          </div>
          <ComputerStatusBadge status={computer.status} />
        </div>

        {/* Корпус реалистичного 3D-монитора */}
        <div
          onClick={onOpenComputer}
          className="cursor-pointer select-none"
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpenComputer();
            }
          }}
        >
          <div className="monitor-bezel rounded-lg p-1.5 transition group-hover:ring-1 group-hover:ring-cyan-400/45">
            {/* Экран */}
            {isOffline ? (
              <div className="monitor-screen-off flex h-28 flex-col items-center justify-center rounded-[5px] border border-slate-800/80 text-slate-300">
                <PowerOff className="h-5 w-5 text-slate-500" />
                <span className="mt-1.5 text-[11px] font-medium text-slate-400">
                  Питание выключено
                </span>
                <span className="font-mono text-[10px] text-slate-500">{computer.macAddress}</span>
              </div>
            ) : isRunning ? (
              <div className="relative flex h-28 flex-col justify-between overflow-hidden rounded-[5px] border border-cyan-500/40 bg-slate-950 p-2 font-mono text-[10px] text-emerald-300">
                <div className="flex items-center justify-between text-cyan-300">
                  <span className="flex items-center gap-1">
                    <Terminal className="h-3 w-3" /> WinRM Session
                  </span>
                  <span className="animate-pulse font-bold text-sky-400">RUN</span>
                </div>
                <div className="space-y-0.5 text-[10px] leading-tight text-slate-200">
                  <div>&gt; Invoke-Command {computer.hostname}</div>
                  <div className="text-emerald-400">&gt; Применение конфигурации...</div>
                </div>
                <div className="h-1 overflow-hidden rounded-full bg-slate-800">
                  <div className="h-full w-2/3 animate-pulse rounded-full bg-gradient-to-r from-blue-500 to-cyan-400" />
                </div>
              </div>
            ) : (
              <div className="relative flex h-28 flex-col justify-between overflow-hidden rounded-[5px] border border-slate-700/70 bg-gradient-to-br from-slate-900 via-[#0d182d] to-[#0a233d] p-2 text-white">
                {/* Стеклянный блик монитора */}
                <div
                  className="pointer-events-none absolute -top-6 -right-6 h-24 w-24 rounded-full bg-cyan-400/10 blur-xl"
                  aria-hidden="true"
                />
                {/* Верхний виджет телеметрии на рабочем столе */}
                <div className="relative flex items-center justify-between text-[10px] text-slate-200">
                  <span className="inline-flex items-center gap-1 font-mono">
                    <Cpu className="h-2.5 w-2.5 text-cyan-400" />
                    {displayCpuLoad}%
                  </span>
                  <span className="tabular-nums font-mono text-slate-300">
                    RAM {computer.specs.ramUsedGb}/{computer.specs.ramTotalGb}G
                  </span>
                </div>

                {/* Текущий пользователь в центре экрана */}
                <div className="relative flex items-center gap-2 rounded-md border border-white/10 bg-slate-950/55 px-2 py-1 backdrop-blur-xs">
                  {student ? (
                    <>
                      <StudentAvatar
                        fullName={student.fullName}
                        status={student.accountStatus}
                        size="xs"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[11px] font-semibold text-white">
                          {student.fullName}
                        </div>
                        <div className="truncate font-mono text-[10px] text-cyan-200">
                          EDU\{student.samAccountName}
                        </div>
                      </div>
                    </>
                  ) : computer.currentUser ? (
                    <>
                      <UserCheck className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                      <span className="truncate font-mono text-[11px] text-slate-100">
                        EDU\{computer.currentUser}
                      </span>
                    </>
                  ) : (
                    <>
                      <Monitor className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span className="text-[11px] text-slate-200">Экран входа Windows</span>
                    </>
                  )}
                </div>

                {/* Панель задач с иконками установленного ПО */}
                <div className="relative flex items-center justify-between rounded bg-slate-950/80 px-1.5 py-1">
                  <div className="flex items-center gap-1">
                    {taskbarApps.map((sw) => (
                      <SoftwareIcon
                        key={sw.id}
                        catalogId={sw.catalogId}
                        name={sw.name}
                        size={13}
                      />
                    ))}
                    {computer.installedSoftware.length > 4 && (
                      <span className="ml-0.5 font-mono text-[10px] text-slate-300">
                        +{computer.installedSoftware.length - 4}
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[10px] text-slate-400">Win11</span>
                </div>
              </div>
            )}

            {/* Нижняя рамка монитора с индикатором питания */}
            <div className="mt-1 flex items-center justify-between px-1">
              <span className="h-0.5 w-4 rounded-full bg-slate-600/60" />
              <span className={`h-1.5 w-1.5 rounded-full ${ledColor}`} />
            </div>
          </div>

          {/* Объёмная металлическая подставка */}
          <div className="flex flex-col items-center" aria-hidden="true">
            <div className="h-2.5 w-5 bg-gradient-to-b from-slate-500 to-slate-600 dark:from-slate-600 dark:to-slate-800" />
            <div className="h-1.5 w-14 rounded-full bg-gradient-to-r from-slate-400 via-slate-300 to-slate-400 shadow-xs dark:from-slate-700 dark:via-slate-600 dark:to-slate-700" />
          </div>
        </div>

        {/* Столешница: IP, статус соответствия и кнопка входа */}
        <div className="mt-2.5 space-y-2 border-t border-[var(--border-subtle)] pt-2.5">
          <div className="flex items-center justify-between font-mono text-[11px] text-[var(--text-muted)]">
            <span>{computer.ipAddress}</span>
            <span>ПО: {computer.installedSoftware.length}</span>
          </div>

          <div className="flex items-center justify-between gap-1.5">
            {complianceStatus ? (
              <ComplianceBadge status={complianceStatus} />
            ) : (
              <span className="text-[11px] text-[var(--text-muted)]">Не в расписании</span>
            )}

            <button
              type="button"
              onClick={onOpenComputer}
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-semibold text-[var(--accent-primary)] hover:text-[var(--accent-cyan)] hover:underline"
            >
              Среда
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>
    );
  }
);
WorkstationCard.displayName = 'WorkstationCard';
