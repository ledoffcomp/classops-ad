import React, { useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Calendar,
  Clock,
  Container,
  Cpu,
  HardDrive,
  KeyRound,
  MemoryStick,
  Monitor,
  Network,
  Package,
  PackagePlus,
  Power,
  RefreshCw,
  Shield,
  Terminal,
  Trash2,
  User,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { evaluateScriptGuardrails } from '../../engine/guardrails';
import {
  buildPowerActionProposal,
  buildUninstallSoftwareProposal,
} from '../../engine/taskSimulator';
import { useApp, useComputerCpuLoad } from '../../store/AppContext';
import { ComplianceBadge, ComputerStatusBadge } from '../common/Badges';
import { CourseIcon, SoftwareIcon, StudentAvatar } from '../common/BrandIcons';
import { InstallSoftwareModal } from '../modals/InstallSoftwareModal';
import { WorkstationHeroIllustration } from '../visuals/WorkstationHeroIllustration';

type TabKey = 'summary' | 'users' | 'software';

export const ComputerDetailView: React.FC = () => {
  const {
    computers,
    courses,
    students,
    complianceReports,
    tasks,
    selectedComputerId,
    openClassroom,
    openStudent,
    refreshComputerTelemetry,
    proposeAction,
  } = useApp();

  const [tab, setTab] = useState<TabKey>('summary');
  const [installOpen, setInstallOpen] = useState(false);
  const [newMemberGroup, setNewMemberGroup] = useState('docker-users');
  const [newMemberName, setNewMemberName] = useState('');

  const computer = computers.find((c) => c.id === selectedComputerId);
  const liveCpuLoad = useComputerCpuLoad(
    computer?.id ?? '',
    computer?.specs.cpuLoad ?? 0
  );
  if (!computer) return null;

  const displayCpuLoad = computer.status === 'offline' ? 0 : liveCpuLoad;

  const activeStudent = students.find((s) => s.samAccountName === computer.currentUser);
  const pcReports = complianceReports.filter(
    (r) => r.computerId === computer.id && r.day === 'today'
  );
  const pendingPcTasks = tasks.filter(
    (t) =>
      t.status === 'pending_offline' &&
      t.perComputer[computer.id]?.status === 'pending_offline'
  );

  const handleAddLocalGroupMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim()) return;
    const member = newMemberName.includes('\\')
      ? newMemberName.trim()
      : `EDU\\${newMemberName.trim()}`;
    const script = `# Добавление участника в локальную группу на ${computer.hostname}
Invoke-Command -ComputerName "${computer.hostname}" -ScriptBlock {
  Add-LocalGroupMember -Group "${newMemberGroup}" -Member "${member}"
}`;
    proposeAction({
      title: `Добавление ${member} в группу ${newMemberGroup} (${computer.hostname})`,
      description: `Изменение состава локальной группы безопасности ${newMemberGroup} на станции ${computer.hostname}.`,
      taskType: 'local_group_add',
      targetSummary: `${computer.hostname} (${member})`,
      targetComputerIds: [computer.id],
      targetStudentIds: [],
      script,
      riskLevel: evaluateScriptGuardrails(script).riskLevel,
      initiator: 'manual',
      mutations: [
        {
          kind: 'add_local_group_member',
          computerId: computer.id,
          groupName: newMemberGroup,
          member,
        },
      ],
      guardrail: evaluateScriptGuardrails(script),
    });
    setNewMemberName('');
  };

  const getGroupIcon = (groupName: string) => {
    if (groupName === 'docker-users') return <Container className="h-3.5 w-3.5 text-sky-500" />;
    if (groupName === 'Administrators') return <KeyRound className="h-3.5 w-3.5 text-amber-500" />;
    return <Terminal className="h-3.5 w-3.5 text-slate-500" />;
  };

  return (
    <div className="space-y-5">
      {/* Открытая шапка ПК с живой иллюстрацией компьютера */}
      <div className="lab-page-header">
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => openClassroom(computer.classroomId)}
            aria-label="Назад к списку ПК аудитории"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)]"
            title="Назад к списку ПК аудитории"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div className="hidden sm:block">
            <WorkstationHeroIllustration computer={computer} activeStudent={activeStudent} />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-mono text-xl font-bold text-[var(--text-primary)]">
                {computer.hostname}
              </h1>
              <ComputerStatusBadge status={computer.status} />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <Network className="h-3.5 w-3.5 text-blue-500" />
                {computer.ipAddress}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Monitor className="h-3.5 w-3.5 text-slate-400" />
                {computer.macAddress}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-emerald-500" />
                {new Date(computer.lastSeen).toLocaleTimeString('ru-RU', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}
              </span>
            </div>
            {activeStudent && (
              <div className="mt-2.5 flex items-center gap-2">
                <StudentAvatar
                  fullName={activeStudent.fullName}
                  status={activeStudent.accountStatus}
                  size="xs"
                />
                <span className="text-xs text-[var(--text-secondary)]">
                  Активен:{' '}
                  <button
                    type="button"
                    onClick={() => openStudent(activeStudent.id)}
                    className="font-semibold text-[var(--accent-primary)] hover:underline"
                  >
                    {activeStudent.fullName} ({activeStudent.samAccountName})
                  </button>
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => refreshComputerTelemetry(computer.id)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-recessed)]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Обновить данные сейчас
          </button>
          {computer.status === 'offline' ? (
            <button
              type="button"
              onClick={() => {
                const prop = buildPowerActionProposal([computer], 'wake_on_lan');
                proposeAction({ ...prop, initiator: 'manual' });
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-purple-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-purple-700"
            >
              <Power className="h-3.5 w-3.5" />
              Включить (Wake-on-LAN)
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                const prop = buildPowerActionProposal([computer], 'restart');
                proposeAction({ ...prop, initiator: 'manual' });
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-recessed)]"
            >
              <Power className="h-3.5 w-3.5" />
              Перезагрузить
            </button>
          )}
        </div>
      </div>

      {/* Вкладки Уровня 3 с иконками */}
      <div className="flex gap-1 overflow-x-auto border-b border-[var(--border-subtle)]">
        {(
          [
            ['summary', 'Сводка и соответствие', Activity],
            ['users', `Пользователи и группы (${computer.cachedUsers.length})`, Users],
            ['software', `Программное обеспечение (${computer.installedSoftware.length})`, Package],
          ] as Array<[TabKey, string, React.FC<{ className?: string }>]>
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-4 py-2.5 text-xs font-semibold transition ${
              tab === key
                ? 'border-[var(--accent-primary)] text-[var(--accent-primary)]'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Вкладка 1: Сводка */}
      {tab === 'summary' && (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="lab-panel space-y-4 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
              <Cpu className="h-4 w-4 text-[var(--accent-primary)]" />
              Аппаратные ресурсы
            </h2>
            <div className="space-y-3 text-xs">
              <div className="flex items-start gap-2.5 rounded-lg bg-[var(--bg-recessed)] p-2.5">
                <Monitor className="mt-0.5 h-4 w-4 shrink-0 text-blue-500" />
                <div>
                  <div className="text-[11px] text-[var(--text-muted)]">Операционная система</div>
                  <div className="font-medium text-[var(--text-primary)]">{computer.specs.os}</div>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-lg bg-[var(--bg-recessed)] p-2.5">
                <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
                <div>
                  <div className="text-[11px] text-[var(--text-muted)]">Процессор</div>
                  <div className="font-medium text-[var(--text-primary)]">
                    {computer.specs.cpuModel}
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-1 flex justify-between">
                  <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                    <Activity className="h-3.5 w-3.5 text-blue-500" /> Загрузка CPU
                  </span>
                  <span className="tabular-nums font-mono font-semibold">
                    {displayCpuLoad}%
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-recessed)]">
                  <div
                    className="h-full rounded-full bg-blue-500 transition-[width] duration-300"
                    style={{ width: `${displayCpuLoad}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-1 flex justify-between">
                  <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                    <MemoryStick className="h-3.5 w-3.5 text-emerald-500" /> Оперативная память
                  </span>
                  <span className="tabular-nums font-mono font-semibold">
                    {computer.specs.ramUsedGb} / {computer.specs.ramTotalGb} ГБ
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-recessed)]">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-[width] duration-300"
                    style={{
                      width: `${Math.round(
                        (computer.specs.ramUsedGb / computer.specs.ramTotalGb) * 100
                      )}%`,
                    }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <HardDrive className="h-3.5 w-3.5 text-slate-500" /> Свободно на C:
                </span>
                <span className="tabular-nums font-mono font-semibold">
                  {computer.specs.diskFreeGb} / {computer.specs.diskTotalGb} ГБ
                </span>
              </div>

              <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <Container className="h-3.5 w-3.5 text-sky-500" /> WSL2 / Hyper-V (Docker)
                </span>
                <span
                  className={`font-medium ${
                    computer.specs.wsl2Enabled
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  {computer.specs.wsl2Enabled ? 'Включено' : 'Не требуется'}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-4 lg:col-span-2">
            <div className="lab-panel rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <Calendar className="h-4 w-4 text-[var(--accent-primary)]" />
                Привязанные занятия и соответствие курсам (многокурсовой режим)
              </h2>
              {pcReports.length === 0 ? (
                <p className="mt-2 text-xs text-[var(--text-muted)]">
                  На сегодня для этого ПК нет запланированных занятий в расписании.
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {pcReports.map((rep) => {
                    const st = students.find((s) => s.id === rep.studentId);
                    const crs = courses.find((c) => c.id === rep.courseId);
                    return (
                      <div
                        key={rep.id}
                        className="flex flex-wrap items-start justify-between gap-3 rounded-sm border border-[var(--border-subtle)] bg-[var(--bg-recessed)]/60 p-3.5 text-xs"
                      >
                        <div className="flex items-start gap-3">
                          {st && (
                            <StudentAvatar
                              fullName={st.fullName}
                              status={st.accountStatus}
                              size="md"
                            />
                          )}
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1 rounded bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono font-semibold text-[var(--text-primary)]">
                                <Clock className="h-3 w-3 text-[var(--text-muted)]" />
                                {rep.timeRange}
                              </span>
                              {crs && (
                                <span className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)]">
                                  <CourseIcon courseId={crs.id} size={13} />
                                  {crs.name}
                                </span>
                              )}
                              {st && (
                                <button
                                  type="button"
                                  onClick={() => openStudent(st.id)}
                                  className="font-semibold text-[var(--accent-primary)] hover:underline"
                                >
                                  {st.fullName} ({st.samAccountName})
                                </button>
                              )}
                            </div>
                            <p className="text-[var(--text-secondary)]">{rep.summaryText}</p>
                          </div>
                        </div>
                        <ComplianceBadge status={rep.status} />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {pendingPcTasks.length > 0 && (
              <div className="rounded-md border border-purple-600/30 bg-purple-500/10 p-4 text-xs dark:border-purple-500/35">
                <div className="flex items-center gap-2 font-semibold text-purple-900 dark:text-purple-200">
                  <Power className="h-4 w-4" />
                  Отложенные задачи (ожидают включения ПК):
                </div>
                <ul className="mt-1.5 space-y-1 text-purple-800 dark:text-purple-300">
                  {pendingPcTasks.map((t) => (
                    <li key={t.id}>• {t.title}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Вкладка 2: Пользователи и локальные группы */}
      {tab === 'users' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="lab-panel space-y-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[var(--accent-primary)]" />
              <h2 className="text-sm font-semibold">Активные и кэшированные профили AD</h2>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              Нажмите на учетную запись ученика для перехода на Уровень 4 (права, группы AD и изоляция ПО).
            </p>
            <div className="space-y-2">
              {computer.cachedUsers.map((sam) => {
                const st = students.find((s) => s.samAccountName === sam);
                const isActive = computer.currentUser === sam;
                const isAppLocker = computer.appLockerEnforcedUsers.includes(sam);
                return (
                  <div
                    key={sam}
                    className="flex items-center justify-between rounded-sm border border-[var(--border-subtle)] bg-[var(--bg-recessed)]/60 px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <StudentAvatar
                        fullName={st?.fullName ?? sam}
                        status={st?.accountStatus ?? 'active'}
                        size="sm"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold text-[var(--text-primary)]">
                            EDU\{sam}
                          </span>
                          {isActive && (
                            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                              Активная сессия
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                          {st ? st.fullName : 'Кэшированный доменный профиль'} · AppLocker:{' '}
                          {isAppLocker ? 'изолирован' : 'требует настройки'}
                        </div>
                      </div>
                    </div>

                    {st && (
                      <button
                        type="button"
                        onClick={() => openStudent(st.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-medium text-[var(--accent-primary)] hover:bg-[var(--accent-soft)]"
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        Карточка
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lab-panel space-y-4 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-[var(--accent-primary)]" />
              <h2 className="text-sm font-semibold">Состав локальных групп ПК</h2>
            </div>

            <div className="space-y-3">
              {Object.entries(computer.localGroups).map(([groupName, members]) => (
                <div
                  key={groupName}
                  className="rounded-sm border border-[var(--border-subtle)] bg-[var(--bg-recessed)]/60 p-3 text-xs"
                >
                  <div className="flex items-center gap-2 font-mono font-semibold text-[var(--text-primary)]">
                    {getGroupIcon(groupName)}
                    {groupName}
                  </div>
                  {members.length === 0 ? (
                    <div className="mt-1 text-[11px] text-[var(--text-muted)]">Участников нет</div>
                  ) : (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {members.map((m) => (
                        <span
                          key={m}
                          className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono text-[11px]"
                        >
                          <User className="h-3 w-3 text-[var(--text-muted)]" />
                          {m}
                          {groupName === 'docker-users' && (
                            <button
                              type="button"
                              onClick={() => {
                                const script = `Invoke-Command -ComputerName "${computer.hostname}" -ScriptBlock {\n  Remove-LocalGroupMember -Group "${groupName}" -Member "${m}"\n}`;
                                proposeAction({
                                  title: `Исключение ${m} из ${groupName}`,
                                  description: `Удаление участника из локальной группы на ${computer.hostname}.`,
                                  taskType: 'local_group_remove',
                                  targetSummary: `${computer.hostname} (${m})`,
                                  targetComputerIds: [computer.id],
                                  targetStudentIds: [],
                                  script,
                                  riskLevel: evaluateScriptGuardrails(script).riskLevel,
                                  initiator: 'manual',
                                  mutations: [
                                    {
                                      kind: 'remove_local_group_member',
                                      computerId: computer.id,
                                      groupName,
                                      member: m,
                                    },
                                  ],
                                  guardrail: evaluateScriptGuardrails(script),
                                });
                              }}
                              title="Исключить из группы"
                              className="text-[var(--text-muted)] hover:text-red-500"
                            >
                              ×
                            </button>
                          )}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <form
              onSubmit={handleAddLocalGroupMember}
              className="flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3"
            >
              <select
                id="local-group-select"
                name="local-group-select"
                aria-label="Выберите локальную группу"
                value={newMemberGroup}
                onChange={(e) => setNewMemberGroup(e.target.value)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 font-mono text-xs"
              >
                <option value="docker-users">docker-users</option>
                <option value="Administrators">Administrators</option>
                <option value="Remote Management Users">Remote Management Users</option>
              </select>
              <input
                id="local-group-member"
                name="local-group-member"
                type="text"
                value={newMemberName}
                onChange={(e) => setNewMemberName(e.target.value)}
                placeholder="Логин (напр. d.petrov)"
                className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 font-mono text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Добавить
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Вкладка 3: Программное обеспечение */}
      {tab === 'software' && (
        <div className="lab-panel overflow-hidden rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
              <Package className="h-4 w-4 text-[var(--accent-primary)]" />
              Установленные программы ({computer.installedSoftware.length})
            </h2>
            <button
              type="button"
              onClick={() => setInstallOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
            >
              <PackagePlus className="h-3.5 w-3.5" />
              Установить из каталога
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-recessed)] text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Программа</th>
                  <th className="px-4 py-2.5 font-medium">Версия</th>
                  <th className="px-4 py-2.5 font-medium">Область установки</th>
                  <th className="px-4 py-2.5 font-medium">Профиль</th>
                  <th className="px-4 py-2.5 text-right font-medium">Действие</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {computer.installedSoftware.map((sw) => (
                  <tr key={sw.id} className="hover:bg-[var(--bg-recessed)]/50">
                    <td className="px-4 py-2.5 font-medium text-[var(--text-primary)]">
                      <div className="flex items-center gap-2.5">
                        <SoftwareIcon catalogId={sw.catalogId} name={sw.name} size={22} />
                        <span>{sw.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[var(--text-secondary)]">
                      {sw.version}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium ${
                          sw.installScope === 'machine'
                            ? 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                        }`}
                      >
                        {sw.installScope === 'machine' ? (
                          <Monitor className="h-3 w-3" />
                        ) : (
                          <User className="h-3 w-3" />
                        )}
                        {sw.installScope === 'machine' ? 'Системная' : 'Пользовательская'}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[var(--text-muted)]">
                      {sw.userAccount ?? 'All Users'}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          const prop = buildUninstallSoftwareProposal(
                            computer,
                            sw.name,
                            sw.catalogId,
                            sw.uninstallString,
                            sw.userAccount
                          );
                          proposeAction({ ...prop, initiator: 'manual' });
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                      >
                        <Trash2 className="h-3 w-3" />
                        Удалить
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <InstallSoftwareModal
        open={installOpen}
        onClose={() => setInstallOpen(false)}
        targetComputers={[computer]}
      />
    </div>
  );
};
