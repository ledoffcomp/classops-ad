import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import type { AuthUser, NavSection, PermissionLevel, RoleDefinition } from '../../types/domain';
import { ItTopLogo } from '../common/ItTopLogo';

type AuthMode = 'login' | 'register' | 'forgot';

const SECTION_SHORT_LABELS: Array<{ id: NavSection; label: string }> = [
  { id: 'home', label: 'Главная' },
  { id: 'infrastructure', label: 'Инфра' },
  { id: 'finance', label: 'Финансы' },
  { id: 'programs', label: 'Программы' },
  { id: 'users', label: 'Пользователи' },
  { id: 'admin', label: 'Админ' },
];

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (parts[0]?.slice(0, 2) || 'IT').toUpperCase();
}

function permBadgeClass(level: PermissionLevel): string {
  if (level === 'full') {
    return 'border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300';
  }
  if (level === 'read') {
    return 'border-blue-500/35 bg-blue-500/12 text-blue-700 dark:text-blue-300';
  }
  return 'border-[var(--border-subtle)] bg-[var(--bg-recessed)] text-[var(--text-muted)] opacity-65';
}

function permShortText(level: PermissionLevel): string {
  if (level === 'full') return 'Полный';
  if (level === 'read') return 'Чтение';
  return 'Нет';
}

