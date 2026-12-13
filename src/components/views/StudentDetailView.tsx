import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  EyeOff,
  Fingerprint,
  FolderOpen,
  KeyRound,
  Laptop,
  Lock,
  PackagePlus,
  Plus,
  Shield,
  Unlock,
  UserCheck,
} from 'lucide-react';
import { buildRemediationPlan } from '../../engine/complianceEngine';
import { evaluateScriptGuardrails } from '../../engine/guardrails';
import { useApp } from '../../store/AppContext';
import { ComplianceBadge } from '../common/Badges';
import {
  CourseIcon,
  DiscrepancyIcon,
  SoftwareIcon,
  StudentAvatar,
} from '../common/BrandIcons';

export const StudentDetailView: React.FC = () => {
  const {
    classrooms,
    computers,
    softwareCatalog,
    profiles,
    courses,
    students,
    schedule,
    complianceReports,
    selectedStudentId,
    selectedComputerId,
    openSection,
    openComputer,
    proposeAction,
    getSectionPermission,
  } = useApp();
  const canManageStudentAd =
    getSectionPermission('admin') === 'full' ||
    getSectionPermission('infrastructure') === 'full';

  const [newAdGroup, setNewAdGroup] = useState(courses[0]?.adSecurityGroup ?? 'Course_Python');

  const student = students.find((s) => s.id === selectedStudentId);
  if (!student) return null;

  const studentCourses = courses.filter((c) => student.courseIds.includes(c.id));
  const studentReports = complianceReports.filter(
    (r) => r.studentId === student.id && r.day === 'today'
  );
  const linkedPc =
    computers.find((c) => c.id === (selectedComputerId ?? student.lastLoginComputerId)) ?? null;

  const primaryProfile = profiles.find((p) => p.id === studentCourses[0]?.profileId);

  const handleUnlock = () => {
    const script = `# Разблокировка учетной записи в Active Directory\nUnlock-ADAccount -Identity "${student.samAccountName}"`;
    proposeAction({
      title: `Разблокировка учетки ${student.fullName} (${student.samAccountName})`,
      description: 'Снятие блокировки доменного пользователя в Active Directory.',
      taskType: 'unlock_student',
      targetSummary: student.samAccountName,
      targetComputerIds: [],
      targetStudentIds: [student.id],
      script,
      riskLevel: evaluateScriptGuardrails(script).riskLevel,
      initiator: 'manual',
      mutations: [{ kind: 'unlock_student', studentId: student.id }],
      guardrail: evaluateScriptGuardrails(script),
    });
  };

  const handleResetPassword = () => {
    const tempPwd = `EduPass#${Math.floor(1000 + Math.random() * 9000)}`;
    const script = `# Сброс пароля ученика (с требованием смены при следующем входе)\n$Pwd = ConvertTo-SecureString "${tempPwd}" -AsPlainText -Force\nSet-ADAccountPassword -Identity "${student.samAccountName}" -Reset -NewPassword $Pwd\nSet-ADUser -Identity "${student.samAccountName}" -ChangePasswordAtLogon $true`;
    proposeAction({
      title: `Сброс пароля для ${student.fullName}`,
      description: `Установка временного пароля (${tempPwd}) для учетной записи ${student.samAccountName}.`,
      taskType: 'reset_password',
      targetSummary: student.samAccountName,
      targetComputerIds: [],
      targetStudentIds: [student.id],
      script,
      riskLevel: evaluateScriptGuardrails(script).riskLevel,
      initiator: 'manual',
      mutations: [
        { kind: 'reset_student_password', studentId: student.id, newPassword: tempPwd },
      ],
      guardrail: evaluateScriptGuardrails(script),
    });
  };

  const handleAddAdGroup = (e: React.FormEvent) => {
    e.preventDefault();
    const script = `# Включение ученика в группу безопасности AD\nAdd-ADGroupMember -Identity "${newAdGroup}" -Members "${student.samAccountName}"`;
    proposeAction({
      title: `Добавление ${student.samAccountName} в ${newAdGroup}`,
      description: 'Назначение доменной группы безопасности курса в Active Directory.',
      taskType: 'add_ad_group',
      targetSummary: `${student.samAccountName} -> ${newAdGroup}`,
      targetComputerIds: [],
      targetStudentIds: [student.id],
      script,
      riskLevel: evaluateScriptGuardrails(script).riskLevel,
      initiator: 'manual',
      mutations: [{ kind: 'add_ad_group', studentId: student.id, groupName: newAdGroup }],
      guardrail: evaluateScriptGuardrails(script),
    });
  };

  const handleEnforceAppLocker = () => {
    if (!linkedPc) return;
    const unisolated = linkedPc.unisolatedShortcutsByUser[student.samAccountName] ?? [];
    const removeLines =
      unisolated.length > 0
        ? unisolated
            .map(
              (sc) =>
                `  Remove-Item "C:\\Users\\${student.samAccountName}\\Desktop\\*${sc.replace(
                  /["`$]/g,
                  ''
                )}*.lnk" -ErrorAction SilentlyContinue`
            )
            .join('\n')
        : `  Remove-Item "C:\\Users\\${student.samAccountName}\\Desktop\\*OtherCourse*.lnk" -ErrorAction SilentlyContinue`;
    const script = `# Применение политики видимости ярлыков и AppLocker для ${student.samAccountName}\nInvoke-Command -ComputerName "${linkedPc.hostname}" -ScriptBlock {\n  Set-AppLockerPolicy -XmlPolicy "\\\\FILESRV\\Policies$\\AppLocker_${studentCourses[0]?.adSecurityGroup ?? 'Course'}.xml" -Merge\n${removeLines}\n}`;
    proposeAction({
      title: `Политика видимости ПО (AppLocker) для ${student.samAccountName}`,
      description: `Скрытие ярлыков и блокировка программ чужих курсов на ${linkedPc.hostname}.`,
      taskType: 'enforce_applocker',
      targetSummary: `${linkedPc.hostname} / ${student.samAccountName}`,
      targetComputerIds: [linkedPc.id],
      targetStudentIds: [student.id],
      script,
      riskLevel: evaluateScriptGuardrails(script).riskLevel,
      initiator: 'manual',
      mutations: [
        { kind: 'enforce_applocker', computerId: linkedPc.id, userAccount: student.samAccountName },
      ],
      guardrail: evaluateScriptGuardrails(script),
    });
  };

  const handleFixStudentCompliance = () => {
    const issues = studentReports.filter((r) => r.status !== 'OK');
    if (issues.length === 0) return;
    const plan = buildRemediationPlan(issues, {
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

  const hasIssues = studentReports.some((r) => r.status !== 'OK');

  return (
    <div className="space-y-5">
      {/* Открытая шапка карточки ученика */}
      <div className="lab-page-header">
        <div className="flex items-start gap-3.5">
          <button
            type="button"
            onClick={() => (selectedComputerId ? openComputer(selectedComputerId) : openSection('users'))}
            aria-label="Назад"
            className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)]"
            title="Назад"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <StudentAvatar fullName={student.fullName} status={student.accountStatus} size="lg" />

          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-semibold tracking-[-0.02em] text-[var(--text-primary)] sm:text-2xl">
                {student.fullName}
              </h1>
              <span className="rounded-sm border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-xs text-[var(--text-secondary)]">
                EDU\{student.samAccountName}
              </span>
              <span className="inline-flex items-center gap-1 rounded-sm border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                <Fingerprint className="h-3 w-3 text-[var(--accent-primary)]" />
                {student.anonymizedCode}
              </span>
              {student.accountStatus === 'active' ? (
                <span className="inline-flex items-center gap-1 rounded-[4px] border border-emerald-600/25 bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-800 dark:border-emerald-500/35 dark:text-emerald-300">
                  <UserCheck className="h-3.5 w-3.5" /> Активна
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-[4px] border border-red-600/30 bg-red-500/10 px-2 py-0.5 text-xs font-semibold text-red-800 dark:border-red-500/35 dark:text-red-300">
                  <Lock className="h-3.5 w-3.5" />{' '}
                  {student.accountStatus === 'locked' ? 'Заблокирована в AD' : 'Отключена в AD'}
                </span>
              )}
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                {studentCourses.map((c) => (
                  <span key={c.id} className="inline-flex items-center gap-1 font-medium">
                    <CourseIcon courseId={c.id} size={13} />
                    {c.name}
                  </span>
                ))}
              </span>
              {linkedPc && (
                <button
                  type="button"
                  onClick={() => openComputer(linkedPc.id)}
                  className="inline-flex items-center gap-1 font-mono text-[var(--accent-primary)] hover:underline"
                >
                  <Laptop className="h-3.5 w-3.5" />
                  {linkedPc.hostname}
                </button>
              )}
            </div>
            {student.tempPassword && (
              <div className="mt-2 inline-flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/30 dark:text-emerald-300">
                <KeyRound className="h-3.5 w-3.5" />
                Временный пароль: <code className="font-mono font-bold">{student.tempPassword}</code>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(student.accountStatus === 'locked' || student.accountStatus === 'disabled') && (
            <button
              type="button"
              disabled={!canManageStudentAd}
              onClick={handleUnlock}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-45"
            >
              <Unlock className="h-3.5 w-3.5" />
              Разблокировать учетку
            </button>
          )}
          <button
            type="button"
            disabled={!canManageStudentAd}
            onClick={handleResetPassword}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-recessed)] disabled:opacity-45"
          >
            <KeyRound className="h-3.5 w-3.5" />
            Сбросить пароль
          </button>
          {linkedPc && (
            <button
              type="button"
              disabled={!canManageStudentAd}
              onClick={handleEnforceAppLocker}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-recessed)] disabled:opacity-45"
            >
              <EyeOff className="h-3.5 w-3.5" />
              Политика видимости ПО
            </button>
          )}
          {hasIssues && (
            <button
              type="button"
              disabled={!canManageStudentAd}
              onClick={handleFixStudentCompliance}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-45"
            >
              <PackagePlus className="h-3.5 w-3.5" />
              Доустановить и исправить всё
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Группы безопасности AD и доступы */}
        <div className="lab-panel space-y-4 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-[var(--accent-primary)]" />
            <h2 className="text-sm font-semibold">Группы безопасности Active Directory</h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {student.adGroups.map((grp) => (
              <span
                key={grp}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2.5 py-1 font-mono text-xs text-[var(--text-primary)]"
              >
                <Shield className="h-3 w-3 text-blue-500" />
                {grp}
                {grp.startsWith('Course_') && (
                  <button
                    type="button"
                    disabled={!canManageStudentAd}
                    onClick={() => {
                      const script = `Remove-ADGroupMember -Identity "${grp}" -Members "${student.samAccountName}" -Confirm:$false`;
                      proposeAction({
                        title: `Исключение ${student.samAccountName} из ${grp}`,
                        description: 'Удаление из группы безопасности курса в AD.',
                        taskType: 'remove_ad_group',
                        targetSummary: `${student.samAccountName} / ${grp}`,
                        targetComputerIds: [],
                        targetStudentIds: [student.id],
                        script,
                        riskLevel: evaluateScriptGuardrails(script).riskLevel,
                        initiator: 'manual',
                        mutations: [
                          { kind: 'remove_ad_group', studentId: student.id, groupName: grp },
                        ],
                        guardrail: evaluateScriptGuardrails(script),
                      });
                    }}
                    className="text-[var(--text-muted)] hover:text-red-500"
                    title="Исключить из группы"
                  >
                    ×
                  </button>
                )}
              </span>
            ))}
          </div>

          <form
            onSubmit={handleAddAdGroup}
            className="flex items-center gap-2 border-t border-[var(--border-subtle)] pt-3"
          >
            <select
              id="student-ad-group-select"
              name="student-ad-group-select"
              aria-label="Группа AD курса"
              value={newAdGroup}
              onChange={(e) => setNewAdGroup(e.target.value)}
              className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-xs"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.adSecurityGroup}>
                  {c.adSecurityGroup} ({c.name})
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={!canManageStudentAd}
              className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-45"
            >
              <Plus className="h-3.5 w-3.5" />
              Добавить в группу
            </button>
          </form>

          <div className="border-t border-[var(--border-subtle)] pt-3 text-xs">
            <div className="flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
              <FolderOpen className="h-3.5 w-3.5 text-amber-500" />
              Доступ к сетевым ресурсам:
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {student.shareAccess.length > 0 ? (
                student.shareAccess.map((s) => (
                  <span
                    key={s}
                    className="rounded bg-emerald-50 px-2 py-0.5 font-mono text-[11px] text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                  >
                    {s}
                  </span>
                ))
              ) : (
                <span className="text-[var(--text-muted)]">Специальные сетевые папки не назначены</span>
              )}
            </div>
          </div>

          {/* Визуальная матрица ПО курса и AppLocker */}
          {primaryProfile && (
            <div className="border-t border-[var(--border-subtle)] pt-3 text-xs space-y-2">
              <div className="font-medium text-[var(--text-secondary)]">
                Разрешённое ПО профиля «{primaryProfile.name}»:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {primaryProfile.softwareIds.map((swId) => {
                  const sw = softwareCatalog.find((s) => s.id === swId);
                  if (!sw) return null;
                  return (
                    <span
                      key={swId}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2 py-1 text-[11px]"
                    >
                      <SoftwareIcon catalogId={sw.id} name={sw.name} size={14} />
                      {sw.name}
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Соответствие требованиям курсов */}
        <div className="lab-panel space-y-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <ClipboardCheck className="h-4 w-4 text-[var(--accent-primary)]" />
            Статус соответствия требованиям курса
          </h2>
          {studentReports.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">
              На сегодня у ученика нет занятий в расписании.
            </p>
          ) : (
            <div className="space-y-3">
              {studentReports.map((rep) => {
                const pc = computers.find((c) => c.id === rep.computerId);
                const crs = courses.find((c) => c.id === rep.courseId);
                return (
                  <div
                    key={rep.id}
                    className="space-y-2.5 rounded-sm border border-[var(--border-subtle)] bg-[var(--bg-recessed)]/60 p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {crs && <CourseIcon courseId={crs.id} size={15} />}
                        <span className="font-semibold text-[var(--text-primary)]">
                          {crs?.name}
                        </span>
                        <span className="font-mono text-[var(--text-muted)]">
                          {pc?.hostname} · {rep.timeRange}
                        </span>
                      </div>
                      <ComplianceBadge status={rep.status} />
                    </div>

                    {rep.discrepancies.length === 0 ? (
                      <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-4 w-4" />
                        Все программы, права и политики AppLocker соответствуют курсу.
                      </div>
                    ) : (
                      <ul className="space-y-1.5">
                        {rep.discrepancies.map((d, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2"
                          >
                            <DiscrepancyIcon type={d.type} />
                            <div>
                              <div className="font-semibold text-[var(--text-primary)]">
                                {d.label}
                              </div>
                              <div className="text-[11px] text-[var(--text-secondary)]">
                                {d.details}
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
