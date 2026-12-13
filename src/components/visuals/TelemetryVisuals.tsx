import React, { useId } from 'react';
import { Activity, AlertTriangle, CheckCircle2, Cpu, Server, ShieldCheck, Wifi } from 'lucide-react';
import type { Classroom, ComplianceReport, Computer, Task } from '../../types/domain';

interface SparklineProps {
  values: number[];
  color?: string;
  height?: number;
  className?: string;
}

/** Плавный SVG sparkline-график с градиентной заливкой под кривой */
export const Sparkline: React.FC<SparklineProps> = React.memo(
  ({ values, color = '#38BDF8', height = 32, className = 'w-full' }) => {
    const uid = useId().replace(/:/g, '');
    const safeValues = values.length >= 2 ? values : [20, 24, 22, 26, 25, 28];
    const width = 140;
    const min = Math.min(...safeValues, 0);
    const max = Math.max(...safeValues, 100);
    const span = Math.max(max - min, 1);

    const points = safeValues.map((val, idx) => {
      const x = (idx / (safeValues.length - 1)) * width;
      const y = height - 4 - ((val - min) / span) * (height - 8);
      return { x, y };
    });

    const linePath = points
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');

    const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;
    const last = points[points.length - 1];

    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        className={className}
        style={{ height }}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`spark-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.32" />
            <stop offset="100%" stopColor={color} stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill={`url(#spark-${uid})`} />
        <path
          d={linePath}
          fill="none"
          stroke={color}
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx={last.x} cy={last.y} r="2.6" fill={color} />
      </svg>
    );
  }
);

interface RadialGaugeProps {
  percent: number;
  size?: number;
  strokeWidth?: number;
  tone?: 'emerald' | 'amber' | 'blue' | 'cyan';
  label?: string;
}