export const AuthView: React.FC = () => {
  const {
    theme,
    toggleTheme,
    roles,
    staff,
    students,
    courses,
    securityPolicies,
    loginUser,
    registerStaffUser,
  } = useApp();

  const [mode, setMode] = useState<AuthMode>('login');
  const [showAbout, setShowAbout] = useState(false);

  // Поля формы
  const [fullName, setFullName] = useState('');
  const [loginInput, setLoginInput] = useState('sysadmin@edu.local');
  const [password, setPassword] = useState('AdminITTop2026');
  const [selectedRoleId, setSelectedRoleId] = useState<string>('role-superadmin');
  const [studentSelectedMode, setStudentSelectedMode] = useState(false);
  const [registerRoleId, setRegisterRoleId] = useState<string>('role-teacher');
  const [showPassword, setShowPassword] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [forgotSent, setForgotSent] = useState(false);
  const [pending2faUser, setPending2faUser] = useState<AuthUser | null>(null);
  const [twoFactorCode, setTwoFactorCode] = useState('');

  // Автоматически определяем сотрудника или ученика по введённому Email / AD-логину
  const matchedStaff = useMemo(() => {
    const q = loginInput.trim().toLowerCase();
    if (!q) return undefined;
    return staff.find(
      (m) => m.email.toLowerCase() === q || m.samAccountName.toLowerCase() === q
    );
  }, [loginInput, staff]);

  const matchedStudent = useMemo(() => {
    const q = loginInput.trim().toLowerCase();
    if (!q) return undefined;
    return students.find(
      (s) =>
        s.samAccountName.toLowerCase() === q ||
        `${s.samAccountName.toLowerCase()}@student.it-top.ru` === q
    );
  }, [loginInput, students]);

  const effectivePreviewRole: RoleDefinition | undefined = useMemo(() => {
    const targetRoleId =
      mode === 'register'
        ? registerRoleId
        : matchedStaff?.rbacRoleId ?? selectedRoleId;
    return roles.find((r) => r.id === targetRoleId) ?? roles[0];
  }, [mode, registerRoleId, matchedStaff, selectedRoleId, roles]);

  const handleSelectRole = (role: RoleDefinition) => {
    setMode('login');
    setStudentSelectedMode(false);
    setSelectedRoleId(role.id);
    setErrorMsg(null);
    const staffForRole = staff.find((m) => m.rbacRoleId === role.id);
    if (staffForRole) {
      setLoginInput(staffForRole.email);
      setPassword(
        staffForRole.password ??
          (role.id === 'role-superadmin' ? 'AdminITTop2026' : 'ITTop2026')
      );
    } else {
      const baseSlug = role.id.replace(/^role-/, '');
      let candidateEmail = `${baseSlug}@edu.local`;
      const isTakenByOtherRole = staff.some(
        (m) =>
          (m.email.toLowerCase() === candidateEmail.toLowerCase() ||
            m.samAccountName.toLowerCase() === baseSlug.toLowerCase()) &&
          m.rbacRoleId !== role.id
      );
      if (isTakenByOtherRole) {
        candidateEmail = `${baseSlug}.rbac@edu.local`;
      }
      setLoginInput(candidateEmail);
      setPassword('ITTop2026');
    }
  };

  const handleSelectStudent = (studentId?: string) => {
    const st = students.find((s) => s.id === studentId) ?? students[0];
    if (!st) return;
    setMode('login');
    setStudentSelectedMode(true);
    setErrorMsg(null);
    setLoginInput(`${st.samAccountName}@student.it-top.ru`);
    setPassword(st.tempPassword ?? 'Student2026');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedLogin = loginInput.trim();
    if (!trimmedLogin) {
      setErrorMsg('Введите корпоративный Email или логин Active Directory.');
      return;
    }

    if (mode === 'forgot') {
      setForgotSent(true);
      return;
    }

    if (pending2faUser) {
      if (!/^\d{6}$/.test(twoFactorCode.trim())) {
        setErrorMsg('Введите 6-значный код подтверждения 2FA (демо-код: 202600).');
        return;
      }
      loginUser(pending2faUser);
      setPending2faUser(null);
      setTwoFactorCode('');
      return;
    }

    if (password.trim().length < 4) {
      setErrorMsg('Пароль должен содержать минимум 4 символа.');
      return;
    }

    if (mode === 'register') {
      const trimmedName = fullName.trim();
      if (trimmedName.length < 2) {
        setErrorMsg('Укажите фамилию и имя сотрудника.');
        return;
      }
      if (!trimmedLogin.includes('@')) {
        setErrorMsg('Укажите корректный корпоративный Email.');
        return;
      }
      const duplicateStaff = staff.some(
        (m) => m.email.toLowerCase() === trimmedLogin.toLowerCase()
      );
      if (duplicateStaff) {
        setErrorMsg(`Сотрудник с Email «${trimmedLogin}» уже зарегистрирован.`);
        return;
      }
      registerStaffUser({
        fullName: trimmedName,
        email: trimmedLogin,
        rbacRoleId: registerRoleId,
        password: password.trim(),
      });
      return;
    }

    // 1. Вход ученика -> Личный кабинет ученика
    if (matchedStudent) {
      if (matchedStudent.accountStatus !== 'active') {
        setErrorMsg(
          `Учётная запись ${matchedStudent.samAccountName} ${
            matchedStudent.accountStatus === 'locked' ? 'заблокирована' : 'отключена'
          } в Active Directory. Обратитесь к администратору.`
        );
        return;
      }
      if (securityPolicies.blockOverduePortalAccess && matchedStudent.paymentStatus === 'overdue') {
        setErrorMsg(
          'Доступ к личному кабинету временно ограничен из-за просроченной оплаты обучения.'
        );
        return;
      }
      const expectedStudentPwd = matchedStudent.tempPassword ?? 'Student2026';
      if (password !== expectedStudentPwd) {
        setErrorMsg(`Неверный пароль для учётной записи ${matchedStudent.samAccountName}.`);
        return;
      }
      loginUser({
        portal: 'student',
        studentId: matchedStudent.id,
        fullName: matchedStudent.fullName,
        email: `${matchedStudent.samAccountName}@student.it-top.ru`,
        samAccountName: matchedStudent.samAccountName,
        rbacRoleId: 'role-student',
        roleTitle: 'Ученик IT TOP',
        initials: computeInitials(matchedStudent.fullName),
      });
      return;
    }

    // 2. Вход реального сотрудника из staff
    if (matchedStaff) {
      const expectedStaffPwd =
        matchedStaff.password ??
        (matchedStaff.rbacRoleId === 'role-superadmin' ? 'AdminITTop2026' : 'ITTop2026');
      if (password !== expectedStaffPwd) {
        setErrorMsg(`Неверный пароль для учётной записи ${matchedStaff.samAccountName}.`);
        return;
      }
      const roleObj = roles.find((r) => r.id === matchedStaff.rbacRoleId);
      const isTeacher = matchedStaff.rbacRoleId === 'role-teacher';
      const nextAuth: AuthUser = {
        portal: isTeacher ? 'teacher' : 'admin',
        staffId: matchedStaff.id,
        fullName: matchedStaff.fullName,
        email: matchedStaff.email,
        samAccountName: matchedStaff.samAccountName,
        rbacRoleId: matchedStaff.rbacRoleId,
        roleTitle: roleObj?.name ?? matchedStaff.roleTitle,
        initials: computeInitials(matchedStaff.fullName),
      };
      if (securityPolicies.require2faStaff) {
        setPending2faUser(nextAuth);
        setTwoFactorCode('202600');
        return;
      }
      loginUser(nextAuth);
      return;
    }

    // 3. Неизвестный логин отклоняется
    setErrorMsg(
      `Учётная запись «${trimmedLogin}» не найдена. Проверьте логин или выберите роль ниже.`
    );
  };

  const previewStudentCourses = useMemo(() => {
    if (!matchedStudent) return [];
    return matchedStudent.courseIds
      .map((cid) => courses.find((c) => c.id === cid)?.name)
      .filter((n): n is string => Boolean(n));
  }, [matchedStudent, courses]);

  return (
    <div className="grid min-h-dvh w-full grid-cols-1 bg-[#faf7ff] text-[#182433] lg:grid-cols-12 dark:bg-[#151f2c] dark:text-[#f4f6fa]">
      {/* Левая брендированная панель IT TOP */}
      <section className="relative flex flex-col justify-center overflow-hidden bg-gradient-to-b from-[#8E00D5] via-[#4C0B7A] to-[#140A24] px-8 py-14 text-white sm:px-14 lg:col-span-7 lg:px-20">
        <div
          aria-hidden="true"
          className="animate-aurora pointer-events-none absolute -top-28 -right-24 h-96 w-96 rounded-full bg-[#D71940]/35 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="animate-aurora-reverse pointer-events-none absolute top-1/3 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-[#8E00D5]/30 blur-3xl"
        />

        <svg
          aria-hidden="true"
          viewBox="0 0 640 580"
          className="animate-float-symbol pointer-events-none absolute -bottom-24 -left-24 h-[420px] w-[460px] text-white/15 sm:h-[520px] sm:w-[580px]"
          fill="none"
        >
          <circle cx="230" cy="340" r="240" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="320" cy="370" r="240" stroke="currentColor" strokeWidth="1.5" />
        </svg>

        <div className="relative z-10 max-w-lg space-y-6">
          <div className="flex flex-wrap items-center gap-4">
            <ItTopLogo theme="on-dark" variant="academy" />
            <span className="hidden h-8 w-px bg-white/20 sm:inline-block" />
            <ItTopLogo theme="on-dark" variant="college" compact />
          </div>

          <div className="space-y-2.5">
            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-[40px] sm:leading-[1.15]">
              IT TOP Portal
            </h1>
            <p className="text-base leading-relaxed text-white/85 sm:text-[18px]">
              Единый вход для администраторов, преподавателей и учеников компьютерной академии
            </p>
          </div>

          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowAbout((prev) => !prev)}
              className="inline-flex items-center gap-2 rounded-[30px] bg-[#D71940] px-[30px] py-[10px] text-sm font-medium text-white shadow-lg shadow-[#D71940]/30 transition hover:-translate-y-0.5 hover:bg-[#e1254b]"
            >
              <span>{showAbout ? 'Скрыть детали' : 'О платформе'}</span>
              <ArrowRight
                className={`h-4 w-4 transition-transform ${showAbout ? 'rotate-90' : ''}`}
              />
            </button>
          </div>

          {showAbout && (
            <div className="animate-card-enter rounded-2xl border border-white/15 bg-white/10 p-4 text-xs leading-relaxed text-white/90 backdrop-blur-md">
              <div className="mb-2 flex items-center gap-2 font-semibold text-white">
                <Sparkles className="h-4 w-4 text-[#ff8aa1]" />
                Три контура под одной точкой входа
              </div>
              <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                  Админ-панель и RBAC-матрица
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                  Кабинет преподавателя (журнал)
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                  Кабинет ученика (оценки и оплаты)
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                  Active Directory &amp; WinRM NOC
                </li>
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* Правая панель формы авторизации / регистрации */}
      <section className="relative flex flex-col justify-center overflow-hidden bg-gradient-to-br from-[#faf7ff] via-[#ffffff] to-[#fff4f7] px-6 py-10 sm:px-12 lg:col-span-5 dark:from-[#131b2b] dark:via-[#151f2c] dark:to-[#1f1328]">
        <div
          aria-hidden="true"
          className="bg-noc-dots pointer-events-none absolute inset-0 opacity-45 dark:opacity-35"
        />
        <div
          aria-hidden="true"
          className="animate-aurora-reverse pointer-events-none absolute -right-20 -bottom-20 h-72 w-72 rounded-full bg-[#8E00D5]/12 blur-3xl dark:bg-[#8E00D5]/20"
        />
        <div className="absolute top-5 right-5 z-20 flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Переключить тему"
            title={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-recessed)] text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        <div className="relative z-10 mx-auto w-full max-w-[380px]">
          <div className="mb-6 lg:hidden">
            <ItTopLogo theme={theme === 'dark' ? 'on-dark' : 'on-light'} variant="academy" />
          </div>

          <div className="mb-5">
            <h2 className="text-[26px] font-bold tracking-tight text-[var(--text-primary)]">
              {mode === 'login' && 'С возвращением!'}
              {mode === 'register' && 'Добро пожаловать!'}
              {mode === 'forgot' && 'Сброс пароля'}
            </h2>
            <p className="mt-1 text-[15px] text-[var(--text-secondary)]">
              {mode === 'login' && 'Войдите в свой личный кабинет или панель'}
              {mode === 'register' && 'Создайте учётную запись сотрудника'}
              {mode === 'forgot' && 'Укажите корпоративный Email для восстановления'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <>
                <div className="relative flex h-[54px] items-center rounded-[30px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 transition focus-within:border-[#8E00D5] focus-within:ring-2 focus-within:ring-[#8E00D5]/15">
                  <User className="mr-3 h-5 w-5 shrink-0 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="ФИО сотрудника"
                    autoComplete="name"
                    className="w-full bg-transparent text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                  />
                </div>

                <div className="relative flex h-[54px] items-center rounded-[30px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 transition focus-within:border-[#8E00D5] focus-within:ring-2 focus-within:ring-[#8E00D5]/15">
                  <ShieldCheck className="mr-3 h-5 w-5 shrink-0 text-[#8E00D5]" />
                  <select
                    value={registerRoleId}
                    onChange={(e) => setRegisterRoleId(e.target.value)}
                    aria-label="Роль в матрице RBAC"
                    className="w-full bg-transparent text-[14px] text-[var(--text-primary)] focus:outline-none"
                  >
                    {roles.map((r) => (
                      <option key={r.id} value={r.id} className="bg-[var(--bg-surface)]">
                        Роль: {r.name}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            <div className="relative flex h-[54px] items-center rounded-[30px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 transition focus-within:border-[#8E00D5] focus-within:ring-2 focus-within:ring-[#8E00D5]/15">
              <Mail className="mr-3 h-5 w-5 shrink-0 text-[var(--text-muted)]" />
              <input
                type="text"
                value={loginInput}
                onChange={(e) => {
                  setLoginInput(e.target.value);
                  setStudentSelectedMode(false);
                }}
                placeholder="Email или логин AD"
                autoComplete="username"
                className="w-full bg-transparent text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
            </div>

            {mode !== 'forgot' && (
              <div className="relative flex h-[54px] items-center rounded-[30px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 transition focus-within:border-[#8E00D5] focus-within:ring-2 focus-within:ring-[#8E00D5]/15">
                <Lock className="mr-3 h-5 w-5 shrink-0 text-[var(--text-muted)]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Пароль"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  className="w-full bg-transparent text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                  className="ml-2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-300">
                {errorMsg}
              </div>
            )}

            {mode === 'forgot' && forgotSent && (
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                Инструкция по восстановлению отправлена на{' '}
                <span className="font-mono">{loginInput}</span>.
              </div>
            )}

            {pending2faUser && mode === 'login' && (
              <div className="space-y-2 rounded-2xl border border-[#8E00D5]/30 bg-[#8E00D5]/8 p-3.5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#8E00D5] dark:text-purple-300">
                  <span>Двухфакторная аутентификация (2FA)</span>
                  <button
                    type="button"
                    onClick={() => {
                      setPending2faUser(null);
                      setTwoFactorCode('');
                      setErrorMsg(null);
                    }}
                    className="text-[11px] font-medium underline"
                  >
                    Отмена
                  </button>
                </div>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Введите 6-значный код для {pending2faUser.email} (демо-код:{' '}
                  <code className="font-mono font-bold">202600</code>).
                </p>
                <div className="relative flex h-[46px] items-center rounded-[24px] border border-[#8E00D5]/40 bg-[var(--bg-surface)] px-4">
                  <ShieldCheck className="mr-2.5 h-4 w-4 shrink-0 text-[#8E00D5]" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={twoFactorCode}
                    onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="202600"
                    className="w-full bg-transparent font-mono text-sm tracking-widest text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              className="flex h-[54px] w-full items-center justify-center rounded-[30px] bg-gradient-to-r from-[#8E00D5] to-[#D71940] text-[15px] font-semibold text-white shadow-lg shadow-[#8E00D5]/25 transition hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0"
            >
              {mode === 'login' && (pending2faUser ? 'Подтвердить 2FA и войти' : 'Войти')}
              {mode === 'register' && 'Зарегистрироваться'}
              {mode === 'forgot' && 'Отправить ссылку сброса'}
            </button>
          </form>

          <div className="mt-4 flex flex-col items-center gap-1.5 text-[13px] text-[var(--text-secondary)]">
            {mode === 'login' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot');
                    setErrorMsg(null);
                    setForgotSent(false);
                  }}
                  className="opacity-80 transition hover:text-[#8E00D5] hover:opacity-100 dark:hover:text-purple-300"
                >
                  Забыли пароль?
                </button>
                <div className="text-xs text-[var(--text-muted)]">
                  Нет аккаунта?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setErrorMsg(null);
                    }}
                    className="font-semibold text-[#D71940] hover:underline"
                  >
                    Регистрация
                  </button>
                </div>
              </>
            )}

            {mode === 'register' && (
              <div className="text-xs text-[var(--text-muted)]">
                Уже есть аккаунт?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setErrorMsg(null);
                  }}
                  className="font-semibold text-[#8E00D5] hover:underline dark:text-purple-300"
                >
                  Войти
                </button>
              </div>
            )}

            {mode === 'forgot' && (
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMsg(null);
                  setForgotSent(false);
                }}
                className="text-xs font-semibold text-[#8E00D5] hover:underline dark:text-purple-300"
              >
                Вернуться ко входу
              </button>
            )}
          </div>

          {/* Быстрый вход по ролям RBAC + Ученик */}
          {mode !== 'forgot' && (
            <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
              {mode === 'login' && (
                <>
                  <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-[var(--text-muted)]">
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#8E00D5]" />
                      Быстрый вход по ролям
                    </span>
                    {(matchedStudent || matchedStaff) && (
                      <span className="truncate font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
                        {matchedStudent?.fullName ?? matchedStaff?.fullName}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {roles.map((role) => {
                      const isActive =
                        !matchedStudent &&
                        !studentSelectedMode &&
                        effectivePreviewRole?.id === role.id;
                      return (
                        <button
                          key={role.id}
                          type="button"
                          onClick={() => handleSelectRole(role)}
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                            isActive
                              ? 'border-[#8E00D5] bg-[#8E00D5]/12 text-[#8E00D5] dark:text-purple-300'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-recessed)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          {role.name}
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => handleSelectStudent()}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                        Boolean(matchedStudent) || studentSelectedMode
                          ? 'border-[#D71940] bg-[#D71940]/12 text-[#D71940] dark:text-rose-300'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-recessed)] text-[var(--text-secondary)] hover:border-[#D71940]/50'
                      }`}
                    >
                      <GraduationCap className="h-3 w-3" />
                      Ученик (Кабинет)
                    </button>
                  </div>

                  {/* Выбор конкретного ученика при активном режиме ученика */}
                  {(Boolean(matchedStudent) || studentSelectedMode) && students.length > 0 && (
                    <div className="mt-2.5">
                      <select
                        value={matchedStudent?.id ?? students[0].id}
                        onChange={(e) => handleSelectStudent(e.target.value)}
                        aria-label="Выбрать ученика для входа"
                        className="h-8 w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-3 text-[11px] font-medium text-[var(--text-primary)]"
                      >
                        {students.slice(0, 15).map((st) => (
                          <option key={st.id} value={st.id} className="bg-[var(--bg-surface)]">
                            {st.fullName} ({st.samAccountName})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </>
              )}

              {/* Предпросмотр портала и прав */}
              {matchedStudent || studentSelectedMode ? (
                <div className="mt-3 rounded-xl border border-[#D71940]/30 bg-[#D71940]/5 p-2.5">
                  <div className="flex items-center justify-between text-[10px] font-semibold text-[#D71940] uppercase dark:text-rose-300">
                    <span>Портал: Личный кабинет ученика</span>
                    <span className="font-mono">{matchedStudent?.anonymizedCode ?? 'STU'}</span>
                  </div>
                  <div className="mt-1 text-[11px] text-[var(--text-secondary)]">
                    Курсы: {previewStudentCourses.join(', ') || 'Обучение в IT TOP'}
                  </div>
                </div>
              ) : (
                effectivePreviewRole && (
                  <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-recessed)]/50 p-2.5">
                    <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold text-[var(--text-muted)] uppercase">
                      <span>
                        {effectivePreviewRole.id === 'role-teacher'
                          ? 'Портал: Кабинет преподавателя'
                          : `Права роли: ${effectivePreviewRole.name}`}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {SECTION_SHORT_LABELS.map((sec) => {
                        const level = effectivePreviewRole.permissions[sec.id];
                        return (
                          <div
                            key={sec.id}
                            className={`flex items-center justify-between rounded border px-1.5 py-0.5 text-[10px] font-medium ${permBadgeClass(
                              level
                            )}`}
                          >
                            <span className="truncate">{sec.label}</span>
                            <span className="ml-1 font-mono text-[9px] opacity-85">
                              {permShortText(level)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
