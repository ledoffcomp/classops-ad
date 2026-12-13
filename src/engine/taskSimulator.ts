import type {
  Computer,
  Profile,
  SoftwareCatalogItem,
  Student,
  TaskMutationSpec,
} from '../types/domain';
import { evaluateScriptGuardrails } from './guardrails';

export function buildInstallSoftwareProposal(
  computers: Computer[],
  software: SoftwareCatalogItem,
  userAccount?: string
) {
  const hosts = computers.map((c) => c.hostname);
  const hostListPs = hosts.map((h) => `"${h}"`).join(', ');
  const scopeDesc =
    software.installScope === 'user' && userAccount
      ? `в профиль пользователя ${userAccount}`
      : 'общесистемно (Program Files)';

  const wslLine = software.requiresWsl2
    ? `  Enable-WindowsOptionalFeature -Online -FeatureName Microsoft-Windows-Subsystem-Linux -NoRestart | Out-Null\n`
    : '';

  const script = `# Тихая установка ${software.name} v${software.version} (${scopeDesc})
$Targets = @(${hostListPs})
Invoke-Command -ComputerName $Targets -ThrottleLimit 5 -ScriptBlock {
${wslLine}  Start-Process -FilePath "${software.uncPath}" -ArgumentList '${software.silentInstallArgs}' -Wait -PassThru
}`;

  const mutations: TaskMutationSpec[] = computers.map((c) => ({
    kind: 'install_software',
    computerId: c.id,
    softwareId: software.id,
    userAccount: software.installScope === 'user' ? userAccount : undefined,
  }));

  return {
    title: `Установка ${software.name} (${computers.length} ПК)`,
    description: `Удаленная тихая установка из сетевого репозитория ${software.uncPath} (${scopeDesc}).`,
    taskType: 'install_software',
    targetSummary:
      hosts.length > 3 ? `${hosts.slice(0, 3).join(', ')} и ещё ${hosts.length - 3}` : hosts.join(', '),
    targetComputerIds: computers.map((c) => c.id),
    targetStudentIds: [],
    script,
    riskLevel: evaluateScriptGuardrails(script).riskLevel,
    mutations,
    guardrail: evaluateScriptGuardrails(script),
  };
}

export function buildUninstallSoftwareProposal(
  computer: Computer,
  softwareName: string,
  catalogId: string,
  uninstallString: string,
  userAccount?: string
) {
  const script = `# Удаление ${softwareName} с ${computer.hostname}
Invoke-Command -ComputerName "${computer.hostname}" -ScriptBlock {
  Start-Process -FilePath "cmd.exe" -ArgumentList '/c ${uninstallString}' -Wait
}`;

  const mutations: TaskMutationSpec[] = [
    {
      kind: 'uninstall_software',
      computerId: computer.id,
      softwareId: catalogId,
      userAccount,
    },
  ];

  return {
    title: `Удаление ${softwareName} (${computer.hostname})`,
    description: `Удаление программы с рабочей станции ${computer.hostname}${userAccount ? ` (профиль ${userAccount})` : ''}.`,
    taskType: 'uninstall_software',
    targetSummary: computer.hostname,
    targetComputerIds: [computer.id],
    targetStudentIds: [],
    script,
    riskLevel: evaluateScriptGuardrails(script).riskLevel,
    mutations,
    guardrail: evaluateScriptGuardrails(script),
  };
}

