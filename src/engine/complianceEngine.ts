import type {
  Classroom,
  ComplianceDiscrepancy,
  ComplianceReport,
  ComplianceStatus,
  Computer,
  Course,
  Profile,
  ScheduleItem,
  SoftwareCatalogItem,
  Student,
  TaskMutationSpec,
} from '../types/domain';
import { evaluateScriptGuardrails } from './guardrails';

export interface ComplianceRefs {
  classrooms: Classroom[];
  computers: Computer[];
  softwareCatalog: SoftwareCatalogItem[];
  profiles: Profile[];
  courses: Course[];
  students: Student[];
  schedule: ScheduleItem[];
}

export function computeComplianceReports(refs: ComplianceRefs): ComplianceReport[] {
  const checkedAt = new Date().toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return refs.schedule.map((sch) => {
    const computer = refs.computers.find((c) => c.id === sch.computerId);
    const student = refs.students.find((s) => s.id === sch.studentId);
    const course = refs.courses.find((c) => c.id === sch.courseId);
    const profile = refs.profiles.find((p) => p.id === course?.profileId);

    const missingSoftware: string[] = [];
    const missingPermissions: string[] = [];
    const extraAccess: string[] = [];
    const discrepancies: ComplianceDiscrepancy[] = [];

    if (!computer || !student || !course || !profile) {
      return {
        id: `rep-${sch.id}`,
        checkedAt,
        scheduleId: sch.id,
        day: sch.day,
        timeRange: `${sch.startTime}–${sch.endTime}`,
        classroomId: sch.classroomId,
        courseId: sch.courseId,
        studentId: sch.studentId,
        computerId: sch.computerId,
        status: 'Offline',
        missingSoftware: [],
        missingPermissions: [],
        extraAccess: [],
        discrepancies: [],
        summaryText: 'Не найдены связанные объекты расписания.',
      };
    }

    if (computer.status === 'offline') {
      discrepancies.push({
        type: 'computer_offline',
        label: 'ПК не в сети',
        details: `${computer.hostname} (${computer.ipAddress}) оффлайн — требуется включение (Wake-on-LAN).`,
      });
      return {
        id: `rep-${sch.id}`,
        checkedAt,
        scheduleId: sch.id,
        day: sch.day,
        timeRange: `${sch.startTime}–${sch.endTime}`,
        classroomId: sch.classroomId,
        courseId: sch.courseId,
        studentId: sch.studentId,
        computerId: sch.computerId,
        status: 'Offline',
        missingSoftware: [],
        missingPermissions: [],
        extraAccess: [],
        discrepancies,
        summaryText: `ПК ${computer.hostname} выключен, проверка невозможна до выхода в сеть.`,
      };
    }

    for (const swId of profile.softwareIds) {
      const sw = refs.softwareCatalog.find((s) => s.id === swId);
      if (!sw) continue;

      if (sw.installScope === 'machine') {
        const hasMachineSw = computer.installedSoftware.some(
          (entry) => entry.catalogId === sw.id && entry.installScope === 'machine'
        );
        if (!hasMachineSw) {
          missingSoftware.push(sw.name);
          discrepancies.push({
            type: 'missing_software',
            label: `Нет ${sw.name}`,
            details: `Системное ПО «${sw.name}» не установлено на ${computer.hostname}.`,
            softwareId: sw.id,
          });
        }
      } else {
        const hasUserSw = computer.installedSoftware.some(
          (entry) =>
            entry.catalogId === sw.id &&
            entry.installScope === 'user' &&
            entry.userAccount === student.samAccountName
        );
        if (!hasUserSw) {
          missingSoftware.push(`${sw.name} (профиль)`);
          discrepancies.push({
            type: 'missing_software',
            label: `Нет ${sw.name} (user)`,
            details: `Пользовательское ПО «${sw.name}» отсутствует в профиле ${student.samAccountName}.`,
            softwareId: sw.id,
          });
        }
      }
    }

    if (student.accountStatus === 'locked' || student.accountStatus === 'disabled') {
      const statusLabel =
        student.accountStatus === 'locked' ? 'Учетка AD заблокирована' : 'Учетка AD отключена';
      missingPermissions.push(statusLabel);
      discrepancies.push({
        type: 'account_locked',
        label: statusLabel,
        details: `Учетная запись ${student.samAccountName} ${
          student.accountStatus === 'locked' ? 'заблокирована' : 'отключена'
        } в Active Directory.`,
      });
    }

    if (!student.adGroups.includes(course.adSecurityGroup)) {
      missingPermissions.push(`Группа AD ${course.adSecurityGroup}`);
      discrepancies.push({
        type: 'missing_group',
        label: `Нет в AD-группе ${course.adSecurityGroup}`,
        details: `Ученик ${student.samAccountName} не включен в группу безопасности ${course.adSecurityGroup}.`,
        groupName: course.adSecurityGroup,
        isLocalGroup: false,
      });
    }

    for (const reqLocalGroup of profile.requiredLocalGroups) {
      const members = computer.localGroups[reqLocalGroup] ?? [];
      const hasMember = members.some(
        (m) =>
          m.toLowerCase() === `edu\\${student.samAccountName}`.toLowerCase() ||
          m.toLowerCase() === student.samAccountName.toLowerCase() ||
          m.toLowerCase() === `edu\\${course.adSecurityGroup}`.toLowerCase()
      );
      if (!hasMember) {
        missingPermissions.push(`Локальная группа ${reqLocalGroup}`);
        discrepancies.push({
          type: 'missing_group',
          label: `Нет в локальной группе ${reqLocalGroup}`,
          details: `Учетная запись ${student.samAccountName} не добавлена в локальную группу ${reqLocalGroup} на ${computer.hostname}.`,
          groupName: reqLocalGroup,
          isLocalGroup: true,
        });
      }
    }

    if (profile.networkShareAccess && !student.shareAccess.includes(profile.networkShareAccess)) {
      missingPermissions.push(`Доступ к ${profile.networkShareAccess}`);
      discrepancies.push({
        type: 'missing_share',
        label: 'Нет доступа к папке курса',
        details: `Отсутствуют права чтения для ${student.samAccountName} на ресурс ${profile.networkShareAccess}.`,
        sharePath: profile.networkShareAccess,
      });
    }

    const unisolated = computer.unisolatedShortcutsByUser[student.samAccountName] ?? [];
    for (const shortcut of unisolated) {
      extraAccess.push(shortcut);
      discrepancies.push({
        type: 'extra_shortcut',
        label: `Лишний ярлык: ${shortcut}`,
        details: `На рабочем столе ${student.samAccountName} на ${computer.hostname} виден ярлык «${shortcut}» от другого курса.`,
        shortcutName: shortcut,
      });
    }

    let status: ComplianceStatus = 'OK';
    if (
      missingSoftware.length > 0 ||
      student.accountStatus === 'locked' ||
      student.accountStatus === 'disabled'
    ) {
      status = 'Missing';
    } else if (missingPermissions.length > 0 || extraAccess.length > 0) {
      status = 'Warning';
    }

    let summaryText = `У ${student.fullName} на ${computer.hostname} всё соответствует курсу «${course.name}».`;
    if (status !== 'OK') {
      const parts: string[] = [];
      if (missingSoftware.length > 0) parts.push(`нет ${missingSoftware.join(', ')}`);
      if (missingPermissions.length > 0) parts.push(`не хватает прав: ${missingPermissions.join(', ')}`);
      if (extraAccess.length > 0) parts.push(`отображается лишний ярлык ${extraAccess.join(', ')}`);
      summaryText = `У ${student.fullName} на ${computer.hostname} (${course.name}): ${parts.join('; ')}.`;
    }

    return {
      id: `rep-${sch.id}`,
      checkedAt,
      scheduleId: sch.id,
      day: sch.day,
      timeRange: `${sch.startTime}–${sch.endTime}`,
      classroomId: sch.classroomId,
      courseId: sch.courseId,
      studentId: sch.studentId,
      computerId: sch.computerId,
      status,
      missingSoftware,
      missingPermissions,
      extraAccess,
      discrepancies,
      summaryText,
    };
  });
}

