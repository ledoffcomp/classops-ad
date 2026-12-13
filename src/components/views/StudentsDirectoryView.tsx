import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  Lock,
  Monitor,
  RefreshCw,
  Search,
  Shield,
  UserCheck,
  X,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import type { Student } from '../../types/domain';
import { CourseIcon, StudentAvatar } from '../common/BrandIcons';

export const StudentsDirectoryView: React.FC = () => {
  const {
    students,
    courses,
    computers,
    openStudent,
    getSectionPermission,
    updateStudentPassword,
  } = useApp();
  const [query, setQuery] = useState('');
  const [courseFilter, setCourseFilter] = useState('all');
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pwdTarget, setPwdTarget] = useState<Student | null>(null);
  const [newPwd, setNewPwd] = useState('');

  const canEditUsers = getSectionPermission('users') === 'full';
  const getStudentPassword = (st: Student) => st.tempPassword ?? 'Student2026';

  const generateStudentPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    let out = 'Edu#';
    for (let i = 0; i < 6; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    setNewPwd(out);
  };

  const filtered = students.filter((st) => {
    const q = query.trim().toLowerCase();
    const matchText =
      !q ||
      st.fullName.toLowerCase().includes(q) ||
      st.samAccountName.toLowerCase().includes(q) ||
      st.anonymizedCode.toLowerCase().includes(q);
    const matchCourse = courseFilter === 'all' || st.courseIds.includes(courseFilter);
    return matchText && matchCourse;
  });

  return (
    <div className="space-y-5">
      <div className="lab-page-header">
        <div>
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-[var(--text-primary)] sm:text-2xl">
            Ученики и учетные записи Active Directory
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Управление доменными группами курсов (<code className="font-mono">Course_*</code>), статусами блокировки и обезличенными кодами для ИИ-модуля.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-60">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              id="students-search"
              name="students-search"
              aria-label="Поиск ученика по ФИО, логину или коду"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ФИО, логин или Student_XXX..."
              className="h-9 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] pr-3 pl-8 text-xs"
            />
          </div>

          <select
            id="students-course-filter"
            name="students-course-filter"
            aria-label="Фильтр по курсу"
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs"
          >
            <option value="all">Все курсы</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.adSecurityGroup})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="lab-panel overflow-hidden rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-recessed)] text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">Ученик / Логин AD</th>
                <th className="px-4 py-3 font-medium">Код ПДн (LLM)</th>
                <th className="px-4 py-3 font-medium">Статус AD</th>
                <th className="px-4 py-3 font-medium">Курс и группы безопасности</th>
                <th className="px-4 py-3 font-medium">Закреплённый ПК</th>
                <th className="px-4 py-3 font-medium">Пароль AD</th>
                <th className="px-4 py-3 text-right font-medium">Уровень 4</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filtered.map((st) => {
                const pc = computers.find((c) => c.id === st.lastLoginComputerId);
                const stCourses = courses.filter((c) => st.courseIds.includes(c.id));
                return (
                  <tr key={st.id} className="hover:bg-[var(--bg-recessed)]/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <StudentAvatar
                          fullName={st.fullName}
                          status={st.accountStatus}
                          size="sm"
                        />
                        <div>
                          <div className="font-semibold text-[var(--text-primary)]">
                            {st.fullName}
                          </div>
                          <div className="font-mono text-[11px] text-[var(--text-muted)]">
                            EDU\{st.samAccountName}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[var(--text-secondary)]">
                      <span className="inline-flex items-center gap-1">
                        <Fingerprint className="h-3 w-3 text-blue-500" />
                        {st.anonymizedCode}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {st.accountStatus === 'active' ? (
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                          <UserCheck className="h-3 w-3" /> Активна
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700 dark:bg-red-500/15 dark:text-red-300">
                          <Lock className="h-3 w-3" /> Заблокирована
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {stCourses.map((c) => (
                          <span
                            key={c.id}
                            className="inline-flex items-center gap-1 rounded bg-[var(--bg-recessed)] px-1.5 py-0.5 text-[11px] font-medium"
                          >
                            <CourseIcon courseId={c.id} size={12} />
                            {c.name}
                          </span>
                        ))}
                        {st.adGroups
                          .filter((g) => g.startsWith('Course_'))
                          .map((g) => (
                            <span
                              key={g}
                              className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[11px]"
                            >
                              <Shield className="h-2.5 w-2.5 text-blue-500" />
                              {g}
                            </span>
                          ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[var(--text-secondary)]">
                      {pc ? (
                        <span className="inline-flex items-center gap-1">
                          <Monitor className="h-3.5 w-3.5 text-slate-400" />
                          {pc.hostname}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {canEditUsers ? (
                        <div className="flex items-center gap-1.5">
                          <span className="min-w-[92px] font-mono text-[11px] text-[var(--text-primary)]">
                            {revealedIds[st.id] ? getStudentPassword(st) : '••••••••'}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedIds((prev) => ({ ...prev, [st.id]: !prev[st.id] }))
                            }
                            title={revealedIds[st.id] ? 'Скрыть пароль' : 'Показать пароль'}
                            className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-recessed)] hover:text-[var(--text-primary)]"
                          >
                            {revealedIds[st.id] ? (
                              <EyeOff className="h-3.5 w-3.5" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(getStudentPassword(st));
                              setCopiedId(st.id);
                              setTimeout(() => setCopiedId(null), 1500);
                            }}
                            title="Скопировать пароль"
                            className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-recessed)] hover:text-[var(--text-primary)]"
                          >
                            {copiedId === st.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPwdTarget(st);
                              setNewPwd(getStudentPassword(st));
                            }}
                            title="Сменить пароль ученика"
                            className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] px-2 py-0.5 text-[11px] font-medium hover:border-[#206bc4] hover:text-[#206bc4]"
                          >
                            <KeyRound className="h-3 w-3" />
                            Сменить
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-[var(--text-muted)]">Скрыто (RBAC)</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openStudent(st.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--accent-primary)] hover:bg-[var(--accent-soft)]"
                      >
                        Карточка
                        <ArrowRight className="h-3 w-3" />
                      </button>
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
              updateStudentPassword(pwdTarget.id, newPwd.trim());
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
                Логин: <span className="font-mono">{pwdTarget.samAccountName}</span> ({pwdTarget.anonymizedCode})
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
                  onClick={generateStudentPassword}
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
  );
};
