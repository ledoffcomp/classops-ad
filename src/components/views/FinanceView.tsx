import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  CheckCircle2,
  CreditCard,
  FileText,
  Plus,
  Printer,
  Search,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import type { PaymentRecord } from '../../types/domain';
import { StudentAvatar } from '../common/BrandIcons';

function rub(n: number): string {
  return `${n.toLocaleString('ru-RU')} ₽`;
}

export const FinanceView: React.FC = () => {
  const {
    students,
    courses,
    staff,
    financeTransactions,
    recordStudentPayment,
    payStaffSalary,
    addFinanceTransaction,
    openStudent,
    getSectionPermission,
  } = useApp();
  const canEditFinance = getSectionPermission('finance') === 'full';

  const [tab, setTab] = useState<'students' | 'payroll' | 'transactions' | 'forecast'>('students');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'partial' | 'overdue'>('all');
  const [reminderNotice, setReminderNotice] = useState<string | null>(null);
  const [receiptStudentId, setReceiptStudentId] = useState<string | null>(null);

  // Быстрая форма оплаты ученика
  const [payingStudentId, setPayingStudentId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState<number>(14500);
  const [payMethod, setPayMethod] = useState<PaymentRecord['method']>('СБП');
  const [payComment, setPayComment] = useState<string>('');

  // Форма добавления прочей операции
  const [txType, setTxType] = useState<'income' | 'expense'>('expense');
  const [txCategory, setTxCategory] = useState('Оборудование');
  const [txTitle, setTxTitle] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [showTxForm, setShowTxForm] = useState(false);

  const metrics = useMemo(() => {
    const paid = students.filter((s) => s.paymentStatus === 'paid').length;
    const partial = students.filter((s) => s.paymentStatus === 'partial').length;
    const overdue = students.filter((s) => s.paymentStatus === 'overdue').length;
    const totalCollected = students.reduce((acc, s) => acc + s.paidAmount, 0);
    const totalRemaining = students.reduce(
      (acc, s) => acc + Math.max(0, s.totalTuition - s.paidAmount),
      0
    );
    const monthlyExpected = students.reduce((acc, s) => acc + s.monthlyFee, 0);
    const payrollTotal = staff.reduce((acc, m) => acc + m.baseSalary + m.bonus, 0);
    const payrollPaid = staff
      .filter((m) => m.salaryPaidThisMonth)
      .reduce((acc, m) => acc + m.baseSalary + m.bonus, 0);
    const otherIncome = financeTransactions
      .filter((t) => t.type === 'income')
      .reduce((acc, t) => acc + t.amount, 0);
    const otherExpenses = financeTransactions
      .filter((t) => t.type === 'expense')
      .reduce((acc, t) => acc + t.amount, 0);

    return {
      paid,
      partial,
      overdue,
      totalCollected,
      totalRemaining,
      monthlyExpected,
      payrollTotal,
      payrollPaid,
      otherIncome,
      otherExpenses,
    };
  }, [students, staff, financeTransactions]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (statusFilter !== 'all' && s.paymentStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.samAccountName.toLowerCase().includes(q) ||
        s.anonymizedCode.toLowerCase().includes(q)
      );
    });
  }, [students, search, statusFilter]);

  const openPayModal = (studentId: string, defaultFee: number) => {
    setPayingStudentId(studentId);
    setPayAmount(defaultFee);
    setPayMethod('СБП');
    setPayComment('Ежемесячный платёж за обучение');
  };

  const handleConfirmPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingStudentId || payAmount <= 0) return;
    recordStudentPayment(payingStudentId, payAmount, payMethod, payComment);
    setPayingStudentId(null);
  };

  const handleCreateTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(txAmount);
    if (!txTitle.trim() || Number.isNaN(num) || num <= 0) return;
    addFinanceTransaction({
      type: txType,
      category: txCategory,
      title: txTitle.trim(),
      amount: num,
      date: new Date().toISOString().slice(0, 10),
      status: 'completed',
    });
    setTxTitle('');
    setTxAmount('');
    setShowTxForm(false);
  };

  const payingStudent = students.find((s) => s.id === payingStudentId);
  const receiptStudent = students.find((s) => s.id === receiptStudentId);

  const sendOverdueReminders = () => {
    setReminderNotice(
      `Уведомления об оплате отправлены ${metrics.overdue} должникам (Telegram + Email).`
    );
    window.setTimeout(() => setReminderNotice(null), 5000);
  };

  const forecastMonths = useMemo(() => {
    const fixedExpenses = 525000; // Аренда, связь, коммунальные, лицензии
    return [
      {
        month: 'Январь 2027',
        tuition: metrics.monthlyExpected,
        otherIn: 120000,
        payroll: metrics.payrollTotal,
        fixed: fixedExpenses,
      },
      {
        month: 'Февраль 2027',
        tuition: Math.round(metrics.monthlyExpected * 1.05),
        otherIn: 140000,
        payroll: metrics.payrollTotal,
        fixed: fixedExpenses,
      },
      {
        month: 'Март 2027',
        tuition: Math.round(metrics.monthlyExpected * 1.12),
        otherIn: 180000,
        payroll: Math.round(metrics.payrollTotal * 1.03),
        fixed: fixedExpenses + 25000,
      },
    ];
  }, [metrics]);

  return (
    <div className="space-y-5">
      {/* Заголовок */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            Финансовый учёт · Биллинг и ФОТ
          </div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            Финансы академии
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {metrics.overdue > 0 && (
            <button
              type="button"
              onClick={sendOverdueReminders}
              className="inline-flex h-9 items-center gap-1.5 rounded border border-amber-500/40 bg-amber-500/10 px-3 text-xs font-medium text-amber-700 transition hover:bg-amber-500/20 dark:text-amber-300"
            >
              <Bell className="h-3.5 w-3.5" />
              Напомнить должникам ({metrics.overdue})
            </button>
          )}
          <button
            type="button"
            disabled={!canEditFinance}
            onClick={() => {
              setTab('transactions');
              setShowTxForm(true);
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded bg-[#206bc4] px-3 text-xs font-medium text-white shadow-xs transition hover:bg-[#1a569d] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Plus className="h-3.5 w-3.5" />
            Добавить доход / расход
          </button>
        </div>
      </div>

      {reminderNotice && (
        <div className="flex items-center justify-between rounded border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {reminderNotice}
          </span>
        </div>
      )}

      {/* Сводные KPI-карточки */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="tabler-card lab-panel-interactive p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            <span>Статус оплат учеников</span>
            <Users className="h-4 w-4 text-[#206bc4]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tabular-nums text-[var(--text-primary)]">
              {metrics.paid} / {students.length}
            </span>
            <span className="text-xs text-emerald-600 dark:text-emerald-400">оплачено</span>
          </div>
          <div className="mt-1.5 flex items-center gap-3 text-xs">
            <span className="text-amber-600 dark:text-amber-400">
              Частично: {metrics.partial}
            </span>
            <span className="font-semibold text-rose-600 dark:text-rose-400">
              Не оплатили: {metrics.overdue}
            </span>
          </div>
        </div>

        <div className="tabler-card lab-panel-interactive p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            <span>Остаток к оплате (Дебиторка)</span>
            <CreditCard className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {rub(metrics.totalRemaining)}
          </div>
          <div className="mt-1.5 text-xs text-[var(--text-muted)]">
            Уже собрано по договорам: <strong className="text-[var(--text-primary)]">{rub(metrics.totalCollected)}</strong>
          </div>
        </div>

        <div className="tabler-card lab-panel-interactive p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            <span>Зарплаты сотрудников (ФОТ)</span>
            <Wallet className="h-4 w-4 text-purple-500" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {rub(metrics.payrollTotal)}
          </div>
          <div className="mt-1.5 text-xs text-[var(--text-muted)]">
            Выплачено в этом месяце: <strong className="text-emerald-600 dark:text-emerald-400">{rub(metrics.payrollPaid)}</strong>
          </div>
        </div>

        <div className="tabler-card lab-panel-interactive p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            <span>Операционные доходы / расходы</span>
            <ArrowUpRight className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              +{rub(metrics.monthlyExpected + metrics.otherIncome)}
            </span>
          </div>
          <div className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
            Расходы (без ФОТ): -{rub(metrics.otherExpenses)}
          </div>
        </div>
      </div>

      {/* Вкладки Tabler */}
      <div className="tabler-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4">
          <div className="flex gap-1 overflow-x-auto">
            {[
              { id: 'students', label: `Оплаты учеников (${students.length})` },
              { id: 'payroll', label: `Зарплаты сотрудников (${staff.length})` },
              {
                id: 'transactions',
                label: `Иные доходы и расходы (${financeTransactions.length})`,
              },
              {
                id: 'forecast',
                label: 'Прогноз P&L (3 мес)',
              },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`relative shrink-0 px-3 py-3 text-xs font-semibold transition ${
                  tab === t.id
                    ? 'text-[var(--accent-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t.label}
                {tab === t.id && (
                  <span className="absolute right-0 bottom-0 left-0 h-0.5 bg-[var(--accent-primary)]" />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Вкладка 1: Оплаты учеников */}
        {tab === 'students' && (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-recessed)]/40 px-4 py-3">
              <div className="relative w-full max-w-xs">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Поиск ученика…"
                  className="h-8 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] pr-3 pl-8 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap gap-1.5 text-xs">
                {(
                  [
                    ['all', 'Все'],
                    ['overdue', `Должники (${metrics.overdue})`],
                    ['partial', `Частично (${metrics.partial})`],
                    ['paid', `Оплачено (${metrics.paid})`],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setStatusFilter(val)}
                    className={`rounded border px-2.5 py-1 font-medium transition ${
                      statusFilter === val
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-recessed)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-recessed)]/60 text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Ученик</th>
                    <th className="px-4 py-2.5">Программа</th>
                    <th className="px-4 py-2.5 text-right">В месяц</th>
                    <th className="px-4 py-2.5 text-right">Оплачено</th>
                    <th className="px-4 py-2.5 text-right">Осталось платить</th>
                    <th className="px-4 py-2.5">Статус</th>
                    <th className="px-4 py-2.5 text-right">Действие</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {filteredStudents.map((st) => {
                    const remaining = Math.max(0, st.totalTuition - st.paidAmount);
                    const pct = Math.min(100, Math.round((st.paidAmount / st.totalTuition) * 100));
                    const studentCourses = st.courseIds
                      .map((id) => courses.find((c) => c.id === id)?.name)
                      .filter(Boolean)
                      .join(', ');
                    return (
                      <tr key={st.id} className="hover:bg-[var(--bg-recessed)]/40">
                        <td className="px-4 py-2.5">
                          <button
                            type="button"
                            onClick={() => openStudent(st.id)}
                            className="flex items-center gap-2.5 text-left hover:text-[var(--accent-primary)]"
                          >
                            <StudentAvatar fullName={st.fullName} size="sm" />
                            <div>
                              <div className="font-medium text-[var(--text-primary)]">
                                {st.fullName}
                              </div>
                              <div className="font-mono text-[10px] text-[var(--text-muted)]">
                                {st.samAccountName}
                              </div>
                            </div>
                          </button>
                        </td>
                        <td className="px-4 py-2.5 text-[var(--text-secondary)]">
                          {studentCourses || '—'}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[var(--text-primary)]">
                          {rub(st.monthlyFee)}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <div className="font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                            {rub(st.paidAmount)}
                          </div>
                          <div className="mt-1 h-1 w-20 ml-auto overflow-hidden rounded-full bg-[var(--bg-recessed)]">
                            <div
                              className="h-full bg-[#2fb344]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums text-[var(--text-primary)]">
                          {rub(remaining)}
                        </td>
                        <td className="px-4 py-2.5">
                          {st.paymentStatus === 'paid' && (
                            <span className="inline-flex items-center gap-1 rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                              <CheckCircle2 className="h-3 w-3" /> Оплачено
                            </span>
                          )}
                          {st.paymentStatus === 'partial' && (
                            <span className="inline-flex items-center gap-1 rounded border border-blue-500/30 bg-blue-500/10 px-2 py-0.5 text-[11px] font-medium text-blue-700 dark:text-blue-300">
                              График ({pct}%)
                            </span>
                          )}
                          {st.paymentStatus === 'overdue' && (
                            <span className="inline-flex items-center gap-1 rounded border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                              <AlertCircle className="h-3 w-3" /> Просрочка
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setReceiptStudentId(st.id)}
                              title="Сформировать квитанцию"
                              className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                            >
                              <FileText className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              disabled={!canEditFinance || remaining === 0}
                              onClick={() => openPayModal(st.id, Math.min(remaining, st.monthlyFee))}
                              className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] disabled:opacity-40"
                            >
                              <Plus className="h-3 w-3" /> Оплата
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
        )}

        {/* Вкладка 2: Зарплаты сотрудников */}
        {tab === 'payroll' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-recessed)]/60 text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                <tr>
                  <th className="px-4 py-2.5">Сотрудник</th>
                  <th className="px-4 py-2.5">Отдел</th>
                  <th className="px-4 py-2.5 text-right">Оклад</th>
                  <th className="px-4 py-2.5 text-right">Премия</th>
                  <th className="px-4 py-2.5 text-right">Итого</th>
                  <th className="px-4 py-2.5">Статус за декабрь</th>
                  <th className="px-4 py-2.5 text-right">Действие</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {staff.map((m) => (
                  <tr key={m.id} className="hover:bg-[var(--bg-recessed)]/40">
                    <td className="px-4 py-2.5">
                      <div className="font-medium text-[var(--text-primary)]">{m.fullName}</div>
                      <div className="text-[11px] text-[var(--text-muted)]">{m.roleTitle}</div>
                    </td>
                    <td className="px-4 py-2.5 text-[var(--text-secondary)]">{m.department}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                      {rub(m.baseSalary)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                      +{rub(m.bonus)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-bold tabular-nums text-[var(--text-primary)]">
                      {rub(m.baseSalary + m.bonus)}
                    </td>
                    <td className="px-4 py-2.5">
                      {m.salaryPaidThisMonth ? (
                        <span className="inline-flex items-center gap-1 rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" /> Выплачено ({m.lastPaidDate})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                          Ожидает выплаты
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        disabled={!canEditFinance || m.salaryPaidThisMonth}
                        onClick={() => payStaffSalary(m.id)}
                        className="rounded bg-[#206bc4] px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-[#1a569d] disabled:bg-[var(--bg-recessed)] disabled:text-[var(--text-muted)]"
                      >
                        {m.salaryPaidThisMonth ? 'Выплачено' : 'Выплатить'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Вкладка 3: Иные доходы и расходы */}
        {tab === 'transactions' && (
          <div>
            {showTxForm && (
              <form
                onSubmit={handleCreateTransaction}
                className="grid grid-cols-1 gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-recessed)]/50 p-4 sm:grid-cols-5"
              >
                <select
                  value={txType}
                  onChange={(e) => setTxType(e.target.value as 'income' | 'expense')}
                  className="h-9 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs"
                >
                  <option value="expense">Расход</option>
                  <option value="income">Доход</option>
                </select>
                <input
                  type="text"
                  value={txCategory}
                  onChange={(e) => setTxCategory(e.target.value)}
                  placeholder="Категория (Аренда, ПО…)"
                  className="h-9 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs"
                />
                <input
                  type="text"
                  value={txTitle}
                  onChange={(e) => setTxTitle(e.target.value)}
                  placeholder="Назначение платежа"
                  required
                  className="h-9 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs sm:col-span-2"
                />
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={1}
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    placeholder="Сумма ₽"
                    required
                    className="h-9 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs"
                  />
                  <button
                    type="submit"
                    className="shrink-0 rounded bg-[#206bc4] px-3 text-xs font-medium text-white hover:bg-[#1a569d]"
                  >
                    Сохранить
                  </button>
                </div>
              </form>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-recessed)]/60 text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Дата</th>
                    <th className="px-4 py-2.5">Тип</th>
                    <th className="px-4 py-2.5">Категория</th>
                    <th className="px-4 py-2.5">Описание</th>
                    <th className="px-4 py-2.5 text-right">Сумма</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {financeTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-[var(--bg-recessed)]/40">
                      <td className="px-4 py-2.5 font-mono text-[11px] text-[var(--text-muted)]">
                        {tx.date}
                      </td>
                      <td className="px-4 py-2.5">
                        {tx.type === 'income' ? (
                          <span className="inline-flex items-center gap-1 rounded bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                            <ArrowDownLeft className="h-3 w-3" /> Доход
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded bg-rose-500/10 px-2 py-0.5 text-[11px] font-medium text-rose-700 dark:text-rose-300">
                            <ArrowUpRight className="h-3 w-3" /> Расход
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 font-medium text-[var(--text-secondary)]">
                        {tx.category}
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text-primary)]">{tx.title}</td>
                      <td
                        className={`px-4 py-2.5 text-right font-mono font-semibold tabular-nums ${
                          tx.type === 'income'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'}
                        {rub(tx.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Вкладка 4: Прогноз P&L на 3 месяца */}
        {tab === 'forecast' && (
          <div className="p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
              <TrendingUp className="h-4 w-4 text-[#206bc4]" />
              Прогноз доходов, расходов и кассового остатка (Q1 2027)
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {forecastMonths.map((item) => {
                const totalIn = item.tuition + item.otherIn;
                const totalOut = item.payroll + item.fixed;
                const profit = totalIn - totalOut;
                return (
                  <div
                    key={item.month}
                    className="rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)]/40 p-4 space-y-2.5 text-xs"
                  >
                    <div className="text-sm font-bold text-[var(--text-primary)]">{item.month}</div>
                    <div className="flex justify-between">
                      <span className="text-[var(--text-muted)]">Обучение (прогноз):</span>
                      <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                        +{rub(item.tuition)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--text-muted)]">Доп. доходы:</span>
                      <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                        +{rub(item.otherIn)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--text-muted)]">ФОТ сотрудников:</span>
                      <span className="font-mono text-rose-600 dark:text-rose-400">
                        -{rub(item.payroll)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--text-muted)]">Аренда и ПО:</span>
                      <span className="font-mono text-rose-600 dark:text-rose-400">
                        -{rub(item.fixed)}
                      </span>
                    </div>
                    <div className="border-t border-[var(--border-subtle)] pt-2 flex justify-between font-bold">
                      <span>Чистый результат:</span>
                      <span
                        className={`font-mono ${
                          profit >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {profit >= 0 ? '+' : ''}
                        {rub(profit)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Модальное окно квитанции */}
      {receiptStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="tabler-card w-full max-w-md p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-start justify-between border-b border-[var(--border-subtle)] pb-3">
              <div>
                <div className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                  АНО ДПО «IT TOP Академия»
                </div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  Квитанция об оплате обучения
                </h3>
              </div>
              <span className="font-mono text-[11px] text-[var(--text-muted)]">
                № {receiptStudent.id.toUpperCase()}
              </span>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Плательщик (ученик):</span>
                <span className="font-semibold text-[var(--text-primary)]">
                  {receiptStudent.fullName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Ежемесячный платёж:</span>
                <span className="font-mono font-semibold">{rub(receiptStudent.monthlyFee)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Оплачено по договору:</span>
                <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                  {rub(receiptStudent.paidAmount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Остаток к оплате:</span>
                <span className="font-mono font-bold">
                  {rub(Math.max(0, receiptStudent.totalTuition - receiptStudent.paidAmount))}
                </span>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
              <button
                type="button"
                onClick={() => setReceiptStudentId(null)}
                className="h-8 rounded border border-[var(--border-subtle)] px-3 font-medium"
              >
                Закрыть
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-8 items-center gap-1.5 rounded bg-[#206bc4] px-3 font-medium text-white hover:bg-[#1a569d]"
              >
                <Printer className="h-3.5 w-3.5" />
                Печать / PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Модальное окно приёма оплаты от ученика */}
      {payingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleConfirmPayment}
            className="tabler-card w-full max-w-md p-5 shadow-2xl"
          >
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              Принять оплату обучения
            </h3>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Ученик: <strong className="text-[var(--text-primary)]">{payingStudent.fullName}</strong>{' '}
              · Остаток:{' '}
              {rub(Math.max(0, payingStudent.totalTuition - payingStudent.paidAmount))}
            </p>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-medium text-[var(--text-secondary)]">
                  Сумма платежа (₽)
                </label>
                <input
                  type="number"
                  min={100}
                  max={Math.max(100, payingStudent.totalTuition - payingStudent.paidAmount)}
                  value={payAmount}
                  onChange={(e) => setPayAmount(Number(e.target.value))}
                  required
                  className="h-9 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-3 text-sm font-mono font-semibold"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-[var(--text-secondary)]">
                  Способ оплаты
                </label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as PaymentRecord['method'])}
                  className="h-9 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-3"
                >
                  <option value="СБП">СБП</option>
                  <option value="Карта">Банковская карта</option>
                  <option value="Р/С (Юрлицо)">Р/С (Юрлицо)</option>
                  <option value="Наличные">Наличные (Касса)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-medium text-[var(--text-secondary)]">
                  Комментарий
                </label>
                <input
                  type="text"
                  value={payComment}
                  onChange={(e) => setPayComment(e.target.value)}
                  className="h-9 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-3"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPayingStudentId(null)}
                className="h-9 rounded border border-[var(--border-subtle)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-recessed)]"
              >
                Отмена
              </button>
              <button
                type="submit"
                className="h-9 rounded bg-[#206bc4] px-4 text-xs font-medium text-white hover:bg-[#1a569d]"
              >
                Зафиксировать платёж
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