export function buildApplyProfileProposal(
  computers: Computer[],
  profile: Profile,
  softwareCatalog: SoftwareCatalogItem[],
  adGroupName?: string
) {
  const hosts = computers.map((c) => c.hostname);
  const swItems = profile.softwareIds
    .map((id) => softwareCatalog.find((s) => s.id === id))
    .filter((s): s is SoftwareCatalogItem => Boolean(s));

  const needsWsl2 = swItems.some((sw) => sw.requiresWsl2);
  const wslLine = needsWsl2
    ? `  Enable-WindowsOptionalFeature -Online -FeatureName Microsoft-Windows-Subsystem-Linux -NoRestart | Out-Null\n`
    : '';

  const resolvedGroup =
    adGroupName ?? (profile.id === 'prof-python' ? 'Course_Python' : 'Domain Users');

  const installLines = swItems
    .map(
      (sw) =>
        `  Start-Process -FilePath "${sw.uncPath}" -ArgumentList '${sw.silentInstallArgs}' -Wait # ${sw.name}`
    )
    .join('\n');

  const groupLines = profile.requiredLocalGroups
    .map((g) => `  Add-LocalGroupMember -Group "${g}" -Member "EDU\\${resolvedGroup}" -ErrorAction SilentlyContinue`)
    .join('\n');

  const script = `# Развертывание профиля ПО «${profile.name}» на ${computers.length} ПК
$Targets = @(${hosts.map((h) => `"${h}"`).join(', ')})
Invoke-Command -ComputerName $Targets -ThrottleLimit 5 -ScriptBlock {
${wslLine}${installLines}${groupLines ? `\n${groupLines}` : ''}
}`;

  const mutations: TaskMutationSpec[] = computers.map((c) => ({
    kind: 'apply_profile',
    computerId: c.id,
    profileId: profile.id,
  }));

  return {
    title: `Применение профиля «${profile.name}» (${computers.length} ПК)`,
    description: `Установка пакета из ${swItems.length} программ и настройка локальных групп в 5 потоков WinRM.`,
    taskType: 'apply_profile',
    targetSummary:
      hosts.length > 3 ? `${hosts.slice(0, 3).join(', ')} и ещё ${hosts.length - 3}` : hosts.join(', '),
    targetComputerIds: computers.map((c) => c.id),
    targetStudentIds: [],
    script,
    riskLevel: evaluateScriptGuardrails(script).riskLevel,
    mutations,
    guardrail: evaluateScriptGuardrails(script),
  };
}

export function buildPowerActionProposal(
  computers: Computer[],
  action: 'wake_on_lan' | 'restart' | 'shutdown'
) {
  const hosts = computers.map((c) => c.hostname);
  const script =
    action === 'wake_on_lan'
      ? `# Пробуждение оффлайн-станций по Wake-on-LAN\n$Targets = @(${computers
          .map((c) => `"${c.macAddress}"`)
          .join(', ')})\n$Targets | ForEach-Object { Send-WakeOnLan -MacAddress $_ }`
      : action === 'restart'
      ? `# Плановая перезагрузка рабочих станций через WinRM\nRestart-Computer -ComputerName @(${hosts
          .map((h) => `"${h}"`)
          .join(', ')}) -Force`
      : `# Удаленное выключение рабочих станций через WinRM\nStop-Computer -ComputerName @(${hosts
          .map((h) => `"${h}"`)
          .join(', ')}) -Force`;

  const mutations: TaskMutationSpec[] = computers.map((c) => ({
    kind:
      action === 'wake_on_lan'
        ? 'wake_on_lan'
        : action === 'restart'
        ? 'restart_computer'
        : 'shutdown_computer',
    computerId: c.id,
  }));

  return {
    title:
      action === 'wake_on_lan'
        ? `Включение по Wake-on-LAN (${computers.length} ПК)`
        : action === 'restart'
        ? `Перезагрузка станций (${computers.length} ПК)`
        : `Выключение станций (${computers.length} ПК)`,
    description:
      action === 'wake_on_lan'
        ? 'Отправка Magic Packet на сетевые адаптеры выключенных машин и запуск отложенных задач.'
        : action === 'restart'
        ? 'Удаленная перезагрузка выбранных рабочих станций.'
        : 'Удаленное завершение работы выбранных рабочих станций по завершении занятий.',
    taskType: action,
    targetSummary:
      hosts.length > 3 ? `${hosts.slice(0, 3).join(', ')} и ещё ${hosts.length - 3}` : hosts.join(', '),
    targetComputerIds: computers.map((c) => c.id),
    targetStudentIds: [],
    script,
    riskLevel: evaluateScriptGuardrails(script).riskLevel,
    mutations,
    guardrail: evaluateScriptGuardrails(script),
  };
}

