import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ClipboardCheck,
  Cpu,
  Layers,
  LayoutGrid,
  Monitor,
  Network,
  Power,
  RefreshCw,
  Wifi,
} from 'lucide-react';
import { buildRemediationPlan } from '../../engine/complianceEngine';
import { buildPowerActionProposal } from '../../engine/taskSimulator';
import { useApp, useTelemetry } from '../../store/AppContext';
import type { Classroom } from '../../types/domain';
import { CourseIcon } from '../common/BrandIcons';
import { ApplyProfileModal } from '../modals/ApplyProfileModal';
import { ClassroomFloorPlan, type FloorLayerMode } from '../visuals/ClassroomFloorPlan';
import { RadialGauge, Sparkline, WinRmTopologyView } from '../visuals/TelemetryVisuals';

export const ClassroomsDashboard: React.FC = () => {
  const {
    classrooms,
    computers,
    courses,
    profiles,
    softwareCatalog,
    students,
    schedule,
    complianceReports,
    tasks,
    openClassroom,
    openComputer,
    openSection,
    proposeAction,
  } = useApp();

  const { cpuLoadMap } = useTelemetry();

  const [profileModalClassroom, setProfileModalClassroom] = useState<Classroom | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'topology' | 'hardware'>('grid');
  const [hwClassroomId, setHwClassroomId] = useState<string>('aud-1');
  const [floorLayer, setFloorLayer] = useState<FloorLayerMode>('status');

  const onlinePcs = computers.filter((c) => c.status !== 'offline');
  const onlineTotal = onlinePcs.length;
  const offlineTotal = computers.length - onlineTotal;
  const onlinePercent = Math.round((onlineTotal / computers.length) * 100);

  const todayReports = complianceReports.filter((r) => r.day === 'today');
  const todayOk = todayReports.filter((r) => r.status === 'OK').length;
  const todayIssues = todayReports.filter((r) => r.status !== 'OK').length;
  const compliancePercent =
    todayReports.length > 0 ? Math.round((todayOk / todayReports.length) * 100) : 100;

  const activeTasks = tasks.filter((t) => t.status === 'running' || t.status === 'queued');
  const pendingOfflineTasks = tasks.filter((t) => t.status === 'pending_offline');

  // Средняя нагрузка CPU по всем онлайн-ПК (с учётом живой телеметрии)
  const avgClusterCpu = useMemo(() => {
    if (onlinePcs.length === 0) return 0;
    const sum = onlinePcs.reduce(
      (acc, pc) => acc + (cpuLoadMap[pc.id] ?? pc.specs.cpuLoad),
      0
    );
    return Math.round(sum / onlinePcs.length);
  }, [onlinePcs, cpuLoadMap]);

  const clusterSparkValues = useMemo(
    () => [
      Math.max(8, avgClusterCpu - 9),
      Math.max(10, avgClusterCpu - 4),
      Math.min(95, avgClusterCpu + 5),
      Math.max(12, avgClusterCpu - 2),
      Math.min(96, avgClusterCpu + 7),
      avgClusterCpu,
    ],
    [avgClusterCpu]
  );

  return (
    <div className="space-y-5">
      {/* Открытая шапка экрана с переключателями режима и тепловых слоёв */}
      <div className="lab-page-header">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold tracking-[-0.02em] text-[var(--text-primary)] sm:text-2xl">
              Учебные аудитории
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-700 dark:text-cyan-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-400" />
              NOC LIVE
            </span>
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            6 классов в <span className="font-mono">OU=Classrooms</span> · Нажмите{' '}
            <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-1 py-0.5 font-mono text-[10px]">
              Ctrl+K
            </kbd>{' '}
            для палитры команд или выберите парту на 3D-плане.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Переключатель: Изометрические планы / Топология WinRM */}
          <div
            role="group"
            aria-label="Режим отображения"
            className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                viewMode === 'grid'
                  ? 'bg-[var(--accent-primary)] text-white shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Планы 3D
            </button>
            <button
              type="button"
              onClick={() => setViewMode('topology')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                viewMode === 'topology'
                  ? 'bg-[var(--accent-primary)] text-white shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Network className="h-3.5 w-3.5" />
              Топология WinRM
            </button>
            <button
              type="button"
              onClick={() => setViewMode('hardware')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                viewMode === 'hardware'
                  ? 'bg-[var(--accent-primary)] text-white shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Cpu className="h-3.5 w-3.5" />
              Свитчи и железо
            </button>
          </div>

          {/* Переключатель тепловых слоёв для планов */}
          {viewMode === 'grid' && (
            <div
              role="group"
              aria-label="Слой тепловой карты"
              className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 text-xs"
            >
              {(
                [
                  { id: 'status', label: 'Статусы' },
                  { id: 'cpu', label: 'CPU' },
                  { id: 'compliance', label: 'ПО' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFloorLayer(item.id)}
                  className={`rounded-md px-2.5 py-1 font-medium transition ${
                    floorLayer === item.id
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-cyan)] ring-1 ring-[var(--accent-primary)]/35'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Единая стеклянная телеметрическая рейка с кольцами прогресса и Sparkline */}
      <div className="lab-panel grid grid-cols-1 divide-y divide-[var(--border-subtle)] overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] sm:grid-cols-2 sm:divide-x lg:grid-cols-4 lg:divide-y-0">
        <div className="flex items-center justify-between gap-3 p-4 transition hover:bg-[var(--bg-recessed)]/40">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
              <Monitor className="h-3.5 w-3.5 text-emerald-400" />
              Станции в сети
            </div>
            <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="tabular-nums whitespace-nowrap text-xl font-semibold tracking-[-0.02em] text-[var(--text-primary)] sm:text-2xl">
                {onlineTotal} / {computers.length}
              </span>
              <span className="whitespace-nowrap text-xs text-[var(--text-muted)]">
                ({offlineTotal} выкл.)
              </span>
            </div>
            <div className="mt-1 font-mono text-[11px] text-[var(--text-muted)]">
              Средний CPU: {avgClusterCpu}%
            </div>
          </div>
          <RadialGauge percent={onlinePercent} tone="emerald" />
        </div>

        <button
          type="button"
          onClick={() => openSection('programs')}
          className="flex w-full cursor-pointer items-center justify-between gap-3 p-4 text-left transition hover:bg-[var(--bg-recessed)]/50"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
              {todayIssues === 0 ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 text-[var(--signal-amber)]" />
              )}
              Готовность к занятиям
            </div>
            <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="tabular-nums whitespace-nowrap text-xl font-semibold tracking-[-0.02em] text-[var(--text-primary)] sm:text-2xl">
                {todayOk} / {todayReports.length}
              </span>
              <span
                className={`whitespace-nowrap text-xs font-medium ${
                  todayIssues > 0
                    ? 'text-[var(--signal-amber)]'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {todayIssues > 0 ? `${todayIssues} расх.` : '100%'}
              </span>
            </div>
            <div className="mt-1 text-[11px] text-[var(--text-muted)]">
              Нажмите для исправления
            </div>
          </div>
          <RadialGauge
            percent={compliancePercent}
            tone={todayIssues === 0 ? 'emerald' : 'amber'}
          />
        </button>

        <button
          type="button"
          onClick={() => openSection('admin')}
          className="flex w-full cursor-pointer flex-col justify-between p-4 text-left transition hover:bg-[var(--bg-recessed)]/50"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
              <Activity className="h-3.5 w-3.5 text-[var(--accent-cyan)]" />
              Нагрузка кластера / WinRM
            </span>
            <span className="tabular-nums font-mono text-xs font-bold text-[var(--accent-cyan)]">
              {activeTasks.length}/5 потоков
            </span>
          </div>
          <div className="mt-1.5">
            <Sparkline values={clusterSparkValues} color="#22D3EE" height={34} />
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
            <Wifi className="h-3 w-3 shrink-0 text-[var(--accent-cyan)]" />
            <span className="truncate">Kerberos-канал шифрования активен</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => openSection('admin')}
          className="flex w-full cursor-pointer flex-col justify-between p-4 text-left transition hover:bg-[var(--bg-recessed)]/50"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--text-muted)]">
              Отложенные (Pending)
            </span>
            <Power className="h-3.5 w-3.5 text-purple-400" />
          </div>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="tabular-nums whitespace-nowrap text-xl font-semibold tracking-[-0.02em] text-[var(--text-primary)] sm:text-2xl">
              {pendingOfflineTasks.length}
            </span>
            <span className="whitespace-nowrap text-xs text-[var(--text-muted)]">
              ждут выхода в сеть
            </span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
            <Power className="h-3 w-3 shrink-0 text-purple-400" />
            <span className="truncate">Автозапуск после Wake-on-LAN</span>
          </div>
        </button>
      </div>

      {/* Топология сети, 6 изометрических карточек аудиторий или Свитчи и железо */}
      {viewMode === 'topology' && (
        <WinRmTopologyView
          classrooms={classrooms}
          computers={computers}
          todayReports={todayReports}
          tasks={tasks}
          onOpenClassroom={openClassroom}
        />
      )}

      {viewMode === 'grid' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {classrooms.map((cls, index) => {
            const audPcs = computers.filter((c) => c.classroomId === cls.id);
            const audOnlinePcs = audPcs.filter((c) => c.status !== 'offline');
            const audOnline = audOnlinePcs.length;
            const audOfflinePcs = audPcs.filter((c) => c.status === 'offline');
            const audReports = todayReports.filter((r) => r.classroomId === cls.id);
            const audIssues = audReports.filter((r) => r.status !== 'OK');

            const audAvgCpu =
              audOnlinePcs.length > 0
                ? Math.round(
                    audOnlinePcs.reduce(
                      (acc, pc) => acc + (cpuLoadMap[pc.id] ?? pc.specs.cpuLoad),
                      0
                    ) / audOnlinePcs.length
                  )
                : 0;

            const audCourseIds = Array.from(new Set(audReports.map((r) => r.courseId)));
            const audCourses = audCourseIds
              .map((cid) => courses.find((c) => c.id === cid))
              .filter((c): c is NonNullable<typeof c> => Boolean(c));

            const runningForAud = tasks.find(
              (t) =>
                (t.status === 'running' || t.status === 'queued') &&
                t.targetComputerIds.some((id) => id.startsWith(cls.id))
            );

            const primaryCourseColor = audCourses[0]?.accentColor ?? 'var(--accent-primary)';

            return (
              <div
                key={cls.id}
                style={{ animationDelay: `${index * 45}ms` }}
                className="animate-card-enter lab-panel lab-panel-interactive flex flex-col justify-between overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
              >
                <div className="space-y-3 p-4">
                  {/* Шапка аудитории с номером кабинета */}
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => openClassroom(cls.id)}
                      className="group flex min-w-0 items-start gap-2.5 text-left"
                    >
                      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-recessed)] font-mono text-xs font-bold text-[var(--text-primary)]">
                        <span
                          className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full shadow-[0_0_6px_currentColor]"
                          style={{ backgroundColor: primaryCourseColor, color: primaryCourseColor }}
                        />
                        0{cls.number}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h2 className="truncate text-sm font-semibold tracking-[-0.01em] text-[var(--text-primary)] group-hover:text-[var(--accent-cyan)]">
                            {cls.name}
                          </h2>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] opacity-0 transition group-hover:opacity-100" />
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                          <span className="font-mono">OU=Aud{cls.number}</span>
                          <span>—</span>
                          <span className="truncate">{cls.description}</span>
                        </div>
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2.5 py-1 text-right">
                      <div>
                        <div className="tabular-nums font-mono text-xs font-bold text-[var(--text-primary)]">
                          {audOnline}/{audPcs.length}
                        </div>
                        <div className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--text-muted)]">
                          <Cpu className="h-2.5 w-2.5 text-cyan-400" />
                          {audAvgCpu}%
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Курсы на сегодня с иконками + статус готовности */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {audCourses.map((course) => (
                        <span
                          key={course.id}
                          className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-recessed)]/70 px-2 py-0.5 text-[11px] font-medium text-[var(--text-primary)]"
                        >
                          <CourseIcon courseId={course.id} size={12} />
                          {course.name}
                        </span>
                      ))}
                    </div>

                    {audIssues.length === 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-[4px] border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        Готово
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openSection('programs')}
                        className="inline-flex items-center gap-1 rounded-[4px] border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-800 hover:bg-amber-500/20 dark:text-amber-300"
                      >
                        <AlertTriangle className="h-3 w-3" />
                        {audIssues.length} расх.
                      </button>
                    )}
                  </div>

                  {/* Изометрический 3D-план аудитории */}
                  <ClassroomFloorPlan
                    computers={audPcs}
                    issues={audIssues}
                    accentColor={primaryCourseColor}
                    layer={floorLayer}
                    onSelectComputer={openComputer}
                  />

                  {runningForAud && (
                    <div className="flex items-center gap-2 rounded-md border border-cyan-500/35 bg-[var(--accent-soft)] px-2.5 py-1.5 text-[11px] text-[var(--accent-cyan)]">
                      <Activity className="h-3.5 w-3.5 shrink-0 animate-pulse" />
                      <span className="truncate font-medium">{runningForAud.title}</span>
                    </div>
                  )}
                </div>

                {/* Интегрированная панель быстрых действий */}
                <div className="flex flex-wrap items-center gap-1 border-t border-[var(--border-subtle)] bg-[var(--bg-recessed)]/55 px-3 py-2">
                  <button
                    type="button"
                    onClick={() => openClassroom(cls.id)}
                    className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] px-2 py-1.5 text-[11px] font-medium text-[var(--text-primary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-cyan)]"
                  >
                    <Monitor className="h-3.5 w-3.5 shrink-0" />
                    20 ПК
                  </button>

                  <button
                    type="button"
                    onClick={() => setProfileModalClassroom(cls)}
                    title="Применить профиль ПО"
                    className="inline-flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] px-2 py-1.5 text-[11px] font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)]"
                  >
                    <Layers className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
                    Профиль
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (audIssues.length === 0) {
                        openSection('programs');
                        return;
                      }
                      const plan = buildRemediationPlan(audIssues, {
                        classrooms,
                        computers,
                        softwareCatalog,
                        profiles,
                        courses,
                        students,
                        schedule,
                      });
                      proposeAction({
                        ...plan,
                        taskType: 'compliance_remediation',
                        initiator: 'compliance',
                      });
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] px-2 py-1.5 text-[11px] font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)]"
                  >
                    <ClipboardCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    {audIssues.length > 0 ? 'Исправить' : 'Проверить'}
                  </button>

                  {audOfflinePcs.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        const prop = buildPowerActionProposal(audOfflinePcs, 'wake_on_lan');
                        proposeAction({ ...prop, initiator: 'manual' });
                      }}
                      title={`Включить оффлайн ПК (${audOfflinePcs.length}) по Wake-on-LAN`}
                      className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-md border border-purple-500/35 bg-purple-500/15 px-2 py-1.5 text-[11px] font-medium text-purple-700 transition hover:bg-purple-500/25 dark:text-purple-300"
                    >
                      <Power className="h-3.5 w-3.5 shrink-0" />
                      WoL ({audOfflinePcs.length})
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const prop = buildPowerActionProposal(audPcs, 'restart');
                        proposeAction({ ...prop, initiator: 'manual' });
                      }}
                      title="Перезагрузить все ПК аудитории"
                      aria-label={`Перезагрузить все ПК в ${cls.name}`}
                      className="inline-flex items-center justify-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] px-2 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {viewMode === 'hardware' && (() => {
        const hwClassroom = classrooms.find((c) => c.id === hwClassroomId) ?? classrooms[0];
        const hwPcs = computers.filter((pc) => pc.classroomId === hwClassroomId);
        const hwOnlinePcs = hwPcs.filter((pc) => pc.status !== 'offline');
        const hwAvgTemp =
          hwOnlinePcs.length > 0
            ? Math.round(
                hwOnlinePcs.reduce((acc, pc) => acc + (pc.specs.cpuTempC ?? 48), 0) /
                  hwOnlinePcs.length
              )
            : 0;
        const hwAvgSsd =
          hwPcs.length > 0
            ? Math.round(
                hwPcs.reduce((acc, pc) => acc + (pc.specs.ssdHealthPct ?? 96), 0) / hwPcs.length
              )
            : 0;
        const hwAvgPing =
          hwOnlinePcs.length > 0
            ? Math.round(
                hwOnlinePcs.reduce((acc, pc) => acc + (pc.specs.winrmLatencyMs ?? 12), 0) /
                  hwOnlinePcs.length
              )
            : 0;

        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="tabler-card lab-panel-interactive animate-card-enter p-3.5">
                <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  <span>Коммутатор / Порты</span>
                  <Network className="h-4 w-4 text-[#206bc4]" />
                </div>
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span className="font-mono text-lg font-bold text-[var(--text-primary)]">
                    {hwOnlinePcs.length} / {hwPcs.length} UP
                  </span>
                  <span className="font-mono text-xs text-[var(--text-muted)]">
                    VLAN {100 + (hwClassroom?.number ?? 1)}
                  </span>
                </div>
                <div className="mt-1 font-mono text-[11px] text-[var(--text-muted)]">
                  SW-AUD{hwClassroom?.number ?? 1}-01
                </div>
              </div>

              <div className="tabler-card lab-panel-interactive animate-card-enter p-3.5">
                <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  <span>Средняя темп. CPU</span>
                  <Cpu className="h-4 w-4 text-amber-500" />
                </div>
                <div className="mt-1.5 text-lg font-bold tabular-nums text-[var(--text-primary)]">
                  {hwOnlinePcs.length > 0 ? `${hwAvgTemp} °C` : '—'}
                </div>
                <div className="mt-1 text-[11px] text-[var(--text-muted)]">
                  Норма охлаждения: до 65 °C
                </div>
              </div>

              <div className="tabler-card lab-panel-interactive animate-card-enter p-3.5">
                <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  <span>Ресурс SSD (SMART)</span>
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                </div>
                <div className="mt-1.5 text-lg font-bold tabular-nums text-[var(--text-primary)]">
                  {hwAvgSsd}%
                </div>
                <div className="mt-1 text-[11px] text-[var(--text-muted)]">
                  Среднее здоровье NVMe дисков
                </div>
              </div>

              <div className="tabler-card lab-panel-interactive animate-card-enter p-3.5">
                <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  <span>Средний WinRM Ping</span>
                  <Activity className="h-4 w-4 text-cyan-500" />
                </div>
                <div className="mt-1.5 text-lg font-bold tabular-nums text-[var(--text-primary)]">
                  {hwOnlinePcs.length > 0 ? `${hwAvgPing} мс` : '—'}
                </div>
                <div className="mt-1 text-[11px] text-[var(--text-muted)]">
                  Задержка опроса телеметрии
                </div>
              </div>
            </div>

            <div className="tabler-card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Коммутаторы, VLAN и аппаратное здоровье ПК
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Мониторинг портов свитча, температуры CPU, ресурса SSD (SMART) и отклика WinRM
              </p>
            </div>
            <select
              value={hwClassroomId}
              onChange={(e) => setHwClassroomId(e.target.value)}
              className="h-8 rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2.5 text-xs font-medium"
            >
              {classrooms.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} · SW-AUD{c.number}-01 (VLAN {100 + c.number})
                </option>
              ))}
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-recessed)]/60 text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                <tr>
                  <th className="px-4 py-2.5">Хост / IP</th>
                  <th className="px-4 py-2.5">Свитч · Порт</th>
                  <th className="px-4 py-2.5">VLAN</th>
                  <th className="px-4 py-2.5">Темп. CPU</th>
                  <th className="px-4 py-2.5">SSD SMART</th>
                  <th className="px-4 py-2.5 text-right">WinRM Ping</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {computers
                  .filter((pc) => pc.classroomId === hwClassroomId)
                  .map((pc) => {
                    const temp = pc.specs.cpuTempC ?? 48;
                    const ssd = pc.specs.ssdHealthPct ?? 96;
                    const lat = pc.specs.winrmLatencyMs ?? 12;
                    return (
                      <tr
                        key={pc.id}
                        onClick={() => openComputer(pc.id)}
                        className="cursor-pointer hover:bg-[var(--bg-recessed)]/50"
                      >
                        <td className="px-4 py-2">
                          <div className="font-mono font-semibold text-[var(--text-primary)]">
                            {pc.hostname}
                          </div>
                          <div className="font-mono text-[10px] text-[var(--text-muted)]">
                            {pc.ipAddress}
                          </div>
                        </td>
                        <td className="px-4 py-2 font-mono text-[11px] text-[var(--text-secondary)]">
                          {pc.specs.switchName ?? 'SW-CORE'} ·{' '}
                          <span className="font-semibold text-[var(--accent-primary)]">
                            {pc.specs.switchPort ?? 'Gi0/1'}
                          </span>
                        </td>
                        <td className="px-4 py-2 font-mono text-[11px]">
                          <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-1.5 py-0.5">
                            VLAN {pc.specs.vlanId ?? 101}
                          </span>
                        </td>
                        <td className="px-4 py-2 font-mono">
                          <span
                            className={
                              pc.status === 'offline'
                                ? 'text-[var(--text-muted)]'
                                : temp > 65
                                ? 'font-semibold text-amber-600 dark:text-amber-400'
                                : 'text-emerald-600 dark:text-emerald-400'
                            }
                          >
                            {pc.status === 'offline' ? '—' : `${temp} °C`}
                          </span>
                        </td>
                        <td className="px-4 py-2">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[var(--bg-recessed)]">
                              <div
                                className="h-full bg-[#2fb344]"
                                style={{ width: `${ssd}%` }}
                              />
                            </div>
                            <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                              {ssd}%
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-2 text-right font-mono text-[11px]">
                          {pc.status === 'offline' ? (
                            <span className="text-[var(--text-muted)]">Оффлайн</span>
                          ) : (
                            <span className="text-emerald-600 dark:text-emerald-400">{lat} мс</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
        </div>
        );
      })()}

      {profileModalClassroom && (
        <ApplyProfileModal
          open={Boolean(profileModalClassroom)}
          onClose={() => setProfileModalClassroom(null)}
          targetComputers={computers.filter((c) => c.classroomId === profileModalClassroom.id)}
          defaultProfileId={profileModalClassroom.assignedProfileIds[0]}
        />
      )}
    </div>
  );
};
