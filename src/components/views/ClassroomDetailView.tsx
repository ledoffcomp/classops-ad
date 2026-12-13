import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckSquare,
  LayoutGrid,
  Layers,
  Monitor,
  PackagePlus,
  Power,
  Presentation,
  RefreshCw,
  Rows3,
  Square,
  Terminal,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { buildPowerActionProposal } from '../../engine/taskSimulator';
import { useApp } from '../../store/AppContext';
import type { ComplianceStatus } from '../../types/domain';
import { WorkstationCard } from '../visuals/WorkstationCard';
import { ApplyProfileModal } from '../modals/ApplyProfileModal';
import { InstallSoftwareModal } from '../modals/InstallSoftwareModal';

type FilterMode = 'all' | 'online' | 'offline' | 'issues' | 'running';
type LayoutMode = 'rows' | 'grid';

export const ClassroomDetailView: React.FC = () => {
  const {
    classrooms,
    computers,
    students,
    complianceReports,
    selectedClassroomId,
    openDashboard,
    openComputer,
    proposeAction,
  } = useApp();

  const [filter, setFilter] = useState<FilterMode>('all');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('rows');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const classroom = classrooms.find((c) => c.id === selectedClassroomId);
  const audComputers = useMemo(
    () => computers.filter((c) => c.classroomId === selectedClassroomId),
    [computers, selectedClassroomId]
  );

  const todayReports = useMemo(
    () => complianceReports.filter((r) => r.day === 'today' && r.classroomId === selectedClassroomId),
    [complianceReports, selectedClassroomId]
  );

  if (!classroom) return null;

  const getPcWorstCompliance = (pcId: string): ComplianceStatus | null => {
    const pcReps = todayReports.filter((r) => r.computerId === pcId);
    if (pcReps.length === 0) return null;
    if (pcReps.some((r) => r.status === 'Offline')) return 'Offline';
    if (pcReps.some((r) => r.status === 'Missing')) return 'Missing';
    if (pcReps.some((r) => r.status === 'Warning')) return 'Warning';
    return 'OK';
  };

  const filteredComputers = audComputers.filter((pc) => {
    if (filter === 'online') return pc.status !== 'offline';
    if (filter === 'offline') return pc.status === 'offline';
    if (filter === 'running') return pc.status === 'running_task';
    if (filter === 'issues') {
      const st = getPcWorstCompliance(pc.id);
      return st === 'Missing' || st === 'Warning' || st === 'Offline';
    }
    return true;
  });

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredComputers.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredComputers.map((c) => c.id));
    }
  };

  const targetComputers =
    selectedIds.length > 0
      ? audComputers.filter((c) => selectedIds.includes(c.id))
      : audComputers;

  const renderCard = (pc: (typeof audComputers)[number]) => {
    const activeStudent = students.find((s) => s.samAccountName === pc.currentUser);
    return (
      <WorkstationCard
        key={pc.id}
        computer={pc}
        student={activeStudent}
        complianceStatus={getPcWorstCompliance(pc.id)}
        selected={selectedIds.includes(pc.id)}
        onToggleSelect={() => toggleSelect(pc.id)}
        onOpenComputer={() => openComputer(pc.id)}
      />
    );
  };

  // Группировка по 4 рядам для режима "Схема класса"
  const rows = [0, 1, 2, 3].map((rowIndex) =>
    filteredComputers.slice(rowIndex * 5, rowIndex * 5 + 5)
  );

  return (
    <div className="space-y-5">
      {/* Открытая шапка аудитории */}
      <div className="lab-page-header">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={openDashboard}
            aria-label="Назад к обзору аудиторий"
            className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)]"
            title="Назад к обзору аудиторий"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-sm border border-[var(--border-strong)] bg-[var(--bg-surface)] font-mono text-xs font-bold text-[var(--text-primary)]">
                0{classroom.number}
              </span>
              <h1 className="text-xl font-semibold tracking-[-0.02em] text-[var(--text-primary)] sm:text-2xl">
                {classroom.name}
              </h1>
              <span className="rounded-sm border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2 py-0.5 font-mono text-xs text-[var(--text-muted)]">
                {classroom.ouPath}
              </span>
            </div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">{classroom.description}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setInstallModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
          >
            <PackagePlus className="h-4 w-4" />
            Установить ПО {selectedIds.length > 0 ? `(${selectedIds.length})` : '(все 20)'}
          </button>
          <button
            type="button"
            onClick={() => setProfileModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)]"
          >
            <Layers className="h-4 w-4 text-[var(--accent-primary)]" />
            Применить профиль
          </button>
          <button
            type="button"
            onClick={() => {
              const offlineTargets = targetComputers.filter((c) => c.status === 'offline');
              const pcs = offlineTargets.length > 0 ? offlineTargets : targetComputers;
              const action = offlineTargets.length > 0 ? 'wake_on_lan' : 'restart';
              const prop = buildPowerActionProposal(pcs, action);
              proposeAction({ ...prop, initiator: 'manual' });
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)]"
          >
            {targetComputers.some((c) => c.status === 'offline') ? (
              <>
                <Power className="h-4 w-4 text-purple-600 dark:text-purple-400" /> Включить оффлайн (WoL)
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4 text-[var(--text-secondary)]" /> Перезагрузить
              </>
            )}
          </button>
        </div>
      </div>

      {/* Панель фильтров, переключателя вида и массового выделения */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['all', `Все (${audComputers.length})`, Monitor],
              ['online', `Онлайн (${audComputers.filter((c) => c.status !== 'offline').length})`, Wifi],
              ['offline', `Оффлайн (${audComputers.filter((c) => c.status === 'offline').length})`, WifiOff],
              ['issues', 'Есть расхождения', AlertTriangle],
              ['running', 'Выполняют задачу', Terminal],
            ] as Array<[FilterMode, string, React.FC<{ className?: string }>]>
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                filter === key
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-recessed)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setLayoutMode('rows')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium ${
                layoutMode === 'rows'
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <Rows3 className="h-3.5 w-3.5" />
              Ряды класса
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode('grid')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium ${
                layoutMode === 'grid'
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Сетка
            </button>
          </div>

          <button
            type="button"
            onClick={toggleSelectAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-recessed)]"
          >
            {selectedIds.length === filteredComputers.length && filteredComputers.length > 0 ? (
              <CheckSquare className="h-4 w-4 text-[var(--accent-primary)]" />
            ) : (
              <Square className="h-4 w-4" />
            )}
            Выбрано: {selectedIds.length}
          </button>
        </div>
      </div>

      {/* Отображение 20 компьютеров */}
      {layoutMode === 'rows' && filter === 'all' ? (
        <div className="classroom-floor-grid space-y-5 rounded-md border border-[var(--border-subtle)] p-4 sm:p-5">
          {/* Верхняя зона: доска и место преподавателя */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-dashed border-[var(--border-strong)] pb-4">
            <div className="flex flex-1 items-center justify-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5">
              <Presentation className="h-4 w-4 text-[var(--accent-primary)]" />
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                Интерактивная доска и проектор — {classroom.name}
              </span>
            </div>
            <div className="flex items-center gap-2 rounded-md border border-amber-600/30 bg-amber-500/10 px-4 py-2.5 text-xs font-semibold text-amber-900 dark:border-amber-500/35 dark:bg-slate-800 dark:text-amber-300">
              <Monitor className="h-4 w-4" />
              <span>Рабочее место преподавателя</span>
            </div>
          </div>

          {/* 4 ряда компьютеров с центральным проходом */}
          <div className="space-y-4">
            {rows.map((rowPcs, rIdx) => {
              const left = rowPcs.slice(0, 2);
              const right = rowPcs.slice(2, 5);
              return (
                <div key={rIdx} className="space-y-1.5">
                  <div className="flex items-center gap-2 text-[11px] font-semibold text-[var(--text-muted)]">
                    <span className="rounded bg-[var(--bg-surface)] px-2 py-0.5 font-mono border border-[var(--border-subtle)]">
                      Ряд {rIdx + 1}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-3 xl:grid-cols-[2fr_20px_3fr]">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {left.map((pc) => renderCard(pc))}
                    </div>
                    <div className="hidden items-center justify-center xl:flex">
                      <div className="h-full border-x border-dashed border-[var(--border-strong)]/60" />
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {right.map((pc) => renderCard(pc))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
          {filteredComputers.map((pc) => renderCard(pc))}
        </div>
      )}

      <InstallSoftwareModal
        open={installModalOpen}
        onClose={() => setInstallModalOpen(false)}
        targetComputers={targetComputers}
      />

      <ApplyProfileModal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        targetComputers={targetComputers}
        defaultProfileId={classroom.assignedProfileIds[0]}
      />
    </div>
  );
};