/** Современный градиентный кольцевой индикатор прогресса */
export const RadialGauge: React.FC<RadialGaugeProps> = React.memo(
  ({ percent, size = 46, strokeWidth = 4.5, tone = 'emerald', label }) => {
    const uid = useId().replace(/:/g, '');
    const clamped = Math.max(0, Math.min(100, percent));
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (clamped / 100) * circumference;

    const palette = {
      emerald: ['#34D399', '#059669'],
      amber: ['#FBBF24', '#D97706'],
      blue: ['#60A5FA', '#2563EB'],
      cyan: ['#22D3EE', '#0284C7'],
    }[tone];

    return (
      <div className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          <defs>
            <linearGradient id={`gauge-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={palette[0]} />
              <stop offset="100%" stopColor={palette[1]} />
            </linearGradient>
          </defs>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-slate-200 dark:text-slate-800/90"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={`url(#gauge-${uid})`}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-[stroke-dashoffset] duration-500 ease-out"
          />
        </svg>
        <span className="tabular-nums absolute font-mono text-[10px] font-bold text-[var(--text-primary)]">
          {label ?? `${clamped}%`}
        </span>
      </div>
    );
  }
);

interface WinRmTopologyViewProps {
  classrooms: Classroom[];
  computers: Computer[];
  todayReports: ComplianceReport[];
  tasks: Task[];
  onOpenClassroom: (classroomId: string) => void;
}

/** Интерактивная сетевая топология WinRM / Active Directory в стиле UniFi + Vercel */
export const WinRmTopologyView: React.FC<WinRmTopologyViewProps> = ({
  classrooms,
  computers,
  todayReports,
  tasks,
  onOpenClassroom,
}) => {
  const activeTasks = tasks.filter((t) => t.status === 'running' || t.status === 'queued');

  return (
    <div className="lab-panel relative overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-6">
      {/* Фоновая инженерная сетка */}
      <div
        className="classroom-floor-grid pointer-events-none absolute inset-0 opacity-45"
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-col items-center gap-6">
        {/* Центральный узел DC01 + WinRM Orchestrator */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <div className="flex items-center gap-3 rounded-xl border border-cyan-500/35 bg-slate-950/90 px-4 py-3 text-white shadow-[0_0_28px_-6px_rgba(34,211,238,0.45)]">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-cyan-400/40 bg-cyan-500/15 text-cyan-300">
              <Server className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold tracking-wide text-white">
                  DC01.EDU.LOCAL
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                  KERBEROS
                </span>
              </div>
              <div className="mt-0.5 flex items-center gap-3 text-[11px] text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3 text-cyan-400" /> AD / GPO
                </span>
                <span className="inline-flex items-center gap-1">
                  <Wifi className="h-3 w-3 text-blue-400" /> WinRM Pool: {activeTasks.length}/5
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* SVG-магистрали с бегущими импульсами данных */}
        <div className="hidden w-full max-w-5xl lg:block" aria-hidden="true">
          <svg viewBox="0 0 960 72" className="h-16 w-full overflow-visible">
            {[0, 1, 2, 3, 4, 5].map((idx) => {
              const targetX = 80 + idx * 160;
              const cls = classrooms[idx];
              const hasActiveTask =
                cls &&
                activeTasks.some((t) =>
                  t.targetComputerIds.some((id) => id.startsWith(cls.id))
                );
              const hasIssues =
                cls &&
                todayReports.some((r) => r.classroomId === cls.id && r.status !== 'OK');

              const strokeColor = hasActiveTask
                ? '#38BDF8'
                : hasIssues
                ? '#F59E0B'
                : '#10B981';

              return (
                <g key={idx}>
                  <path
                    d={`M 480 0 C 480 34, ${targetX} 34, ${targetX} 70`}
                    fill="none"
                    stroke={strokeColor}
                    strokeOpacity={0.25}
                    strokeWidth="2"
                  />
                  <path
                    d={`M 480 0 C 480 34, ${targetX} 34, ${targetX} 70`}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={hasActiveTask ? '2.4' : '1.6'}
                    strokeDasharray="6 8"
                    className="animate-packet-dash"
                  />
                  <circle cx={targetX} cy="70" r="3.5" fill={strokeColor} />
                </g>
              );
            })}
            <circle cx="480" cy="0" r="4" fill="#22D3EE" />
          </svg>
        </div>

        {/* 6 узлов-коммутаторов аудиторий */}
        <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {classrooms.map((cls) => {
            const audPcs = computers.filter((c) => c.classroomId === cls.id);
            const online = audPcs.filter((c) => c.status !== 'offline').length;
            const issues = todayReports.filter(
              (r) => r.classroomId === cls.id && r.status !== 'OK'
            ).length;
            const runningTask = activeTasks.find((t) =>
              t.targetComputerIds.some((id) => id.startsWith(cls.id))
            );
            const avgCpu = Math.round(
              audPcs
                .filter((c) => c.status !== 'offline')
                .reduce((acc, c) => acc + c.specs.cpuLoad, 0) / Math.max(online, 1)
            );

            return (
              <button
                key={cls.id}
                type="button"
                onClick={() => onOpenClassroom(cls.id)}
                className={`group flex flex-col justify-between rounded-xl border p-3.5 text-left transition hover:-translate-y-0.5 ${
                  runningTask
                    ? 'border-sky-500/45 bg-sky-500/10 shadow-[0_0_24px_-10px_rgba(56,189,248,0.55)]'
                    : issues > 0
                    ? 'border-amber-500/35 bg-[var(--bg-surface)] hover:border-amber-400/60'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-emerald-500/50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-cyan)]">
                      SW-AUD0{cls.number}
                    </span>
                    {runningTask ? (
                      <Activity className="h-3.5 w-3.5 animate-pulse text-sky-400" />
                    ) : issues > 0 ? (
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    )}
                  </div>
                  <div className="mt-1 truncate text-xs font-semibold text-[var(--text-primary)]">
                    {cls.name}
                  </div>
                  <div className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                    10.10.{cls.number}.0/24
                  </div>
                </div>

                {/* Мини-диоды 20 портов коммутатора */}
                <div className="mt-3 grid grid-cols-10 gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-recessed)] p-1.5">
                  {audPcs.map((pc) => (
                    <span
                      key={pc.id}
                      title={`${pc.hostname}: ${pc.status}`}
                      className={`h-1.5 w-full rounded-[1px] ${
                        pc.status === 'offline'
                          ? 'bg-slate-600/50'
                          : pc.status === 'running_task'
                          ? 'animate-pulse bg-sky-400 shadow-[0_0_5px_#38BDF8]'
                          : todayReports.some((r) => r.computerId === pc.id && r.status !== 'OK')
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                      }`}
                    />
                  ))}
                </div>

                <div className="mt-2.5 flex items-center justify-between text-[11px]">
                  <span className="tabular-nums font-mono font-semibold text-[var(--text-secondary)]">
                    {online}/20 ПК
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--text-muted)]">
                    <Cpu className="h-3 w-3 text-sky-400" />
                    {avgCpu}%
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
