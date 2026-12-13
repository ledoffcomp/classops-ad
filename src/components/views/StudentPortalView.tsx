import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  ExternalLink,
  Flame,
  Gift,
  GraduationCap,
  LogOut,
  Monitor,
  Moon,
  Printer,
  QrCode,
  Receipt,
  Send,
  ShoppingBag,
  Star,
  Sun,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import { MERCH_CATALOG } from '../../data/academicSeed';
import { useApp } from '../../store/AppContext';
import type { Course, PaymentRecord } from '../../types/domain';
import { AnimatedPortalBackdrop } from '../common/AnimatedPortalBackdrop';
import { CourseIcon, StudentAvatar } from '../common/BrandIcons';
import { ItTopLogo } from '../common/ItTopLogo';

type StudentTab = 'overview' | 'program' | 'homework' | 'diary' | 'payments';

const rub = (n: number) => `${n.toLocaleString('ru-RU')} ₽`;

export const StudentPortalView: React.FC = () => {
  const {
    authUser,
    students,
    courses,
    classrooms,
    computers,
    schedule,
    grades,
    attendance,
    achievements,
    assignments,
    submissions,
    merchOrders,
    securityPolicies,
    theme,
    toggleTheme,
    logoutUser,
    submitHomework,
    recordStudentPayment,
    redeemMerchItem,
  } = useApp();

  const [tab, setTab] = useState<StudentTab>('overview');
  const [hoveredGradeIdx, setHoveredGradeIdx] = useState<number | null>(null);
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [receiptPayment, setReceiptPayment] = useState<PaymentRecord | null>(null);

  // Домашние задания: черновики ссылок
  const [repoDrafts, setRepoDrafts] = useState<Record<string, string>>({});
  const [submittedBanner, setSubmittedBanner] = useState<string | null>(null);

  // Онлайн-оплата
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [payAmountMode, setPayAmountMode] = useState<'monthly' | 'full'>('monthly');
  const [payMethod, setPayMethod] = useState<'СБП' | 'Карта'>('СБП');

  // Сертификат с QR-кодом
  const [certificateCourse, setCertificateCourse] = useState<Course | null>(null);

  const student = useMemo(
    () => students.find((s) => s.id === authUser?.studentId) ?? students[0],
    [students, authUser]
  );

  const myCourses = useMemo(
    () => courses.filter((c) => student?.courseIds.includes(c.id)),
    [courses, student]
  );

  const myGrades = useMemo(
    () =>
      grades
        .filter((g) => g.studentId === student?.id)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [grades, student]
  );

  const myAttendance = useMemo(
    () =>
      attendance
        .filter((a) => a.studentId === student?.id)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [attendance, student]
  );

  const myAchievements = useMemo(
    () => achievements.filter((a) => a.studentId === student?.id),
    [achievements, student]
  );

  const myAssignments = useMemo(
    () => assignments.filter((a) => student?.courseIds.includes(a.courseId)),
    [assignments, student]
  );

  const myOrders = useMemo(
    () => merchOrders.filter((o) => o.studentId === student?.id),
    [merchOrders, student]
  );

  const mySchedule = useMemo(
    () => schedule.filter((s) => s.studentId === student?.id),
    [schedule, student]
  );

  const avgScore = useMemo(() => {
    if (myGrades.length === 0) return 0;
    const sum = myGrades.reduce((acc, g) => acc + g.score, 0);
    return Number((sum / myGrades.length).toFixed(1));
  }, [myGrades]);

  const groupAvgScore = useMemo(() => {
    const courseIds = student?.courseIds ?? [];
    const peerGrades = grades.filter((g) => courseIds.includes(g.courseId));
    if (peerGrades.length === 0) return 9.6;
    const sum = peerGrades.reduce((acc, g) => acc + g.score, 0);
    return Number((sum / peerGrades.length).toFixed(1));
  }, [grades, student]);

  const attendanceStats = useMemo(() => {
    const total = myAttendance.length;
    const present = myAttendance.filter((a) => a.status === 'present').length;
    const late = myAttendance.filter((a) => a.status === 'late').length;
    const absent = myAttendance.filter((a) => a.status === 'absent').length;
    const pct = total > 0 ? Math.round(((present + late * 0.5) / total) * 100) : 100;
    return { total, present, late, absent, pct };
  }, [myAttendance]);

  const programProgressPct = useMemo(() => {
    let totalModules = 0;
    let completedModules = 0;
    myCourses.forEach((c) => {
      const mods = c.modules ?? [];
      totalModules += mods.length;
      completedModules += mods.filter((m) => m.completed).length;
    });
    if (totalModules === 0) return 45;
    return Math.round((completedModules / totalModules) * 100);
  }, [myCourses]);

  const totalXp = useMemo(
    () => myAchievements.reduce((acc, a) => acc + a.points, 0),
    [myAchievements]
  );
  const spentXp = useMemo(
    () => myOrders.reduce((acc, o) => acc + o.costXp, 0),
    [myOrders]
  );
  const availableXp = Math.max(0, totalXp - spentXp);

  if (student && securityPolicies.blockOverduePortalAccess && student.paymentStatus === 'overdue') {
    const remainingDebt = Math.max(0, student.totalTuition - student.paidAmount);
    return (
      <div className="flex min-h-dvh w-full items-center justify-center bg-[var(--bg-canvas)] p-6 text-[var(--text-primary)]">
        <AnimatedPortalBackdrop variant="student" />
        <div className="tabler-card relative z-10 max-w-md space-y-4 p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/15 text-rose-500">
            <CreditCard className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold">Доступ к порталу временно ограничен</h1>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Согласно политике безопасности академии, доступ к личному кабинету для учётной записи{' '}
            <span className="font-mono font-semibold">{student.samAccountName}</span> приостановлен
            до погашения просроченной задолженности ({rub(remainingDebt)}).
          </p>
          <button
            type="button"
            onClick={logoutUser}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#206bc4] px-4 text-xs font-semibold text-white hover:bg-[#1a569d]"
          >
            <LogOut className="h-4 w-4" />
            Выйти из аккаунта
          </button>
        </div>
      </div>
    );
  }

  // Лидерборд одногруппников по XP
  const groupLeaderboard = useMemo(() => {
    if (!student) return [];
    const primaryCid = student.courseIds[0];
    const peers = students.filter((s) => !primaryCid || s.courseIds.includes(primaryCid));
    return peers
      .map((p) => {
        const xp = achievements
          .filter((a) => a.studentId === p.id)
          .reduce((acc, a) => acc + a.points, 0);
        return { id: p.id, fullName: p.fullName, xp, isSelf: p.id === student.id };
      })
      .sort((a, b) => b.xp - a.xp)
      .slice(0, 6);
  }, [students, achievements, student]);

  const remainingTuition = Math.max(
    0,
    (student?.totalTuition ?? 0) - (student?.paidAmount ?? 0)
  );
  const tuitionPaidPct =
    student && student.totalTuition > 0
      ? Math.min(100, Math.round((student.paidAmount / student.totalTuition) * 100))
      : 0;

  const lastPc = useMemo(
    () => computers.find((c) => c.id === student?.lastLoginComputerId),
    [computers, student]
  );

  const pendingHomeworkCount = useMemo(() => {
    return myAssignments.filter((a) => {
      const sub = submissions.find(
        (s) => s.assignmentId === a.id && s.studentId === student?.id
      );
      return !sub || sub.status === 'revision';
    }).length;
  }, [myAssignments, submissions, student]);

  // SVG-график оценок
  const chartPoints = useMemo(() => {
    const pts = myGrades.slice(-8);
    if (pts.length === 0) return [];
    const w = 540;
    const h = 180;
    const padX = 28;
    const padY = 20;
    return pts.map((g, idx) => {
      const x =
        pts.length === 1
          ? w / 2
          : padX + (idx * (w - padX * 2)) / (pts.length - 1);
      const y = h - padY - ((g.score / 12) * (h - padY * 2));
      return { x, y, grade: g };
    });
  }, [myGrades]);

  const linePath = useMemo(() => {
    if (chartPoints.length === 0) return '';
    return chartPoints
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
  }, [chartPoints]);

  const areaPath = useMemo(() => {
    if (chartPoints.length === 0) return '';
    const first = chartPoints[0];
    const last = chartPoints[chartPoints.length - 1];
    return `${linePath} L ${last.x.toFixed(1)} 160 L ${first.x.toFixed(1)} 160 Z`;
  }, [chartPoints, linePath]);

  const filteredGrades = useMemo(() => {
    const list = [...myGrades].reverse();
    if (courseFilter === 'all') return list;
    return list.filter((g) => g.courseId === courseFilter);
  }, [myGrades, courseFilter]);

  const renderAchievementIcon = (icon: string) => {
    if (icon === 'trophy') return <Trophy className="h-5 w-5 text-amber-500" />;
    if (icon === 'star') return <Star className="h-5 w-5 text-[#8E00D5]" />;
    if (icon === 'flame') return <Flame className="h-5 w-5 text-[#D71940]" />;
    return <Award className="h-5 w-5 text-emerald-500" />;
  };

  if (!student) return null;

  const handleOnlinePay = (e: React.FormEvent) => {
    e.preventDefault();
    if (remainingTuition <= 0) return;
    const amount =
      payAmountMode === 'full'
        ? remainingTuition
        : Math.min(remainingTuition, student.monthlyFee);
    recordStudentPayment(
      student.id,
      amount,
      payMethod,
      `Онлайн-оплата из личного кабинета (${payMethod})`
    );
    setPayModalOpen(false);
  };

  return (
    <div className="noc-canvas flex min-h-dvh w-full flex-col text-[var(--text-primary)]">
      <AnimatedPortalBackdrop variant="student" />
      {/* Верхняя панель личного кабинета ученика */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <ItTopLogo theme={theme === 'dark' ? 'on-dark' : 'on-light'} compact />
            <span className="hidden h-5 w-px bg-[var(--border-subtle)] sm:inline-block" />
            <span className="hidden rounded-full border border-[#8E00D5]/30 bg-[#8E00D5]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#8E00D5] sm:inline-flex dark:text-purple-300">
              Личный кабинет ученика
            </span>
          </div>

          <div className="flex items-center gap-2">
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
              <StudentAvatar fullName={student.fullName} size="sm" />
              <div className="leading-tight">
                <div className="text-xs font-semibold text-[var(--text-primary)]">
                  {student.fullName}
                </div>
                <div className="font-mono text-[10px] text-[var(--text-muted)]">
                  {student.samAccountName} · {availableXp} XP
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

        {/* Горизонтальные вкладки */}
        <nav className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="mx-auto flex max-w-[1440px] gap-1 overflow-x-auto px-4 sm:px-6">
            {(
              [
                { id: 'overview', label: 'Обзор и аналитика', icon: BarChart3 },
                { id: 'program', label: 'Программа обучения', icon: BookOpen },
                {
                  id: 'homework',
                  label: 'Домашние задания',
                  icon: ClipboardList,
                  badge: pendingHomeworkCount > 0 ? pendingHomeworkCount : undefined,
                },
                { id: 'diary', label: 'Дневник, XP и мерч', icon: Trophy },
                { id: 'payments', label: 'График оплат', icon: CreditCard },
              ] as Array<{
                id: StudentTab;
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
                    <span className="rounded bg-[#D71940]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#D71940] dark:text-rose-300">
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
        {/* Вкладка 1: Обзор и аналитика */}
        {tab === 'overview' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="tabler-card lab-panel-interactive animate-card-enter p-4">
                <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  <span>Средний балл</span>
                  <TrendingUp className="h-4 w-4 text-[#8E00D5]" />
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-bold tabular-nums text-[var(--text-primary)]">
                    {avgScore}
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">/ 12.0</span>
                </div>
                <div className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
                  Средний по группе: {groupAvgScore}
                </div>
              </div>

              <div className="tabler-card lab-panel-interactive animate-card-enter p-4">
                <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  <span>Посещаемость</span>
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-bold tabular-nums text-[var(--text-primary)]">
                    {attendanceStats.pct}%
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">
                    ({attendanceStats.present} из {attendanceStats.total})
                  </span>
                </div>
                <div className="mt-1 text-xs text-[var(--text-muted)]">
                  Опозданий: {attendanceStats.late} · Пропусков: {attendanceStats.absent}
                </div>
              </div>

              <div
                onClick={() => setTab('program')}
                className="tabler-card lab-panel-interactive animate-card-enter p-4"
              >
                <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  <span>Прогресс программы</span>
                  <GraduationCap className="h-4 w-4 text-[#206bc4]" />
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-bold tabular-nums text-[var(--text-primary)]">
                    {programProgressPct}%
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">
                    {myCourses.length} курс(а)
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-recessed)]">
                  <div
                    className="h-full bg-gradient-to-r from-[#8E00D5] to-[#D71940]"
                    style={{ width: `${programProgressPct}%` }}
                  />
                </div>
              </div>

              <div
                onClick={() => setTab('payments')}
                className="tabler-card lab-panel-interactive animate-card-enter p-4"
              >
                <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  <span>Оплата обучения</span>
                  <CreditCard className="h-4 w-4 text-[#D71940]" />
                </div>
                <div className="mt-2 text-2xl font-bold tabular-nums text-[var(--text-primary)]">
                  {remainingTuition === 0 ? 'Оплачено' : rub(remainingTuition)}
                </div>
                <div className="mt-1 text-xs text-[var(--text-muted)]">
                  {remainingTuition === 0
                    ? 'Задолженностей нет'
                    : `Следующий платёж: ${student.nextPaymentDate}`}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="tabler-card p-5 lg:col-span-8">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                      Аналитика успеваемости (12-балльная шкала)
                    </h2>
                    <p className="text-xs text-[var(--text-muted)]">
                      Динамика ваших оценок в сравнении со средним уровнем группы ({groupAvgScore})
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-[11px]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#8E00D5]" />
                      Ваши баллы
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
                      <span className="h-0.5 w-4 border-t border-dashed border-amber-500" />
                      Средний по группе
                    </span>
                  </div>
                </div>

                <div className="relative overflow-x-auto">
                  <svg viewBox="0 0 540 185" className="h-52 w-full min-w-[420px]">
                    <defs>
                      <linearGradient id="studentGradeGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#8E00D5" stopOpacity="0.28" />
                        <stop offset="100%" stopColor="#8E00D5" stopOpacity="0.02" />
                      </linearGradient>
                    </defs>

                    {[4, 8, 12].map((val) => {
                      const y = 160 - (val / 12) * 140;
                      return (
                        <g key={val}>
                          <line
                            x1="28"
                            y1={y}
                            x2="512"
                            y2={y}
                            stroke="var(--border-subtle)"
                            strokeDasharray="3 3"
                          />
                          <text
                            x="6"
                            y={y + 4}
                            fontSize="10"
                            fill="var(--text-muted)"
                            fontFamily="var(--font-mono)"
                          >
                            {val}
                          </text>
                        </g>
                      );
                    })}

                    <line
                      x1="28"
                      y1={160 - (groupAvgScore / 12) * 140}
                      x2="512"
                      y2={160 - (groupAvgScore / 12) * 140}
                      stroke="#f59f00"
                      strokeWidth="1.5"
                      strokeDasharray="5 4"
                    />

                    {areaPath && <path d={areaPath} fill="url(#studentGradeGrad)" />}
                    {linePath && (
                      <path
                        d={linePath}
                        fill="none"
                        stroke="#8E00D5"
                        strokeWidth="2.5"
                        className="animate-draw-line"
                      />
                    )}

                    {chartPoints.map((pt, idx) => {
                      const active = hoveredGradeIdx === idx;
                      return (
                        <g
                          key={pt.grade.id}
                          onMouseEnter={() => setHoveredGradeIdx(idx)}
                          onMouseLeave={() => setHoveredGradeIdx(null)}
                          className="cursor-pointer"
                        >
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={active ? 6 : 4}
                            fill={active ? '#D71940' : '#8E00D5'}
                            stroke="#fff"
                            strokeWidth="2"
                          />
                          <text
                            x={pt.x}
                            y="178"
                            textAnchor="middle"
                            fontSize="9"
                            fill="var(--text-muted)"
                            fontFamily="var(--font-mono)"
                          >
                            {pt.grade.date.slice(5)}
                          </text>
                        </g>
                      );
                    })}
                  </svg>

                  {hoveredGradeIdx !== null && chartPoints[hoveredGradeIdx] && (
                    <div className="mt-2 flex items-center justify-between rounded-md border border-[#8E00D5]/30 bg-[#8E00D5]/10 px-3 py-1.5 text-xs">
                      <span className="font-medium text-[var(--text-primary)]">
                        {chartPoints[hoveredGradeIdx].grade.topic} (
                        {chartPoints[hoveredGradeIdx].grade.date})
                      </span>
                      <span className="font-mono font-bold text-[#8E00D5] dark:text-purple-300">
                        {chartPoints[hoveredGradeIdx].grade.score} / 12
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="tabler-card flex flex-col justify-between p-5 lg:col-span-4">
                <div>
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                    <Calendar className="h-4 w-4 text-[#D71940]" />
                    Ближайшие занятия
                  </h2>
                  <div className="mt-3 space-y-2.5">
                    {mySchedule.length === 0 ? (
                      <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)]/50 p-3 text-xs text-[var(--text-muted)]">
                        Занятия на сегодня и завтра не назначены.
                      </div>
                    ) : (
                      mySchedule.slice(0, 4).map((item) => {
                        const course = courses.find((c) => c.id === item.courseId);
                        const room = classrooms.find((r) => r.id === item.classroomId);
                        const pc = computers.find((c) => c.id === item.computerId);
                        return (
                          <div
                            key={item.id}
                            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-recessed)]/45 p-2.5 text-xs"
                          >
                            <div className="flex items-center justify-between font-medium text-[var(--text-primary)]">
                              <span>{course?.name ?? item.courseId}</span>
                              <span className="font-mono text-[11px] text-[#8E00D5] dark:text-purple-300">
                                {item.day === 'today' ? 'Сегодня' : 'Завтра'} · {item.startTime}
                              </span>
                            </div>
                            <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                              <span>{room?.name ?? item.classroomId}</span>
                              <span className="font-mono">{pc?.hostname ?? item.computerId}</span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                <div className="mt-4 border-t border-[var(--border-subtle)] pt-3">
                  <div className="mb-1.5 flex items-center justify-between text-xs font-medium">
                    <span>Последние 6 занятий</span>
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      {attendanceStats.pct}%
                    </span>
                  </div>
                  <div className="flex gap-1.5">
                    {myAttendance.slice(-6).map((a) => (
                      <div
                        key={a.id}
                        title={`${a.date}: ${
                          a.status === 'present'
                            ? 'Присутствовал'
                            : a.status === 'late'
                            ? 'Опоздал'
                            : 'Пропуск'
                        }`}
                        className={`h-2.5 flex-1 rounded-full ${
                          a.status === 'present'
                            ? 'bg-emerald-500'
                            : a.status === 'late'
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Вкладка 2: Программа обучения + Сертификат */}
        {tab === 'program' && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              {myCourses.map((course) => {
                const mods = course.modules ?? [];
                const doneCount = mods.filter((m) => m.completed).length;
                const pct =
                  mods.length > 0 ? Math.round((doneCount / mods.length) * 100) : 50;
                return (
                  <div key={course.id} className="tabler-card p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <CourseIcon courseId={course.id} />
                        <div>
                          <h2 className="text-base font-bold text-[var(--text-primary)]">
                            {course.name}
                          </h2>
                          <div className="text-xs text-[var(--text-muted)]">
                            Преподаватель: {course.teacherName} · {course.durationMonths} мес.
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full border border-[#8E00D5]/30 bg-[#8E00D5]/10 px-3 py-1 font-mono text-xs font-semibold text-[#8E00D5] dark:text-purple-300">
                          {pct}% пройдено
                        </span>
                        <button
                          type="button"
                          onClick={() => setCertificateCourse(course)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#8E00D5] to-[#D71940] px-3 py-1 text-xs font-medium text-white shadow-xs transition hover:opacity-90"
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          Сертификат
                        </button>
                      </div>
                    </div>

                    <p className="mt-3 text-xs text-[var(--text-secondary)]">
                      {course.description}
                    </p>

                    <div className="mt-4 space-y-2">
                      {mods.length === 0 ? (
                        <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)]/50 p-3 text-xs text-[var(--text-muted)]">
                          Учебный план синхронизируется с преподавателем курса.
                        </div>
                      ) : (
                        mods.map((mod, idx) => (
                          <div
                            key={mod.id}
                            className="flex items-center justify-between rounded-md border border-[var(--border-subtle)] bg-[var(--bg-recessed)]/40 px-3 py-2 text-xs"
                          >
                            <div className="flex items-center gap-2.5">
                              <span
                                className={`flex h-5 w-5 items-center justify-center rounded-full font-mono text-[10px] font-bold ${
                                  mod.completed
                                    ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300'
                                    : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
                                }`}
                              >
                                {mod.completed ? '✓' : idx + 1}
                              </span>
                              <span className="font-medium text-[var(--text-primary)]">
                                {mod.title}
                              </span>
                            </div>
                            <span className="font-mono text-[11px] text-[var(--text-muted)]">
                              {mod.hours} ч
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="space-y-4 lg:col-span-4">
              <div className="tabler-card p-5 space-y-3">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                  <Monitor className="h-4 w-4 text-[#206bc4]" />
                  Моё рабочее место в академии
                </h3>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">Логин AD:</span>
                    <span className="font-mono font-semibold">{student.samAccountName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">Статус учётной записи:</span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      {student.accountStatus === 'active' ? 'Активна' : student.accountStatus}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">Последний ПК:</span>
                    <span className="font-mono">{lastPc?.hostname ?? 'Не назначен'}</span>
                  </div>
                  <div className="pt-1">
                    <div className="mb-1 text-[11px] text-[var(--text-muted)]">Сетевые папки:</div>
                    <div className="flex flex-wrap gap-1">
                      {student.shareAccess.map((sh) => (
                        <span
                          key={sh}
                          className="rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2 py-0.5 font-mono text-[10px]"
                        >
                          {sh}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Вкладка 3: Домашние задания и сдача проектов */}
        {tab === 'homework' && (
          <div className="space-y-4">
            {submittedBanner && (
              <div className="rounded-md border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                {submittedBanner}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {myAssignments.map((assign) => {
                const course = courses.find((c) => c.id === assign.courseId);
                const sub = submissions.find(
                  (s) => s.assignmentId === assign.id && s.studentId === student.id
                );
                const draftUrl =
                  repoDrafts[assign.id] ??
                  sub?.repoUrl ??
                  `https://github.com/${student.samAccountName}/project`;

                return (
                  <div key={assign.id} className="tabler-card lab-panel-interactive p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-semibold text-[#8E00D5] dark:text-purple-300">
                          {course?.name ?? assign.courseId}
                        </div>
                        <h3 className="mt-0.5 text-sm font-bold text-[var(--text-primary)]">
                          {assign.title}
                        </h3>
                      </div>
                      {!sub ? (
                        <span className="rounded bg-slate-500/15 px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
                          Не сдано
                        </span>
                      ) : sub.status === 'approved' ? (
                        <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                          Принято {sub.score ? `· ${sub.score}/12` : ''}
                        </span>
                      ) : sub.status === 'revision' ? (
                        <span className="rounded bg-rose-500/15 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                          На доработке
                        </span>
                      ) : (
                        <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                          На проверке
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-[var(--text-secondary)]">{assign.description}</p>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                      <span className="font-mono">Дедлайн: {assign.dueDate}</span>
                      {assign.materialUrl && (
                        <a
                          href={assign.materialUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[#206bc4] hover:underline"
                        >
                          Материалы
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>

                    {sub?.teacherComment && (
                      <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)]/60 p-2.5 text-xs">
                        <span className="font-semibold">Комментарий преподавателя: </span>
                        <span className="text-[var(--text-secondary)]">{sub.teacherComment}</span>
                      </div>
                    )}

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!draftUrl.trim()) return;
                        submitHomework({
                          assignmentId: assign.id,
                          studentId: student.id,
                          repoUrl: draftUrl.trim(),
                        });
                        setSubmittedBanner(
                          `Работа «${assign.title}» отправлена преподавателю на проверку!`
                        );
                      }}
                      className="flex gap-2 pt-1"
                    >
                      <input
                        type="url"
                        required
                        value={draftUrl}
                        onChange={(e) =>
                          setRepoDrafts((prev) => ({ ...prev, [assign.id]: e.target.value }))
                        }
                        placeholder="https://github.com/..."
                        className="h-8 flex-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2.5 font-mono text-[11px]"
                      />
                      <button
                        type="submit"
                        className="inline-flex h-8 items-center gap-1 rounded bg-[#8E00D5] px-3 text-xs font-medium text-white hover:bg-[#7600b0]"
                      >
                        <Send className="h-3 w-3" />
                        {sub ? 'Обновить' : 'Сдать'}
                      </button>
                    </form>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Вкладка 4: Дневник, достижения, лидерборд и магазин мерча */}
        {tab === 'diary' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Достижения + Магазин мерча */}
              <div className="space-y-4 lg:col-span-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    Мои достижения и магазин мерча IT TOP
                  </h2>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[#8E00D5]/12 px-3 py-1 font-mono text-xs font-bold text-[#8E00D5] dark:text-purple-300">
                      Доступно: {availableXp} XP
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">
                      (Всего: {totalXp} XP)
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {myAchievements.map((ach) => (
                    <div key={ach.id} className="tabler-card lab-panel-interactive p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--bg-recessed)]">
                          {renderAchievementIcon(ach.icon)}
                        </div>
                        <span className="rounded bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-700 dark:text-amber-300">
                          +{ach.points} XP
                        </span>
                      </div>
                      <div className="mt-2.5 text-sm font-semibold text-[var(--text-primary)]">
                        {ach.title}
                      </div>
                      <p className="mt-1 text-xs text-[var(--text-muted)]">{ach.description}</p>
                    </div>
                  ))}
                </div>

                {/* Магазин мерча за XP */}
                <div className="tabler-card p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-2 text-sm font-semibold">
                      <ShoppingBag className="h-4 w-4 text-[#D71940]" />
                      Обмен XP на мерч IT TOP
                    </h3>
                    {myOrders.length > 0 && (
                      <span className="text-xs text-emerald-600 dark:text-emerald-400">
                        Заказано: {myOrders.length} шт.
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {MERCH_CATALOG.map((item) => {
                      const canAfford = availableXp >= item.costXp;
                      return (
                        <div
                          key={item.id}
                          className="flex flex-col justify-between rounded-md border border-[var(--border-subtle)] bg-[var(--bg-recessed)]/45 p-3 text-xs"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[var(--text-primary)]">
                                {item.title}
                              </span>
                              <span className="rounded bg-[#8E00D5]/12 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#8E00D5] dark:text-purple-300">
                                {item.costXp} XP
                              </span>
                            </div>
                            <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                              {item.description}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() =>
                              redeemMerchItem({
                                studentId: student.id,
                                itemTitle: item.title,
                                costXp: item.costXp,
                              })
                            }
                            className="mt-3 inline-flex h-7 w-full items-center justify-center gap-1 rounded bg-[#D71940] text-[11px] font-semibold text-white transition hover:bg-[#b81435] disabled:opacity-40"
                          >
                            <Gift className="h-3 w-3" />
                            {canAfford ? 'Обменять XP' : `Не хватает ${item.costXp - availableXp} XP`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Лидерборд группы */}
              <div className="tabler-card p-4 lg:col-span-4 space-y-3 h-fit">
                <h3 className="flex items-center gap-2 text-sm font-semibold">
                  <Trophy className="h-4 w-4 text-amber-500" />
                  Рейтинг группы (XP)
                </h3>
                <div className="space-y-2">
                  {groupLeaderboard.map((entry, idx) => (
                    <div
                      key={entry.id}
                      className={`flex items-center justify-between rounded-md border px-3 py-2 text-xs ${
                        entry.isSelf
                          ? 'border-[#8E00D5] bg-[#8E00D5]/10 font-semibold'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-recessed)]/40'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-5 font-mono text-[11px] text-[var(--text-muted)]">
                          #{idx + 1}
                        </span>
                        <span className="truncate">{entry.fullName}</span>
                      </div>
                      <span className="font-mono font-bold text-[#8E00D5] dark:text-purple-300">
                        {entry.xp} XP
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Таблица оценок */}
            <div className="tabler-card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Дневник оценок
                </h2>
                <select
                  value={courseFilter}
                  onChange={(e) => setCourseFilter(e.target.value)}
                  className="h-8 rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2.5 text-xs"
                >
                  <option value="all">Все курсы</option>
                  {myCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-recessed)]/60 text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                    <tr>
                      <th className="px-4 py-2.5">Дата</th>
                      <th className="px-4 py-2.5">Курс</th>
                      <th className="px-4 py-2.5">Тема занятия</th>
                      <th className="px-4 py-2.5">Преподаватель</th>
                      <th className="px-4 py-2.5">Комментарий</th>
                      <th className="px-4 py-2.5 text-right">Оценка</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {filteredGrades.map((g) => {
                      const course = courses.find((c) => c.id === g.courseId);
                      return (
                        <tr key={g.id} className="hover:bg-[var(--bg-recessed)]/40">
                          <td className="px-4 py-2.5 font-mono text-[11px] text-[var(--text-muted)]">
                            {g.date}
                          </td>
                          <td className="px-4 py-2.5 font-medium text-[var(--text-primary)]">
                            {course?.name ?? g.courseId}
                          </td>
                          <td className="px-4 py-2.5 text-[var(--text-secondary)]">{g.topic}</td>
                          <td className="px-4 py-2.5 text-[var(--text-muted)]">{g.teacherName}</td>
                          <td className="max-w-xs px-4 py-2.5 text-[var(--text-muted)]">
                            {g.comment ?? '—'}
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <span
                              className={`inline-flex rounded px-2 py-0.5 font-mono font-bold ${
                                g.score >= 10
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                  : g.score >= 7
                                  ? 'bg-blue-500/15 text-blue-700 dark:text-blue-300'
                                  : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              }`}
                            >
                              {g.score} / {g.maxScore}
                            </span>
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

        {/* Вкладка 5: График оплат + Онлайн-оплата */}
        {tab === 'payments' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="tabler-card lab-panel-interactive p-4">
                <div className="text-[11px] font-semibold text-[var(--text-muted)] uppercase">
                  Стоимость договора
                </div>
                <div className="mt-1.5 text-xl font-bold tabular-nums">
                  {rub(student.totalTuition)}
                </div>
                <div className="mt-1 text-xs text-[var(--text-muted)]">
                  Тариф: {rub(student.monthlyFee)} / мес
                </div>
              </div>
              <div className="tabler-card lab-panel-interactive p-4">
                <div className="text-[11px] font-semibold text-[var(--text-muted)] uppercase">
                  Уже оплачено
                </div>
                <div className="mt-1.5 text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {rub(student.paidAmount)}
                </div>
                <div className="mt-1 text-xs text-[var(--text-muted)]">
                  {tuitionPaidPct}% от общей суммы
                </div>
              </div>
              <div className="tabler-card lab-panel-interactive p-4">
                <div className="text-[11px] font-semibold text-[var(--text-muted)] uppercase">
                  Остаток по договору
                </div>
                <div className="mt-1.5 text-xl font-bold tabular-nums text-[#D71940] dark:text-rose-400">
                  {rub(remainingTuition)}
                </div>
                <div className="mt-1 text-xs text-[var(--text-muted)]">
                  Статус:{' '}
                  {student.paymentStatus === 'paid'
                    ? 'Оплачено'
                    : student.paymentStatus === 'partial'
                    ? 'Частично'
                    : 'Есть просрочка'}
                </div>
              </div>
              <div className="tabler-card lab-panel-interactive p-4 flex flex-col justify-between">
                <div>
                  <div className="text-[11px] font-semibold text-[var(--text-muted)] uppercase">
                    Следующий платёж
                  </div>
                  <div className="mt-1.5 font-mono text-xl font-bold">
                    {remainingTuition === 0 ? '—' : student.nextPaymentDate}
                  </div>
                </div>
                {remainingTuition > 0 && (
                  <button
                    type="button"
                    onClick={() => setPayModalOpen(true)}
                    className="mt-2 inline-flex h-8 w-full items-center justify-center gap-1.5 rounded bg-gradient-to-r from-[#8E00D5] to-[#D71940] text-xs font-semibold text-white shadow-xs transition hover:opacity-90"
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    Оплатить онлайн
                  </button>
                )}
              </div>
            </div>

            <div className="tabler-card overflow-hidden">
              <div className="border-b border-[var(--border-subtle)] px-4 py-3">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  История платежей и квитанции
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-recessed)]/60 text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                    <tr>
                      <th className="px-4 py-2.5">Дата</th>
                      <th className="px-4 py-2.5">Способ оплаты</th>
                      <th className="px-4 py-2.5">Назначение</th>
                      <th className="px-4 py-2.5 text-right">Сумма</th>
                      <th className="px-4 py-2.5 text-right">Квитанция</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {student.paymentHistory.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-6 text-center text-[var(--text-muted)]">
                          Платежи по договору пока не поступали.
                        </td>
                      </tr>
                    ) : (
                      student.paymentHistory.map((p) => (
                        <tr key={p.id} className="hover:bg-[var(--bg-recessed)]/40">
                          <td className="px-4 py-2.5 font-mono text-[11px]">{p.date}</td>
                          <td className="px-4 py-2.5">{p.method}</td>
                          <td className="px-4 py-2.5 text-[var(--text-secondary)]">{p.comment}</td>
                          <td className="px-4 py-2.5 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                            +{rub(p.amount)}
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => setReceiptPayment(p)}
                              className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] px-2 py-1 text-[11px] font-medium hover:bg-[var(--bg-recessed)]"
                            >
                              <Receipt className="h-3 w-3" />
                              Чек
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Модалка онлайн-оплаты */}
      {payModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleOnlinePay}
            className="tabler-card w-full max-w-md space-y-4 p-5 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Онлайн-оплата обучения</h3>
              <button
                type="button"
                onClick={() => setPayModalOpen(false)}
                className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-recessed)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="mb-1.5 block font-medium">Сумма к оплате</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPayAmountMode('monthly')}
                    className={`rounded border p-2.5 text-left ${
                      payAmountMode === 'monthly'
                        ? 'border-[#8E00D5] bg-[#8E00D5]/10'
                        : 'border-[var(--border-subtle)]'
                    }`}
                  >
                    <div className="text-[11px] text-[var(--text-muted)]">Ежемесячный взнос</div>
                    <div className="font-mono font-bold">
                      {rub(Math.min(remainingTuition, student.monthlyFee))}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPayAmountMode('full')}
                    className={`rounded border p-2.5 text-left ${
                      payAmountMode === 'full'
                        ? 'border-[#8E00D5] bg-[#8E00D5]/10'
                        : 'border-[var(--border-subtle)]'
                    }`}
                  >
                    <div className="text-[11px] text-[var(--text-muted)]">Весь остаток</div>
                    <div className="font-mono font-bold">{rub(remainingTuition)}</div>
                  </button>
                </div>
              </div>
              <div>
                <label className="mb-1.5 block font-medium">Способ оплаты</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['СБП', 'Карта'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPayMethod(m)}
                      className={`h-9 rounded border font-medium ${
                        payMethod === m
                          ? 'border-[#8E00D5] bg-[#8E00D5]/10 text-[#8E00D5] dark:text-purple-300'
                          : 'border-[var(--border-subtle)]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPayModalOpen(false)}
                className="h-8 rounded border border-[var(--border-subtle)] px-3"
              >
                Отмена
              </button>
              <button
                type="submit"
                className="h-8 rounded bg-gradient-to-r from-[#8E00D5] to-[#D71940] px-4 font-semibold text-white"
              >
                Оплатить
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Модалка сертификата с QR-кодом */}
      {certificateCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="tabler-card w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="bg-gradient-to-r from-[#8E00D5] to-[#D71940] p-5 text-white">
              <div className="flex items-center justify-between">
                <ItTopLogo theme="on-dark" compact />
                <button
                  type="button"
                  onClick={() => setCertificateCourse(null)}
                  className="rounded p-1 text-white/80 hover:bg-white/15"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-4 text-[11px] tracking-[0.2em] uppercase opacity-85">
                Сертификат об обучении
              </div>
              <div className="mt-1 text-xl font-bold">{student.fullName}</div>
            </div>
            <div className="space-y-4 p-6 text-xs">
              <p className="text-[var(--text-secondary)]">
                Настоящий документ подтверждает прохождение программы{' '}
                <strong className="text-[var(--text-primary)]">«{certificateCourse.name}»</strong> в
                Компьютерной академии IT TOP под руководством преподавателя{' '}
                <strong>{certificateCourse.teacherName}</strong>.
              </p>
              <div className="flex items-center justify-between rounded-md border border-[var(--border-subtle)] bg-[var(--bg-recessed)]/50 p-3">
                <div className="space-y-1">
                  <div className="text-[11px] text-[var(--text-muted)]">ID верификации</div>
                  <div className="font-mono font-semibold">
                    ITTOP-{student.anonymizedCode}-{certificateCourse.id.toUpperCase()}
                  </div>
                  <div className="text-[11px] text-emerald-600 dark:text-emerald-400">
                    Средний балл: {avgScore} / 12 · Прогресс: {programProgressPct}%
                  </div>
                </div>
                {/* Декоративный SVG QR-код */}
                <svg viewBox="0 0 36 36" className="h-14 w-14 shrink-0 rounded bg-white p-1 text-[#182433]">
                  <rect x="2" y="2" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2" />
                  <rect x="5" y="5" width="4" height="4" fill="currentColor" />
                  <rect x="24" y="2" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2" />
                  <rect x="27" y="5" width="4" height="4" fill="currentColor" />
                  <rect x="2" y="24" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2" />
                  <rect x="5" y="27" width="4" height="4" fill="currentColor" />
                  <path d="M16 4h4v4h-4zm0 8h4v8h-4zm8 4h8v4h-8zm-8 8h8v8h-8zm12 4h4v4h-4z" fill="currentColor" />
                </svg>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex h-8 items-center gap-1.5 rounded bg-[#8E00D5] px-4 font-medium text-white hover:bg-[#7600b0]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Печать / PDF
                </button>
                <button
                  type="button"
                  onClick={() => setCertificateCourse(null)}
                  className="h-8 rounded border border-[var(--border-subtle)] px-3"
                >
                  Закрыть
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Модальное окно квитанции */}
      {receiptPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="tabler-card w-full max-w-md space-y-4 p-6 shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div>
                <div className="text-sm font-bold text-[var(--text-primary)]">
                  Квитанция об оплате обучения
                </div>
                <div className="font-mono text-[11px] text-[var(--text-muted)]">
                  АНО ДПО «Компьютерная академия TOP»
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReceiptPayment(null)}
                className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-recessed)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Ученик:</span>
                <span className="font-semibold">{student.fullName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Дата платежа:</span>
                <span className="font-mono">{receiptPayment.date}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Способ:</span>
                <span>{receiptPayment.method}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Назначение:</span>
                <span>{receiptPayment.comment}</span>
              </div>
              <div className="flex justify-between border-t border-[var(--border-subtle)] pt-2 text-sm font-bold">
                <span>Итого оплачено:</span>
                <span className="text-emerald-600 dark:text-emerald-400">
                  {rub(receiptPayment.amount)}
                </span>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-8 items-center gap-1.5 rounded bg-[#8E00D5] px-3 text-xs font-medium text-white hover:bg-[#7600b0]"
              >
                <Printer className="h-3.5 w-3.5" />
                Печать
              </button>
              <button
                type="button"
                onClick={() => setReceiptPayment(null)}
                className="inline-flex h-8 items-center rounded border border-[var(--border-subtle)] px-3 text-xs"
              >
                Закрыть
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
