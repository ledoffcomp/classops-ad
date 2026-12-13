import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  Cpu,
  CreditCard,
  GraduationCap,
  Monitor,
  Server,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { useApp, useTelemetry } from '../../store/AppContext';
import { CourseIcon, SoftwareIcon } from '../common/BrandIcons';

function formatRub(val: number): string {
  return `${val.toLocaleString('ru-RU')} ₽`;
}

export const HomeDashboardView: React.FC = () => {
  const {
    classrooms,
    computers,
    courses,
    profiles,
    softwareCatalog,
    students,
    staff,
    financeTransactions,
    complianceReports,
    tasks,
    auditLogs,
    openSection,
    openClassroom,
  } = useApp();
  const { cpuLoadMap } = useTelemetry();

  const [period, setPeriod] = useState<'6m' | '12m'>('6m');
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);
  const [hoveredCourseId, setHoveredCourseId] = useState<string | null>(null);
  const [infraMetricMode, setInfraMetricMode] = useState<'online' | 'cpu' | 'compliance'>('online');

  // Реальные агрегаты из состояния
  const onlinePcs = computers.filter((c) => c.status !== 'offline');
  const onlinePercent = Math.round((onlinePcs.length / computers.length) * 100);
  const avgCpu = useMemo(() => {
    if (onlinePcs.length === 0) return 0;
    const sum = onlinePcs.reduce((acc, pc) => acc + (cpuLoadMap[pc.id] ?? pc.specs.cpuLoad), 0);
    return Math.round(sum / onlinePcs.length);
  }, [onlinePcs, cpuLoadMap]);

  const paidStudentsCount = students.filter((s) => s.paymentStatus === 'paid').length;
  const overdueStudentsCount = students.filter((s) => s.paymentStatus === 'overdue').length;

  const monthlyTuitionExpected = students.reduce((acc, s) => acc + s.monthlyFee, 0);
  const otherIncome = financeTransactions
    .filter((t) => t.type === 'income')
    .reduce((acc, t) => acc + t.amount, 0);
  const currentMonthRevenue = monthlyTuitionExpected + otherIncome;

  const totalPayroll = staff.reduce((acc, s) => acc + s.baseSalary + s.bonus, 0);
  const otherExpenses = financeTransactions
    .filter((t) => t.type === 'expense')
    .reduce((acc, t) => acc + t.amount, 0);
  const currentMonthExpenses = totalPayroll + otherExpenses;
  const netProfit = currentMonthRevenue - currentMonthExpenses;

  const todayReports = complianceReports.filter((r) => r.day === 'today');
  const todayOk = todayReports.filter((r) => r.status === 'OK').length;
  const compliancePct =
    todayReports.length > 0 ? Math.round((todayOk / todayReports.length) * 100) : 100;

  const activeTasksCount = tasks.filter(
    (t) => t.status === 'running' || t.status === 'queued' || t.status === 'pending_offline'
  ).length;

  // Данные для интерактивного графика доходов и расходов (последний месяц — живой)
  const monthlySeries = useMemo(() => {
    const all12 = [
      { label: 'Янв', rev: 1120000, exp: 940000 },
      { label: 'Фев', rev: 1185000, exp: 960000 },
      { label: 'Мар', rev: 1240000, exp: 985000 },
      { label: 'Апр', rev: 1290000, exp: 1010000 },
      { label: 'Май', rev: 1310000, exp: 1020000 },
      { label: 'Июн', rev: 1150000, exp: 950000 },
      { label: 'Июл', rev: 1090000, exp: 920000 },
      { label: 'Авг', rev: 1340000, exp: 1050000 },
      { label: 'Сен', rev: 1490000, exp: 1120000 },
      { label: 'Окт', rev: 1560000, exp: 1150000 },
      { label: 'Ноя', rev: 1620000, exp: 1180000 },
      { label: 'Дек', rev: currentMonthRevenue, exp: currentMonthExpenses },
    ];
    return period === '6m' ? all12.slice(6) : all12;
  }, [period, currentMonthRevenue, currentMonthExpenses]);

  const maxChartValue = Math.max(
    ...monthlySeries.flatMap((d) => [d.rev, d.exp]),
    100000
  );

  // Распределение по курсам для Donut-диаграммы
  const courseStats = useMemo(() => {
    const raw = courses.map((c) => {
      const enrolled = students.filter((s) => s.courseIds.includes(c.id));
      return {
        course: c,
        count: enrolled.length,
        monthlyRevenue: enrolled.length * c.pricePerMonth,
      };
    });
    const total = raw.reduce((acc, item) => acc + item.count, 0) || 1;
    let cumulative = 0;
    return raw.map((item) => {
      const pct = (item.count / total) * 100;
      const start = cumulative;
      cumulative += pct;
      return { ...item, pct, start };
    });
  }, [courses, students]);

  // Построение SVG-кривых для линейного графика
  const chartW = 640;
  const chartH = 220;
  const padL = 48;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  const getX = (idx: number) =>
    padL + (monthlySeries.length <= 1 ? 0 : (idx / (monthlySeries.length - 1)) * innerW);
  const getY = (val: number) => padT + innerH - (val / (maxChartValue * 1.1)) * innerH;

  const revPoints = monthlySeries.map((d, idx) => `${getX(idx)},${getY(d.rev)}`).join(' ');
  const expPoints = monthlySeries.map((d, idx) => `${getX(idx)},${getY(d.exp)}`).join(' ');
  const revArea = `${padL},${padT + innerH} ${revPoints} ${getX(monthlySeries.length - 1)},${
    padT + innerH
  }`;

  return (
    <div className="space-y-5">
      {/* Заголовок страницы в стиле Tabler */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            Обзор академии · IT TOP
          </div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            Главная панель показателей
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openSection('finance')}
            className="inline-flex h-9 items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)]"
          >
            <Wallet className="h-3.5 w-3.5 text-[#206bc4]" />
            Финансовый отчёт
          </button>
          <button
            type="button"
            onClick={() => openSection('admin')}
            className="inline-flex h-9 items-center gap-1.5 rounded bg-[#206bc4] px-3 text-xs font-medium text-white shadow-xs transition hover:bg-[#1a569d]"
          >
            <Server className="h-3.5 w-3.5" />
            Управление ПК и ПО
          </button>
        </div>
      </div>

      {/* 4 KPI карточки Tabler с мини-графиками */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* KPI 1: Выручка */}
        <button
          type="button"
          onClick={() => openSection('finance')}
          className="tabler-card lab-panel-interactive p-4 text-left"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
              Доходы месяца
            </span>
            <span className="inline-flex items-center gap-1 rounded bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              <TrendingUp className="h-3 w-3" /> +8.4%
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {formatRub(currentMonthRevenue)}
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>
              Чистая прибыль:{' '}
              <strong
                className={
                  netProfit >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }
              >
                {formatRub(netProfit)}
              </strong>
            </span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-recessed)]">
            <div
              className="h-full rounded-full bg-[#206bc4] transition-all duration-700"
              style={{
                width: `${Math.min(100, Math.round((currentMonthRevenue / 1800000) * 100))}%`,
              }}
            />
          </div>
        </button>

        {/* KPI 2: Ученики и оплаты */}
        <button
          type="button"
          onClick={() => openSection('finance')}
          className="tabler-card lab-panel-interactive p-4 text-left"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
              Ученики и оплаты
            </span>
            <CreditCard className="h-4 w-4 text-[#206bc4]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tabular-nums text-[var(--text-primary)]">
              {students.length}
            </span>
            <span className="text-xs text-[var(--text-muted)]">активных</span>
          </div>
          <div className="mt-1 flex items-center justify-between text-xs">
            <span className="text-emerald-600 dark:text-emerald-400">
              Оплачено: {paidStudentsCount}
            </span>
            <span
              className={
                overdueStudentsCount > 0
                  ? 'font-semibold text-amber-600 dark:text-amber-400'
                  : 'text-[var(--text-muted)]'
              }
            >
              Должников: {overdueStudentsCount}
            </span>
          </div>
          <div className="mt-3 flex h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-recessed)]">
            <div
              className="h-full bg-[#2fb344] transition-all duration-700"
              style={{ width: `${Math.round((paidStudentsCount / students.length) * 100)}%` }}
            />
            <div
              className="h-full bg-[#f59f00] transition-all duration-700"
              style={{ width: `${Math.round((overdueStudentsCount / students.length) * 100)}%` }}
            />
          </div>
        </button>

        {/* KPI 3: Инфраструктура */}
        <button
          type="button"
          onClick={() => openSection('infrastructure')}
          className="tabler-card lab-panel-interactive p-4 text-left"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
              Парк ПК в сети
            </span>
            <Monitor className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tabular-nums text-[var(--text-primary)]">
              {onlinePcs.length} / {computers.length}
            </span>
            <span className="font-mono text-xs text-emerald-600 dark:text-emerald-400">
              ({onlinePercent}%)
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Средний CPU: {avgCpu}%</span>
            <span>Готовность: {compliancePct}%</span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-recessed)]">
            <div
              className="h-full rounded-full bg-[#2fb344] transition-all duration-700"
              style={{ width: `${onlinePercent}%` }}
            />
          </div>
        </button>

        {/* KPI 4: Программы и задачи */}
        <button
          type="button"
          onClick={() => openSection('programs')}
          className="tabler-card lab-panel-interactive p-4 text-left"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
              Курсы и автоматизация
            </span>
            <GraduationCap className="h-4 w-4 text-purple-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tabular-nums text-[var(--text-primary)]">
              {courses.length} программ
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Сотрудников: {staff.length}</span>
            <span>Задач WinRM: {activeTasksCount}</span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-recessed)]">
            <div
              className="h-full rounded-full bg-purple-500 transition-all duration-700"
              style={{ width: `${compliancePct}%` }}
            />
          </div>
        </button>
      </div>

      {/* Основная сетка графиков: Линейный график + Donut по курсам */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Интерактивный график доходов и расходов */}
        <div className="tabler-card p-4 sm:p-5 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Финансовая динамика академии
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Наведите на точку графика для детализации доходов, расходов и прибыли
              </p>
            </div>
            <div className="inline-flex rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setPeriod('6m')}
                className={`rounded px-2.5 py-1 font-medium transition ${
                  period === '6m'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                6 мес
              </button>
              <button
                type="button"
                onClick={() => setPeriod('12m')}
                className={`rounded px-2.5 py-1 font-medium transition ${
                  period === '12m'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                12 мес
              </button>
            </div>
          </div>

          <div className="relative mt-4">
            <svg viewBox={`0 0 ${chartW} ${chartH}`} className="h-56 w-full overflow-visible">
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#206bc4" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#206bc4" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Горизонтальные линии сетки */}
              {[0.25, 0.5, 0.75, 1].map((ratio) => {
                const y = padT + innerH - ratio * innerH;
                const val = Math.round((maxChartValue * 1.1 * ratio) / 1000);
                return (
                  <g key={ratio}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={chartW - padR}
                      y2={y}
                      stroke="var(--border-subtle)"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={padL - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-[var(--text-muted)] font-mono text-[10px]"
                    >
                      {val}k
                    </text>
                  </g>
                );
              })}

              {/* Заливка площади выручки */}
              <polygon points={revArea} fill="url(#revGrad)" />

              {/* Линия выручки */}
              <polyline
                fill="none"
                stroke="#206bc4"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={revPoints}
                className="animate-draw-line"
              />

              {/* Линия расходов */}
              <polyline
                fill="none"
                stroke="#f59f00"
                strokeWidth="2"
                strokeDasharray="5 4"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={expPoints}
                className="animate-draw-line"
              />

              {/* Точки и подписи месяцев */}
              {monthlySeries.map((d, idx) => {
                const x = getX(idx);
                const yRev = getY(d.rev);
                const yExp = getY(d.exp);
                const isHovered = hoveredMonthIdx === idx;
                return (
                  <g
                    key={d.label}
                    onMouseEnter={() => setHoveredMonthIdx(idx)}
                    onMouseLeave={() => setHoveredMonthIdx(null)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={x - 18}
                      y={padT}
                      width={36}
                      height={innerH + padB}
                      fill="transparent"
                    />
                    {isHovered && (
                      <line
                        x1={x}
                        y1={padT}
                        x2={x}
                        y2={padT + innerH}
                        stroke="var(--border-strong)"
                        strokeWidth="1"
                      />
                    )}
                    <circle
                      cx={x}
                      cy={yRev}
                      r={isHovered ? 5.5 : 3.5}
                      fill="#206bc4"
                      stroke="var(--bg-surface)"
                      strokeWidth="2"
                    />
                    <circle
                      cx={x}
                      cy={yExp}
                      r={isHovered ? 4.5 : 3}
                      fill="#f59f00"
                      stroke="var(--bg-surface)"
                      strokeWidth="1.5"
                    />
                    <text
                      x={x}
                      y={chartH - 6}
                      textAnchor="middle"
                      className={`font-mono text-[10px] ${
                        isHovered ? 'fill-[var(--accent-primary)] font-bold' : 'fill-[var(--text-muted)]'
                      }`}
                    >
                      {d.label}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Интерактивный тултип */}
            {hoveredMonthIdx !== null && monthlySeries[hoveredMonthIdx] && (
              <div className="pointer-events-none absolute top-2 right-3 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs shadow-lg">
                <div className="font-semibold text-[var(--text-primary)]">
                  {monthlySeries[hoveredMonthIdx].label} 2026
                </div>
                <div className="mt-1 flex items-center justify-between gap-4 text-[#206bc4] dark:text-blue-400">
                  <span>Доходы:</span>
                  <span className="font-mono font-semibold">
                    {formatRub(monthlySeries[hoveredMonthIdx].rev)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4 text-amber-600 dark:text-amber-400">
                  <span>Расходы:</span>
                  <span className="font-mono font-semibold">
                    {formatRub(monthlySeries[hoveredMonthIdx].exp)}
                  </span>
                </div>
                <div className="mt-1 border-t border-[var(--border-subtle)] pt-1 flex items-center justify-between gap-4 text-emerald-600 dark:text-emerald-400">
                  <span>Прибыль:</span>
                  <span className="font-mono font-bold">
                    {formatRub(
                      monthlySeries[hoveredMonthIdx].rev - monthlySeries[hoveredMonthIdx].exp
                    )}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-4 border-t border-[var(--border-subtle)] pt-2.5 text-xs text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#206bc4]" /> Доходы (обучение + доп.)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#f59f00]" /> Расходы (ФОТ + аренда + ПО)
            </span>
          </div>
        </div>

        {/* Интерактивная кольцевая диаграмма по курсам */}
        <div className="tabler-card p-4 sm:p-5 lg:col-span-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Ученики по программам
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Кликните по курсу для перехода к группе
              </p>
            </div>
            <Users className="h-4 w-4 text-[var(--text-muted)]" />
          </div>

          <div className="mt-4 flex items-center justify-center">
            <div className="relative h-44 w-44">
              <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
                {courseStats.map((item) => {
                  const isHovered = hoveredCourseId === item.course.id;
                  return (
                    <circle
                      key={item.course.id}
                      cx="18"
                      cy="18"
                      r="14"
                      fill="transparent"
                      stroke={item.course.accentColor}
                      strokeWidth={isHovered ? '5.2' : '4.2'}
                      strokeDasharray={`${item.pct} ${100 - item.pct}`}
                      strokeDashoffset={-item.start}
                      className="cursor-pointer transition-all duration-300"
                      onMouseEnter={() => setHoveredCourseId(item.course.id)}
                      onMouseLeave={() => setHoveredCourseId(null)}
                      onClick={() => openSection('programs')}
                    />
                  );
                })}
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <div className="text-2xl font-bold tabular-nums text-[var(--text-primary)]">
                  {hoveredCourseId
                    ? courseStats.find((c) => c.course.id === hoveredCourseId)?.count ?? 0
                    : students.length}
                </div>
                <div className="max-w-[90px] truncate text-[11px] text-[var(--text-muted)]">
                  {hoveredCourseId
                    ? courseStats.find((c) => c.course.id === hoveredCourseId)?.course.name
                    : 'Всего учеников'}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-3 space-y-1.5">
            {courseStats.map((item) => (
              <button
                key={item.course.id}
                type="button"
                onMouseEnter={() => setHoveredCourseId(item.course.id)}
                onMouseLeave={() => setHoveredCourseId(null)}
                onClick={() => openSection('programs')}
                className={`flex w-full items-center justify-between rounded px-2 py-1 text-xs transition ${
                  hoveredCourseId === item.course.id
                    ? 'bg-[var(--bg-recessed)]'
                    : 'hover:bg-[var(--bg-recessed)]/60'
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <CourseIcon courseId={item.course.id} size={16} />
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: item.course.accentColor }}
                  />
                  <span className="truncate font-medium text-[var(--text-primary)]">
                    {item.course.name}
                  </span>
                </span>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  {item.count} чел. · {Math.round(item.pct)}%
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Нижняя строка: Столбчатая диаграмма аудиторий + Лента событий */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Состояние аудиторий и сети (120 ПК) — интерактивная матрица 2x3 */}
        <div className="tabler-card p-4 sm:p-5 lg:col-span-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Состояние аудиторий и сети (120 ПК)
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                  {onlinePcs.length}/{computers.length}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Avg CPU: <strong className="font-mono text-[var(--text-primary)]">{avgCpu}%</strong> · Нажмите на аудиторию для детального 3D-плана
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-md border border-[var(--border-subtle)] bg-[var(--bg-recessed)] p-0.5 text-[11px]">
                {(
                  [
                    { id: 'online', label: 'Онлайн' },
                    { id: 'cpu', label: 'CPU' },
                    { id: 'compliance', label: 'ПО' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setInfraMetricMode(m.id)}
                    className={`rounded px-2 py-0.5 font-medium transition ${
                      infraMetricMode === m.id
                        ? 'bg-[var(--bg-surface)] text-[#8E00D5] shadow-xs dark:text-purple-300'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => openSection('infrastructure')}
                className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
              >
                Все →
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {classrooms.map((cls) => {
              const pcs = computers.filter((c) => c.classroomId === cls.id);
              const onlPcs = pcs.filter((c) => c.status !== 'offline');
              const onl = onlPcs.length;
              const audCpu =
                onlPcs.length > 0
                  ? Math.round(
                      onlPcs.reduce(
                        (acc, pc) => acc + (cpuLoadMap[pc.id] ?? pc.specs.cpuLoad),
                        0
                      ) / onlPcs.length
                    )
                  : 0;
              const audPing =
                onlPcs.length > 0
                  ? Math.round(
                      onlPcs.reduce((acc, pc) => acc + (pc.specs.winrmLatencyMs ?? 12), 0) /
                        onlPcs.length
                    )
                  : 0;
              const audReports = complianceReports.filter(
                (r) => r.classroomId === cls.id && r.day === 'today'
              );
              const issuesCount = audReports.filter((r) => r.status !== 'OK').length;
              const issuePcIds = new Set(
                audReports.filter((r) => r.status !== 'OK').map((r) => r.computerId)
              );
              const assignedProfile = profiles.find((p) => p.id === cls.assignedProfileIds[0]);
              const profileSoftware = (assignedProfile?.softwareIds ?? [])
                .map((swId) => softwareCatalog.find((s) => s.id === swId))
                .filter((s): s is NonNullable<typeof s> => Boolean(s))
                .slice(0, 5);

              return (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => openClassroom(cls.id)}
                  className="lab-panel-interactive group flex flex-col justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-recessed)]/45 p-3 text-left"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-[var(--text-primary)] group-hover:text-[#8E00D5] dark:group-hover:text-purple-300">
                        Ауд. 0{cls.number}
                      </span>
                      {issuesCount === 0 ? (
                        <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                          ПО OK
                        </span>
                      ) : (
                        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                          {issuesCount} расх.
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 truncate font-mono text-[10px] text-[var(--text-muted)]">
                      SW-AUD{cls.number} · VLAN {100 + cls.number}
                    </div>
                    {profileSoftware.length > 0 && (
                      <div className="mt-2 flex items-center gap-1.5">
                        {profileSoftware.map((sw) => (
                          <span key={sw.id} title={`${sw.name} v${sw.version}`}>
                            <SoftwareIcon catalogId={sw.id} name={sw.name} size={16} />
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Мини-матрица 20 рабочих станций */}
                  <div
                    className="my-2.5 grid grid-cols-10 gap-1"
                    title="20 рабочих станций аудитории"
                  >
                    {pcs.map((pc) => {
                      const cpu = cpuLoadMap[pc.id] ?? pc.specs.cpuLoad;
                      let dotClass = 'bg-[var(--border-strong)]/60';
                      if (pc.status !== 'offline') {
                        if (infraMetricMode === 'online') {
                          dotClass =
                            pc.status === 'running_task' ? 'bg-[#8E00D5]' : 'bg-emerald-500';
                        } else if (infraMetricMode === 'cpu') {
                          dotClass =
                            cpu > 75
                              ? 'bg-[#D71940]'
                              : cpu >= 45
                              ? 'bg-amber-500'
                              : 'bg-emerald-500';
                        } else {
                          dotClass = issuePcIds.has(pc.id) ? 'bg-amber-500' : 'bg-emerald-500';
                        }
                      }
                      return <span key={pc.id} className={`h-2 rounded-[2px] ${dotClass}`} />;
                    })}
                  </div>

                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-[var(--text-muted)]">
                    <span className="font-semibold text-[var(--text-primary)]">
                      {onl}/{pcs.length} ПК
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Cpu className="h-3 w-3 text-[#8E00D5]" />
                      {audCpu}%
                    </span>
                    <span>{onl > 0 ? `${audPing} мс` : '—'}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Последние события аудита */}
        <div className="tabler-card p-4 sm:p-5 lg:col-span-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Последние операции и события
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Синхронный журнал WinRM, AD, финансов и прав доступа
              </p>
            </div>
            <Activity className="h-4 w-4 text-[var(--text-muted)]" />
          </div>

          <div className="mt-3 divide-y divide-[var(--border-subtle)]">
            {auditLogs.slice(0, 5).map((log) => (
              <div key={log.id} className="flex items-start justify-between gap-3 py-2.5 text-xs">
                <div className="flex items-start gap-2.5 min-w-0">
                  <CheckCircle2
                    className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                      log.result === 'Выполнено'
                        ? 'text-emerald-500'
                        : log.result === 'Заблокировано Guardrails'
                        ? 'text-rose-500'
                        : 'text-amber-500'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="truncate font-medium text-[var(--text-primary)]">
                      {log.action}
                    </div>
                    <div className="truncate text-[11px] text-[var(--text-muted)]">
                      {log.target} · {log.adminUser}
                    </div>
                  </div>
                </div>
                <span className="shrink-0 font-mono text-[10px] text-[var(--text-muted)]">
                  {new Date(log.timestamp).toLocaleTimeString('ru-RU', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
