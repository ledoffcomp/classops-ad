import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Bell,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  ExternalLink,
  GraduationCap,
  ListChecks,
  LogOut,
  Moon,
  Plus,
  Search,
  Shield,
  ShieldAlert,
  Sun,
  Users,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import type { AttendanceRecord, Student, StudentAchievement } from '../../types/domain';
import { AnimatedPortalBackdrop } from '../common/AnimatedPortalBackdrop';
import { CourseIcon, StudentAvatar } from '../common/BrandIcons';
import { ItTopLogo } from '../common/ItTopLogo';

type TeacherTab = 'journal' | 'homework' | 'attendance' | 'debtors' | 'schedule';

const rub = (n: number) => `${n.toLocaleString('ru-RU')} ₽`;

interface TeacherPortalViewProps {
  onSwitchToAdmin?: () => void;
}

export const TeacherPortalView: React.FC<TeacherPortalViewProps> = ({ onSwitchToAdmin }) => {
  const {
    authUser,
    staff,
    students,
    courses,
    classrooms,
    computers,
    schedule,
    complianceReports,
    grades,
    attendance,
    assignments,
    submissions,
    prepRequests,
    theme,
    toggleTheme,
    logoutUser,
    addStudentGrade,
    bulkAddGrades,
    setStudentAttendance,
    awardStudentAchievement,
    notifyStudentPaymentReminder,
    createAssignment,
    reviewHomework,
    requestClassroomPrep,
  } = useApp();

  const [tab, setTab] = useState<TeacherTab>('journal');
  const [search, setSearch] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState<string>('all');
  const [attCourseId, setAttCourseId] = useState<string>('');
  const [attDate, setAttDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [onlyDebtors, setOnlyDebtors] = useState(false);
  const [notifiedIds, setNotifiedIds] = useState<Record<string, boolean>>({});

  // Модалка выставления одиночной оценки
  const [gradeTarget, setGradeTarget] = useState<Student | null>(null);
  const [gradeScore, setGradeScore] = useState(11);
  const [gradeTopic, setGradeTopic] = useState('Практическая работа по модулю');
  const [gradeComment, setGradeComment] = useState('');
  const [gradeCourseId, setGradeCourseId] = useState('');

  // Модалка массового выставления оценок
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkCourseId, setBulkCourseId] = useState('');
  const [bulkTopic, setBulkTopic] = useState('Контрольный срез по модулю');
  const [bulkScores, setBulkScores] = useState<Record<string, number>>({});

  // Модалка выдачи достижения
  const [achTarget, setAchTarget] = useState<Student | null>(null);
  const [achTitle, setAchTitle] = useState('Лучший проект недели');
  const [achDesc, setAchDesc] = useState('Отличное выполнение практического задания на уроке');
  const [achPoints, setAchPoints] = useState(150);
  const [achIcon, setAchIcon] = useState<StudentAchievement['icon']>('trophy');

  // Новое домашнее задание
  const [newHwCourseId, setNewHwCourseId] = useState('');
  const [newHwTitle, setNewHwTitle] = useState('');
  const [newHwDesc, setNewHwDesc] = useState('');
  const [newHwDue, setNewHwDue] = useState(() =>
    new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
  );
  const [newHwUrl, setNewHwUrl] = useState('https://github.com/it-top-academy/starter');
  const [hwStatusFilter, setHwStatusFilter] = useState<'all' | 'pending' | 'revision' | 'approved'>('all');
  const [reviewDrafts, setReviewDrafts] = useState<
    Record<string, { score: number; comment: string }>
  >({});

  const teacherMember = useMemo(
    () => staff.find((m) => m.id === authUser?.staffId),
    [staff, authUser]
  );

  const myCourses = useMemo(() => {
    if (teacherMember && teacherMember.courseIds.length > 0) {
      return courses.filter((c) => teacherMember.courseIds.includes(c.id));
    }
    return courses;
  }, [courses, teacherMember]);

  const activeAttCourseId = attCourseId || myCourses[0]?.id || courses[0]?.id || '';
  const activeHwCourseId = newHwCourseId || myCourses[0]?.id || courses[0]?.id || '';
  const activeBulkCourseId = bulkCourseId || myCourses[0]?.id || courses[0]?.id || '';

  const myStudents = useMemo(() => {
    const myCourseIdSet = new Set(myCourses.map((c) => c.id));
    return students.filter((s) => s.courseIds.some((cid) => myCourseIdSet.has(cid)));
  }, [students, myCourses]);

  const filteredJournalStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return myStudents.filter((s) => {
      if (selectedCourseId !== 'all' && !s.courseIds.includes(selectedCourseId)) return false;
      if (q && !s.fullName.toLowerCase().includes(q) && !s.samAccountName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [myStudents, selectedCourseId, search]);

  const getStudentAvg = (studentId: string): string => {
    const list = grades.filter((g) => g.studentId === studentId);
    if (list.length === 0) return '—';
    const avg = list.reduce((acc, g) => acc + g.score, 0) / list.length;
    return avg.toFixed(1);
  };

  const getStudentAttendancePct = (studentId: string): number => {
    const list = attendance.filter((a) => a.studentId === studentId);
    if (list.length === 0) return 100;
    const score = list.reduce(
      (acc, a) => acc + (a.status === 'present' ? 1 : a.status === 'late' ? 0.5 : 0),
      0
    );
    return Math.round((score / list.length) * 100);
  };

  // Risk Radar: ученики с низкой посещаемостью или просрочкой оплаты
  const riskStudents = useMemo(() => {
    return myStudents
      .map((s) => {
        const att = getStudentAttendancePct(s.id);
        const overdue = s.paymentStatus === 'overdue';
        const lowAtt = att < 80;
        if (!overdue && !lowAtt) return null;
        return { student: s, att, overdue, lowAtt };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [myStudents, attendance]);

  const myAssignments = useMemo(() => {
    const ids = new Set(myCourses.map((c) => c.id));
    return assignments.filter((a) => ids.has(a.courseId));
  }, [assignments, myCourses]);

  const mySubmissions = useMemo(() => {
    const aIds = new Set(myAssignments.map((a) => a.id));
    return submissions.filter((s) => {
      if (!aIds.has(s.assignmentId)) return false;
      if (hwStatusFilter !== 'all' && s.status !== hwStatusFilter) return false;
      return true;
    });
  }, [submissions, myAssignments, hwStatusFilter]);

  const pendingSubmissionsCount = useMemo(() => {
    const aIds = new Set(myAssignments.map((a) => a.id));
    return submissions.filter((s) => aIds.has(s.assignmentId) && s.status === 'pending').length;
  }, [submissions, myAssignments]);

  const groupMetrics = useMemo(() => {
    const myStudentIds = new Set(myStudents.map((s) => s.id));
    const myGrades = grades.filter((g) => myStudentIds.has(g.studentId));
    const avgGrade =
      myGrades.length > 0
        ? (myGrades.reduce((acc, g) => acc + g.score, 0) / myGrades.length).toFixed(1)
        : '—';

    const myAtt = attendance.filter((a) => myStudentIds.has(a.studentId));
    const attPct =
      myAtt.length > 0
        ? Math.round(
            (myAtt.reduce(
              (acc, a) => acc + (a.status === 'present' ? 1 : a.status === 'late' ? 0.5 : 0),
              0
            ) /
              myAtt.length) *
              100
          )
        : 100;

    const debtorsCount = myStudents.filter((s) => s.paymentStatus !== 'paid').length;
    const overdueCount = myStudents.filter((s) => s.paymentStatus === 'overdue').length;

    return { avgGrade, attPct, debtorsCount, overdueCount };
  }, [myStudents, grades, attendance]);

  const openGradeModal = (st: Student) => {
    setGradeTarget(st);
    setGradeCourseId(
      myCourses.find((c) => st.courseIds.includes(c.id))?.id ?? myCourses[0]?.id ?? ''
    );
    setGradeScore(11);
    setGradeTopic('Практическая работа по модулю');
    setGradeComment('');
  };

  const handleSaveGrade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradeTarget || !gradeCourseId) return;
    addStudentGrade({
      studentId: gradeTarget.id,
      courseId: gradeCourseId,
      date: new Date().toISOString().slice(0, 10),
      topic: gradeTopic.trim() || 'Практическая работа',
      score: gradeScore,
      maxScore: 12,
      teacherName: authUser?.fullName ?? 'Преподаватель',
      comment: gradeComment.trim() || undefined,
    });
    setGradeTarget(null);
  };

  const handleBulkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetStudents = myStudents.filter((s) => s.courseIds.includes(activeBulkCourseId));
    const today = new Date().toISOString().slice(0, 10);
    const entries = targetStudents.map((s) => ({
      studentId: s.id,
      courseId: activeBulkCourseId,
      date: today,
      topic: bulkTopic.trim() || 'Контрольный срез',
      score: bulkScores[s.id] ?? 10,
      maxScore: 12,
      teacherName: authUser?.fullName ?? 'Преподаватель',
    }));
    bulkAddGrades(entries);
    setBulkOpen(false);
  };

  const handleSaveAchievement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!achTarget) return;
    awardStudentAchievement({
      studentId: achTarget.id,
      title: achTitle.trim() || 'Успехи в обучении',
      description: achDesc.trim() || 'Отличная работа на занятии',
      date: new Date().toISOString().slice(0, 10),
      icon: achIcon,
      points: Number(achPoints) || 100,
    });
    setAchTarget(null);
  };

  const handleCreateHw = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHwTitle.trim() || !activeHwCourseId) return;
    createAssignment({
      courseId: activeHwCourseId,
      title: newHwTitle.trim(),
      description: newHwDesc.trim() || 'Выполните практическое задание и приложите ссылку на репозиторий.',
      dueDate: newHwDue,
      teacherName: authUser?.fullName ?? 'Преподаватель',
      materialUrl: newHwUrl.trim() || undefined,
    });
    setNewHwTitle('');
    setNewHwDesc('');
  };

  const handleAttendanceToggle = (
    studentId: string,
    status: AttendanceRecord['status']
  ) => {
    setStudentAttendance({
      studentId,
      courseId: activeAttCourseId,
      date: attDate,
      status,
    });
  };

  const mySchedule = useMemo(() => {
    const ids = new Set(myCourses.map((c) => c.id));
    return schedule.filter((s) => ids.has(s.courseId));
  }, [schedule, myCourses]);

  return (
    <div className="noc-canvas flex min-h-dvh w-full flex-col text-[var(--text-primary)]">
      <AnimatedPortalBackdrop variant="teacher" />
      {/* Шапка кабинета преподавателя */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <ItTopLogo theme={theme === 'dark' ? 'on-dark' : 'on-light'} compact />
            <span className="hidden h-5 w-px bg-[var(--border-subtle)] sm:inline-block" />
            <span className="hidden rounded-full border border-[#D71940]/30 bg-[#D71940]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#D71940] sm:inline-flex dark:text-rose-300">
              Кабинет преподавателя
            </span>
          </div>

          <div className="flex items-center gap-2">
            {onSwitchToAdmin && (
              <button
                type="button"
                onClick={onSwitchToAdmin}
                className="inline-flex h-8 items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2.5 text-xs font-medium text-[var(--text-primary)] transition hover:border-[#206bc4]"
              >
                <Shield className="h-3.5 w-3.5 text-[#206bc4]" />
                <span className="hidden md:inline">Админ-панель (RBAC)</span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              title="Переключить тему"
              aria-label="Переключить тему"
              className="inline-flex h-8 w-8 items-center justify-center rounded border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-recessed)] hover:text-[var(--text-primary)]"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <div className="hidden items-center gap-2 border-l border-[var(--border-subtle)] pl-2.5 sm:flex">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#8E00D5] to-[#D71940] font-mono text-[11px] font-bold text-white">
                {authUser?.initials ?? 'ПР'}
              </div>
              <div className="leading-tight">
                <div className="text-xs font-semibold text-[var(--text-primary)]">
                  {authUser?.fullName ?? 'Преподаватель'}
                </div>
                <div className="font-mono text-[10px] text-[var(--text-muted)]">
                  {teacherMember?.roleTitle ?? 'Преподаватель IT TOP'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={logoutUser}
              title="Выйти из аккаунта"
              aria-label="Выйти из аккаунта"
              className="inline-flex h-8 items-center gap-1.5 rounded border border-[var(--border-subtle)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Выйти</span>
            </button>
          </div>
        </div>

        <nav className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="mx-auto flex max-w-[1440px] gap-1 overflow-x-auto px-4 sm:px-6">
            {(
              [
                { id: 'journal', label: 'Журнал и успеваемость', icon: Users },
                {
                  id: 'homework',
                  label: 'Домашние задания',
                  icon: ClipboardList,
                  badge: pendingSubmissionsCount > 0 ? pendingSubmissionsCount : undefined,
                },
                { id: 'attendance', label: 'Посещаемость', icon: ClipboardCheck },
                {
                  id: 'debtors',
                  label: 'Задолженности по оплате',
                  icon: Wallet,
                  badge: groupMetrics.overdueCount > 0 ? groupMetrics.overdueCount : undefined,
                },
                { id: 'schedule', label: 'Расписание и аудитории', icon: Calendar },
              ] as Array<{
                id: TeacherTab;
                label: string;
                icon: React.FC<{ className?: string }>;
                badge?: number;
              }>
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`relative flex h-11 shrink-0 items-center gap-2 px-3.5 text-xs font-medium transition ${
                    active
                      ? 'text-[#8E00D5] dark:text-purple-300'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span className="rounded bg-rose-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-rose-600 dark:text-rose-300">
                      {item.badge}
                    </span>
                  )}
                  {active && (
                    <span className="absolute right-0 bottom-0 left-0 h-[2px] bg-gradient-to-r from-[#8E00D5] to-[#D71940]" />
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-5 px-4 py-5 sm:px-6">
        {/* 4 KPI карточки */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="tabler-card lab-panel-interactive animate-card-enter p-4">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-muted)] uppercase">
              <span>Мои курсы</span>
              <GraduationCap className="h-4 w-4 text-[#8E00D5]" />
            </div>
            <div className="mt-2 text-2xl font-bold tabular-nums">{myCourses.length}</div>
            <div className="mt-1 truncate text-xs text-[var(--text-muted)]">
              {myCourses.map((c) => c.name).join(', ')}
            </div>
          </div>

          <div className="tabler-card lab-panel-interactive animate-card-enter p-4">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-muted)] uppercase">
              <span>Учеников в группах</span>
              <Users className="h-4 w-4 text-[#206bc4]" />
            </div>
            <div className="mt-2 text-2xl font-bold tabular-nums">{myStudents.length}</div>
            <div className="mt-1 text-xs text-[var(--text-muted)]">
              Активных в Active Directory
            </div>
          </div>

          <div className="tabler-card lab-panel-interactive animate-card-enter p-4">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-muted)] uppercase">
              <span>Средний балл / Посещ.</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold tabular-nums">{groupMetrics.avgGrade}</span>
              <span className="text-xs text-[var(--text-muted)]">/ 12</span>
              <span className="ml-auto font-mono text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                {groupMetrics.attPct}%
              </span>
            </div>
            <div className="mt-1 text-xs text-[var(--text-muted)]">По всем вашим группам</div>
          </div>

          <div
            onClick={() => setTab('debtors')}
            className="tabler-card lab-panel-interactive animate-card-enter p-4"
          >
            <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-muted)] uppercase">
              <span>Требуют внимания</span>
              <AlertTriangle className="h-4 w-4 text-amber-500" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
                {riskStudents.length}
              </span>
              <span className="text-xs text-[var(--text-muted)]">
                в Risk Radar (долг/пропуски)
              </span>
            </div>
            <div className="mt-1 text-xs text-[var(--text-muted)]">
              Просрочек оплаты: {groupMetrics.overdueCount}
            </div>
          </div>
        </div>

        {/* Вкладка 1: Журнал + Risk Radar + Массовое выставление оценок */}
        {tab === 'journal' && (
          <div className="space-y-4">
            {riskStudents.length > 0 && (
              <div className="tabler-card border-amber-500/35 bg-amber-500/5 p-4">
                <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
                  <ShieldAlert className="h-4 w-4" />
                  Risk Radar: ученики с падением посещаемости (&lt;80%) или просрочкой оплаты ({riskStudents.length})
                </div>
                <div className="flex flex-wrap gap-2">
                  {riskStudents.slice(0, 6).map(({ student: st, att, overdue, lowAtt }) => (
                    <div
                      key={st.id}
                      className="flex items-center gap-2 rounded-md border border-amber-500/30 bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
                    >
                      <span className="font-medium">{st.fullName}</span>
                      {lowAtt && (
                        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] text-amber-700 dark:text-amber-300">
                          Посещ: {att}%
                        </span>
                      )}
                      {overdue && (
                        <span className="rounded bg-rose-500/15 px-1.5 py-0.5 font-mono text-[10px] text-rose-700 dark:text-rose-300">
                          Долг
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="tabler-card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Журнал учеников и успеваемость
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBulkOpen(true)}
                    className="inline-flex h-8 items-center gap-1.5 rounded bg-[#8E00D5] px-3 text-xs font-medium text-white transition hover:bg-[#7600b0]"
                  >
                    <ListChecks className="h-3.5 w-3.5" />
                    Массовый ввод оценок
                  </button>
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Поиск ученика…"
                      className="h-8 rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] pr-3 pl-8 text-xs"
                    />
                  </div>
                  <select
                    value={selectedCourseId}
                    onChange={(e) => setSelectedCourseId(e.target.value)}
                    className="h-8 rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2.5 text-xs"
                  >
                    <option value="all">Все мои курсы</option>
                    {myCourses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-recessed)]/60 text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                    <tr>
                      <th className="px-4 py-2.5">Ученик</th>
                      <th className="px-4 py-2.5">Курс</th>
                      <th className="px-4 py-2.5 text-center">Средний балл</th>
                      <th className="px-4 py-2.5 text-center">Посещаемость</th>
                      <th className="px-4 py-2.5">Оплата</th>
                      <th className="px-4 py-2.5 text-right">Действия</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {filteredJournalStudents.map((st) => {
                      const stCourses = myCourses.filter((c) => st.courseIds.includes(c.id));
                      const attPct = getStudentAttendancePct(st.id);
                      return (
                        <tr key={st.id} className="hover:bg-[var(--bg-recessed)]/40">
                          <td className="px-4 py-2.5">
                            <div className="flex items-center gap-2.5">
                              <StudentAvatar fullName={st.fullName} size="sm" />
                              <div>
                                <div className="font-medium text-[var(--text-primary)]">
                                  {st.fullName}
                                </div>
                                <div className="font-mono text-[10px] text-[var(--text-muted)]">
                                  {st.samAccountName}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-2.5">
                            <div className="flex flex-wrap gap-1">
                              {stCourses.map((c) => (
                                <span
                                  key={c.id}
                                  className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-1.5 py-0.5 text-[11px]"
                                >
                                  <CourseIcon courseId={c.id} size={11} />
                                  {c.name}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="px-4 py-2.5 text-center font-mono font-bold text-[#8E00D5] dark:text-purple-300">
                            {getStudentAvg(st.id)}
                          </td>
                          <td className="px-4 py-2.5 text-center font-mono">
                            <span
                              className={
                                attPct >= 80
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-amber-600 dark:text-amber-400'
                              }
                            >
                              {attPct}%
                            </span>
                          </td>
                          <td className="px-4 py-2.5">
                            {st.paymentStatus === 'paid' ? (
                              <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                                Оплачено
                              </span>
                            ) : st.paymentStatus === 'partial' ? (
                              <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                                Частично
                              </span>
                            ) : (
                              <span className="rounded bg-rose-500/15 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                                Долг
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openGradeModal(st)}
                                className="inline-flex items-center gap-1 rounded bg-[#8E00D5] px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-[#7400b0]"
                              >
                                <Plus className="h-3 w-3" />
                                Оценка
                              </button>
                              <button
                                type="button"
                                onClick={() => setAchTarget(st)}
                                title="Выдать достижение"
                                className="inline-flex items-center gap-1 rounded border border-amber-500/35 bg-amber-500/10 px-2 py-1 text-[11px] font-medium text-amber-700 transition hover:bg-amber-500/20 dark:text-amber-300"
                              >
                                <Award className="h-3 w-3" />
                                Награда
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Вкладка 2: Домашние задания и проверка работ */}
        {tab === 'homework' && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Форма публикации ДЗ */}
            <form onSubmit={handleCreateHw} className="tabler-card h-fit space-y-3 p-5 lg:col-span-4 text-xs">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Новое домашнее задание
              </h2>
              <div>
                <label className="mb-1 block font-medium">Курс</label>
                <select
                  value={activeHwCourseId}
                  onChange={(e) => setNewHwCourseId(e.target.value)}
                  className="h-8 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2.5"
                >
                  {myCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-medium">Название задания</label>
                <input
                  type="text"
                  required
                  value={newHwTitle}
                  onChange={(e) => setNewHwTitle(e.target.value)}
                  placeholder="Например: REST API на FastAPI"
                  className="h-8 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2.5"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium">Описание и требования</label>
                <textarea
                  rows={3}
                  value={newHwDesc}
                  onChange={(e) => setNewHwDesc(e.target.value)}
                  placeholder="Опишите критерии приёмки работы…"
                  className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] p-2.5"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block font-medium">Дедлайн</label>
                  <input
                    type="date"
                    value={newHwDue}
                    onChange={(e) => setNewHwDue(e.target.value)}
                    className="h-8 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2 font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium">Материалы (URL)</label>
                  <input
                    type="url"
                    value={newHwUrl}
                    onChange={(e) => setNewHwUrl(e.target.value)}
                    className="h-8 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2 font-mono"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded bg-[#8E00D5] font-medium text-white hover:bg-[#7600b0]"
              >
                <Plus className="h-3.5 w-3.5" />
                Опубликовать задание
              </button>
            </form>

            {/* Сданные работы на проверку */}
            <div className="tabler-card overflow-hidden lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-3">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Проверка сданных работ ({mySubmissions.length})
                </h2>
                <select
                  value={hwStatusFilter}
                  onChange={(e) =>
                    setHwStatusFilter(e.target.value as 'all' | 'pending' | 'revision' | 'approved')
                  }
                  className="h-8 rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2.5 text-xs"
                >
                  <option value="all">Все статусы</option>
                  <option value="pending">На проверке</option>
                  <option value="revision">На доработке</option>
                  <option value="approved">Принятые</option>
                </select>
              </div>
              <div className="divide-y divide-[var(--border-subtle)]">
                {mySubmissions.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[var(--text-muted)]">
                    Нет работ с выбранным статусом.
                  </div>
                ) : (
                  mySubmissions.map((sub) => {
                    const assign = myAssignments.find((a) => a.id === sub.assignmentId);
                    const st = students.find((s) => s.id === sub.studentId);
                    const draft = reviewDrafts[sub.id] ?? {
                      score: sub.score ?? 11,
                      comment: sub.teacherComment ?? '',
                    };
                    return (
                      <div key={sub.id} className="space-y-2.5 p-4 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="font-semibold text-[var(--text-primary)]">
                              {st?.fullName ?? sub.studentId}
                            </span>{' '}
                            · <span className="text-[var(--text-muted)]">{assign?.title}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <a
                              href={sub.repoUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-mono text-[11px] text-[#206bc4] hover:underline"
                            >
                              {sub.repoUrl}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                            <span
                              className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                                sub.status === 'approved'
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                  : sub.status === 'revision'
                                  ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                  : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              }`}
                            >
                              {sub.status === 'approved'
                                ? `Принято (${sub.score ?? 11}/12)`
                                : sub.status === 'revision'
                                ? 'На доработке'
                                : 'Ожидает проверки'}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="number"
                            min={1}
                            max={12}
                            value={draft.score}
                            onChange={(e) =>
                              setReviewDrafts((prev) => ({
                                ...prev,
                                [sub.id]: { ...draft, score: Number(e.target.value) },
                              }))
                            }
                            aria-label="Оценка за ДЗ"
                            className="h-7 w-16 rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2 font-mono"
                          />
                          <input
                            type="text"
                            value={draft.comment}
                            onChange={(e) =>
                              setReviewDrafts((prev) => ({
                                ...prev,
                                [sub.id]: { ...draft, comment: e.target.value },
                              }))
                            }
                            placeholder="Комментарий к проверке…"
                            className="h-7 flex-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2.5"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              reviewHomework({
                                submissionId: sub.id,
                                status: 'approved',
                                score: draft.score,
                                teacherComment: draft.comment || 'Работа принята',
                              })
                            }
                            className="h-7 rounded bg-emerald-600 px-2.5 font-medium text-white hover:bg-emerald-700"
                          >
                            Принять
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              reviewHomework({
                                submissionId: sub.id,
                                status: 'revision',
                                teacherComment: draft.comment || 'Требуются доработки',
                              })
                            }
                            className="h-7 rounded border border-rose-500/35 bg-rose-500/10 px-2.5 font-medium text-rose-700 hover:bg-rose-500/20 dark:text-rose-300"
                          >
                            На доработку
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* Вкладка 3: Посещаемость */}
        {tab === 'attendance' && (
          <div className="tabler-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
              <div>
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Отметка посещаемости на занятии
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Изменения мгновенно отражаются в личном кабинете ученика
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={activeAttCourseId}
                  onChange={(e) => setAttCourseId(e.target.value)}
                  className="h-8 rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2.5 text-xs"
                >
                  {myCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={attDate}
                  onChange={(e) => setAttDate(e.target.value)}
                  className="h-8 rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2.5 font-mono text-xs"
                />
              </div>
            </div>

            <div className="divide-y divide-[var(--border-subtle)]">
              {myStudents
                .filter((s) => s.courseIds.includes(activeAttCourseId))
                .map((st) => {
                  const rec = attendance.find(
                    (a) =>
                      a.studentId === st.id &&
                      a.courseId === activeAttCourseId &&
                      a.date === attDate
                  );
                  return (
                    <div
                      key={st.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--bg-recessed)]/40"
                    >
                      <div className="flex items-center gap-2.5">
                        <StudentAvatar fullName={st.fullName} size="sm" />
                        <div>
                          <div className="text-xs font-medium text-[var(--text-primary)]">
                            {st.fullName}
                          </div>
                          <div className="font-mono text-[10px] text-[var(--text-muted)]">
                            Общая посещаемость: {getStudentAttendancePct(st.id)}%
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {(
                          [
                            { id: 'present', label: 'Был', activeCls: 'bg-emerald-600 text-white border-emerald-600' },
                            { id: 'late', label: 'Опоздал', activeCls: 'bg-amber-500 text-white border-amber-500' },
                            { id: 'absent', label: 'Н (Пропуск)', activeCls: 'bg-rose-600 text-white border-rose-600' },
                          ] as const
                        ).map((btn) => {
                          const isSelected = rec?.status === btn.id;
                          return (
                            <button
                              key={btn.id}
                              type="button"
                              onClick={() => handleAttendanceToggle(st.id, btn.id)}
                              className={`rounded border px-3 py-1 text-xs font-medium transition ${
                                isSelected
                                  ? btn.activeCls
                                  : 'border-[var(--border-subtle)] bg-[var(--bg-recessed)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                              }`}
                            >
                              {btn.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* Вкладка 4: Задолженности по оплате */}
        {tab === 'debtors' && (
          <div className="tabler-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
              <div>
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Контроль оплат и задолженностей учеников
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Ученики с просрочкой могут быть ограничены в допуске к практическим экзаменам
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={onlyDebtors}
                  onChange={(e) => setOnlyDebtors(e.target.checked)}
                />
                Только с задолженностью
              </label>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-recessed)]/60 text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Ученик</th>
                    <th className="px-4 py-2.5">Статус</th>
                    <th className="px-4 py-2.5 text-right">Оплачено / Всего</th>
                    <th className="px-4 py-2.5 text-right">Остаток</th>
                    <th className="px-4 py-2.5">Следующий платёж</th>
                    <th className="px-4 py-2.5 text-right">Напоминание</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {myStudents
                    .filter((s) => (!onlyDebtors ? true : s.paymentStatus !== 'paid'))
                    .map((st) => {
                      const rem = Math.max(0, st.totalTuition - st.paidAmount);
                      const reminded = notifiedIds[st.id];
                      return (
                        <tr key={st.id} className="hover:bg-[var(--bg-recessed)]/40">
                          <td className="px-4 py-2.5 font-medium">{st.fullName}</td>
                          <td className="px-4 py-2.5">
                            {st.paymentStatus === 'paid' ? (
                              <span className="text-emerald-600 dark:text-emerald-400">Оплачено</span>
                            ) : st.paymentStatus === 'partial' ? (
                              <span className="text-amber-600 dark:text-amber-400">Частично</span>
                            ) : (
                              <span className="font-semibold text-rose-600 dark:text-rose-400">
                                Просрочка
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono">
                            {rub(st.paidAmount)} / {rub(st.totalTuition)}
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono font-semibold text-rose-600 dark:text-rose-400">
                            {rem > 0 ? rub(rem) : '—'}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-[11px] text-[var(--text-muted)]">
                            {rem > 0 ? st.nextPaymentDate : '—'}
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            {rem > 0 && (
                              <button
                                type="button"
                                disabled={reminded}
                                onClick={() => {
                                  notifyStudentPaymentReminder(st.id);
                                  setNotifiedIds((prev) => ({ ...prev, [st.id]: true }));
                                }}
                                className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] font-medium transition hover:bg-[var(--bg-recessed)] disabled:opacity-50"
                              >
                                <Bell className="h-3 w-3 text-[#D71940]" />
                                {reminded ? 'Отправлено' : 'Напомнить'}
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
        )}

        {/* Вкладка 5: Расписание и быстрый запрос ПО в аудиторию */}
        {tab === 'schedule' && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="tabler-card p-5 lg:col-span-7 space-y-3">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Моё расписание занятий
              </h2>
              <div className="space-y-2">
                {mySchedule.slice(0, 12).map((item) => {
                  const course = courses.find((c) => c.id === item.courseId);
                  const room = classrooms.find((r) => r.id === item.classroomId);
                  const st = students.find((s) => s.id === item.studentId);
                  const pc = computers.find((c) => c.id === item.computerId);
                  return (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-recessed)]/45 px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-[var(--text-primary)]">
                          {course?.name}
                        </span>{' '}
                        · <span className="text-[var(--text-secondary)]">{st?.fullName}</span>
                      </div>
                      <div className="flex items-center gap-2 font-mono text-[11px] text-[var(--text-muted)]">
                        <span>{item.day === 'today' ? 'Сегодня' : 'Завтра'}</span>
                        <span>
                          {item.startTime}–{item.endTime}
                        </span>
                        <span>{room?.name}</span>
                        <span>{pc?.hostname}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="tabler-card p-5 lg:col-span-5 space-y-3">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Готовность аудиторий и запрос ПО
              </h2>
              <div className="space-y-2">
                {classrooms.map((cls) => {
                  const reps = complianceReports.filter(
                    (r) => r.classroomId === cls.id && r.day === 'today'
                  );
                  const issues = reps.filter((r) => r.status !== 'OK').length;
                  const existingReq = prepRequests.find((r) => r.classroomId === cls.id);
                  return (
                    <div
                      key={cls.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-subtle)] px-3 py-2 text-xs"
                    >
                      <div>
                        <div className="font-medium text-[var(--text-primary)]">{cls.name}</div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          {issues === 0 ? 'ПО готово к уроку' : `Обнаружено расхождений: ${issues}`}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {existingReq ? (
                          <span className="rounded bg-blue-500/15 px-2 py-0.5 text-[10px] font-semibold text-blue-700 dark:text-blue-300">
                            Заявка отправлена
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              requestClassroomPrep({
                                classroomId: cls.id,
                                courseId: myCourses[0]?.id ?? courses[0]?.id ?? 'course-python',
                                note: `Подготовить профиль ПО для ${myCourses[0]?.name ?? 'занятия'}`,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2 py-1 text-[11px] font-medium hover:border-[#8E00D5]"
                          >
                            <Wrench className="h-3 w-3 text-[#8E00D5]" />
                            Подготовить ПО
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Модалка массового выставления оценок */}
      {bulkOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleBulkSubmit}
            className="tabler-card w-full max-w-xl space-y-4 p-5 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Массовый ввод оценок группе</h3>
              <button
                type="button"
                onClick={() => setBulkOpen(false)}
                className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-recessed)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-medium">Курс</label>
                <select
                  value={activeBulkCourseId}
                  onChange={(e) => setBulkCourseId(e.target.value)}
                  className="h-8 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2.5"
                >
                  {myCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-medium">Тема занятия</label>
                <input
                  type="text"
                  required
                  value={bulkTopic}
                  onChange={(e) => setBulkTopic(e.target.value)}
                  className="h-8 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2.5"
                />
              </div>
            </div>
            <div className="max-h-64 divide-y divide-[var(--border-subtle)] overflow-y-auto rounded border border-[var(--border-subtle)]">
              {myStudents
                .filter((s) => s.courseIds.includes(activeBulkCourseId))
                .map((s) => (
                  <div key={s.id} className="flex items-center justify-between px-3 py-2">
                    <span className="font-medium">{s.fullName}</span>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      value={bulkScores[s.id] ?? 10}
                      onChange={(e) =>
                        setBulkScores((prev) => ({
                          ...prev,
                          [s.id]: Math.max(1, Math.min(12, Number(e.target.value))),
                        }))
                      }
                      className="h-7 w-16 rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2 text-center font-mono font-bold"
                    />
                  </div>
                ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBulkOpen(false)}
                className="h-8 rounded border border-[var(--border-subtle)] px-3"
              >
                Отмена
              </button>
              <button
                type="submit"
                className="h-8 rounded bg-[#8E00D5] px-4 font-semibold text-white hover:bg-[#7600b0]"
              >
                Сохранить всем
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Модалка выставления оценки */}
      {gradeTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveGrade}
            className="tabler-card w-full max-w-md space-y-4 p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">
                Выставить оценку: {gradeTarget.fullName}
              </h3>
              <button
                type="button"
                onClick={() => setGradeTarget(null)}
                className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-recessed)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-medium">Курс</label>
                <select
                  value={gradeCourseId}
                  onChange={(e) => setGradeCourseId(e.target.value)}
                  className="h-9 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-3"
                >
                  {myCourses
                    .filter((c) => gradeTarget.courseIds.includes(c.id))
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-medium">Тема занятия / работы</label>
                <input
                  type="text"
                  required
                  value={gradeTopic}
                  onChange={(e) => setGradeTopic(e.target.value)}
                  className="h-9 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-3"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium">
                  Оценка (1–12): <strong className="font-mono text-[#8E00D5]">{gradeScore}</strong>
                </label>
                <input
                  type="range"
                  min={1}
                  max={12}
                  value={gradeScore}
                  onChange={(e) => setGradeScore(Number(e.target.value))}
                  className="w-full"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium">Комментарий преподавателя</label>
                <input
                  type="text"
                  value={gradeComment}
                  onChange={(e) => setGradeComment(e.target.value)}
                  placeholder="Например: Отличная работа!"
                  className="h-9 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-3"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setGradeTarget(null)}
                className="h-8 rounded border border-[var(--border-subtle)] px-3 text-xs"
              >
                Отмена
              </button>
              <button
                type="submit"
                className="h-8 rounded bg-[#8E00D5] px-4 text-xs font-medium text-white hover:bg-[#7600b0]"
              >
                Сохранить оценку
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Модалка выдачи достижения */}
      {achTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveAchievement}
            className="tabler-card w-full max-w-md space-y-4 p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">
                Наградить ученика: {achTarget.fullName}
              </h3>
              <button
                type="button"
                onClick={() => setAchTarget(null)}
                className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-recessed)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-medium">Название достижения</label>
                <input
                  type="text"
                  required
                  value={achTitle}
                  onChange={(e) => setAchTitle(e.target.value)}
                  className="h-9 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-3"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium">Описание</label>
                <input
                  type="text"
                  required
                  value={achDesc}
                  onChange={(e) => setAchDesc(e.target.value)}
                  className="h-9 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-3"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-medium">Иконка</label>
                  <select
                    value={achIcon}
                    onChange={(e) => setAchIcon(e.target.value as StudentAchievement['icon'])}
                    className="h-9 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-3"
                  >
                    <option value="trophy">Кубок</option>
                    <option value="star">Звезда</option>
                    <option value="flame">Огонь</option>
                    <option value="award">Медаль</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium">Баллы XP</label>
                  <input
                    type="number"
                    min={50}
                    max={500}
                    step={10}
                    value={achPoints}
                    onChange={(e) => setAchPoints(Number(e.target.value))}
                    className="h-9 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-3 font-mono"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAchTarget(null)}
                className="h-8 rounded border border-[var(--border-subtle)] px-3 text-xs"
              >
                Отмена
              </button>
              <button
                type="submit"
                className="h-8 rounded bg-[#D71940] px-4 text-xs font-medium text-white hover:bg-[#b81435]"
              >
                Выдать награду
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
