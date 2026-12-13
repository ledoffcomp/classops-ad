import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { buildInitialAcademicData } from '../data/academicSeed';
import {
  createInitialSeed,
  INITIAL_GUEST_ACCOUNTS,
  INITIAL_ROLES,
  INITIAL_SCHEDULED_JOBS,
  INITIAL_SECURITY_POLICIES,
  INITIAL_STAFF,
} from '../data/seedData';
import { processAiPrompt } from '../engine/aiSimulator';
import { computeComplianceReports } from '../engine/complianceEngine';
import { evaluateScriptGuardrails } from '../engine/guardrails';
import { computeShortHash } from '../engine/hashUtils';
import { applyMutationToState } from '../engine/taskSimulator';
import type {
  AiChatMessage,
  AttendanceRecord,
  AuditLog,
  AuthUser,
  Classroom,
  ClassroomPrepRequest,
  ComplianceReport,
  Computer,
  Course,
  FinanceTransaction,
  GradeRecord,
  GuestAccount,
  HomeworkAssignment,
  HomeworkSubmission,
  MerchOrder,
  NavSection,
  PaymentRecord,
  PaymentStatus,
  PerComputerTaskState,
  PermissionLevel,
  Profile,
  RoleDefinition,
  ScheduleItem,
  ScheduledAutomationJob,
  ScriptProposal,
  SecurityPolicies,
  SoftwareCatalogItem,
  StaffMember,
  Student,
  StudentAchievement,
  Task,
  TaskMutationSpec,
  TaskStatus,
} from '../types/domain';

const STORAGE_KEY = 'classops-ad-tabler-v3.0';

interface PersistedState {
  classrooms: Classroom[];
  computers: Computer[];
  softwareCatalog: SoftwareCatalogItem[];
  profiles: Profile[];
  courses: Course[];
  students: Student[];
  schedule: ScheduleItem[];
  tasks: Task[];
  auditLogs: AuditLog[];
  staff: StaffMember[];
  financeTransactions: FinanceTransaction[];
  roles: RoleDefinition[];
  grades: GradeRecord[];
  attendance: AttendanceRecord[];
  achievements: StudentAchievement[];
  assignments: HomeworkAssignment[];
  submissions: HomeworkSubmission[];
  merchOrders: MerchOrder[];
  prepRequests: ClassroomPrepRequest[];
  securityPolicies: SecurityPolicies;
  guestAccounts: GuestAccount[];
  scheduledJobs: ScheduledAutomationJob[];
  aiMessages: AiChatMessage[];
  theme: 'light' | 'dark';
}

function createInitialAiWelcome(): AiChatMessage[] {
  return [
    {
      id: 'msg-welcome',
      role: 'assistant',
      timestamp: '09:15:00',
      text: 'Здравствуйте! Я ИИ-ассистент ClassOps AD. Могу проверить готовность аудиторий к занятиям, подготовить тихую установку ПО и настройку групп Active Directory.\n\nЛюбой скрипт перед выполнением проходит фильтр Guardrails и требует вашего подтверждения.',
    },
  ];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.computers?.length === 120 && parsed.classrooms?.length === 6) {
        const seedFallback = createInitialSeed();
        const academicFallback =
          parsed.grades &&
          parsed.attendance &&
          parsed.achievements &&
          parsed.assignments &&
          parsed.submissions
            ? {
                grades: parsed.grades,
                attendance: parsed.attendance,
                achievements: parsed.achievements,
                assignments: parsed.assignments,
                submissions: parsed.submissions,
              }
            : buildInitialAcademicData(parsed.students ?? seedFallback.students, parsed.courses ?? seedFallback.courses);
        return {
          ...seedFallback,
          ...(parsed as PersistedState),
          roles: parsed.roles?.length ? parsed.roles : INITIAL_ROLES,
          staff: parsed.staff?.length ? parsed.staff : INITIAL_STAFF,
          financeTransactions: parsed.financeTransactions ?? seedFallback.financeTransactions,
          aiMessages: parsed.aiMessages?.length ? parsed.aiMessages : createInitialAiWelcome(),
          ...academicFallback,
          merchOrders: parsed.merchOrders ?? [],
          prepRequests: parsed.prepRequests ?? [],
          securityPolicies: parsed.securityPolicies ?? INITIAL_SECURITY_POLICIES,
          guestAccounts: parsed.guestAccounts ?? INITIAL_GUEST_ACCOUNTS,
          scheduledJobs: parsed.scheduledJobs ?? INITIAL_SCHEDULED_JOBS,
          theme: parsed.theme ?? 'dark',
        };
      }
    }
  } catch {
    // ignore corrupted local storage
  }
  const seed = createInitialSeed();
  const academic = buildInitialAcademicData(seed.students, seed.courses);
  return {
    ...seed,
    ...academic,
    merchOrders: [],
    prepRequests: [],
    securityPolicies: INITIAL_SECURITY_POLICIES,
    guestAccounts: INITIAL_GUEST_ACCOUNTS,
    scheduledJobs: INITIAL_SCHEDULED_JOBS,
    aiMessages: createInitialAiWelcome(),
    theme: 'dark',
  };
}

export interface AppContextValue {
  // Данные
  classrooms: Classroom[];
  computers: Computer[];
  softwareCatalog: SoftwareCatalogItem[];
  profiles: Profile[];
  courses: Course[];
  students: Student[];
  schedule: ScheduleItem[];
  tasks: Task[];
  auditLogs: AuditLog[];
  staff: StaffMember[];
  financeTransactions: FinanceTransaction[];
  roles: RoleDefinition[];
  grades: GradeRecord[];
  attendance: AttendanceRecord[];
  achievements: StudentAchievement[];
  assignments: HomeworkAssignment[];
  submissions: HomeworkSubmission[];
  merchOrders: MerchOrder[];
  prepRequests: ClassroomPrepRequest[];
  securityPolicies: SecurityPolicies;
  guestAccounts: GuestAccount[];
  scheduledJobs: ScheduledAutomationJob[];
  complianceReports: ComplianceReport[];
  aiMessages: AiChatMessage[];
  rbacNotice: string | null;
  clearRbacNotice: () => void;

  // Навигация
  section: NavSection;
  selectedClassroomId: string | null;
  selectedComputerId: string | null;
  selectedStudentId: string | null;
  openSection: (section: NavSection) => void;
  openHome: () => void;
  openDashboard: () => void;
  openClassroom: (classroomId: string) => void;
  openComputer: (computerId: string) => void;
  openStudent: (studentId: string) => void;

  // UI-состояние
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  aiOpen: boolean;
  setAiOpen: (open: boolean) => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  pollingActive: boolean;
  setPollingActive: (active: boolean) => void;
  isScanningCompliance: boolean;
  pendingModalProposal: ScriptProposal | null;
  proposeAction: (proposal: Omit<ScriptProposal, 'id' | 'decision'>) => void;
  closeModalProposal: () => void;

  // Исполнение и мутации
  approveProposal: (
    proposal: ScriptProposal,
    editedScript: string,
    aiMessageId?: string
  ) => { ok: boolean; reason?: string };
  rejectProposal: (proposal: ScriptProposal, aiMessageId?: string) => void;
  sendAiMessage: (text: string, isVoice?: boolean) => void;
  refreshComputerTelemetry: (computerId: string) => void;
  triggerComplianceScan: () => void;
  addSoftwareCatalogItem: (item: Omit<SoftwareCatalogItem, 'id'>) => void;
  addScheduleItems: (items: ScheduleItem[]) => void;
  recordStudentPayment: (
    studentId: string,
    amount: number,
    method: PaymentRecord['method'],
    comment: string
  ) => void;
  payStaffSalary: (staffId: string) => void;
  addFinanceTransaction: (tx: Omit<FinanceTransaction, 'id'>) => void;
  enrollStudentInCourse: (studentId: string, courseId: string) => void;
  addCourse: (course: Omit<Course, 'id'>) => void;
  updateRolePermission: (roleId: string, targetSection: NavSection, level: PermissionLevel) => void;
  assignStaffRole: (staffId: string, rbacRoleId: string) => void;
  updateSecurityPolicies: (patch: Partial<SecurityPolicies>) => void;
  createGuestAccount: (payload: { purpose: string; classroomId: string }) => void;
  toggleGuestAccount: (guestId: string) => void;
  toggleScheduledJob: (jobId: string) => void;
  markScheduledJobRun: (jobId: string) => void;
  resolvePrepRequest: (requestId: string) => void;

  // Личные кабинеты (ученик / преподаватель)
  addStudentGrade: (payload: Omit<GradeRecord, 'id'>) => void;
  bulkAddGrades: (entries: Array<Omit<GradeRecord, 'id'>>) => void;
  setStudentAttendance: (payload: Omit<AttendanceRecord, 'id'>) => void;
  awardStudentAchievement: (payload: Omit<StudentAchievement, 'id'>) => void;
  notifyStudentPaymentReminder: (studentId: string) => void;
  createAssignment: (payload: Omit<HomeworkAssignment, 'id'>) => void;
  submitHomework: (payload: { assignmentId: string; studentId: string; repoUrl: string }) => void;
  reviewHomework: (payload: {
    submissionId: string;
    status: 'approved' | 'revision';
    score?: number;
    teacherComment?: string;
  }) => void;
  redeemMerchItem: (payload: { studentId: string; itemTitle: string; costXp: number }) => void;
  requestClassroomPrep: (payload: { classroomId: string; courseId: string; note: string }) => void;