export function applyMutationToState(
  mutation: TaskMutationSpec,
  state: {
    computers: Computer[];
    students: Student[];
    softwareCatalog: SoftwareCatalogItem[];
    profiles: Profile[];
  }
): { computers: Computer[]; students: Student[] } {
  let nextComputers = state.computers;
  let nextStudents = state.students;

  switch (mutation.kind) {
    case 'wake_on_lan': {
      nextComputers = nextComputers.map((pc) =>
        pc.id === mutation.computerId
          ? {
              ...pc,
              status: 'online',
              lastSeen: new Date().toISOString(),
              specs: { ...pc.specs, cpuLoad: 14, ramUsedGb: 4.9 },
            }
          : pc
      );
      break;
    }
    case 'restart_computer': {
      nextComputers = nextComputers.map((pc) =>
        pc.id === mutation.computerId
          ? {
              ...pc,
              status: 'online',
              lastSeen: new Date().toISOString(),
              specs: { ...pc.specs, cpuLoad: 11, ramUsedGb: 4.2 },
            }
          : pc
      );
      break;
    }
    case 'shutdown_computer': {
      nextComputers = nextComputers.map((pc) =>
        pc.id === mutation.computerId
          ? {
              ...pc,
              status: 'offline',
              currentUser: null,
              lastSeen: new Date().toISOString(),
              specs: { ...pc.specs, cpuLoad: 0, ramUsedGb: 0 },
            }
          : pc
      );
      break;
    }
    case 'install_software': {
      const sw = state.softwareCatalog.find((s) => s.id === mutation.softwareId);
      if (!sw) break;
      nextComputers = nextComputers.map((pc) => {
        if (pc.id !== mutation.computerId) return pc;
        const already = pc.installedSoftware.some(
          (entry) =>
            entry.catalogId === sw.id &&
            entry.installScope === sw.installScope &&
            (sw.installScope === 'machine' || entry.userAccount === mutation.userAccount)
        );
        if (already) return pc;
        const entry = {
          id: `${pc.id}-${sw.id}-${mutation.userAccount ?? 'machine'}-${Date.now()}`,
          catalogId: sw.id,
          name: sw.name,
          version: sw.version,
          installScope: sw.installScope,
          userAccount: sw.installScope === 'user' ? mutation.userAccount : undefined,
          uninstallString: sw.silentUninstallArgs,
          updatedAt: new Date().toISOString(),
        };
        return {
          ...pc,
          installedSoftware: [...pc.installedSoftware, entry],
          specs: sw.requiresWsl2 ? { ...pc.specs, wsl2Enabled: true } : pc.specs,
        };
      });
      break;
    }
    case 'uninstall_software': {
      nextComputers = nextComputers.map((pc) => {
        if (pc.id !== mutation.computerId) return pc;
        return {
          ...pc,
          installedSoftware: pc.installedSoftware.filter(
            (entry) =>
              !(
                entry.catalogId === mutation.softwareId &&
                (!mutation.userAccount || entry.userAccount === mutation.userAccount)
              )
          ),
        };
      });
      break;
    }
    case 'apply_profile': {
      const profile = state.profiles.find((p) => p.id === mutation.profileId);
      if (!profile) break;
      nextComputers = nextComputers.map((pc) => {
        if (pc.id !== mutation.computerId) return pc;
        const nextSw = [...pc.installedSoftware];
        for (const swId of profile.softwareIds) {
          const sw = state.softwareCatalog.find((s) => s.id === swId);
          if (!sw) continue;
          if (sw.installScope === 'machine') {
            if (!nextSw.some((e) => e.catalogId === sw.id && e.installScope === 'machine')) {
              nextSw.push({
                id: `${pc.id}-${sw.id}-machine-${Date.now()}`,
                catalogId: sw.id,
                name: sw.name,
                version: sw.version,
                installScope: 'machine',
                uninstallString: sw.silentUninstallArgs,
                updatedAt: new Date().toISOString(),
              });
            }
          } else {
            const targetUsers = pc.cachedUsers.length > 0 ? pc.cachedUsers : ['student'];
            for (const u of targetUsers) {
              if (!nextSw.some((e) => e.catalogId === sw.id && e.userAccount === u)) {
                nextSw.push({
                  id: `${pc.id}-${sw.id}-${u}-${Date.now()}`,
                  catalogId: sw.id,
                  name: sw.name,
                  version: sw.version,
                  installScope: 'user',
                  userAccount: u,
                  uninstallString: sw.silentUninstallArgs,
                  updatedAt: new Date().toISOString(),
                });
              }
            }
          }
        }
        const nextGroups = { ...pc.localGroups };
        for (const grp of profile.requiredLocalGroups) {
          const existing = nextGroups[grp] ?? [];
          const added = pc.cachedUsers.map((u) => `EDU\\${u}`);
          nextGroups[grp] = Array.from(new Set([...existing, ...added]));
        }
        return {
          ...pc,
          installedSoftware: nextSw,
          localGroups: nextGroups,
          specs: profile.softwareIds.some(
            (swId) => state.softwareCatalog.find((s) => s.id === swId)?.requiresWsl2
          )
            ? { ...pc.specs, wsl2Enabled: true }
            : pc.specs,
        };
      });
      break;
    }
    case 'add_local_group_member': {
      nextComputers = nextComputers.map((pc) => {
        if (pc.id !== mutation.computerId) return pc;
        const existing = pc.localGroups[mutation.groupName] ?? [];
        const updated = Array.from(new Set([...existing, mutation.member]));
        return {
          ...pc,
          localGroups: {
            ...pc.localGroups,
            [mutation.groupName]: updated,
          },
        };
      });
      break;
    }
    case 'remove_local_group_member': {
      nextComputers = nextComputers.map((pc) => {
        if (pc.id !== mutation.computerId) return pc;
        const existing = pc.localGroups[mutation.groupName] ?? [];
        return {
          ...pc,
          localGroups: {
            ...pc.localGroups,
            [mutation.groupName]: existing.filter(
              (m) => m.toLowerCase() !== mutation.member.toLowerCase()
            ),
          },
        };
      });
      break;
    }
    case 'add_ad_group': {
      nextStudents = nextStudents.map((st) =>
        st.id === mutation.studentId
          ? { ...st, adGroups: Array.from(new Set([...st.adGroups, mutation.groupName])) }
          : st
      );
      break;
    }
    case 'remove_ad_group': {
      nextStudents = nextStudents.map((st) =>
        st.id === mutation.studentId
          ? { ...st, adGroups: st.adGroups.filter((g) => g !== mutation.groupName) }
          : st
      );
      break;
    }
    case 'unlock_student': {
      nextStudents = nextStudents.map((st) =>
        st.id === mutation.studentId ? { ...st, accountStatus: 'active' } : st
      );
      break;
    }
    case 'reset_student_password': {
      nextStudents = nextStudents.map((st) =>
        st.id === mutation.studentId ? { ...st, tempPassword: mutation.newPassword } : st
      );
      break;
    }
    case 'grant_share_access': {
      nextStudents = nextStudents.map((st) =>
        st.id === mutation.studentId
          ? { ...st, shareAccess: Array.from(new Set([...st.shareAccess, mutation.sharePath])) }
          : st
      );
      break;
    }
    case 'enforce_applocker': {
      nextComputers = nextComputers.map((pc) => {
        if (pc.id !== mutation.computerId) return pc;
        const nextUnisolated = { ...pc.unisolatedShortcutsByUser };
        delete nextUnisolated[mutation.userAccount];
        return {
          ...pc,
          unisolatedShortcutsByUser: nextUnisolated,
          appLockerEnforcedUsers: Array.from(
            new Set([...pc.appLockerEnforcedUsers, mutation.userAccount])
          ),
        };
      });
      break;
    }
  }

  return { computers: nextComputers, students: nextStudents };
}
