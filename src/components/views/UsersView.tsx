import React, { useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import type {
  NavSection,
  PermissionLevel,
  StaffMember,
} from '../../types/domain';
import { StudentsDirectoryView } from './StudentsDirectoryView';

const SECTION_LABELS: Array<{ id: NavSection; label: string }> = [
  { id: 'home', label: 'Главная' },
  { id: 'infrastructure', label: 'Инфраструктура' },
  { id: 'finance', label: 'Финансы' },
  { id: 'programs', label: 'Программы' },
  { id: 'users', label: 'Пользователи' },
  { id: 'admin', label: 'Администрирование' },
];

const NEXT_LEVEL: Record<PermissionLevel, PermissionLevel> = {
  full: 'read',
  read: 'none',
  none: 'full',
};

export const UsersView: React.FC = () => {
  const {
    students,
    staff,
    roles,
    classrooms,
    authUser,
    securityPolicies,
    guestAccounts,
    getSectionPermission,
    updateRolePermission,
    assignStaffRole,
    updateStaffPassword,
    updateSecurityPolicies,
    createGuestAccount,
    toggleGuestAccount,
  } = useApp();
  const canEditUsers = getSectionPermission('users') === 'full';
  const [revealedStaffIds, setRevealedStaffIds] = useState<Record<string, boolean>>({});
  const [copiedStaffId, setCopiedStaffId] = useState<string | null>(null);
  const [pwdTarget, setPwdTarget] = useState<StaffMember | null>(null);
  const [newPwd, setNewPwd] = useState('');

  const getStaffPassword = (m: StaffMember) =>
    m.password ?? (m.rbacRoleId === 'role-superadmin' ? 'AdminITTop2026' : 'ITTop2026');

  const generateStrongPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#';
    let out = 'Top#';
    for (let i = 0; i < 6; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    setNewPwd(out);
  };
  const [tab, setTab] = useState<'students' | 'rbac' | 'security'>('students');
  const [guestPurpose, setGuestPurpose] = useState('');
  const [guestClassroom, setGuestClassroom] = useState(classrooms[0]?.id ?? 'aud-1');

  const createGuest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditUsers || !guestPurpose.trim()) return;
    createGuestAccount({ purpose: guestPurpose.trim(), classroomId: guestClassroom });
    setGuestPurpose('');
  };

  const levelBadge = (level: PermissionLevel) => {
    if (level === 'full') {
      return (
        <span className="inline-flex rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
          Полный доступ
        </span>
      );
    }
    if (level === 'read') {
      return (
        <span className="inline-flex rounded border border-blue-500/30 bg-blue-500/10 px-2 py-0.5 text-[11px] font-medium text-blue-700 dark:text-blue-300">
          Только чтение
        </span>
      );
    }
    return (
      <span className="inline-flex rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2 py-0.5 text-[11px] text-[var(--text-muted)]">
        Нет доступа
      </span>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            Идентификация и доступ · Active Directory & RBAC
          </div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            Пользователи и права доступа
          </h1>
        </div>

        <div className="inline-flex rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setTab('students')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 font-medium transition ${
              tab === 'students'
                ? 'bg-[#206bc4] text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Ученики и AD ({students.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('rbac')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 font-medium transition ${
              tab === 'rbac'
                ? 'bg-[#206bc4] text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            Сотрудники и роли RBAC ({staff.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('security')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 font-medium transition ${
              tab === 'security'
                ? 'bg-[#206bc4] text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Lock className="h-3.5 w-3.5" />
            2FA и гостевые учётки ({guestAccounts.filter((g) => g.active).length})
          </button>
        </div>
      </div>

      {tab === 'students' ? (
        <StudentsDirectoryView />
      ) : tab === 'security' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Политики 2FA и оплаты */}
          <div className="tabler-card p-5 lg:col-span-5 space-y-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
              <ShieldCheck className="h-4 w-4 text-[#206bc4]" />
              Политики безопасности и доступа
            </h2>
            <div className="space-y-3 text-xs">
              <label className="flex items-start justify-between gap-3 rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)]/40 p-3 cursor-pointer">
                <div>
                  <div className="font-semibold text-[var(--text-primary)]">
                    Обязательная 2FA для сотрудников
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                    Запрашивать TOTP-код при входе в панель администрирования и WinRM
                  </div>
                </div>
                <input
                  type="checkbox"
                  disabled={!canEditUsers}
                  checked={securityPolicies.require2faStaff}
                  onChange={(e) =>
                    updateSecurityPolicies({ require2faStaff: e.target.checked })
                  }
                  className="mt-0.5 h-4 w-4 accent-[#206bc4] disabled:opacity-45"
                />
              </label>

              <label className="flex items-start justify-between gap-3 rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)]/40 p-3 cursor-pointer">
                <div>
                  <div className="font-semibold text-[var(--text-primary)]">
                    Ограничивать доступ при просрочке оплаты
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                    Автоматически приостанавливать доступ к кабинету ученика при наличии просроченной оплаты
                  </div>
                </div>
                <input
                  type="checkbox"
                  disabled={!canEditUsers}
                  checked={securityPolicies.blockOverduePortalAccess}
                  onChange={(e) =>
                    updateSecurityPolicies({ blockOverduePortalAccess: e.target.checked })
                  }
                  className="mt-0.5 h-4 w-4 accent-[#206bc4] disabled:opacity-45"
                />
              </label>
            </div>
          </div>

          {/* Гостевые учётки */}
          <div className="tabler-card p-5 lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <UserCheck className="h-4 w-4 text-emerald-500" />
                Временные гостевые учётные записи AD
              </h2>
              <span className="font-mono text-[11px] text-[var(--text-muted)]">
                TTL: {securityPolicies.guestAutoExpireDays} дней
              </span>
            </div>

            <form onSubmit={createGuest} className="flex flex-wrap gap-2 text-xs">
              <input
                type="text"
                required
                disabled={!canEditUsers}
                value={guestPurpose}
                onChange={(e) => setGuestPurpose(e.target.value)}
                placeholder="Мероприятие (например: Олимпиада по Python)"
                className="h-9 min-w-[200px] flex-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-3 disabled:opacity-50"
              />
              <select
                disabled={!canEditUsers}
                value={guestClassroom}
                onChange={(e) => setGuestClassroom(e.target.value)}
                className="h-9 rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2.5 disabled:opacity-50"
              >
                {classrooms.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={!canEditUsers}
                className="inline-flex h-9 items-center gap-1 rounded bg-[#206bc4] px-3 font-medium text-white hover:bg-[#1a569d] disabled:opacity-45"
              >
                <Plus className="h-3.5 w-3.5" /> Выдать доступ
              </button>
            </form>

            <div className="divide-y divide-[var(--border-subtle)] rounded border border-[var(--border-subtle)] text-xs">
              {guestAccounts.map((g) => (
                <div key={g.id} className="flex items-center justify-between px-3 py-2.5">
                  <div>
                    <div className="font-mono font-semibold text-[var(--text-primary)]">
                      {g.username}{' '}
                      <span className="ml-1.5 font-sans font-normal text-[var(--text-secondary)]">
                        — {g.purpose}
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      Истекает: {g.expiresAt} · {classrooms.find((c) => c.id === g.classroomId)?.name}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canEditUsers}
                    onClick={() => toggleGuestAccount(g.id)}
                    className={`rounded border px-2 py-0.5 text-[11px] font-medium disabled:opacity-45 ${
                      g.active
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-recessed)] text-[var(--text-muted)]'
                    }`}
                  >
                    {g.active ? 'Активна' : 'Отключена'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Матрица прав доступа RBAC */}
          <div className="tabler-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-3">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                  <ShieldCheck className="h-4 w-4 text-[#206bc4]" />
                  Матрица прав доступа (RBAC)
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  {canEditUsers
                    ? 'Нажмите на уровень доступа в ячейке, чтобы переключить права (Полный → Чтение → Нет)'
                    : 'Режим только чтения: изменение матрицы доступно ролям с полным доступом к разделу Пользователи'}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-recessed)]/60 text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Роль</th>
                    {SECTION_LABELS.map((sec) => (
                      <th key={sec.id} className="px-3 py-2.5 text-center">
                        {sec.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {roles.map((role) => (
                    <tr key={role.id} className="hover:bg-[var(--bg-recessed)]/40">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[var(--text-primary)]">{role.name}</div>
                        <div className="max-w-xs text-[11px] text-[var(--text-muted)]">
                          {role.description}
                        </div>
                      </td>
                      {SECTION_LABELS.map((sec) => (
                        <td key={sec.id} className="px-3 py-3 text-center">
                          <button
                            type="button"
                            disabled={!canEditUsers}
                            onClick={() =>
                              updateRolePermission(
                                role.id,
                                sec.id,
                                NEXT_LEVEL[role.permissions[sec.id]]
                              )
                            }
                            title={
                              canEditUsers
                                ? 'Нажмите для изменения уровня доступа'
                                : 'Недостаточно прав для изменения RBAC'
                            }
                            className="transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:scale-100"
                          >
                            {levelBadge(role.permissions[sec.id])}
                          </button>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Список сотрудников и их роли */}
          <div className="tabler-card overflow-hidden">
            <div className="border-b border-[var(--border-subtle)] px-4 py-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <UserCog className="h-4 w-4 text-[#206bc4]" />
                Учётные записи сотрудников
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-recessed)]/60 text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Сотрудник</th>
                    <th className="px-4 py-2.5">Логин AD / Email</th>
                    <th className="px-4 py-2.5">Отдел</th>
                    <th className="px-4 py-2.5">Роль RBAC</th>
                    <th className="px-4 py-2.5">Пароль AD</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {staff.map((m) => {
                    const role = roles.find((r) => r.id === m.rbacRoleId);
                    const isSelf = authUser?.staffId === m.id;
                    const actualPwd = getStaffPassword(m);
                    const isRevealed = Boolean(revealedStaffIds[m.id]);
                    return (
                      <tr key={m.id} className="hover:bg-[var(--bg-recessed)]/40">
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                            <span>{m.fullName}</span>
                            {isSelf && (
                              <span className="rounded bg-[#8E00D5]/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#8E00D5] dark:text-purple-300">
                                Вы
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[var(--text-muted)]">{m.roleTitle}</div>
                        </td>
                        <td className="px-4 py-2.5 font-mono text-[11px] text-[var(--text-secondary)]">
                          <div>{m.samAccountName}</div>
                          <div className="text-[var(--text-muted)]">{m.email}</div>
                        </td>
                        <td className="px-4 py-2.5 text-[var(--text-secondary)]">
                          {m.department}
                        </td>
                        <td className="px-4 py-2.5">
                          {canEditUsers ? (
                            <select
                              value={m.rbacRoleId}
                              onChange={(e) => assignStaffRole(m.id, e.target.value)}
                              aria-label={`Роль RBAC для ${m.fullName}`}
                              className="h-7 rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2 text-[11px] font-semibold text-[#206bc4] dark:text-blue-300"
                            >
                              {roles.map((r) => (
                                <option key={r.id} value={r.id} className="bg-[var(--bg-surface)]">
                                  {r.name}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="inline-flex rounded border border-[#206bc4]/30 bg-[#206bc4]/10 px-2 py-0.5 text-[11px] font-semibold text-[#206bc4] dark:text-blue-300">
                              {role?.name ?? m.rbacRoleId}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5">
                          {canEditUsers ? (
                            <div className="flex items-center gap-1.5">
                              <span className="min-w-[96px] font-mono text-[11px] text-[var(--text-primary)]">
                                {isRevealed ? actualPwd : '••••••••'}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setRevealedStaffIds((prev) => ({
                                    ...prev,
                                    [m.id]: !prev[m.id],
                                  }))
                                }
                                title={isRevealed ? 'Скрыть пароль' : 'Показать пароль'}
                                className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-recessed)] hover:text-[var(--text-primary)]"
                              >
                                {isRevealed ? (
                                  <EyeOff className="h-3.5 w-3.5" />
                                ) : (
                                  <Eye className="h-3.5 w-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard?.writeText(actualPwd);
                                  setCopiedStaffId(m.id);
                                  setTimeout(() => setCopiedStaffId(null), 1500);
                                }}
                                title="Скопировать пароль"
                                className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-recessed)] hover:text-[var(--text-primary)]"
                              >
                                {copiedStaffId === m.id ? (
                                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setPwdTarget(m);
                                  setNewPwd(actualPwd);
                                }}
                                title="Сменить пароль AD"
                                className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] px-2 py-0.5 text-[11px] font-medium hover:border-[#206bc4] hover:text-[#206bc4]"
                              >
                                <KeyRound className="h-3 w-3" />
                                Сменить
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-[var(--text-muted)]">
                              Скрыто (RBAC)
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {pwdTarget && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (newPwd.trim().length < 4) return;
                  updateStaffPassword(pwdTarget.id, newPwd.trim());
                  setPwdTarget(null);
                }}
                className="tabler-card w-full max-w-md space-y-4 p-5 shadow-2xl text-xs"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold">
                    Смена пароля AD: {pwdTarget.fullName}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setPwdTarget(null)}
                    className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-recessed)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="space-y-2">
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Логин: <span className="font-mono">{pwdTarget.samAccountName}</span> ({pwdTarget.email})
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      minLength={4}
                      value={newPwd}
                      onChange={(e) => setNewPwd(e.target.value)}
                      placeholder="Новый пароль (мин. 4 символа)"
                      className="h-9 flex-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-3 font-mono"
                    />
                    <button
                      type="button"
                      onClick={generateStrongPassword}
                      title="Сгенерировать надёжный пароль"
                      className="inline-flex h-9 items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-3 font-medium hover:border-[#206bc4]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Генерировать
                    </button>
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPwdTarget(null)}
                    className="h-8 rounded border border-[var(--border-subtle)] px-3"
                  >
                    Отмена
                  </button>
                  <button
                    type="submit"
                    className="h-8 rounded bg-[#206bc4] px-4 font-semibold text-white hover:bg-[#1a569d]"
                  >
                    Сохранить пароль
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
