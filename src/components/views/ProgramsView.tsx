import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarCheck,
  GraduationCap,
  Key,
  Layers,
  Package,
  Plus,
  UserPlus,
  Users,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { CourseIcon, StudentAvatar, SoftwareIcon } from '../common/BrandIcons';
import { ComplianceView } from './ComplianceView';

export const ProgramsView: React.FC = () => {
  const {
    courses,
    students,
    profiles,
    softwareCatalog,
    classrooms,
    computers,
    complianceReports,
    openStudent,
    enrollStudentInCourse,
    addCourse,
    getSectionPermission,
  } = useApp();
  const canEditPrograms = getSectionPermission('programs') === 'full';

  const [tab, setTab] = useState<'courses' | 'compliance'>('courses');
  const [selectedCourseId, setSelectedCourseId] = useState<string>(courses[0]?.id ?? '');
  const [enrollStudentId, setEnrollStudentId] = useState<string>('');
  const [showNewCourseModal, setShowNewCourseModal] = useState(false);
  const [attendanceMap, setAttendanceMap] = useState<Record<string, boolean>>({});
  const [completedModules, setCompletedModules] = useState<Record<string, boolean>>({
    'mod-1': true,
    'mod-2': true,
  });

  // Поля нового курса
  const [newName, setNewName] = useState('');
  const [newTeacher, setNewTeacher] = useState('Алексей Воронов');
  const [newPrice, setNewPrice] = useState(14000);
  const [newDuration, setNewDuration] = useState(8);
  const [newProfileId, setNewProfileId] = useState(profiles[0]?.id ?? '');
  const [newDesc, setNewDesc] = useState('');

  const selectedCourse = courses.find((c) => c.id === selectedCourseId) ?? courses[0];

  const enrolledStudents = useMemo(() => {
    if (!selectedCourse) return [];
    return students.filter((s) => s.courseIds.includes(selectedCourse.id));
  }, [students, selectedCourse]);

  const availableToEnroll = useMemo(() => {
    if (!selectedCourse) return [];
    return students.filter((s) => !s.courseIds.includes(selectedCourse.id));
  }, [students, selectedCourse]);

  const courseProfile = profiles.find((p) => p.id === selectedCourse?.profileId);
  const requiredSoftware = useMemo(() => {
    if (!courseProfile) return [];
    return courseProfile.softwareIds
      .map((id) => softwareCatalog.find((s) => s.id === id))
      .filter((s): s is NonNullable<typeof s> => Boolean(s));
  }, [courseProfile, softwareCatalog]);

  const courseClassrooms = useMemo(() => {
    if (!selectedCourse) return [];
    return classrooms.filter((cls) => cls.assignedProfileIds.includes(selectedCourse.profileId));
  }, [classrooms, selectedCourse]);

  const todayIssuesCount = complianceReports.filter(
    (r) => r.day === 'today' && r.status !== 'OK'
  ).length;

  const handleEnroll = () => {
    if (!selectedCourse || !enrollStudentId) return;
    enrollStudentInCourse(enrollStudentId, selectedCourse.id);
    setEnrollStudentId('');
  };

  const handleCreateCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const safeSlug = newName
      .trim()
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_|_$/g, '') || 'Custom';
    addCourse({
      name: newName.trim(),
      profileId: newProfileId,
      adSecurityGroup: `Course_${safeSlug}`,
      accentColor: '#206bc4',
      hiddenShortcutsForOtherCourses: [],
      pricePerMonth: Number(newPrice) || 12000,
      durationMonths: Number(newDuration) || 6,
      teacherName: newTeacher.trim() || 'Преподаватель академии',
      description: newDesc.trim() || 'Учебная программа IT TOP с привязкой к профилю ПО.',
    });
    setNewName('');
    setNewDesc('');
    setShowNewCourseModal(false);
  };

  return (
    <div className="space-y-5">
      {/* Заголовок */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            Учебный процесс · Курсы и профили ПО
          </div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            Программы обучения
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setTab('courses')}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 font-medium transition ${
                tab === 'courses'
                  ? 'bg-[#206bc4] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Курсы ({courses.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('compliance')}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 font-medium transition ${
                tab === 'compliance'
                  ? 'bg-[#206bc4] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <CalendarCheck className="h-3.5 w-3.5" />
              Готовность к занятиям
              {todayIssuesCount > 0 && (
                <span className="rounded bg-amber-500/20 px-1.5 py-0.2 font-mono text-[10px] font-bold text-amber-600 dark:text-amber-300">
                  {todayIssuesCount}
                </span>
              )}
            </button>
          </div>
          {tab === 'courses' && (
            <button
              type="button"
              disabled={!canEditPrograms}
              onClick={() => setShowNewCourseModal(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded bg-[#206bc4] px-3 text-xs font-medium text-white shadow-xs hover:bg-[#1a569d] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Plus className="h-3.5 w-3.5" />
              Новый курс
            </button>
          )}
        </div>
      </div>

      {tab === 'compliance' ? (
        <ComplianceView />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Список курсов */}
          <div className="space-y-3 lg:col-span-5">
            {courses.map((course) => {
              const count = students.filter((s) => s.courseIds.includes(course.id)).length;
              const isSelected = selectedCourse?.id === course.id;
              return (
                <button
                  key={course.id}
                  type="button"
                  onClick={() => setSelectedCourseId(course.id)}
                  className={`tabler-card lab-panel-interactive w-full p-4 text-left ${
                    isSelected
                      ? 'border-[#206bc4] ring-1 ring-[#206bc4]/30'
                      : 'hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <CourseIcon courseId={course.id} />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-[var(--text-primary)]">
                          {course.name}
                        </div>
                        <div className="text-xs text-[var(--text-muted)]">
                          Преподаватель: {course.teacherName}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--text-primary)]">
                      {count} уч.
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-[11px] text-[var(--text-muted)]">
                    <span className="font-mono">{course.adSecurityGroup}</span>
                    <span>
                      {course.pricePerMonth.toLocaleString('ru-RU')} ₽/мес · {course.durationMonths} мес.
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Детальная карточка выбранного курса */}
          {selectedCourse && (
            <div className="tabler-card p-5 lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
                <div className="flex items-center gap-3">
                  <CourseIcon courseId={selectedCourse.id} />
                  <div>
                    <h2 className="text-lg font-bold text-[var(--text-primary)]">
                      {selectedCourse.name}
                    </h2>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {selectedCourse.description}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-sm font-bold text-[var(--text-primary)]">
                    {selectedCourse.pricePerMonth.toLocaleString('ru-RU')} ₽/мес
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Длительность: {selectedCourse.durationMonths} мес.
                  </div>
                </div>
              </div>

              {/* Связанная инфраструктура и профиль ПО */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)]/50 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-muted)] uppercase">
                    <Layers className="h-3.5 w-3.5 text-[#206bc4]" />
                    Профиль ПО и AD-группа
                  </div>
                  <div className="mt-1.5 text-xs font-semibold text-[var(--text-primary)]">
                    {courseProfile?.name ?? 'Не привязан'}
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                    AD: {selectedCourse.adSecurityGroup}
                  </div>
                </div>

                <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)]/50 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-muted)] uppercase">
                    <GraduationCap className="h-3.5 w-3.5 text-emerald-500" />
                    Аудитории проведения
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {courseClassrooms.length > 0 ? (
                      courseClassrooms.map((cls) => (
                        <span
                          key={cls.id}
                          className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-primary)]"
                        >
                          {cls.name}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-[var(--text-muted)]">Не назначены</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Требуемое ПО и контроль лицензий */}
              <div>
                <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[var(--text-primary)]">
                  <span className="flex items-center gap-1.5">
                    <Package className="h-3.5 w-3.5 text-[#206bc4]" />
                    Требуемое ПО и лицензии ({requiredSoftware.length})
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] font-normal text-emerald-600 dark:text-emerald-400">
                    <Key className="h-3 w-3" /> Лицензий достаточно
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {requiredSoftware.map((sw) => {
                    const installedCount = computers.filter((pc) =>
                      pc.installedSoftware.some((e) => e.catalogId === sw.id)
                    ).length;
                    const poolTotal = Math.max(installedCount + 10, 40);
                    return (
                      <span
                        key={sw.id}
                        className="inline-flex items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)]/60 px-2.5 py-1 text-[11px] text-[var(--text-primary)]"
                      >
                        <SoftwareIcon catalogId={sw.id} name={sw.name} size={16} />
                        <span>{sw.name}</span>
                        <span className="font-mono text-[10px] text-[var(--text-muted)]">
                          ({installedCount}/{poolTotal} лиц.)
                        </span>
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* Учебный план (Модули курса) */}
              <div>
                <div className="mb-2 text-xs font-semibold text-[var(--text-primary)]">
                  Учебный план (нажмите на модуль для отметки прохождения)
                </div>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {[
                    { id: 'mod-1', title: 'Модуль 1. Основы и инструментарий', hours: 24 },
                    { id: 'mod-2', title: 'Модуль 2. Практика и архитектура', hours: 32 },
                    { id: 'mod-3', title: 'Модуль 3. Командная работа и Git', hours: 28 },
                    { id: 'mod-4', title: 'Модуль 4. Итоговый проект и защита', hours: 20 },
                  ].map((mod) => {
                    const key = `${selectedCourse.id}-${mod.id}`;
                    const done = completedModules[key] ?? completedModules[mod.id] ?? false;
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() =>
                          setCompletedModules((prev) => ({ ...prev, [key]: !done }))
                        }
                        className={`flex items-center justify-between rounded border px-2.5 py-2 text-left text-xs transition ${
                          done
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-recessed)]/40 text-[var(--text-secondary)]'
                        }`}
                      >
                        <span className="truncate font-medium">{mod.title}</span>
                        <span className="ml-2 shrink-0 font-mono text-[10px]">{mod.hours} ч</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ученики на курсе + зачисление */}
              <div>
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                    <Users className="h-3.5 w-3.5 text-[#206bc4]" />
                    Ученики на программе ({enrolledStudents.length})
                  </div>
                  {availableToEnroll.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      <select
                        value={enrollStudentId}
                        onChange={(e) => setEnrollStudentId(e.target.value)}
                        className="h-8 rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2 text-xs"
                      >
                        <option value="">Зачислить ученика…</option>
                        {availableToEnroll.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.fullName} ({s.samAccountName})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={!canEditPrograms || !enrollStudentId}
                        onClick={handleEnroll}
                        className="inline-flex h-8 items-center gap-1 rounded bg-[#206bc4] px-2.5 text-xs font-medium text-white hover:bg-[#1a569d] disabled:opacity-40"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        Добавить
                      </button>
                    </div>
                  )}
                </div>

                <div className="divide-y divide-[var(--border-subtle)] rounded border border-[var(--border-subtle)]">
                  {enrolledStudents.map((st) => {
                    const present = attendanceMap[st.id] ?? true;
                    return (
                      <div
                        key={st.id}
                        className="flex items-center justify-between px-3 py-2 text-xs hover:bg-[var(--bg-recessed)]/50"
                      >
                        <button
                          type="button"
                          onClick={() => openStudent(st.id)}
                          className="flex items-center gap-2.5 text-left"
                        >
                          <StudentAvatar fullName={st.fullName} size="sm" />
                          <span>
                            <span className="font-medium text-[var(--text-primary)] hover:text-[#206bc4]">
                              {st.fullName}
                            </span>
                            <span className="ml-2 font-mono text-[10px] text-[var(--text-muted)]">
                              {st.samAccountName}
                            </span>
                          </span>
                        </button>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setAttendanceMap((prev) => ({ ...prev, [st.id]: !present }))
                            }
                            className={`rounded border px-2 py-0.5 text-[10px] font-medium transition ${
                              present
                                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-recessed)] text-[var(--text-muted)]'
                            }`}
                          >
                            {present ? 'Был на занятии' : 'Отсутствовал'}
                          </button>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              st.paymentStatus === 'paid'
                                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                : st.paymentStatus === 'overdue'
                                ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                                : 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                            }`}
                          >
                            {st.paymentStatus === 'paid'
                              ? 'Оплачено'
                              : st.paymentStatus === 'overdue'
                              ? 'Долг'
                              : 'График'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Модалка создания курса */}
      {showNewCourseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <form onSubmit={handleCreateCourse} className="tabler-card w-full max-w-md p-5 shadow-2xl">
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              Создать программу обучения
            </h3>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-medium text-[var(--text-secondary)]">
                  Название курса
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Например: Кибербезопасность и Linux"
                  className="h-9 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-3"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-medium text-[var(--text-secondary)]">
                    Цена в месяц (₽)
                  </label>
                  <input
                    type="number"
                    value={newPrice}
                    onChange={(e) => setNewPrice(Number(e.target.value))}
                    className="h-9 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-3 font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[var(--text-secondary)]">
                    Длительность (мес.)
                  </label>
                  <input
                    type="number"
                    value={newDuration}
                    onChange={(e) => setNewDuration(Number(e.target.value))}
                    className="h-9 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-3 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-medium text-[var(--text-secondary)]">
                  Профиль ПО
                </label>
                <select
                  value={newProfileId}
                  onChange={(e) => setNewProfileId(e.target.value)}
                  className="h-9 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-3"
                >
                  {profiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-medium text-[var(--text-secondary)]">
                  Преподаватель
                </label>
                <input
                  type="text"
                  value={newTeacher}
                  onChange={(e) => setNewTeacher(e.target.value)}
                  className="h-9 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-3"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-[var(--text-secondary)]">
                  Описание
                </label>
                <textarea
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] p-2.5"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewCourseModal(false)}
                className="h-9 rounded border border-[var(--border-subtle)] px-3 text-xs font-medium"
              >
                Отмена
              </button>
              <button
                type="submit"
                className="h-9 rounded bg-[#206bc4] px-4 text-xs font-medium text-white hover:bg-[#1a569d]"
              >
                Создать курс
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
