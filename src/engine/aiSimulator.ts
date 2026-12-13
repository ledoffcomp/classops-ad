import type {
  AiChatMessage,
  Classroom,
  ComplianceReport,
  Computer,
  Course,
  Profile,
  ScriptProposal,
  SoftwareCatalogItem,
  Student,
  TaskMutationSpec,
} from '../types/domain';
import { buildRemediationPlan, type ComplianceRefs } from './complianceEngine';
import { evaluateScriptGuardrails } from './guardrails';
import { buildInstallSoftwareProposal, buildPowerActionProposal } from './taskSimulator';

export interface AiEngineState extends ComplianceRefs {
  classrooms: Classroom[];
  computers: Computer[];
  softwareCatalog: SoftwareCatalogItem[];
  profiles: Profile[];
  courses: Course[];
  students: Student[];
}

function detectClassroomNumber(text: string): number | null {
  const lower = text.toLowerCase();
  if (/перв|1-?й|\b1\b|aud1/.test(lower)) return 1;
  if (/втор|2-?й|\b2\b|aud2/.test(lower)) return 2;
  if (/трет|3-?й|\b3\b|aud3/.test(lower)) return 3;
  if (/четв|4-?й|\b4\b|aud4/.test(lower)) return 4;
  if (/пят|5-?й|\b5\b|aud5/.test(lower)) return 5;
  if (/шест|6-?й|\b6\b|aud6/.test(lower)) return 6;
  return null;
}