export function buildRemediationPlan(
  selectedReports: ComplianceReport[],
  refs: ComplianceRefs
): {
  title: string;
  description: string;
  script: string;
  mutations: TaskMutationSpec[];
  targetComputerIds: string[];
  targetStudentIds: string[];
  targetSummary: string;
  riskLevel: ReturnType<typeof evaluateScriptGuardrails>['riskLevel'];
  guardrail: ReturnType<typeof evaluateScriptGuardrails>;
} {
  const actionable = selectedReports.filter((r) => r.status !== 'OK');
  const lines: string[] = [
    '# План автоматического исправления соответствия курсам (Compliance Remediation)',
    `# Записей к исправлению: ${actionable.length}`,
    '',
  ];

  const mutations: TaskMutationSpec[] = [];
  const computerIds = new Set<string>();
  const studentIds = new Set<string>();
  const dedupKey = new Set<string>();

  for (const rep of actionable) {
    const computer = refs.computers.find((c) => c.id === rep.computerId);
    const student = refs.students.find((s) => s.id === rep.studentId);
    const course = refs.courses.find((c) => c.id === rep.courseId);
    if (!computer || !student || !course) continue;

    computerIds.add(computer.id);
    studentIds.add(student.id);
    lines.push(`# --- ${computer.hostname} / ${student.fullName} (${student.samAccountName}) / Курс: ${course.name} ---`);

    if (rep.status === 'Offline') {
      const k = `wol-${computer.id}`;
      if (!dedupKey.has(k)) {
        dedupKey.add(k);
        mutations.push({ kind: 'wake_on_lan', computerId: computer.id });
        lines.push(
          `Send-WakeOnLan -MacAddress "${computer.macAddress}" -HostName "${computer.hostname}"`
        );
      }
      lines.push('');
      continue;
    }

    for (const d of rep.discrepancies) {
      if (d.type === 'missing_software' && d.softwareId) {
        const sw = refs.softwareCatalog.find((s) => s.id === d.softwareId);
        if (!sw) continue;
        const userArg = sw.installScope === 'user' ? student.samAccountName : undefined;
        const k = `sw-${computer.id}-${sw.id}-${userArg ?? 'machine'}`;
        if (!dedupKey.has(k)) {
          dedupKey.add(k);
          mutations.push({
            kind: 'install_software',
            computerId: computer.id,
            softwareId: sw.id,
            userAccount: userArg,
          });
          lines.push(
            `Invoke-Command -ComputerName ${computer.hostname} -ScriptBlock {`,
            `  # Тихая установка ${sw.name} (${sw.installScope === 'user' ? `профиль ${student.samAccountName}` : 'общесистемно'})`,
            `  Start-Process -FilePath "${sw.uncPath}" -ArgumentList '${sw.silentInstallArgs}' -Wait`,
            `}`
          );
        }
      } else if (d.type === 'account_locked') {
        const k = `unlock-${student.id}`;
        if (!dedupKey.has(k)) {
          dedupKey.add(k);
          mutations.push({ kind: 'unlock_student', studentId: student.id });
          lines.push(`Unlock-ADAccount -Identity "${student.samAccountName}"`);
        }
      } else if (d.type === 'missing_group' && d.groupName) {
        if (d.isLocalGroup) {
          const k = `lgrp-${computer.id}-${d.groupName}-${student.samAccountName}`;
          if (!dedupKey.has(k)) {
            dedupKey.add(k);
            mutations.push({
              kind: 'add_local_group_member',
              computerId: computer.id,
              groupName: d.groupName,
              member: `EDU\\${student.samAccountName}`,
            });
            lines.push(
              `Invoke-Command -ComputerName ${computer.hostname} -ScriptBlock { Add-LocalGroupMember -Group "${d.groupName}" -Member "EDU\\${student.samAccountName}" }`
            );
          }
        } else {
          const k = `adgrp-${student.id}-${d.groupName}`;
          if (!dedupKey.has(k)) {
            dedupKey.add(k);
            mutations.push({
              kind: 'add_ad_group',
              studentId: student.id,
              groupName: d.groupName,
            });
            lines.push(
              `Add-ADGroupMember -Identity "${d.groupName}" -Members "${student.samAccountName}"`
            );
          }
        }
      } else if (d.type === 'missing_share' && d.sharePath) {
        const k = `share-${student.id}-${d.sharePath}`;
        if (!dedupKey.has(k)) {
          dedupKey.add(k);
          mutations.push({
            kind: 'grant_share_access',
            studentId: student.id,
            sharePath: d.sharePath,
          });
          lines.push(
            `icacls "${d.sharePath}" /grant "EDU\\${student.samAccountName}:(OI)(CI)R"`
          );
        }
      } else if (d.type === 'extra_shortcut') {
        const k = `applocker-${computer.id}-${student.samAccountName}`;
        if (!dedupKey.has(k)) {
          dedupKey.add(k);
          mutations.push({
            kind: 'enforce_applocker',
            computerId: computer.id,
            userAccount: student.samAccountName,
          });
          const shortcuts = rep.discrepancies
            .filter((item) => item.type === 'extra_shortcut' && item.shortcutName)
            .map((item) => item.shortcutName as string);
          const removeLines =
            shortcuts.length > 0
              ? shortcuts.map((sc) => {
                  const safeName = sc.replace(/["`$]/g, '');
                  return `  Remove-Item "C:\\Users\\${student.samAccountName}\\Desktop\\*${safeName}*.lnk" -ErrorAction SilentlyContinue`;
                })
              : [
                  `  Remove-Item "C:\\Users\\${student.samAccountName}\\Desktop\\*OtherCourse*.lnk" -ErrorAction SilentlyContinue`,
                ];
          lines.push(
            `Invoke-Command -ComputerName ${computer.hostname} -ScriptBlock {`,
            `  # Скрытие ярлыков чужих курсов и применение AppLocker для ${student.samAccountName}`,
            `  Set-AppLockerPolicy -XmlPolicy "\\\\FILESRV\\Policies$\\AppLocker_${course.adSecurityGroup}.xml" -Merge`,
            ...removeLines,
            `}`
          );
        }
      }
    }
    lines.push('');
  }

  const script = lines.join('\n');
  const guardrail = evaluateScriptGuardrails(script);
  const compHostnames = Array.from(computerIds)
    .map((cid) => refs.computers.find((c) => c.id === cid)?.hostname ?? cid)
    .slice(0, 4);

  return {
    title: `Исправление соответствия (${actionable.length} запис.)`,
    description: `Устранение расхождений ПО, прав доступа и политик видимости AppLocker по расписанию.`,
    script,
    mutations,
    targetComputerIds: Array.from(computerIds),
    targetStudentIds: Array.from(studentIds),
    targetSummary:
      computerIds.size > 4
        ? `${compHostnames.join(', ')} и ещё ${computerIds.size - 4} ПК`
        : compHostnames.join(', ') || 'Учетные записи AD',
    riskLevel: guardrail.riskLevel,
    guardrail,
  };
}
