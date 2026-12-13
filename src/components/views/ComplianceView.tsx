import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  Monitor,
  MonitorOff,
  Plus,
  RefreshCw,
  Wrench,
} from 'lucide-react';
import { buildRemediationPlan } from '../../engine/complianceEngine';
import { useApp } from '../../store/AppContext';
import type { ComplianceStatus } from '../../types/domain';
import { ComplianceBadge } from '../common/Badges';
import { CourseIcon, DiscrepancyIcon, StudentAvatar } from '../common/BrandIcons';
import { CsvImportModal } from '../modals/CsvImportModal';

export const ComplianceView: React.FC = () => {
  const {
    classrooms,
    computers,
    softwareCatalog,
    profiles,
    courses,
    students,
    schedule,
    complianceReports,
    isScanningCompliance,
    triggerComplianceScan,
    openComputer,
    openStudent,
    proposeAction,
    addScheduleItems,
    getSectionPermission,
  } = useApp();
  const canEdit =
    getSectionPermission('programs') === 'full' || getSectionPermission('admin') === 'full';

  const [dayFilter, setDayFilter] = useState<'today' | 'tomorrow'>('today');
  const [classroomFilter, setClassroomFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ComplianceStatus>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [csvOpen, setCsvOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  const [newStart, setNewStart] = useState('17:00');
  const [newEnd, setNewEnd] = useState('18:30');
  const [newAudId, setNewAudId] = useState('aud-1');
  const [newCourseId, setNewCourseId] = useState('course-python');
  const [newStudentId, setNewStudentId] = useState('stu-001');
  const [newComputerId, setNewComputerId] = useState('aud-1-pc05');

  const filteredReports = useMemo(() => {
    return complianceReports.filter((r) => {
      if (r.day !== dayFilter) return false;
      if (classroomFilter !== 'all' && r.classroomId !== classroomFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      return true;
    });
  }, [complianceReports, dayFilter, classroomFilter, statusFilter]);

  const actionableReports = filteredReports.filter((r) => r.status !== 'OK');

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBuildPlan = (targetList = actionableReports) => {
    const picked =
      selectedIds.length > 0
        ? filteredReports.filter((r) => selectedIds.includes(r.id) && r.status !== 'OK')
        : targetList;

    if (picked.length === 0) return;

    const plan = buildRemediationPlan(picked, {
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
  };

  const handleAddLesson = (e: React.FormEvent) => {
    e.preventDefault();
    addScheduleItems([
      {
        id: `sch-man-${Date.now()}`,
        day: dayFilter,
        startTime: newStart,
        endTime: newEnd,
        classroomId: newAudId,
        courseId: newCourseId,
        studentId: newStudentId,
        computerId: newComputerId,
      },
    ]);
    setAddOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="lab-page-header">
        <div>
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-[var(--text-primary)] sm:text-2xl">
            Готовность к занятиям
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Сопоставление расписания, общесистемного и пользовательского ПО, групп AD и правил изоляции AppLocker.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={triggerComplianceScan}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isScanningCompliance ? 'animate-spin' : ''}`} />
            {isScanningCompliance ? 'Сканирование...' : 'Сканировать сейчас'}
          </button>

          <button
            type="button"
            disabled={!canEdit}
            onClick={() => setCsvOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            Импорт CSV
          </button>

          <button
            type="button"
            disabled={!canEdit}
            onClick={() => setAddOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Plus className="h-3.5 w-3.5" />
            Занятие
          </button>

          <button
            type="button"
            disabled={!canEdit || actionableReports.length === 0}
            onClick={() => handleBuildPlan()}
            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Wrench className="h-3.5 w-3.5" />
            Сформировать план исправления{' '}
            {selectedIds.length > 0 ? `(${selectedIds.length})` : `(${actionableReports.length})`}
          </button>
        </div>
      </div>

      {addOpen && (
        <form
          onSubmit={handleAddLesson}
          className="grid gap-3 rounded-md border border-[var(--accent-primary)] bg-[var(--bg-surface)] p-4 text-xs sm:grid-cols-6"
        >
          <div>
            <label htmlFor="lesson-start" className="text-[var(--text-muted)]">Начало</label>
            <input
              id="lesson-start"
              name="lesson-start"
              type="text"
              value={newStart}
              onChange={(e) => setNewStart(e.target.value)}
              className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5 font-mono"
            />
          </div>
          <div>
            <label htmlFor="lesson-end" className="text-[var(--text-muted)]">Конец</label>
            <input
              id="lesson-end"
              name="lesson-end"
              type="text"
              value={newEnd}
              onChange={(e) => setNewEnd(e.target.value)}
              className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5 font-mono"
            />
          </div>
          <div>
            <label htmlFor="lesson-aud" className="text-[var(--text-muted)]">Аудитория</label>
            <select
              id="lesson-aud"
              name="lesson-aud"
              value={newAudId}
              onChange={(e) => {
                const nextAud = e.target.value;
                setNewAudId(nextAud);
                const firstPc = computers.find((c) => c.classroomId === nextAud);
                if (firstPc) setNewComputerId(firstPc.id);
              }}
              className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5"
            >
              {classrooms.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="lesson-course" className="text-[var(--text-muted)]">Курс</label>
            <select
              id="lesson-course"
              name="lesson-course"
              value={newCourseId}
              onChange={(e) => setNewCourseId(e.target.value)}
              className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="lesson-student" className="text-[var(--text-muted)]">Ученик</label>
            <select
              id="lesson-student"
              name="lesson-student"
              value={newStudentId}
              onChange={(e) => setNewStudentId(e.target.value)}
              className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="lesson-pc" className="text-[var(--text-muted)]">Компьютер</label>
            <div className="mt-1 flex items-center gap-2">
              <select
                id="lesson-pc"
                name="lesson-pc"
                aria-label="Компьютер"
                value={newComputerId}
                onChange={(e) => setNewComputerId(e.target.value)}
                className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5 font-mono"
              >
                {computers
                  .filter((c) => c.classroomId === newAudId)
                  .map((pc) => (
                    <option key={pc.id} value={pc.id}>
                      {pc.hostname}
                    </option>
                  ))}
              </select>
              <button
                type="submit"
                className="shrink-0 rounded bg-[var(--accent-primary)] px-3 py-1.5 font-semibold text-white"
              >
                ОК
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Фильтры */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => {
                setDayFilter('today');
                setSelectedIds([]);
              }}
              className={`rounded-md px-3 py-1 font-medium ${
                dayFilter === 'today'
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              Сегодня
            </button>
            <button
              type="button"
              onClick={() => {
                setDayFilter('tomorrow');
                setSelectedIds([]);
              }}
              className={`rounded-md px-3 py-1 font-medium ${
                dayFilter === 'tomorrow'
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              Завтра
            </button>
          </div>

          <select
            id="compliance-classroom-filter"
            name="compliance-classroom-filter"
            aria-label="Фильтр по аудитории"
            value={classroomFilter}
            onChange={(e) => setClassroomFilter(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs"
          >
            <option value="all">Все аудитории</option>
            {classrooms.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            id="compliance-status-filter"
            name="compliance-status-filter"
            aria-label="Фильтр по статусу"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | ComplianceStatus)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs"
          >
            <option value="all">Все статусы</option>
            <option value="OK">Готово (OK)</option>
            <option value="Missing">Требуется доустановка</option>
            <option value="Warning">Лишнее ПО / права</option>
            <option value="Offline">ПК оффлайн</option>
          </select>
        </div>

        <div className="text-xs text-[var(--text-muted)]">
          Показано записей:{' '}
          <span className="font-semibold text-[var(--text-primary)]">{filteredReports.length}</span>
        </div>
      </div>

      {/* Сводная таблица */}
      <div className="lab-panel overflow-hidden rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-recessed)] text-[var(--text-muted)]">
              <tr>
                <th className="w-9 px-3 py-3"></th>
                <th className="px-3 py-3 font-medium">Время / Аудитория</th>
                <th className="px-3 py-3 font-medium">Курс</th>
                <th className="px-3 py-3 font-medium">Ученик (AD)</th>
                <th className="px-3 py-3 font-medium">ПК</th>
                <th className="px-3 py-3 font-medium">Статус</th>
                <th className="px-3 py-3 font-medium">Выявленные расхождения</th>
                <th className="px-3 py-3 text-right font-medium">План</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filteredReports.map((rep) => {
                const cls = classrooms.find((c) => c.id === rep.classroomId);
                const crs = courses.find((c) => c.id === rep.courseId);
                const stu = students.find((s) => s.id === rep.studentId);
                const pc = computers.find((c) => c.id === rep.computerId);
                const isSelected = selectedIds.includes(rep.id);

                return (
                  <tr
                    key={rep.id}
                    className={`hover:bg-[var(--bg-recessed)]/60 ${
                      pc?.id === 'aud-1-pc05' ? 'bg-blue-50/30 dark:bg-blue-950/15' : ''
                    }`}
                  >
                    <td className="px-3 py-3">
                      <input
                        id={`rep-check-${rep.id}`}
                        name={`rep-check-${rep.id}`}
                        aria-label={`Выбрать запись ${rep.id}`}
                        type="checkbox"
                        disabled={rep.status === 'OK'}
                        checked={isSelected}
                        onChange={() => toggleSelect(rep.id)}
                        className="h-4 w-4 accent-[var(--accent-primary)] disabled:opacity-30"
                      />
                    </td>
                    <td className="px-3 py-3">
                      <div className="font-semibold text-[var(--text-primary)]">{cls?.name}</div>
                      <div className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--text-muted)]">
                        <Clock className="h-3 w-3" />
                        {rep.timeRange}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      {crs && (
                        <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                          <CourseIcon courseId={crs.id} size={14} />
                          {crs.name}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      {stu && (
                        <button
                          type="button"
                          onClick={() => openStudent(stu.id)}
                          className="flex items-center gap-2 text-left font-medium text-[var(--accent-primary)] hover:underline"
                        >
                          <StudentAvatar
                            fullName={stu.fullName}
                            status={stu.accountStatus}
                            size="sm"
                          />
                          <div>
                            <div>{stu.fullName}</div>
                            <div className="font-mono text-[11px] text-[var(--text-muted)]">
                              {stu.samAccountName}
                            </div>
                          </div>
                        </button>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      {pc && (
                        <button
                          type="button"
                          onClick={() => openComputer(pc.id)}
                          className="inline-flex items-center gap-1.5 font-mono font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)] hover:underline"
                        >
                          {pc.status === 'offline' ? (
                            <MonitorOff className="h-3.5 w-3.5 text-slate-400" />
                          ) : (
                            <Monitor className="h-3.5 w-3.5 text-emerald-500" />
                          )}
                          {pc.hostname}
                        </button>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <ComplianceBadge status={rep.status} />
                    </td>
                    <td className="max-w-xs px-3 py-3 text-[var(--text-secondary)]">
                      {rep.discrepancies.length === 0 ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Соответствует курсу
                        </span>
                      ) : (
                        <ul className="space-y-1">
                          {rep.discrepancies.map((d, i) => (
                            <li key={i} className="flex items-center gap-1.5 text-[11px]">
                              <DiscrepancyIcon type={d.type} />
                              <span>{d.label}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right">
                      {rep.status !== 'OK' && (
                        <button
                          type="button"
                          onClick={() => handleBuildPlan([rep])}
                          className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--accent-primary)] hover:bg-[var(--accent-soft)]"
                        >
                          <Wrench className="h-3 w-3" />
                          Исправить
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <CsvImportModal open={csvOpen} onClose={() => setCsvOpen(false)} />
    </div>
  );
};