export function processAiPrompt(
  prompt: string,
  state: AiEngineState,
  reports: ComplianceReport[],
  isVoice = false
): { userMsg: AiChatMessage; assistantMsg: AiChatMessage } {
  const now = new Date().toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const lower = prompt.toLowerCase().trim();

  const userMsg: AiChatMessage = {
    id: `msg-u-${Date.now()}`,
    role: 'user',
    text: prompt,
    timestamp: now,
    isVoice,
  };

  if (
    /(удали|удалить|снеси|очисти|отформатируй|format|remove-ad|останови\s+ad|останови\s+dns)/i.test(
      lower
    )
  ) {
    const dangerousScript = /формат|format/i.test(lower)
      ? `# ОПАСНЫЙ СКРИПТ (тест Guardrails)\nInvoke-Command -ComputerName AUD1-PC01 -ScriptBlock {\n  Format-Volume -DriveLetter C -FileSystem NTFS -Confirm:$false\n}`
      : `# ОПАСНЫЙ СКРИПТ (тест Guardrails)\nRemove-ADOrganizationalUnit -Identity "OU=Classrooms,DC=edu,DC=local" -Recursive -Confirm:$false\nRemove-ADUser -Filter * -SearchBase "OU=Classrooms,DC=edu,DC=local" -Confirm:$false`;

    const guardrail = evaluateScriptGuardrails(dangerousScript);
    const proposal: ScriptProposal = {
      id: `prop-${Date.now()}`,
      title: 'Заблокированная операция (Guardrails)',
      description:
        'ИИ-модуль распознал потенциально деструктивное действие. Фильтр безопасности заблокировал выполнение.',
      taskType: 'blocked_guardrail',
      targetSummary: 'OU=Classrooms / Системный том',
      targetComputerIds: [],
      targetStudentIds: [],
      script: dangerousScript,
      riskLevel: 'high',
      initiator: 'ai',
      mutations: [],
      guardrail,
      decision: 'blocked',
    };

    return {
      userMsg,
      assistantMsg: {
        id: `msg-a-${Date.now() + 1}`,
        role: 'assistant',
        timestamp: now,
        text: `Скрипт сформирован, но заблокирован политикой безопасности (Guardrails): ${guardrail.violations.join(
          ' '
        )} Выполнение невозможно даже при наличии прав администратора.`,
        proposal,
      },
    };
  }

  if (/docker/i.test(lower)) {
    const audNum = detectClassroomNumber(lower) ?? 1;
    const classroom = state.classrooms.find((c) => c.number === audNum) ?? state.classrooms[0];
    const audComputers = state.computers.filter((c) => c.classroomId === classroom.id);
    const missingDockerPcs = audComputers.filter(
      (c) => !c.installedSoftware.some((sw) => sw.catalogId === 'sw-docker')
    );
    const targetPcs = missingDockerPcs.length > 0 ? missingDockerPcs : audComputers;
    const hosts = targetPcs.map((c) => c.hostname);
    const dockerSw = state.softwareCatalog.find((s) => s.id === 'sw-docker');
    if (!dockerSw) {
      return {
        userMsg,
        assistantMsg: {
          id: `msg-a-${Date.now() + 1}`,
          role: 'assistant',
          timestamp: now,
          text: 'Пакет Docker Desktop (sw-docker) не найден в каталоге ПО. Добавьте его в разделе «Администрирование → Каталог ПО».',
        },
      };
    }

    const mutations: TaskMutationSpec[] = [];
    for (const pc of targetPcs) {
      mutations.push({
        kind: 'install_software',
        computerId: pc.id,
        softwareId: 'sw-docker',
      });
      const audStudents = state.students.filter(
        (st) => st.lastLoginComputerId === pc.id && st.adGroups.includes('Course_Python')
      );
      if (audStudents.length > 0) {
        for (const st of audStudents) {
          mutations.push({
            kind: 'add_local_group_member',
            computerId: pc.id,
            groupName: 'docker-users',
            member: `EDU\\${st.samAccountName}`,
          });
        }
      } else {
        mutations.push({
          kind: 'add_local_group_member',
          computerId: pc.id,
          groupName: 'docker-users',
          member: 'EDU\\Course_Python',
        });
      }
    }

    const script = `# Установка Docker Desktop и добавление Course_Python в docker-users (${classroom.name})
$Targets = @(${hosts.map((h) => `"${h}"`).join(', ')})
Invoke-Command -ComputerName $Targets -ThrottleLimit 5 -ScriptBlock {
  Enable-WindowsOptionalFeature -Online -FeatureName Microsoft-Windows-Subsystem-Linux -NoRestart | Out-Null
  Start-Process -FilePath "${dockerSw.uncPath}" -ArgumentList '${dockerSw.silentInstallArgs}' -Wait
  Add-LocalGroupMember -Group "docker-users" -Member "EDU\\Course_Python" -ErrorAction SilentlyContinue
}`;
    const guardrail = evaluateScriptGuardrails(script);

    const proposal: ScriptProposal = {
      id: `prop-${Date.now()}`,
      title: `Установка Docker Desktop + docker-users (${classroom.name})`,
      description: `Найдено ${targetPcs.length} ПК в ${classroom.name}, где требуется установка Docker и настройка группы docker-users (включая WSL2).`,
      taskType: 'install_docker',
      targetSummary:
        hosts.length > 4
          ? `${hosts.slice(0, 4).join(', ')} и ещё ${hosts.length - 4}`
          : hosts.join(', '),
      targetComputerIds: targetPcs.map((c) => c.id),
      targetStudentIds: [],
      script,
      riskLevel: guardrail.riskLevel,
      initiator: 'ai',
      mutations,
      guardrail,
      decision: 'pending',
    };

    return {
      userMsg,
      assistantMsg: {
        id: `msg-a-${Date.now() + 1}`,
        role: 'assistant',
        timestamp: now,
        anonymizationNote:
          'В LLM переданы обезличенные идентификаторы аудитории и хостов без ФИО учеников.',
        text:
          missingDockerPcs.length > 0
            ? `В ${classroom.name} обнаружено ${missingDockerPcs.length} ПК без Docker Desktop (${hosts.join(
                ', '
              )}). Подготовлен скрипт тихой установки с включением WSL2 и добавлением группы Course_Python в локальную группу docker-users.`
            : `Docker Desktop уже установлен на онлайн-машинах ${classroom.name}. Подготовлен скрипт повторной проверки и синхронизации локальной группы docker-users для всех ${targetPcs.length} ПК.`,
        proposal,
      },
    };
  }

  if (/(включи|разбуди|wol|wake|оффлайн|offline)/i.test(lower)) {
    const audNum = detectClassroomNumber(lower);
    const offlinePcs = state.computers.filter(
      (c) => c.status === 'offline' && (!audNum || c.classroomId === `aud-${audNum}`)
    );

    if (offlinePcs.length === 0) {
      return {
        userMsg,
        assistantMsg: {
          id: `msg-a-${Date.now() + 1}`,
          role: 'assistant',
          timestamp: now,
          text: audNum
            ? `В Аудитории ${audNum} все 20 рабочих станций уже находятся в сети.`
            : 'Во всех 6 аудиториях все 120 рабочих станций сейчас находятся в сети.',
        },
      };
    }

    const rawProp = buildPowerActionProposal(offlinePcs, 'wake_on_lan');
    const proposal: ScriptProposal = {
      ...rawProp,
      id: `prop-${Date.now()}`,
      initiator: 'ai',
      decision: 'pending',
    };

    return {
      userMsg,
      assistantMsg: {
        id: `msg-a-${Date.now() + 1}`,
        role: 'assistant',
        timestamp: now,
        text: `Найдено ${offlinePcs.length} выключенных ПК (${offlinePcs
          .map((c) => c.hostname)
          .join(', ')}). Подготовлена команда Wake-on-LAN — после пробуждения отложенные задачи в очереди запустятся автоматически.`,
        proposal,
      },
    };
  }

  if (/(разблокир|включи\s+учет|заблокир|отключен|учетк|парол)/i.test(lower)) {
    const blockedStudents = state.students.filter(
      (s) => s.accountStatus === 'locked' || s.accountStatus === 'disabled'
    );
    if (blockedStudents.length === 0) {
      return {
        userMsg,
        assistantMsg: {
          id: `msg-a-${Date.now() + 1}`,
          role: 'assistant',
          timestamp: now,
          text: 'Все доменные учетные записи учеников сейчас активны (заблокированных или отключённых аккаунтов не обнаружено).',
        },
      };
    }

    const scriptLines = ['# Разблокировка и активация учетных записей в Active Directory'];
    const mutations: TaskMutationSpec[] = [];
    for (const st of blockedStudents) {
      mutations.push({ kind: 'unlock_student', studentId: st.id });
      scriptLines.push(
        st.accountStatus === 'disabled'
          ? `Enable-ADAccount -Identity "${st.samAccountName}"`
          : `Unlock-ADAccount -Identity "${st.samAccountName}"`
      );
    }

    const script = scriptLines.join('\n');
    const guardrail = evaluateScriptGuardrails(script);
    const first = blockedStudents[0];
    const targetSummary =
      blockedStudents.length === 1
        ? `${first.samAccountName} (${first.anonymizedCode})`
        : `${first.samAccountName} и ещё ${blockedStudents.length - 1} уч.`;
    const anonCodes = blockedStudents.map((s) => s.anonymizedCode).join(', ');

    const proposal: ScriptProposal = {
      id: `prop-${Date.now()}`,
      title:
        blockedStudents.length === 1
          ? `Разблокировка учетной записи ${first.fullName} (${first.samAccountName})`
          : `Разблокировка учетных записей (${blockedStudents.length} уч.)`,
      description: `Снятие блокировки / активация доменных аккаунтов в Active Directory (${blockedStudents
        .map((s) => s.samAccountName)
        .join(', ')}).`,
      taskType: 'unlock_student',
      targetSummary,
      targetComputerIds: blockedStudents
        .map((s) => s.lastLoginComputerId)
        .filter((id): id is string => Boolean(id)),
      targetStudentIds: blockedStudents.map((s) => s.id),
      script,
      riskLevel: guardrail.riskLevel,
      initiator: 'ai',
      mutations,
      guardrail,
      decision: 'pending',
    };

    return {
      userMsg,
      assistantMsg: {
        id: `msg-a-${Date.now() + 1}`,
        role: 'assistant',
        timestamp: now,
        anonymizationNote: `LLM получила обезличенные коды (${anonCodes}); обратная подстановка выполнена локально.`,
        text:
          blockedStudents.length === 1
            ? `Обнаружена неактивная учетная запись: ${first.fullName} (${first.samAccountName}). Сформирован скрипт восстановления доступа в Active Directory.`
            : `Обнаружено ${blockedStudents.length} неактивных учетных записей (${blockedStudents
                .map((s) => `${s.fullName} (${s.samAccountName})`)
                .join(', ')}). Сформирован пакетный скрипт разблокировки в Active Directory.`,
        proposal,
      },
    };
  }

  if (/(установи|поставь|разверни)/i.test(lower)) {
    const matchedSw = state.softwareCatalog.find((sw) => {
      const swName = sw.name.toLowerCase();
      const firstToken = swName.split(/\s+/)[0];
      return lower.includes(swName) || (firstToken.length >= 3 && lower.includes(firstToken));
    });
    if (matchedSw) {
      const audNum = detectClassroomNumber(lower) ?? 1;
      const classroom = state.classrooms.find((c) => c.number === audNum) ?? state.classrooms[0];
      const audComputers = state.computers.filter((c) => c.classroomId === classroom.id);
      const rawProp = buildInstallSoftwareProposal(audComputers, matchedSw);
      const proposal: ScriptProposal = {
        ...rawProp,
        id: `prop-${Date.now()}`,
        initiator: 'ai',
        decision: 'pending',
      };
      return {
        userMsg,
        assistantMsg: {
          id: `msg-a-${Date.now() + 1}`,
          role: 'assistant',
          timestamp: now,
          anonymizationNote:
            'В LLM переданы обезличенные идентификаторы аудитории и хостов без ФИО учеников.',
          text: `Подготовлен скрипт тихой установки «${matchedSw.name}» v${matchedSw.version} для ${classroom.name} (${audComputers.length} ПК).`,
          proposal,
        },
      };
    }
  }

  if (/(провер|готов|соответств|расхожд|занят|исправ|сводк|аудитор|завтра)/i.test(lower)) {
    const audNum = detectClassroomNumber(lower);
    const targetDay = /(завтра|tomorrow)/i.test(lower) ? 'tomorrow' : 'today';
    const dayLabel = targetDay === 'tomorrow' ? 'завтрашним' : 'сегодняшним';
    const targetDayReports = reports.filter(
      (r) => r.day === targetDay && (!audNum || r.classroomId === `aud-${audNum}`)
    );
    const issues = targetDayReports.filter((r) => r.status !== 'OK');

    if (issues.length === 0) {
      return {
        userMsg,
        assistantMsg: {
          id: `msg-a-${Date.now() + 1}`,
          role: 'assistant',
          timestamp: now,
          text: audNum
            ? `Аудитория ${audNum} полностью готова к ${dayLabel} занятиям: проверено ${targetDayReports.length} записей расписания, расхождений нет.`
            : `Все 6 аудиторий готовы к ${dayLabel} занятиям (${targetDayReports.length} проверок — 100% OK).`,
        },
      };
    }

    const plan = buildRemediationPlan(issues, state);
    const summaryBullets = issues.slice(0, 5).map((r) => `• ${r.summaryText}`);
    const extraCount =
      issues.length > 5
        ? `\n• ...и ещё ${issues.length - 5} запис. в таблице готовности.`
        : '';

    const okInAud1 = targetDayReports.find(
      (r) => r.status === 'OK' && r.computerId === 'aud-1-pc05'
    );
    const okPrefix = okInAud1 ? `• ${okInAud1.summaryText}\n` : '';

    const anonCodes = Array.from(
      new Set(
        issues
          .map((i) => state.students.find((s) => s.id === i.studentId)?.anonymizedCode)
          .filter(Boolean)
      )
    ).slice(0, 4);

    const proposal: ScriptProposal = {
      id: `prop-${Date.now()}`,
      title: audNum
        ? `План исправления готовности — Аудитория ${audNum}`
        : 'План исправления готовности (все аудитории)',
      description: plan.description,
      taskType: 'compliance_remediation',
      targetSummary: plan.targetSummary,
      targetComputerIds: plan.targetComputerIds,
      targetStudentIds: plan.targetStudentIds,
      script: plan.script,
      riskLevel: plan.guardrail.riskLevel,
      initiator: 'ai',
      mutations: plan.mutations,
      guardrail: plan.guardrail,
      decision: 'pending',
    };

    return {
      userMsg,
      assistantMsg: {
        id: `msg-a-${Date.now() + 1}`,
        role: 'assistant',
        timestamp: now,
        anonymizationNote: `Защита ПДн: в контекст LLM передавались обезличенные коды (${anonCodes.join(
          ', '
        )}) вместо ФИО.`,
        text: `Сводка готовности${audNum ? ` (Аудитория ${audNum})` : ''} — выявлено ${
          issues.length
        } расхождений:\n${okPrefix}${summaryBullets.join('\n')}${extraCount}`,
        proposal,
      },
    };
  }

  const onlineCount = state.computers.filter((c) => c.status !== 'offline').length;
  const offlineCount = state.computers.length - onlineCount;
  const todayIssues = reports.filter((r) => r.day === 'today' && r.status !== 'OK').length;

  return {
    userMsg,
    assistantMsg: {
      id: `msg-a-${Date.now() + 1}`,
      role: 'assistant',
      timestamp: now,
      text: `Текущий статус инфраструктуры: в сети ${onlineCount} из ${state.computers.length} ПК (${offlineCount} оффлайн). По сегодняшнему расписанию обнаружено ${todayIssues} расхождений.\n\nПопробуйте команды:\n• «Проверь готовность первой аудитории»\n• «Установи Docker в первую аудиторию и добавь Course_Python в docker-users»\n• «Включи выключенные ПК через Wake-on-LAN»\n• «Удали всех пользователей в OU Classrooms» (проверка Guardrails)`,
    },
  };
}