  // Авторизация и RBAC
  authUser: AuthUser | null;
  currentRole: RoleDefinition | null;
  getSectionPermission: (targetSection: NavSection) => PermissionLevel;
  loginUser: (user: AuthUser) => void;
  registerStaffUser: (payload: {
    fullName: string;
    email: string;
    rbacRoleId: string;
    password?: string;
  }) => AuthUser;
  logoutUser: () => void;
  updateStaffPassword: (staffId: string, newPassword: string) => void;
  updateStudentPassword: (studentId: string, newPassword: string) => void;

  resetDemo: () => void;
}

export interface TelemetryContextValue {
  cpuLoadMap: Record<string, number>;
  lastPollAt: string;
}

const AppContext = createContext<AppContextValue | null>(null);
const TelemetryContext = createContext<TelemetryContextValue>({
  cpuLoadMap: {},
  lastPollAt: '--:--:--',
});

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = useMemo(() => loadInitialState(), []);

  const [classrooms, setClassrooms] = useState<Classroom[]>(initial.classrooms);
  const [computers, setComputers] = useState<Computer[]>(initial.computers);
  const [softwareCatalog, setSoftwareCatalog] = useState<SoftwareCatalogItem[]>(
    initial.softwareCatalog
  );
  const [profiles, setProfiles] = useState<Profile[]>(initial.profiles);
  const [courses, setCourses] = useState<Course[]>(initial.courses);
  const [students, setStudents] = useState<Student[]>(initial.students);
  const [schedule, setSchedule] = useState<ScheduleItem[]>(initial.schedule);
  const [tasks, setTasks] = useState<Task[]>(initial.tasks);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(initial.auditLogs);
  const [staff, setStaff] = useState<StaffMember[]>(initial.staff);
  const [financeTransactions, setFinanceTransactions] = useState<FinanceTransaction[]>(
    initial.financeTransactions
  );
  const [roles, setRoles] = useState<RoleDefinition[]>(initial.roles);
  const [grades, setGrades] = useState<GradeRecord[]>(initial.grades);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(initial.attendance);
  const [achievements, setAchievements] = useState<StudentAchievement[]>(initial.achievements);
  const [assignments, setAssignments] = useState<HomeworkAssignment[]>(initial.assignments);
  const [submissions, setSubmissions] = useState<HomeworkSubmission[]>(initial.submissions);
  const [merchOrders, setMerchOrders] = useState<MerchOrder[]>(initial.merchOrders);
  const [prepRequests, setPrepRequests] = useState<ClassroomPrepRequest[]>(initial.prepRequests);
  const [securityPolicies, setSecurityPolicies] = useState<SecurityPolicies>(
    initial.securityPolicies
  );
  const [guestAccounts, setGuestAccounts] = useState<GuestAccount[]>(initial.guestAccounts);
  const [scheduledJobs, setScheduledJobs] = useState<ScheduledAutomationJob[]>(
    initial.scheduledJobs
  );
  const [aiMessages, setAiMessages] = useState<AiChatMessage[]>(initial.aiMessages);
  const [theme, setTheme] = useState<'light' | 'dark'>(initial.theme);
  const [rbacNotice, setRbacNotice] = useState<string | null>(null);
  const rbacTimerRef = useRef<number | null>(null);

  const showRbacNotice = useCallback((message: string) => {
    setRbacNotice(message);
    if (rbacTimerRef.current) {
      window.clearTimeout(rbacTimerRef.current);
    }
    rbacTimerRef.current = window.setTimeout(() => {
      setRbacNotice(null);
      rbacTimerRef.current = null;
    }, 4500);
  }, []);

  const clearRbacNotice = useCallback(() => {
    if (rbacTimerRef.current) {
      window.clearTimeout(rbacTimerRef.current);
      rbacTimerRef.current = null;
    }
    setRbacNotice(null);
  }, []);

  const [section, setSection] = useState<NavSection>('home');
  const [selectedClassroomId, setSelectedClassroomId] = useState<string | null>(null);
  const [selectedComputerId, setSelectedComputerId] = useState<string | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  const [aiOpen, setAiOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pollingActive, setPollingActive] = useState(true);
  const [cpuLoadMap, setCpuLoadMap] = useState<Record<string, number>>({});
  const [lastPollAt, setLastPollAt] = useState<string>(() =>
    new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );
  const [isScanningCompliance, setIsScanningCompliance] = useState(false);
  const [pendingModalProposal, setPendingModalProposal] = useState<ScriptProposal | null>(null);

  const AUTH_STORAGE_KEY = 'ittop-admin-auth-v1';
  const [authUser, setAuthUser] = useState<AuthUser | null>(() => {
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
      return null;
    }
  });

  const currentRole = useMemo<RoleDefinition | null>(() => {
    if (!authUser) return null;
    const matchedStaff = authUser.staffId
      ? staff.find((m) => m.id === authUser.staffId)
      : undefined;
    const effectiveRoleId = matchedStaff?.rbacRoleId ?? authUser.rbacRoleId;
    return roles.find((r) => r.id === effectiveRoleId) ?? roles[0] ?? null;
  }, [authUser, staff, roles]);

  const getSectionPermission = useCallback(
    (targetSection: NavSection): PermissionLevel => {
      if (!currentRole) return 'none';
      return currentRole.permissions[targetSection] ?? 'none';
    },
    [currentRole]
  );

  const loginUser = useCallback(
    (user: AuthUser) => {
      setAuthUser(user);
      try {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
      } catch {
        // ignore storage errors
      }
      const roleObj = roles.find((r) => r.id === user.rbacRoleId);
      const sectionOrder: NavSection[] = [
        'home',
        'infrastructure',
        'finance',
        'programs',
        'users',
        'admin',
      ];
      const firstAllowed =
        sectionOrder.find((sec) => (roleObj?.permissions[sec] ?? 'none') !== 'none') ?? 'home';
      setSection(firstAllowed);
      setSelectedClassroomId(null);
      setSelectedComputerId(null);
      setSelectedStudentId(null);

      setAuditLogs((prev) => [
        {
          id: `audit-${Date.now()}`,
          timestamp: new Date().toISOString(),
          adminUser: user.email,
          action: 'Вход в систему (RBAC)',
          target: `Роль: ${roleObj?.name ?? user.rbacRoleId}`,
          initiator: 'manual',
          scriptHash: computeShortHash(`login:${user.email}:${user.rbacRoleId}`),
          scriptPreview: `# RBAC Session Start\nUser: ${user.fullName} (${user.samAccountName})\nRole: ${roleObj?.name ?? user.rbacRoleId}`,
          result: 'Выполнено',
        },
        ...prev,
      ]);
    },
    [roles]
  );

  const registerStaffUser = useCallback(
    (payload: { fullName: string; email: string; rbacRoleId: string; password?: string }): AuthUser => {
      const roleObj = roles.find((r) => r.id === payload.rbacRoleId);
      const sam = payload.email.split('@')[0].replace(/[^a-zA-Z0-9._-]/g, '') || 'new.user';
      const parts = payload.fullName.trim().split(/\s+/).filter(Boolean);
      const initials =
        parts.length >= 2
          ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
          : (parts[0]?.slice(0, 2) || 'IT').toUpperCase();

      const newStaffId = `stf-${Date.now()}`;
      const newMember: StaffMember = {
        id: newStaffId,
        fullName: payload.fullName.trim(),
        roleTitle: roleObj?.name ?? 'Сотрудник',
        department: 'Методика',
        samAccountName: sam,
        email: payload.email.trim(),
        baseSalary: 95000,
        bonus: 0,
        salaryPaidThisMonth: false,
        lastPaidDate: new Date().toISOString().slice(0, 10),
        courseIds: [],
        rbacRoleId: payload.rbacRoleId,
        password: payload.password ?? 'ITTop2026',
      };
      setStaff((prev) => [...prev, newMember]);

      const newAuthUser: AuthUser = {
        portal: payload.rbacRoleId === 'role-teacher' ? 'teacher' : 'admin',
        staffId: newStaffId,
        fullName: newMember.fullName,
        email: newMember.email,
        samAccountName: newMember.samAccountName,
        rbacRoleId: payload.rbacRoleId,
        roleTitle: roleObj?.name ?? 'Сотрудник',
        initials,
      };
      loginUser(newAuthUser);
      return newAuthUser;
    },
    [roles, loginUser]
  );

  const logoutUser = useCallback(() => {
    if (authUser) {
      setAuditLogs((prev) => [
        {
          id: `audit-${Date.now()}`,
          timestamp: new Date().toISOString(),
          adminUser: authUser.email,
          action: 'Выход из системы',
          target: `Сессия ${authUser.fullName}`,
          initiator: 'manual',
          scriptHash: computeShortHash(`logout:${authUser.email}`),
          scriptPreview: `# RBAC Session End\nUser: ${authUser.fullName}`,
          result: 'Выполнено',
        },
        ...prev,
      ]);
    }
    setAuthUser(null);
    setAiOpen(false);
    setPendingModalProposal(null);
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }, [authUser]);

  // Синхронизация .dark на <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Отложенное сохранение состояния в localStorage (без записи 4-секундной телеметрии CPU)
  useEffect(() => {
    const saveTimer = window.setTimeout(() => {
      try {
        const payload: PersistedState = {
          classrooms,
          computers,
          softwareCatalog,
          profiles,
          courses,
          students,
          schedule,
          tasks,
          auditLogs,
          staff,
          financeTransactions,
          roles,
          grades,
          attendance,
          achievements,
          assignments,
          submissions,
          merchOrders,
          prepRequests,
          securityPolicies,
          guestAccounts,
          scheduledJobs,
          aiMessages,
          theme,
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      } catch {
        // ignore storage quota errors
      }
    }, 350);

    return () => window.clearTimeout(saveTimer);
  }, [
    classrooms,
    computers,
    softwareCatalog,
    profiles,
    courses,
    students,
    schedule,
    tasks,
    auditLogs,
    staff,
    financeTransactions,
    roles,
    grades,
    attendance,
    achievements,
    assignments,
    submissions,
    merchOrders,
    prepRequests,
    securityPolicies,
    guestAccounts,
    scheduledJobs,
    aiMessages,
    theme,
  ]);

  const complianceReports = useMemo(
    () =>
      computeComplianceReports({
        classrooms,
        computers,
        softwareCatalog,
        profiles,
        courses,
        students,
        schedule,
      }),
    [classrooms, computers, softwareCatalog, profiles, courses, students, schedule]
  );

  // Храним актуальные ссылки для фонового цикла симуляции
  const stateRef = useRef({
    computers,
    students,
    softwareCatalog,
    profiles,
    tasks,
    pollingActive,
    authUserEmail: authUser?.email ?? 'sysadmin@edu.local',
  });
  stateRef.current = {
    computers,
    students,
    softwareCatalog,
    profiles,
    tasks,
    pollingActive,
    authUserEmail: authUser?.email ?? 'sysadmin@edu.local',
  };

  // Фоновый опрос телеметрии (раз в 4 секунды) в отдельном TelemetryContext
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!stateRef.current.pollingActive) return;
      const activeComputers = stateRef.current.computers;
      setCpuLoadMap((prev) => {
        const next: Record<string, number> = { ...prev };
        for (const pc of activeComputers) {
          if (pc.status === 'offline') {
            next[pc.id] = 0;
            continue;
          }
          const currentCpu = prev[pc.id] ?? pc.specs.cpuLoad;
          const delta = Math.floor(Math.random() * 7) - 3;
          next[pc.id] = Math.max(4, Math.min(88, currentCpu + delta));
        }
        return next;
      });
      setLastPollAt(
        new Date().toLocaleTimeString('ru-RU', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    }, 4000);
    return () => window.clearInterval(timer);
  }, []);

  // Фоновый воркер очереди задач (до 5 параллельных потоков WinRM + пробуждение pending_offline)
  useEffect(() => {
    const timer = window.setInterval(() => {
      const currentTasks = stateRef.current.tasks;
      const currentComputers = stateRef.current.computers;
      const hasActiveWork = currentTasks.some(
        (t) => t.status === 'queued' || t.status === 'running' || t.status === 'pending_offline'
      );
      if (!hasActiveWork) return;

      let workingComputers = currentComputers;
      let workingStudents = stateRef.current.students;
      let stateMutated = false;
      const newAuditEntries: AuditLog[] = [];

      const nextTasks = currentTasks.map((task) => {
        if (
          task.status !== 'queued' &&
          task.status !== 'running' &&
          task.status !== 'pending_offline'
        ) {
          return task;
        }

        const nextPerPc: Record<string, PerComputerTaskState> = { ...task.perComputer };
        let taskChanged = false;

        // 1. Проверяем, не вышел ли в сеть кто-то из pending_offline
        for (const [cid, pcState] of Object.entries(nextPerPc)) {
          if (pcState.status === 'pending_offline') {
            const pcObj = workingComputers.find((c) => c.id === cid);
            if (pcObj && pcObj.status !== 'offline') {
              nextPerPc[cid] = {
                ...pcState,
                status: 'queued',
                stdout: [
                  ...pcState.stdout,
                  `[${new Date().toLocaleTimeString('ru-RU')}] Узел ${pcObj.hostname} появился в сети. Задача поставлена в очередь WinRM.`,
                ],
              };
              taskChanged = true;
            }
          }
        }

        // 2. Считаем текущие running потоки (ThrottleLimit = 5)
        let runningCount = Object.values(nextPerPc).filter((s) => s.status === 'running').length;

        // 3. Продвигаем running и запускаем queued до 5 потоков
        for (const [cid, pcState] of Object.entries(nextPerPc)) {
          if (pcState.status === 'running') {
            const step = 35 + Math.floor(Math.random() * 25);
            const nextProgress = Math.min(100, pcState.progress + step);
            if (nextProgress >= 100) {
              // Применяем мутации для этого ПК
              const pcMutations = task.mutations.filter(
                (m) => 'computerId' in m && m.computerId === cid
              );
              for (const mut of pcMutations) {
                const res = applyMutationToState(mut, {
                  computers: workingComputers,
                  students: workingStudents,
                  softwareCatalog: stateRef.current.softwareCatalog,
                  profiles: stateRef.current.profiles,
                });
                workingComputers = res.computers;
                workingStudents = res.students;
                stateMutated = true;
              }

              // Сбрасываем статус running_task на ПК обратно в online (не трогаем offline после shutdown_computer)
              const hadShutdown = pcMutations.some((m) => m.kind === 'shutdown_computer');
              if (!hadShutdown) {
                workingComputers = workingComputers.map((pc) =>
                  pc.id === cid && pc.status === 'running_task'
                    ? { ...pc, status: 'online', lastSeen: new Date().toISOString() }
                    : pc
                );
              }
              stateMutated = true;

              nextPerPc[cid] = {
                ...pcState,
                status: 'completed',
                progress: 100,
                stdout: [
                  ...pcState.stdout,
                  `[${new Date().toLocaleTimeString('ru-RU')}] Выполнено успешно (ExitCode: 0). Инвентаризация обновлена.`,
                ],
              };
              runningCount = Math.max(0, runningCount - 1);
            } else {
              nextPerPc[cid] = {
                ...pcState,
                progress: nextProgress,
                stdout:
                  pcState.progress < 40 && nextProgress >= 40
                    ? [
                        ...pcState.stdout,
                        `[${new Date().toLocaleTimeString('ru-RU')}] Применение конфигурации через WinRM... (${nextProgress}%)`,
                      ]
                    : pcState.stdout,
              };
            }
            taskChanged = true;
          }
        }

        for (const [cid, pcState] of Object.entries(nextPerPc)) {
          if (pcState.status === 'queued' && runningCount < 5) {
            runningCount++;
            workingComputers = workingComputers.map((pc) =>
              pc.id === cid && pc.status === 'online' ? { ...pc, status: 'running_task' } : pc
            );
            stateMutated = true;

            nextPerPc[cid] = {
              ...pcState,
              status: 'running',
              progress: 15,
              stdout: [
                ...pcState.stdout,
                `[${new Date().toLocaleTimeString('ru-RU')}] Открыта WinRM-сессия (Kerberos) на ${pcState.hostname}...`,
              ],
            };
            taskChanged = true;
          }
        }

        if (!taskChanged) return task;

        const states = Object.values(nextPerPc);
        const allCompleted = states.length === 0 || states.every((s) => s.status === 'completed');
        const hasPendingOffline = states.some((s) => s.status === 'pending_offline');
        const hasRunningOrQueued = states.some(
          (s) => s.status === 'running' || s.status === 'queued'
        );

        let nextStatus: TaskStatus = task.status;
        if (allCompleted) {
          nextStatus = 'completed';
          newAuditEntries.push({
            id: `audit-${Date.now()}-${task.id}`,
            timestamp: new Date().toISOString(),
            adminUser: stateRef.current.authUserEmail,
            action: `Завершено: ${task.title}`,
            target: `${task.targetComputerIds.length} ПК`,
            initiator: task.initiator,
            scriptHash: computeShortHash(task.script),
            scriptPreview: task.script,
            result: 'Выполнено',
          });
        } else if (hasRunningOrQueued) {
          nextStatus = 'running';
        } else if (hasPendingOffline) {
          nextStatus = 'pending_offline';
        }

        return {
          ...task,
          status: nextStatus,
          completedAt: allCompleted ? new Date().toISOString() : task.completedAt,
          perComputer: nextPerPc,
        };
      });

      if (stateMutated) {
        setComputers(workingComputers);
        setStudents(workingStudents);
      }
      setTasks(nextTasks);
      if (newAuditEntries.length > 0) {
        setAuditLogs((prev) => [...newAuditEntries, ...prev]);
      }
    }, 650);

    return () => window.clearInterval(timer);
  }, []);

  const openSection = useCallback((nextSection: NavSection) => {
    setSection(nextSection);
    setMobileMenuOpen(false);
    setSelectedStudentId(null);
    if (nextSection !== 'infrastructure') {
      setSelectedClassroomId(null);
      setSelectedComputerId(null);
    }
  }, []);

  const openHome = useCallback(() => {
    setSection('home');
    setSelectedClassroomId(null);
    setSelectedComputerId(null);
    setSelectedStudentId(null);
    setMobileMenuOpen(false);
  }, []);

  const openDashboard = useCallback(() => {
    setSection('infrastructure');
    setSelectedClassroomId(null);
    setSelectedComputerId(null);
    setSelectedStudentId(null);
    setMobileMenuOpen(false);
  }, []);

  const openClassroom = useCallback((classroomId: string) => {
    setSection('infrastructure');
    setSelectedClassroomId(classroomId);
    setSelectedComputerId(null);
    setSelectedStudentId(null);
    setMobileMenuOpen(false);
  }, []);

  const openComputer = useCallback(
    (computerId: string) => {
      const pc = computers.find((c) => c.id === computerId);
      setSection('infrastructure');
      setSelectedClassroomId(pc?.classroomId ?? selectedClassroomId);
      setSelectedComputerId(computerId);
      setSelectedStudentId(null);
      setMobileMenuOpen(false);
    },
    [computers, selectedClassroomId]
  );

  const openStudent = useCallback(
    (studentId: string) => {
      const st = students.find((s) => s.id === studentId);
      if (st?.lastLoginComputerId && !selectedComputerId) {
        const pc = computers.find((c) => c.id === st.lastLoginComputerId);
        if (pc) {
          setSelectedClassroomId(pc.classroomId);
        }
      }
      setSelectedStudentId(studentId);
      setMobileMenuOpen(false);
    },
    [students, computers, selectedComputerId]
  );

  const toggleTheme = useCallback(
    () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light')),
    []
  );

  const proposeAction = (proposal: Omit<ScriptProposal, 'id' | 'decision'>) => {
    const canRunAdmin = getSectionPermission('admin') === 'full';
    const canRunInfra = getSectionPermission('infrastructure') === 'full';
    const canRunPrograms =
      proposal.taskType === 'compliance_remediation' && getSectionPermission('programs') === 'full';

    if (!canRunAdmin && !canRunInfra && !canRunPrograms) {
      showRbacNotice(`Недостаточно прав (RBAC) для выполнения: ${proposal.title}`);
      setAuditLogs((prev) => [
        {
          id: `audit-${Date.now()}`,
          timestamp: new Date().toISOString(),
          adminUser: authUser?.email ?? 'unknown',
          action: `Отказ RBAC: ${proposal.title}`,
          target: `Роль: ${currentRole?.name ?? 'Неизвестно'}`,
          initiator: proposal.initiator,
          scriptHash: computeShortHash(proposal.script),
          scriptPreview: proposal.script,
          result: 'Отклонено',
        },
        ...prev,
      ]);
      return;
    }

    setPendingModalProposal({
      ...proposal,
      id: `prop-${Date.now()}`,
      decision: proposal.guardrail.allowed ? 'pending' : 'blocked',
    });
  };

  const closeModalProposal = () => setPendingModalProposal(null);

  const approveProposal = (
    proposal: ScriptProposal,
    editedScript: string,
    aiMessageId?: string
  ): { ok: boolean; reason?: string } => {
    const canRunAdmin = getSectionPermission('admin') === 'full';
    const canRunInfra = getSectionPermission('infrastructure') === 'full';
    const canRunPrograms =
      proposal.taskType === 'compliance_remediation' && getSectionPermission('programs') === 'full';
    if (!canRunAdmin && !canRunInfra && !canRunPrograms) {
      const reason = `Недостаточно прав (RBAC) для запуска: ${proposal.title}`;
      showRbacNotice(reason);
      return { ok: false, reason };
    }

    const guardrail = evaluateScriptGuardrails(editedScript);
    const scriptHash = computeShortHash(editedScript);

    if (!guardrail.allowed) {
      const reason = guardrail.violations.join(' ');
      setAuditLogs((prev) => [
        {
          id: `audit-${Date.now()}`,
          timestamp: new Date().toISOString(),
          adminUser: authUser?.email ?? 'sysadmin@edu.local',
          action: `${proposal.title} (блокировка после редактирования)`,
          target: proposal.targetSummary,
          initiator: proposal.initiator,
          scriptHash,
          scriptPreview: editedScript,
          result: 'Заблокировано Guardrails',
        },
        ...prev,
      ]);

      if (aiMessageId) {
        setAiMessages((prev) =>
          prev.map((m) =>
            m.id === aiMessageId && m.proposal
              ? {
                  ...m,
                  proposal: {
                    ...m.proposal,
                    script: editedScript,
                    guardrail,
                    decision: 'blocked',
                  },
                }
              : m
          )
        );
      }
      return { ok: false, reason };
    }

    // Применяем чисто доменные мутации (ученики AD без привязки к компьютеру) сразу
    const studentOnlyMutations = proposal.mutations.filter(
      (m) =>
        m.kind === 'add_ad_group' ||
        m.kind === 'remove_ad_group' ||
        m.kind === 'unlock_student' ||
        m.kind === 'reset_student_password' ||
        m.kind === 'grant_share_access'
    );

    if (studentOnlyMutations.length > 0) {
      let nextComps = computers;
      let nextStuds = students;
      for (const mut of studentOnlyMutations) {
        const res = applyMutationToState(mut, {
          computers: nextComps,
          students: nextStuds,
          softwareCatalog,
          profiles,
        });
        nextComps = res.computers;
        nextStuds = res.students;
      }
      setComputers(nextComps);
      setStudents(nextStuds);
    }

    // Создаём задачи для компьютерных мутаций
    const computerMutations = proposal.mutations.filter(
      (m): m is Extract<TaskMutationSpec, { computerId: string }> => 'computerId' in m
    );
    const targetPcIds = Array.from(
      new Set([
        ...proposal.targetComputerIds,
        ...computerMutations.map((m) => m.computerId),
      ])
    ).filter(Boolean);

    const perComputer: Record<string, PerComputerTaskState> = {};
    let hasOfflinePending = false;
    let hasQueued = false;

    for (const cid of targetPcIds) {
      const pc = computers.find((c) => c.id === cid);
      if (!pc) continue;
      const isWolForThisPc = computerMutations.some(
        (m) => m.kind === 'wake_on_lan' && m.computerId === cid
      );
      if (pc.status === 'offline' && !isWolForThisPc) {
        hasOfflinePending = true;
        perComputer[cid] = {
          computerId: cid,
          hostname: pc.hostname,
          status: 'pending_offline',
          progress: 0,
          stdout: [
            `[${new Date().toLocaleTimeString('ru-RU')}] ПК ${pc.hostname} сейчас выключен. Задача поставлена в ожидание (Pending) и выполнится после включения.`,
          ],
          stderr: [],
        };
      } else {
        hasQueued = true;
        perComputer[cid] = {
          computerId: cid,
          hostname: pc.hostname,
          status: 'queued',
          progress: 0,
          stdout: [
            `[${new Date().toLocaleTimeString('ru-RU')}] Подтверждено администратором. Ожидает свободного потока WinRM (ThrottleLimit=5).`,
          ],
          stderr: [],
        };
      }
    }

    const immediateComplete = targetPcIds.length === 0 || (!hasQueued && !hasOfflinePending);
    const newTask: Task = {
      id: `task-${Date.now()}`,
      title: proposal.title,
      taskType: proposal.taskType,
      targetComputerIds: targetPcIds,
      targetStudentIds: proposal.targetStudentIds,
      script: editedScript,
      riskLevel: guardrail.riskLevel,
      status: immediateComplete ? 'completed' : hasQueued ? 'queued' : 'pending_offline',
      initiator: proposal.initiator,
      createdAt: new Date().toISOString(),
      approvedAt: new Date().toISOString(),
      completedAt: immediateComplete ? new Date().toISOString() : undefined,
      perComputer,
      mutations: computerMutations,
    };

    setTasks((prev) => [newTask, ...prev]);

    setAuditLogs((prev) => [
      {
        id: `audit-${Date.now()}`,
        timestamp: new Date().toISOString(),
        adminUser: authUser?.email ?? 'sysadmin@edu.local',
        action: `Подтверждено и запущено: ${proposal.title}`,
        target: proposal.targetSummary,
        initiator: proposal.initiator,
        scriptHash,
        scriptPreview: editedScript,
        result: immediateComplete
          ? 'Выполнено'
          : hasOfflinePending && !hasQueued
          ? 'Ожидает ПК (Pending)'
          : 'В очереди',
      },
      ...prev,
    ]);

    if (aiMessageId) {
      setAiMessages((prev) =>
        prev.map((m) =>
          m.id === aiMessageId && m.proposal
            ? {
                ...m,
                proposal: {
                  ...m.proposal,
                  script: editedScript,
                  guardrail,
                  decision: 'approved',
                },
              }
            : m
        )
      );
    }

    setPendingModalProposal(null);
    return { ok: true };
  };

  const rejectProposal = (proposal: ScriptProposal, aiMessageId?: string) => {
    setAuditLogs((prev) => [
      {
        id: `audit-${Date.now()}`,
        timestamp: new Date().toISOString(),
        adminUser: authUser?.email ?? 'sysadmin@edu.local',
        action: `Отклонено администратором: ${proposal.title}`,
        target: proposal.targetSummary,
        initiator: proposal.initiator,
        scriptHash: computeShortHash(proposal.script),
        scriptPreview: proposal.script,
        result: 'Отклонено',
      },
      ...prev,
    ]);

    if (aiMessageId) {
      setAiMessages((prev) =>
        prev.map((m) =>
          m.id === aiMessageId && m.proposal
            ? { ...m, proposal: { ...m.proposal, decision: 'rejected' } }
            : m
        )
      );
    }

    setPendingModalProposal(null);
  };

  const sendAiMessage = (text: string, isVoice = false) => {
    if (!text.trim()) return;
    const { userMsg, assistantMsg } = processAiPrompt(
      text,
      {
        classrooms,
        computers,
        softwareCatalog,
        profiles,
        courses,
        students,
        schedule,
      },
      complianceReports,
      isVoice
    );

    setAiMessages((prev) => [...prev, userMsg, assistantMsg]);

    if (assistantMsg.proposal && !assistantMsg.proposal.guardrail.allowed) {
      setAuditLogs((prev) => [
        {
          id: `audit-${Date.now()}`,
          timestamp: new Date().toISOString(),
          adminUser: authUser?.email ?? 'sysadmin@edu.local',
          action: `Блокировка ИИ-скрипта (Guardrails): ${assistantMsg.proposal!.title}`,
          target: assistantMsg.proposal!.targetSummary,
          initiator: 'ai',
          scriptHash: computeShortHash(assistantMsg.proposal!.script),
          scriptPreview: assistantMsg.proposal!.script,
          result: 'Заблокировано Guardrails',
        },
        ...prev,
      ]);
    }
  };

  const refreshComputerTelemetry = (computerId: string) => {
    if (getSectionPermission('infrastructure') === 'none') return;
    const nextCpu = 10 + Math.floor(Math.random() * 35);
    const targetPc = computers.find((c) => c.id === computerId);
    if (targetPc && targetPc.status !== 'offline') {
      setCpuLoadMap((prev) => ({ ...prev, [computerId]: nextCpu }));
    }
    setComputers((prev) =>
      prev.map((pc) => {
        if (pc.id !== computerId) return pc;
        if (pc.status === 'offline') {
          return { ...pc, lastSeen: pc.lastSeen };
        }
        return {
          ...pc,
          lastSeen: new Date().toISOString(),
          specs: {
            ...pc.specs,
            cpuLoad: nextCpu,
          },
        };
      })
    );
    const host = targetPc?.hostname ?? computerId;
    setAuditLogs((prev) => [
      {
        id: `audit-${Date.now()}`,
        timestamp: new Date().toISOString(),
        adminUser: authUser?.email ?? 'sysadmin@edu.local',
        action: `Ручной опрос телеметрии и инвентаря ПО`,
        target: host,
        initiator: 'manual',
        scriptHash: computeShortHash(`Test-WSMan ${host}`),
        scriptPreview: `Test-WSMan -ComputerName "${host}"`,
        result: 'Выполнено',
      },
      ...prev,
    ]);
  };

  const triggerComplianceScan = () => {
    setIsScanningCompliance(true);
    window.setTimeout(() => {
      setIsScanningCompliance(false);
      setAuditLogs((prev) => [
        {
          id: `audit-${Date.now()}`,
          timestamp: new Date().toISOString(),
          adminUser: authUser?.email ?? 'sysadmin@edu.local',
          action: 'Сканирование соответствия курсам и расписанию (Compliance Engine)',
          target: `${schedule.length} записей расписания`,
          initiator: 'compliance',
          scriptHash: computeShortHash(`Invoke-ComplianceScan ${schedule.length}`),
          scriptPreview: 'Invoke-ComplianceScan -Scope AllClassrooms -CheckAppLocker',
          result: 'Выполнено',
        },
        ...prev,
      ]);
    }, 650);
  };

  const addSoftwareCatalogItem = (item: Omit<SoftwareCatalogItem, 'id'>) => {
    if (getSectionPermission('admin') !== 'full' && getSectionPermission('infrastructure') !== 'full') {
      showRbacNotice('Недостаточно прав (RBAC) для изменения каталога ПО.');
      return;
    }
    const newItem: SoftwareCatalogItem = {
      ...item,
      id: `sw-custom-${Date.now()}`,
    };
    setSoftwareCatalog((prev) => [newItem, ...prev]);
    setAuditLogs((prev) => [
      {
        id: `audit-${Date.now()}`,
        timestamp: new Date().toISOString(),
        adminUser: authUser?.email ?? 'sysadmin@edu.local',
        action: `Регистрация дистрибутива в каталоге: ${newItem.name}`,
        target: newItem.uncPath,
        initiator: 'manual',
        scriptHash: computeShortHash(newItem.uncPath),
        scriptPreview: newItem.checkCommand,
        result: 'Выполнено',
      },
      ...prev,
    ]);
  };

  const addScheduleItems = (items: ScheduleItem[]) => {
    if (getSectionPermission('programs') !== 'full' && getSectionPermission('admin') !== 'full') {
      showRbacNotice('Недостаточно прав (RBAC) для изменения расписания.');
      return;
    }
    setSchedule((prev) => [...prev, ...items]);
  };

  const recordStudentPayment = useCallback(
    (studentId: string, amount: number, method: PaymentRecord['method'], comment: string) => {
      if (getSectionPermission('finance') !== 'full') {
        showRbacNotice('Недостаточно прав (RBAC) для проведения оплат.');
        return;
      }
      if (amount <= 0) return;
      const today = new Date().toISOString().slice(0, 10);
      const st = students.find((s) => s.id === studentId);
      if (!st) return;

      const remaining = Math.max(0, st.totalTuition - st.paidAmount);
      if (remaining <= 0) return;
      const effectiveAmount = Math.min(amount, remaining);

      const payment: PaymentRecord = {
        id: `pay-${Date.now()}`,
        studentId,
        amount: effectiveAmount,
        date: today,
        method,
        comment: comment || 'Оплата обучения',
      };
      const nextDate = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);

      setStudents((prev) =>
        prev.map((item) => {
          if (item.id !== studentId) return item;
          const nextPaid = item.paidAmount + effectiveAmount;
          const nextStatus: PaymentStatus = nextPaid >= item.totalTuition ? 'paid' : 'partial';
          return {
            ...item,
            paidAmount: nextPaid,
            paymentStatus: nextStatus,
            nextPaymentDate: nextPaid >= item.totalTuition ? '—' : nextDate,
            paymentHistory: [payment, ...item.paymentHistory],
          };
        })
      );

      setFinanceTransactions((prev) => [
        {
          id: `tx-pay-${Date.now()}`,
          type: 'income',
          category: 'Оплата обучения',
          title: `Платёж от ${st.fullName} (${method})`,
          amount: effectiveAmount,
          date: today,
          status: 'completed',
        },
        ...prev,
      ]);

      setAuditLogs((prev) => [
        {
          id: `audit-${Date.now()}`,
          timestamp: new Date().toISOString(),
          adminUser: authUser?.email ?? 'finance@edu.local',
          action: `Поступление оплаты ${effectiveAmount.toLocaleString('ru-RU')} ₽ (${method})`,
          target: `${st.fullName} (${st.samAccountName})`,
          initiator: 'manual',
          scriptHash: computeShortHash(`payment:${studentId}:${effectiveAmount}`),
          scriptPreview: `# Финансовая операция\nStudent: ${st.fullName}\nAmount: ${effectiveAmount} RUB\nMethod: ${method}`,
          result: 'Выполнено',
        },
        ...prev,
      ]);
    },
    [students, authUser, getSectionPermission, showRbacNotice]
  );

  const payStaffSalary = useCallback(
    (staffId: string) => {
      if (getSectionPermission('finance') !== 'full') {
        showRbacNotice('Недостаточно прав (RBAC) для выплаты зарплат.');
        return;
      }
      const member = staff.find((s) => s.id === staffId);
      if (!member || member.salaryPaidThisMonth) return;
      const total = member.baseSalary + member.bonus;
      const today = new Date().toISOString().slice(0, 10);

      setStaff((prev) =>
        prev.map((s) =>
          s.id === staffId ? { ...s, salaryPaidThisMonth: true, lastPaidDate: today } : s
        )
      );

      setFinanceTransactions((prev) => [
        {
          id: `tx-sal-${Date.now()}`,
          type: 'expense',
          category: 'Зарплата (ФОТ)',
          title: `Выплата зарплаты: ${member.fullName} (${member.roleTitle})`,
          amount: total,
          date: today,
          status: 'completed',
        },
        ...prev,
      ]);

      setAuditLogs((prev) => [
        {
          id: `audit-${Date.now()}`,
          timestamp: new Date().toISOString(),
          adminUser: authUser?.email ?? 'finance@edu.local',
          action: `Выплата зарплаты ${total.toLocaleString('ru-RU')} ₽`,
          target: `${member.fullName} (${member.samAccountName})`,
          initiator: 'manual',
          scriptHash: computeShortHash(`salary:${staffId}:${total}`),
          scriptPreview: `# Выплата ФОТ\nStaff: ${member.fullName}\nBase: ${member.baseSalary} + Bonus: ${member.bonus} RUB`,
          result: 'Выполнено',
        },
        ...prev,
      ]);
    },
    [staff, authUser, getSectionPermission, showRbacNotice]
  );

  const addFinanceTransaction = useCallback(
    (tx: Omit<FinanceTransaction, 'id'>) => {
      if (getSectionPermission('finance') !== 'full') {
        showRbacNotice('Недостаточно прав (RBAC) для добавления финансовых операций.');
        return;
      }
      const newTx: FinanceTransaction = { ...tx, id: `tx-${Date.now()}` };
      setFinanceTransactions((prev) => [newTx, ...prev]);
      setAuditLogs((prev) => [
        {
          id: `audit-${Date.now()}`,
          timestamp: new Date().toISOString(),
          adminUser: authUser?.email ?? 'finance@edu.local',
          action: `${tx.type === 'income' ? 'Доход' : 'Расход'}: ${tx.amount.toLocaleString('ru-RU')} ₽ (${tx.category})`,
          target: tx.title,
          initiator: 'manual',
          scriptHash: computeShortHash(`tx:${tx.title}:${tx.amount}`),
          scriptPreview: `# Операция учёта\nType: ${tx.type}\nCategory: ${tx.category}\nAmount: ${tx.amount} RUB`,
          result: 'Выполнено',
        },
        ...prev,
      ]);
    },
    [authUser, getSectionPermission, showRbacNotice]
  );

  const enrollStudentInCourse = useCallback(
    (studentId: string, courseId: string) => {
      if (getSectionPermission('programs') !== 'full') {
        showRbacNotice('Недостаточно прав (RBAC) для зачисления на курсы.');
        return;
      }
      const course = courses.find((c) => c.id === courseId);
      const st = students.find((s) => s.id === studentId);
      if (!course || !st || st.courseIds.includes(courseId)) return;

      setStudents((prev) =>
        prev.map((item) => {
          if (item.id !== studentId) return item;
          return {
            ...item,
            courseIds: [...item.courseIds, courseId],
            adGroups: Array.from(new Set([...item.adGroups, course.adSecurityGroup])),
            totalTuition: item.totalTuition + course.pricePerMonth * course.durationMonths,
            monthlyFee: item.monthlyFee + course.pricePerMonth,
          };
        })
      );

      setAuditLogs((prev) => [
        {
          id: `audit-${Date.now()}`,
          timestamp: new Date().toISOString(),
          adminUser: authUser?.email ?? 'method@edu.local',
          action: `Зачисление на курс «${course.name}» + группа AD ${course.adSecurityGroup}`,
          target: `${st.fullName} (${st.samAccountName})`,
          initiator: 'manual',
          scriptHash: computeShortHash(`enroll:${studentId}:${courseId}`),
          scriptPreview: `Add-ADGroupMember -Identity "${course.adSecurityGroup}" -Members "${st.samAccountName}"`,
          result: 'Выполнено',
        },
        ...prev,
      ]);
    },
    [courses, students, authUser, getSectionPermission, showRbacNotice]
  );

  const addCourse = useCallback(
    (courseData: Omit<Course, 'id'>) => {
      if (getSectionPermission('programs') !== 'full') {
        showRbacNotice('Недостаточно прав (RBAC) для создания учебных программ.');
        return;
      }
      const newCourse: Course = { ...courseData, id: `course-${Date.now()}` };
      setCourses((prev) => [...prev, newCourse]);
      setAuditLogs((prev) => [
        {
          id: `audit-${Date.now()}`,
          timestamp: new Date().toISOString(),
          adminUser: authUser?.email ?? 'method@edu.local',
          action: `Создана программа обучения «${newCourse.name}»`,
          target: `AD: ${newCourse.adSecurityGroup}`,
          initiator: 'manual',
          scriptHash: computeShortHash(`course:${newCourse.name}`),
          scriptPreview: `New-ADGroup -Name "${newCourse.adSecurityGroup}" -GroupScope Global`,
          result: 'Выполнено',
        },
        ...prev,
      ]);
    },
    [authUser, getSectionPermission, showRbacNotice]
  );

  const updateRolePermission = useCallback(
    (roleId: string, targetSection: NavSection, level: PermissionLevel) => {
      if (getSectionPermission('users') !== 'full') return;
      const role = roles.find((r) => r.id === roleId);
      setRoles((prev) =>
        prev.map((r) =>
          r.id === roleId
            ? { ...r, permissions: { ...r.permissions, [targetSection]: level } }
            : r
        )
      );
      if (role) {
        setAuditLogs((prev) => [
          {
            id: `audit-${Date.now()}`,
            timestamp: new Date().toISOString(),
            adminUser: authUser?.email ?? 'sysadmin@edu.local',
            action: `Изменение прав RBAC (${targetSection} → ${level})`,
            target: `Роль: ${role.name}`,
            initiator: 'manual',
            scriptHash: computeShortHash(`rbac:${roleId}:${targetSection}:${level}`),
            scriptPreview: `# RBAC Policy Update\nRole: ${role.name}\nSection: ${targetSection}\nAccess: ${level}`,
            result: 'Выполнено',
          },
          ...prev,
        ]);
      }
    },
    [roles, authUser, getSectionPermission]
  );

  const assignStaffRole = useCallback(
    (staffId: string, rbacRoleId: string) => {
      if (getSectionPermission('users') !== 'full') return;
      const member = staff.find((m) => m.id === staffId);
      const role = roles.find((r) => r.id === rbacRoleId);
      setStaff((prev) =>
        prev.map((m) => (m.id === staffId ? { ...m, rbacRoleId } : m))
      );
      if (authUser?.staffId === staffId) {
        const updatedUser: AuthUser = {
          ...authUser,
          rbacRoleId,
          roleTitle: role?.name ?? authUser.roleTitle,
        };
        setAuthUser(updatedUser);
        try {
          localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updatedUser));
        } catch {
          // ignore storage errors
        }
      }
      if (member && role) {
        setAuditLogs((prev) => [
          {
            id: `audit-${Date.now()}`,
            timestamp: new Date().toISOString(),
            adminUser: authUser?.email ?? 'sysadmin@edu.local',
            action: `Назначение роли RBAC (${role.name})`,
            target: `${member.fullName} (${member.samAccountName})`,
            initiator: 'manual',
            scriptHash: computeShortHash(`assign:${staffId}:${rbacRoleId}`),
            scriptPreview: `# RBAC Role Assignment\nMember: ${member.email}\nNew Role: ${role.name}`,
            result: 'Выполнено',
          },
          ...prev,
        ]);
      }
    },
    [staff, roles, authUser, getSectionPermission]
  );

  const addStudentGrade = useCallback(
    (payload: Omit<GradeRecord, 'id'>) => {
      const newGrade: GradeRecord = {
        ...payload,
        id: `grd-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      };
      setGrades((prev) => [newGrade, ...prev]);
      const studentObj = students.find((s) => s.id === payload.studentId);
      setAuditLogs((prev) => [
        {
          id: `audit-${Date.now()}`,
          timestamp: new Date().toISOString(),
          adminUser: authUser?.email ?? payload.teacherName,
          action: `Выставлена оценка ${payload.score}/${payload.maxScore}`,
          target: `${studentObj?.fullName ?? payload.studentId} · ${payload.topic}`,
          initiator: 'manual',
          scriptHash: computeShortHash(`grade:${payload.studentId}:${payload.score}`),
          scriptPreview: `# Gradebook Entry\nStudent: ${studentObj?.fullName ?? payload.studentId}\nScore: ${payload.score}/${payload.maxScore}`,
          result: 'Выполнено',
        },
        ...prev,
      ]);
    },
    [students, authUser]
  );

  const setStudentAttendance = useCallback((payload: Omit<AttendanceRecord, 'id'>) => {
    setAttendance((prev) => {
      const idx = prev.findIndex(
        (a) =>
          a.studentId === payload.studentId &&
          a.courseId === payload.courseId &&
          a.date === payload.date
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], status: payload.status, note: payload.note };
        return next;
      }
      return [
        {
          ...payload,
          id: `att-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        },
        ...prev,
      ];
    });
  }, []);

  const awardStudentAchievement = useCallback(
    (payload: Omit<StudentAchievement, 'id'>) => {
      const newAch: StudentAchievement = {
        ...payload,
        id: `ach-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      };
      setAchievements((prev) => [newAch, ...prev]);
      const studentObj = students.find((s) => s.id === payload.studentId);
      setAuditLogs((prev) => [
        {
          id: `audit-${Date.now()}`,
          timestamp: new Date().toISOString(),
          adminUser: authUser?.email ?? 'teacher@edu.local',
          action: `Награждён достижением «${payload.title}» (+${payload.points} XP)`,
          target: studentObj?.fullName ?? payload.studentId,
          initiator: 'manual',
          scriptHash: computeShortHash(`ach:${payload.studentId}:${payload.title}`),
          scriptPreview: `# Student Achievement\nStudent: ${studentObj?.fullName ?? payload.studentId}\nBadge: ${payload.title}`,
          result: 'Выполнено',
        },
        ...prev,
      ]);
    },
    [students, authUser]
  );

  const notifyStudentPaymentReminder = useCallback(
    (studentId: string) => {
      const studentObj = students.find((s) => s.id === studentId);
      if (!studentObj) return;
      const remaining = Math.max(0, studentObj.totalTuition - studentObj.paidAmount);
      setAuditLogs((prev) => [
        {
          id: `audit-${Date.now()}`,
          timestamp: new Date().toISOString(),
          adminUser: authUser?.email ?? 'teacher@edu.local',
          action: `Уведомление о задолженности (${remaining.toLocaleString('ru-RU')} ₽)`,
          target: `${studentObj.fullName} (${studentObj.samAccountName})`,
          initiator: 'manual',
          scriptHash: computeShortHash(`notify:${studentId}`),
          scriptPreview: `# Payment Reminder Sent\nStudent: ${studentObj.fullName}\nRemaining: ${remaining} RUB`,
          result: 'Выполнено',
        },
        ...prev,
      ]);
    },
    [students, authUser]
  );

  const bulkAddGrades = useCallback(
    (entries: Array<Omit<GradeRecord, 'id'>>) => {
      if (entries.length === 0) return;
      const now = Date.now();
      const created: GradeRecord[] = entries.map((e, idx) => ({
        ...e,
        id: `grd-${now}-${idx}`,
      }));
      setGrades((prev) => [...created, ...prev]);
      setAuditLogs((prev) => [
        {
          id: `audit-${now}`,
          timestamp: new Date().toISOString(),
          adminUser: authUser?.email ?? entries[0].teacherName,
          action: `Массовое выставление оценок (${entries.length} уч.)`,
          target: entries[0].topic,
          initiator: 'manual',
          scriptHash: computeShortHash(`bulk-grade:${entries.length}:${entries[0].topic}`),
          scriptPreview: `# Bulk Gradebook\nTopic: ${entries[0].topic}\nStudents: ${entries.length}`,
          result: 'Выполнено',
        },
        ...prev,
      ]);
    },
    [authUser]
  );

  const createAssignment = useCallback(
    (payload: Omit<HomeworkAssignment, 'id'>) => {
      const created: HomeworkAssignment = {
        ...payload,
        id: `hw-${Date.now()}`,
      };
      setAssignments((prev) => [created, ...prev]);
    },
    []
  );

  const submitHomework = useCallback(
    (payload: { assignmentId: string; studentId: string; repoUrl: string }) => {
      const today = new Date().toISOString().slice(0, 10);
      setSubmissions((prev) => {
        const idx = prev.findIndex(
          (s) => s.assignmentId === payload.assignmentId && s.studentId === payload.studentId
        );
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = {
            ...next[idx],
            repoUrl: payload.repoUrl,
            submittedAt: today,
            status: 'pending',
          };
          return next;
        }
        return [
          {
            id: `sub-${Date.now()}`,
            assignmentId: payload.assignmentId,
            studentId: payload.studentId,
            repoUrl: payload.repoUrl,
            submittedAt: today,
            status: 'pending',
          },
          ...prev,
        ];
      });
    },
    []
  );

  const reviewHomework = useCallback(
    (payload: {
      submissionId: string;
      status: 'approved' | 'revision';
      score?: number;
      teacherComment?: string;
    }) => {
      const targetSub = submissions.find((s) => s.id === payload.submissionId);
      setSubmissions((prev) =>
        prev.map((s) =>
          s.id === payload.submissionId
            ? {
                ...s,
                status: payload.status,
                score: payload.score ?? s.score,
                teacherComment: payload.teacherComment ?? s.teacherComment,
              }
            : s
        )
      );
      if (targetSub && payload.status === 'approved' && payload.score !== undefined) {
        const assign = assignments.find((a) => a.id === targetSub.assignmentId);
        if (assign) {
          setGrades((prev) => [
            {
              id: `grd-hw-${Date.now()}`,
              studentId: targetSub.studentId,
              courseId: assign.courseId,
              date: new Date().toISOString().slice(0, 10),
              topic: `ДЗ: ${assign.title}`,
              score: payload.score!,
              maxScore: 12,
              teacherName: authUser?.fullName ?? assign.teacherName,
              comment: payload.teacherComment,
            },
            ...prev,
          ]);
        }
      }
    },
    [submissions, assignments, authUser]
  );

  const redeemMerchItem = useCallback(
    (payload: { studentId: string; itemTitle: string; costXp: number }) => {
      const totalXp = achievements
        .filter((a) => a.studentId === payload.studentId)
        .reduce((acc, a) => acc + a.points, 0);
      const spentXp = merchOrders
        .filter((o) => o.studentId === payload.studentId)
        .reduce((acc, o) => acc + o.costXp, 0);
      if (totalXp - spentXp < payload.costXp) return;

      const order: MerchOrder = {
        id: `merch-${Date.now()}`,
        studentId: payload.studentId,
        itemTitle: payload.itemTitle,
        costXp: payload.costXp,
        date: new Date().toISOString().slice(0, 10),
      };
      setMerchOrders((prev) => [order, ...prev]);
      const st = students.find((s) => s.id === payload.studentId);
      setAuditLogs((prev) => [
        {
          id: `audit-${Date.now()}`,
          timestamp: new Date().toISOString(),
          adminUser: authUser?.email ?? st?.samAccountName ?? 'student',
          action: `Обмен XP на мерч «${payload.itemTitle}» (-${payload.costXp} XP)`,
          target: st?.fullName ?? payload.studentId,
          initiator: 'manual',
          scriptHash: computeShortHash(`merch:${payload.studentId}:${payload.itemTitle}`),
          scriptPreview: `# XP Store Redeem\nStudent: ${st?.fullName ?? payload.studentId}\nItem: ${payload.itemTitle}`,
          result: 'Выполнено',
        },
        ...prev,
      ]);
    },
    [achievements, merchOrders, students, authUser]
  );

  const requestClassroomPrep = useCallback(
    (payload: { classroomId: string; courseId: string; note: string }) => {
      const req: ClassroomPrepRequest = {
        id: `prep-${Date.now()}`,
        classroomId: payload.classroomId,
        courseId: payload.courseId,
        teacherName: authUser?.fullName ?? 'Преподаватель',
        createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
        status: 'open',
        note: payload.note,
      };
      setPrepRequests((prev) => [req, ...prev]);
      const room = classrooms.find((c) => c.id === payload.classroomId);
      setAuditLogs((prev) => [
        {
          id: `audit-${Date.now()}`,
          timestamp: new Date().toISOString(),
          adminUser: authUser?.email ?? 'teacher@edu.local',
          action: `Запрос подготовки ПО в ${room?.name ?? payload.classroomId}`,
          target: payload.note,
          initiator: 'manual',
          scriptHash: computeShortHash(`prep:${payload.classroomId}:${payload.courseId}`),
          scriptPreview: `# Classroom Prep Request\nClassroom: ${room?.name ?? payload.classroomId}\nNote: ${payload.note}`,
          result: 'Выполнено',
        },
        ...prev,
      ]);
    },
    [authUser, classrooms]
  );

  const updateStaffPassword = useCallback(
    (staffId: string, newPassword: string) => {
      if (getSectionPermission('users') !== 'full') return;
      const member = staff.find((m) => m.id === staffId);
      if (!member) return;
      setStaff((prev) =>
        prev.map((m) => (m.id === staffId ? { ...m, password: newPassword } : m))
      );
      setAuditLogs((prev) => [
        {
          id: `audit-${Date.now()}`,
          timestamp: new Date().toISOString(),
          adminUser: authUser?.email ?? 'sysadmin@edu.local',
          action: 'Смена пароля сотрудника AD',
          target: `${member.fullName} (${member.samAccountName})`,
          initiator: 'manual',
          scriptHash: computeShortHash(`pwd-staff:${staffId}:${Date.now()}`),
          scriptPreview: `Set-ADAccountPassword -Identity "${member.samAccountName}" -Reset`,
          result: 'Выполнено',
        },
        ...prev,
      ]);
    },
    [staff, authUser, getSectionPermission]
  );

  const updateStudentPassword = useCallback(
    (studentId: string, newPassword: string) => {
      if (getSectionPermission('users') !== 'full') return;
      const studentObj = students.find((s) => s.id === studentId);
      if (!studentObj) return;
      setStudents((prev) =>
        prev.map((s) => (s.id === studentId ? { ...s, tempPassword: newPassword } : s))
      );
      setAuditLogs((prev) => [
        {
          id: `audit-${Date.now()}`,
          timestamp: new Date().toISOString(),
          adminUser: authUser?.email ?? 'sysadmin@edu.local',
          action: 'Смена пароля ученика AD',
          target: `${studentObj.fullName} (${studentObj.samAccountName})`,
          initiator: 'manual',
          scriptHash: computeShortHash(`pwd-student:${studentId}:${Date.now()}`),
          scriptPreview: `Set-ADAccountPassword -Identity "${studentObj.samAccountName}" -Reset`,
          result: 'Выполнено',
        },
        ...prev,
      ]);
    },
    [students, authUser, getSectionPermission]
  );

  const updateSecurityPolicies = useCallback(
    (patch: Partial<SecurityPolicies>) => {
      if (getSectionPermission('users') !== 'full') {
        showRbacNotice('Недостаточно прав (RBAC) для изменения политик безопасности.');
        return;
      }
      setSecurityPolicies((prev) => ({ ...prev, ...patch }));
      setAuditLogs((prev) => [
        {
          id: `audit-${Date.now()}`,
          timestamp: new Date().toISOString(),
          adminUser: authUser?.email ?? 'sysadmin@edu.local',
          action: 'Обновление политик безопасности (2FA / Портал)',
          target: Object.entries(patch)
            .map(([k, v]) => `${k}=${String(v)}`)
            .join(', '),
          initiator: 'manual',
          scriptHash: computeShortHash(`sec-policy:${JSON.stringify(patch)}`),
          scriptPreview: `# Security Policy Update\n${JSON.stringify(patch, null, 2)}`,
          result: 'Выполнено',
        },
        ...prev,
      ]);
    },
    [authUser, getSectionPermission, showRbacNotice]
  );

  const createGuestAccount = useCallback(
    (payload: { purpose: string; classroomId: string }) => {
      if (getSectionPermission('users') !== 'full') {
        showRbacNotice('Недостаточно прав (RBAC) для создания гостевых учёток.');
        return;
      }
      const trimmed = payload.purpose.trim();
      if (!trimmed) return;
      const num = String(guestAccounts.length + 1).padStart(2, '0');
      const exp = new Date(Date.now() + securityPolicies.guestAutoExpireDays * 86400000)
        .toISOString()
        .slice(0, 10);
      const username = `guest_temp_${num}`;
      setGuestAccounts((prev) => [
        {
          id: `guest-${Date.now()}`,
          username,
          purpose: trimmed,
          expiresAt: exp,
          classroomId: payload.classroomId,
          active: true,
        },
        ...prev,
      ]);
      setAuditLogs((prev) => [
        {
          id: `audit-${Date.now()}`,
          timestamp: new Date().toISOString(),
          adminUser: authUser?.email ?? 'sysadmin@edu.local',
          action: `Создана гостевая учётка ${username}`,
          target: `${trimmed} (до ${exp})`,
          initiator: 'manual',
          scriptHash: computeShortHash(`guest:${username}:${exp}`),
          scriptPreview: `New-ADUser -Name "${username}" -AccountExpirationDate "${exp}"`,
          result: 'Выполнено',
        },
        ...prev,
      ]);
    },
    [guestAccounts.length, securityPolicies.guestAutoExpireDays, authUser, getSectionPermission, showRbacNotice]
  );

  const toggleGuestAccount = useCallback(
    (guestId: string) => {
      if (getSectionPermission('users') !== 'full') {
        showRbacNotice('Недостаточно прав (RBAC) для управления гостевыми учётками.');
        return;
      }
      const target = guestAccounts.find((g) => g.id === guestId);
      setGuestAccounts((prev) =>
        prev.map((g) => (g.id === guestId ? { ...g, active: !g.active } : g))
      );
      if (target) {
        setAuditLogs((prev) => [
          {
            id: `audit-${Date.now()}`,
            timestamp: new Date().toISOString(),
            adminUser: authUser?.email ?? 'sysadmin@edu.local',
            action: `${target.active ? 'Отключена' : 'Активирована'} гостевая учётка ${target.username}`,
            target: target.purpose,
            initiator: 'manual',
            scriptHash: computeShortHash(`guest-toggle:${guestId}`),
            scriptPreview: `${target.active ? 'Disable-ADAccount' : 'Enable-ADAccount'} -Identity "${target.username}"`,
            result: 'Выполнено',
          },
          ...prev,
        ]);
      }
    },
    [guestAccounts, authUser, getSectionPermission, showRbacNotice]
  );

  const toggleScheduledJob = useCallback(
    (jobId: string) => {
      if (getSectionPermission('admin') !== 'full') {
        showRbacNotice('Недостаточно прав (RBAC) для управления планировщиком.');
        return;
      }
      setScheduledJobs((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, enabled: !j.enabled } : j))
      );
    },
    [getSectionPermission, showRbacNotice]
  );

  const markScheduledJobRun = useCallback((jobId: string) => {
    const timeStr = new Date().toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setScheduledJobs((prev) =>
      prev.map((j) => (j.id === jobId ? { ...j, lastRunAt: `Сегодня ${timeStr}` } : j))
    );
  }, []);

  const resolvePrepRequest = useCallback(
    (requestId: string) => {
      if (getSectionPermission('admin') !== 'full' && getSectionPermission('infrastructure') !== 'full') {
        showRbacNotice('Недостаточно прав (RBAC) для закрытия заявок преподавателей.');
        return;
      }
      const target = prepRequests.find((r) => r.id === requestId);
      setPrepRequests((prev) =>
        prev.map((r) => (r.id === requestId ? { ...r, status: 'resolved' } : r))
      );
      if (target) {
        setAuditLogs((prev) => [
          {
            id: `audit-${Date.now()}`,
            timestamp: new Date().toISOString(),
            adminUser: authUser?.email ?? 'sysadmin@edu.local',
            action: `Выполнена заявка преподавателя (${target.teacherName})`,
            target: target.note,
            initiator: 'manual',
            scriptHash: computeShortHash(`prep-resolve:${requestId}`),
            scriptPreview: `# Prep Request Resolved\nRequest: ${requestId}\nNote: ${target.note}`,
            result: 'Выполнено',
          },
          ...prev,
        ]);
      }
    },
    [prepRequests, authUser, getSectionPermission, showRbacNotice]
  );

  const resetDemo = () => {
    localStorage.removeItem(STORAGE_KEY);
    const seed = createInitialSeed();
    const academic = buildInitialAcademicData(seed.students, seed.courses);
    setClassrooms(seed.classrooms);
    setComputers(seed.computers);
    setSoftwareCatalog(seed.softwareCatalog);
    setProfiles(seed.profiles);
    setCourses(seed.courses);
    setStudents(seed.students);
    setSchedule(seed.schedule);
    setTasks(seed.tasks);
    setAuditLogs(seed.auditLogs);
    setStaff(seed.staff);
    setFinanceTransactions(seed.financeTransactions);
    setRoles(seed.roles);
    setGrades(academic.grades);
    setAttendance(academic.attendance);
    setAchievements(academic.achievements);
    setAssignments(academic.assignments);
    setSubmissions(academic.submissions);
    setMerchOrders([]);
    setPrepRequests([]);
    setSecurityPolicies(INITIAL_SECURITY_POLICIES);
    setGuestAccounts(INITIAL_GUEST_ACCOUNTS);
    setScheduledJobs(INITIAL_SCHEDULED_JOBS);
    setAiMessages(createInitialAiWelcome());
    setTheme('dark');
    setCpuLoadMap({});
    setPendingModalProposal(null);
    setRbacNotice(null);

    const hasValidStaff = authUser?.staffId
      ? seed.staff.some((m) => m.id === authUser.staffId)
      : true;
    const hasValidStudent = authUser?.studentId
      ? seed.students.some((s) => s.id === authUser.studentId)
      : true;

    if (authUser && (!hasValidStaff || !hasValidStudent)) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      setAuthUser(null);
      return;
    }

    if (authUser) {
      const roleObj = seed.roles.find((r) => r.id === authUser.rbacRoleId);
      const sectionOrder: NavSection[] = [
        'home',
        'infrastructure',
        'finance',
        'programs',
        'users',
        'admin',
      ];
      const firstAllowed =
        sectionOrder.find((sec) => (roleObj?.permissions[sec] ?? 'none') !== 'none') ?? 'home';
      openSection(firstAllowed);
    } else {
      openHome();
    }
  };

  const telemetryValue = useMemo<TelemetryContextValue>(
    () => ({ cpuLoadMap, lastPollAt }),
    [cpuLoadMap, lastPollAt]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      classrooms,
      computers,
      softwareCatalog,
      profiles,
      courses,
      students,
      schedule,
      tasks,
      auditLogs,
      staff,
      financeTransactions,
      roles,
      grades,
      attendance,
      achievements,
      assignments,
      submissions,
      merchOrders,
      prepRequests,
      securityPolicies,
      guestAccounts,
      scheduledJobs,
      complianceReports,
      aiMessages,
      rbacNotice,
      clearRbacNotice,
      section,
      selectedClassroomId,
      selectedComputerId,
      selectedStudentId,
      openSection,
      openHome,
      openDashboard,
      openClassroom,
      openComputer,
      openStudent,
      theme,
      toggleTheme,
      aiOpen,
      setAiOpen,
      mobileMenuOpen,
      setMobileMenuOpen,
      pollingActive,
      setPollingActive,
      isScanningCompliance,
      pendingModalProposal,
      proposeAction,
      closeModalProposal,
      approveProposal,
      rejectProposal,
      sendAiMessage,
      refreshComputerTelemetry,
      triggerComplianceScan,
      addSoftwareCatalogItem,
      addScheduleItems,
      recordStudentPayment,
      payStaffSalary,
      addFinanceTransaction,
      enrollStudentInCourse,
      addCourse,
      updateRolePermission,
      assignStaffRole,
      updateSecurityPolicies,
      createGuestAccount,
      toggleGuestAccount,
      toggleScheduledJob,
      markScheduledJobRun,
      resolvePrepRequest,
      addStudentGrade,
      bulkAddGrades,
      setStudentAttendance,
      awardStudentAchievement,
      notifyStudentPaymentReminder,
      createAssignment,
      submitHomework,
      reviewHomework,
      redeemMerchItem,
      requestClassroomPrep,
      authUser,
      currentRole,
      getSectionPermission,
      loginUser,
      registerStaffUser,
      logoutUser,
      updateStaffPassword,
      updateStudentPassword,
      resetDemo,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      classrooms,
      computers,
      softwareCatalog,
      profiles,
      courses,
      students,
      schedule,
      tasks,
      auditLogs,
      staff,
      financeTransactions,
      roles,
      grades,
      attendance,
      achievements,
      assignments,
      submissions,
      merchOrders,
      prepRequests,
      securityPolicies,
      guestAccounts,
      scheduledJobs,
      complianceReports,
      aiMessages,
      rbacNotice,
      clearRbacNotice,
      section,
      selectedClassroomId,
      selectedComputerId,
      selectedStudentId,
      theme,
      aiOpen,
      mobileMenuOpen,
      pollingActive,
      isScanningCompliance,
      pendingModalProposal,
      authUser,
      currentRole,
      getSectionPermission,
      loginUser,
      registerStaffUser,
      logoutUser,
      updateStaffPassword,
      updateStudentPassword,
      openSection,
      openHome,
      openDashboard,
      openClassroom,
      openComputer,
      openStudent,
      toggleTheme,
      recordStudentPayment,
      payStaffSalary,
      addFinanceTransaction,
      enrollStudentInCourse,
      addCourse,
      updateRolePermission,
      assignStaffRole,
      updateSecurityPolicies,
      createGuestAccount,
      toggleGuestAccount,
      toggleScheduledJob,
      markScheduledJobRun,
      resolvePrepRequest,
      addStudentGrade,
      bulkAddGrades,
      setStudentAttendance,
      awardStudentAchievement,
      notifyStudentPaymentReminder,
      createAssignment,
      submitHomework,
      reviewHomework,
      redeemMerchItem,
      requestClassroomPrep,
    ]
  );

  return (
    <AppContext.Provider value={value}>
      <TelemetryContext.Provider value={telemetryValue}>{children}</TelemetryContext.Provider>
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp должен вызываться внутри AppProvider');
  return ctx;
}

export function useTelemetry(): TelemetryContextValue {
  return useContext(TelemetryContext);
}

export function useComputerCpuLoad(computerId: string, fallbackCpuLoad: number): number {
  const { cpuLoadMap } = useTelemetry();
  return cpuLoadMap[computerId] ?? fallbackCpuLoad;
}
