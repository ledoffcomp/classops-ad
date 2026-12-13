import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Clock,
  Download,
  Eye,
  HardDrive,
  Layers,
  ListChecks,
  Monitor,
  Package,
  Play,
  Power,
  PowerOff,
  RotateCw,
  ScrollText,
  Shield,
  Square,
  Trash2,
} from 'lucide-react';
import { evaluateScriptGuardrails } from '../../engine/guardrails';
import {
  buildApplyProfileProposal,
  buildInstallSoftwareProposal,
  buildPowerActionProposal,
  buildUninstallSoftwareProposal,
} from '../../engine/taskSimulator';
import { useApp } from '../../store/AppContext';
import { SoftwareIcon } from '../common/BrandIcons';
import { AuditLogView } from './AuditLogView';
import { SoftwareCatalogView } from './SoftwareCatalogView';
import { TasksQueueView } from './TasksQueueView';

export const AdminControlView: React.FC = () => {
  const {
    classrooms,
    computers,
    softwareCatalog,
    profiles,
    courses,
    tasks,
    scheduledJobs,
    prepRequests,
    proposeAction,
    triggerComplianceScan,
    toggleScheduledJob,
    markScheduledJobRun,
    resolvePrepRequest,
    getSectionPermission,
  } = useApp();
  const canAdmin = getSectionPermission('admin') === 'full';

  const [tab, setTab] = useState<'control' | 'scheduler' | 'tasks' | 'software' | 'audit'>('control');
  const [classroomFilter, setClassroomFilter] = useState<string>(classrooms[0]?.id ?? 'all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedSoftwareId, setSelectedSoftwareId] = useState<string>(softwareCatalog[0]?.id ?? '');
  const [selectedProfileId, setSelectedProfileId] = useState<string>(profiles[0]?.id ?? '');
  const [vncPcId, setVncPcId] = useState<string | null>(null);

  const visibleComputers = useMemo(() => {
    if (classroomFilter === 'all') return computers;
    return computers.filter((c) => c.classroomId === classroomFilter);
  }, [computers, classroomFilter]);

  const selectedComputers = useMemo(
    () => computers.filter((c) => selectedIds.includes(c.id)),
    [computers, selectedIds]
  );

  const activeTasksCount = tasks.filter(
    (t) => t.status === 'running' || t.status === 'queued' || t.status === 'pending_offline'
  ).length;

  const togglePc = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectAllVisible = () => {
    setSelectedIds(visibleComputers.map((c) => c.id));
  };

  const selectOnlineVisible = () => {
    setSelectedIds(visibleComputers.filter((c) => c.status !== 'offline').map((c) => c.id));
  };

  const selectOfflineVisible = () => {
    setSelectedIds(visibleComputers.filter((c) => c.status === 'offline').map((c) => c.id));
  };

  const clearSelection = () => setSelectedIds([]);

  const handlePower = (action: 'wake_on_lan' | 'restart' | 'shutdown') => {
    if (selectedComputers.length === 0) return;
    const proposal = buildPowerActionProposal(selectedComputers, action);
    proposeAction({ ...proposal, initiator: 'manual' });
  };

  const handleInstallSw = () => {
    if (selectedComputers.length === 0) return;
    const sw = softwareCatalog.find((s) => s.id === selectedSoftwareId);
    if (!sw) return;
    const proposal = buildInstallSoftwareProposal(selectedComputers, sw);
    proposeAction({ ...proposal, initiator: 'manual' });
  };

  const handleUninstallSw = () => {
    if (selectedComputers.length === 0) return;
    const sw = softwareCatalog.find((s) => s.id === selectedSoftwareId);
    if (!sw) return;
    // Формируем единый пакетный скрипт удаления по всем выбранным ПК
    const first = selectedComputers[0];
    if (selectedComputers.length === 1) {
      const proposal = buildUninstallSoftwareProposal(
        first,
        sw.name,
        sw.id,
        sw.silentUninstallArgs
      );
      proposeAction({ ...proposal, initiator: 'manual' });
      return;
    }
    const hosts = selectedComputers.map((c) => c.hostname);
    const script = `# Массовое удаление ${sw.name} с ${selectedComputers.length} ПК\n$Targets = @(${hosts
      .map((h) => `"${h}"`)
      .join(', ')})\nInvoke-Command -ComputerName $Targets -ThrottleLimit 5 -ScriptBlock {\n  Start-Process -FilePath "cmd.exe" -ArgumentList '/c ${sw.silentUninstallArgs}' -Wait\n}`;
    const guardrail = evaluateScriptGuardrails(script);
    proposeAction({
      title: `Удаление ${sw.name} (${selectedComputers.length} ПК)`,
      description: `Удалённая тихая деинсталляция пакета ${sw.name} с выбранных рабочих станций.`,
      taskType: 'uninstall_software',
      targetSummary:
        hosts.length > 3 ? `${hosts.slice(0, 3).join(', ')} и ещё ${hosts.length - 3}` : hosts.join(', '),
      targetComputerIds: selectedComputers.map((c) => c.id),
      targetStudentIds: [],
      script,
      riskLevel: guardrail.riskLevel,
      initiator: 'manual',
      mutations: selectedComputers.map((c) => ({
        kind: 'uninstall_software' as const,
        computerId: c.id,
        softwareId: sw.id,
      })),
      guardrail,
    });
  };

  const handleApplyProfile = () => {
    if (selectedComputers.length === 0) return;
    const profile = profiles.find((p) => p.id === selectedProfileId);
    if (!profile) return;
    const proposal = buildApplyProfileProposal(selectedComputers, profile, softwareCatalog);
    proposeAction({ ...proposal, initiator: 'manual' });
  };

  return (
    <div className="space-y-5">
      {/* Заголовок */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            Центр управления · WinRM, Питание и ПО
          </div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            Администрирование инфраструктуры
          </h1>
        </div>

        <div className="inline-flex flex-wrap rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 text-xs">
          {[
            { id: 'control', label: 'Удалённое управление', icon: Shield },
            { id: 'scheduler', label: 'Планировщик и PXE', icon: Clock },
            {
              id: 'tasks',
              label: `Очередь задач${activeTasksCount > 0 ? ` (${activeTasksCount})` : ''}`,
              icon: ListChecks,
            },
            { id: 'software', label: 'Каталог ПО и профили', icon: Package },
            { id: 'audit', label: 'Журнал аудита', icon: ScrollText },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 font-medium transition ${
                  tab === item.id
                    ? 'bg-[#206bc4] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {tab === 'tasks' && <TasksQueueView />}
      {tab === 'software' && <SoftwareCatalogView />}
      {tab === 'audit' && <AuditLogView />}

      {tab === 'scheduler' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Планировщик расписания */}
          <div className="tabler-card p-5 lg:col-span-7 space-y-4">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <Clock className="h-4 w-4 text-[#206bc4]" />
                Планировщик автоматизации (WoL / Выключение / Проверки)
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Регламентные задания управления питанием и ночным аудитом готовности аудиторий
              </p>
            </div>
            <div className="divide-y divide-[var(--border-subtle)] rounded border border-[var(--border-subtle)]">
              {scheduledJobs.map((job) => (
                <div key={job.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5 text-xs">
                  <div>
                    <div className="font-semibold text-[var(--text-primary)]">{job.name}</div>
                    <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                      Расписание: <strong className="text-[var(--text-secondary)]">{job.cronLabel}</strong> ·{' '}
                      {job.targetLabel} · Последний запуск: {job.lastRunAt}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!canAdmin}
                      onClick={() => toggleScheduledJob(job.id)}
                      className={`rounded border px-2 py-1 text-[11px] font-medium disabled:opacity-45 ${
                        job.enabled
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-recessed)] text-[var(--text-muted)]'
                      }`}
                    >
                      {job.enabled ? 'Включено' : 'Пауза'}
                    </button>
                    <button
                      type="button"
                      disabled={!canAdmin}
                      onClick={() => {
                        markScheduledJobRun(job.id);
                        if (job.actionType === 'compliance_scan') {
                          triggerComplianceScan();
                          return;
                        }
                        const targets =
                          job.actionType === 'wake_on_lan'
                            ? computers.filter((c) => c.status === 'offline')
                            : computers.filter((c) => c.status !== 'offline');
                        if (targets.length > 0) {
                          const prop = buildPowerActionProposal(targets, job.actionType);
                          proposeAction({ ...prop, initiator: 'manual' });
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded bg-[#206bc4] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#1a569d] disabled:opacity-45"
                    >
                      <Play className="h-3 w-3" /> Запустить
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Эталонные образы PXE */}
          <div className="tabler-card p-5 lg:col-span-5 space-y-4">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <HardDrive className="h-4 w-4 text-purple-500" />
                Эталонные образы ОС (Golden Image / PXE)
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Быстрое восстановление эталонной системы по сети (WDS / PXE)
              </p>
            </div>
            <div className="space-y-2.5 text-xs">
              {[
                { name: 'Win11-Edu-Dev-v2.4.wim', aud: 'Аудитории 1, 3, 5', size: '18.4 ГБ' },
                { name: 'Win11-Design-3D-v1.9.wim', aud: 'Аудитории 2, 4', size: '24.1 ГБ' },
                { name: 'Win11-Junior-Lite-v1.3.wim', aud: 'Аудитория 6', size: '12.8 ГБ' },
              ].map((img) => (
                <div
                  key={img.name}
                  className="flex items-center justify-between rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)]/40 p-3"
                >
                  <div>
                    <div className="font-mono font-semibold text-[var(--text-primary)]">
                      {img.name}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {img.aud} · {img.size}
                    </div>
                  </div>
                  <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                    PXE Ready
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'control' && (
        <div className="space-y-5">
          {prepRequests.length > 0 && (
            <div className="tabler-card p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  Заявки преподавателей на подготовку аудиторий ({prepRequests.filter((r) => r.status === 'open').length} открыто)
                </h2>
              </div>
              <div className="divide-y divide-[var(--border-subtle)] rounded border border-[var(--border-subtle)]">
                {prepRequests.map((req) => {
                  const roomName = classrooms.find((c) => c.id === req.classroomId)?.name ?? req.classroomId;
                  const courseName = courses.find((c) => c.id === req.courseId)?.name ?? req.courseId;
                  return (
                    <div key={req.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs">
                      <div>
                        <span className="font-semibold text-[var(--text-primary)]">{roomName}</span>
                        <span className="mx-1.5 text-[var(--text-muted)]">·</span>
                        <span className="text-[var(--text-secondary)]">{courseName}</span>
                        <span className="mx-1.5 text-[var(--text-muted)]">·</span>
                        <span className="text-[var(--text-muted)]">{req.teacherName} ({req.createdAt})</span>
                        <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">{req.note}</div>
                      </div>
                      {req.status === 'open' ? (
                        <button
                          type="button"
                          disabled={!canAdmin}
                          onClick={() => resolvePrepRequest(req.id)}
                          className="rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-45"
                        >
                          Выполнено
                        </button>
                      ) : (
                        <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                          Закрыта
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Левая колонка: выбор аудитории и ПК */}
          <div className="tabler-card p-4 lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
              <div>
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  1. Выберите целевые рабочие станции
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Выбрано ПК: <strong className="text-[var(--accent-primary)]">{selectedIds.length}</strong> из {computers.length}
                </p>
              </div>
              <select
                value={classroomFilter}
                onChange={(e) => setClassroomFilter(e.target.value)}
                className="h-8 rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2.5 text-xs font-medium"
              >
                {classrooms.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} (20 ПК)
                  </option>
                ))}
                <option value="all">Все аудитории (120 ПК)</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-1.5 text-xs">
              <button
                type="button"
                onClick={selectAllVisible}
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2.5 py-1 font-medium hover:border-[var(--accent-primary)]"
              >
                Выбрать все ({visibleComputers.length})
              </button>
              <button
                type="button"
                onClick={selectOnlineVisible}
                className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-medium text-emerald-700 dark:text-emerald-300"
              >
                Только онлайн
              </button>
              <button
                type="button"
                onClick={selectOfflineVisible}
                className="rounded border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 font-medium text-amber-700 dark:text-amber-300"
              >
                Только оффлайн
              </button>
              {selectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={clearSelection}
                  className="rounded border border-[var(--border-subtle)] px-2.5 py-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  Снять выделение
                </button>
              )}
            </div>

            <div className="grid max-h-[420px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
              {visibleComputers.map((pc) => {
                const isSelected = selectedIds.includes(pc.id);
                const isOnline = pc.status !== 'offline';
                return (
                  <button
                    key={pc.id}
                    type="button"
                    onClick={() => togglePc(pc.id)}
                    className={`flex items-center justify-between rounded border px-2.5 py-2 text-left text-xs transition ${
                      isSelected
                        ? 'border-[#206bc4] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-recessed)]/40 hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${
                            pc.status === 'running_task'
                              ? 'animate-pulse bg-blue-500'
                              : isOnline
                              ? 'bg-emerald-500'
                              : 'bg-slate-400'
                          }`}
                        />
                        <span className="truncate font-mono font-semibold text-[var(--text-primary)]">
                          {pc.hostname}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate font-mono text-[10px] text-[var(--text-muted)]">
                        {pc.ipAddress}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {isOnline && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setVncPcId(pc.id);
                          }}
                          title="Удалённый просмотр экрана (VNC)"
                          className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[#206bc4]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {isSelected ? (
                        <CheckSquare className="h-4 w-4 shrink-0 text-[#206bc4]" />
                      ) : (
                        <Square className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Правая колонка: Действия над выбранными ПК */}
          <div className="space-y-4 lg:col-span-5">
            {/* Блок питания */}
            <div className="tabler-card lab-panel-interactive p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <Monitor className="h-4 w-4 text-[#206bc4]" />
                2. Управление питанием (WoL / WinRM)
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                Массовое включение, перезагрузка или выключение выбранных рабочих станций через Guardrails.
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <button
                  type="button"
                  disabled={!canAdmin || selectedComputers.length === 0}
                  onClick={() => handlePower('wake_on_lan')}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded border border-emerald-500/30 bg-emerald-500/10 px-2.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500/20 disabled:opacity-40 dark:text-emerald-300"
                >
                  <Power className="h-3.5 w-3.5" />
                  Включить (WoL)
                </button>
                <button
                  type="button"
                  disabled={!canAdmin || selectedComputers.length === 0}
                  onClick={() => handlePower('restart')}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded border border-amber-500/30 bg-amber-500/10 px-2.5 text-xs font-semibold text-amber-700 transition hover:bg-amber-500/20 disabled:opacity-40 dark:text-amber-300"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  Перезагрузить
                </button>
                <button
                  type="button"
                  disabled={!canAdmin || selectedComputers.length === 0}
                  onClick={() => handlePower('shutdown')}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded border border-rose-500/30 bg-rose-500/10 px-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-500/20 disabled:opacity-40 dark:text-rose-300"
                >
                  <PowerOff className="h-3.5 w-3.5" />
                  Выключить
                </button>
              </div>
            </div>

            {/* Блок автоматической установки / удаления ПО */}
            <div className="tabler-card lab-panel-interactive p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <Package className="h-4 w-4 text-[#206bc4]" />
                3. Автоматическая установка и удаление ПО
              </div>
              <select
                value={selectedSoftwareId}
                onChange={(e) => setSelectedSoftwareId(e.target.value)}
                className="h-9 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-3 text-xs"
              >
                {softwareCatalog.map((sw) => (
                  <option key={sw.id} value={sw.id}>
                    {sw.name} v{sw.version} ({sw.category})
                  </option>
                ))}
              </select>
              {(() => {
                const activeSw = softwareCatalog.find((s) => s.id === selectedSoftwareId);
                if (!activeSw) return null;
                return (
                  <div className="flex items-center justify-between gap-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)]/50 px-3 py-2 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <SoftwareIcon catalogId={activeSw.id} name={activeSw.name} size={22} />
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-[var(--text-primary)]">
                          {activeSw.name}
                        </div>
                        <div className="font-mono text-[10px] text-[var(--text-muted)]">
                          v{activeSw.version} · {activeSw.category}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-[var(--text-muted)]">
                      {activeSw.sizeLabel}
                    </span>
                  </div>
                );
              })()}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!canAdmin || selectedComputers.length === 0}
                  onClick={handleInstallSw}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded bg-[#206bc4] px-3 text-xs font-medium text-white transition hover:bg-[#1a569d] disabled:opacity-40"
                >
                  <Download className="h-3.5 w-3.5" />
                  Установить ПО
                </button>
                <button
                  type="button"
                  disabled={!canAdmin || selectedComputers.length === 0}
                  onClick={handleUninstallSw}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded border border-rose-500/30 bg-rose-500/10 px-3 text-xs font-medium text-rose-700 transition hover:bg-rose-500/20 disabled:opacity-40 dark:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Удалить ПО
                </button>
              </div>
            </div>

            {/* Блок развертывания профиля */}
            <div className="tabler-card lab-panel-interactive p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <Layers className="h-4 w-4 text-purple-500" />
                4. Развёртывание профиля аудитории
              </div>
              <select
                value={selectedProfileId}
                onChange={(e) => setSelectedProfileId(e.target.value)}
                className="h-9 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-3 text-xs"
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.softwareIds.length} пакетов)
                  </option>
                ))}
              </select>
              {(() => {
                const activeProf = profiles.find((p) => p.id === selectedProfileId);
                if (!activeProf) return null;
                return (
                  <div className="flex flex-wrap gap-1.5">
                    {activeProf.softwareIds.map((swId) => {
                      const sw = softwareCatalog.find((s) => s.id === swId);
                      if (!sw) return null;
                      return (
                        <span
                          key={sw.id}
                          className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)]/60 px-2 py-0.5 text-[11px]"
                        >
                          <SoftwareIcon catalogId={sw.id} name={sw.name} size={14} />
                          {sw.name}
                        </span>
                      );
                    })}
                  </div>
                );
              })()}
              <button
                type="button"
                disabled={!canAdmin || selectedComputers.length === 0}
                onClick={handleApplyProfile}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[#206bc4] hover:text-[#206bc4] disabled:opacity-40"
              >
                Применить профиль к выбранным ({selectedComputers.length} ПК)
              </button>
            </div>
          </div>
          </div>
        </div>
      )}
      {/* Модалка удалённого просмотра экрана (VNC/RDP) */}
      {vncPcId && (() => {
        const pc = computers.find((c) => c.id === vncPcId);
        if (!pc) return null;
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
            <div className="tabler-card w-full max-w-2xl overflow-hidden shadow-2xl">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="font-mono font-bold text-[var(--text-primary)]">
                    VNC-сессия: {pc.hostname} ({pc.ipAddress})
                  </span>
                  <span className="text-[var(--text-muted)]">
                    Пользователь: {pc.currentUser ?? 'Экран входа Windows'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setVncPcId(null)}
                  className="rounded border border-[var(--border-subtle)] px-2.5 py-1 font-medium hover:bg-[var(--bg-recessed)]"
                >
                  Закрыть
                </button>
              </div>
              <div className="bg-[#0f172a] p-6 text-slate-200 font-mono text-xs">
                <div className="rounded border border-slate-700 bg-slate-900/90 p-4 space-y-2">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2 text-[11px] text-slate-400">
                    <span>{pc.specs.os}</span>
                    <span>CPU {pc.specs.cpuLoad}% · RAM {pc.specs.ramUsedGb}/{pc.specs.ramTotalGb} ГБ</span>
                  </div>
                  <div className="py-8 text-center space-y-2">
                    <Monitor className="mx-auto h-10 w-10 text-blue-400" />
                    <div className="text-sm font-semibold text-white">
                      {pc.currentUser
                        ? `Активная сессия: EDU\\${pc.currentUser}`
                        : 'Рабочая станция ожидает входа ученика'}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Установлено программ: {pc.installedSoftware.length} · Порт {pc.specs.switchName} ({pc.specs.switchPort})
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
