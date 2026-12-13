export type NavSection =
  | 'home'
  | 'infrastructure'
  | 'finance'
  | 'programs'
  | 'users'
  | 'admin';

export type PaymentStatus = 'paid' | 'partial' | 'overdue';

export interface PaymentRecord {
  id: string;
  studentId: string;
  amount: number;
  date: string;
  method: 'Карта' | 'СБП' | 'Р/С (Юрлицо)' | 'Наличные';
  comment: string;
}

export interface StaffMember {
  id: string;
  fullName: string;
  roleTitle: string;
  department: 'Преподавание' | 'ИТ и Инфраструктура' | 'Финансы и Админ' | 'Методика';
  samAccountName: string;
  email: string;
  baseSalary: number;
  bonus: number;
  salaryPaidThisMonth: boolean;
  lastPaidDate: string;
  courseIds: string[];
  rbacRoleId: string;
  password?: string;
}

export interface FinanceTransaction {
  id: string;
  type: 'income' | 'expense';
  category: string;
  title: string;
  amount: number;
  date: string;
  status: 'completed' | 'planned';
}

export type PermissionLevel = 'full' | 'read' | 'none';

export interface RoleDefinition {
  id: string;
  name: string;
  description: string;
  badgeColor: 'blue' | 'emerald' | 'amber' | 'purple' | 'slate';
  permissions: Record<NavSection, PermissionLevel>;
}

export interface AuthUser {
  portal: 'admin' | 'teacher' | 'student';
  staffId?: string;
  studentId?: string;
  fullName: string;
  email: string;
  samAccountName: string;
  rbacRoleId: string;
  roleTitle: string;
  initials: string;
}

export interface GradeRecord {
  id: string;
  studentId: string;
  courseId: string;
  date: string;
  topic: string;
  score: number;
  maxScore: number;
  teacherName: string;
  comment?: string;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  courseId: string;
  date: string;
  status: 'present' | 'late' | 'absent';
  note?: string;
}

export interface StudentAchievement {
  id: string;
  studentId: string;
  title: string;
  description: string;
  date: string;
  icon: 'trophy' | 'star' | 'flame' | 'award';
  points: number;
}

export interface HomeworkAssignment {
  id: string;
  courseId: string;
  title: string;
  description: string;
  dueDate: string;
  teacherName: string;
  materialUrl?: string;
}

export interface HomeworkSubmission {
  id: string;
  assignmentId: string;
  studentId: string;
  repoUrl: string;
  submittedAt: string;
  status: 'pending' | 'approved' | 'revision';
  score?: number;
  teacherComment?: string;
}

export interface MerchOrder {
  id: string;
  studentId: string;
  itemTitle: string;
  costXp: number;
  date: string;
}

export interface ClassroomPrepRequest {
  id: string;
  classroomId: string;
  courseId: string;
  teacherName: string;
  createdAt: string;
  status: 'open' | 'resolved';
  note: string;
}

export type ComputerStatus = 'online' | 'offline' | 'running_task';

export type InstallScope = 'machine' | 'user';

export type RiskLevel = 'low' | 'medium' | 'high';

export type ComplianceStatus = 'OK' | 'Missing' | 'Warning' | 'Offline';

export type TaskStatus =
  | 'pending_approval'
  | 'queued'
  | 'running'
  | 'pending_offline'
  | 'completed'
  | 'failed'
  | 'rejected'
  | 'blocked';

export type TaskInitiator = 'manual' | 'ai' | 'compliance';

export interface Classroom {
  id: string;
  number: number;
  name: string;
  ouPath: string;
  description: string;
  assignedProfileIds: string[];
}

export interface ComputerSpecs {
  os: string;
  cpuModel: string;
  cpuLoad: number;
  ramTotalGb: number;
  ramUsedGb: number;
  diskTotalGb: number;
  diskFreeGb: number;
  wsl2Enabled: boolean;
  cpuTempC?: number;
  ssdHealthPct?: number;
  switchName?: string;
  switchPort?: string;
  vlanId?: number;
  winrmLatencyMs?: number;
}

export interface InstalledSoftwareEntry {
  id: string;
  catalogId: string;
  name: string;
  version: string;
  installScope: InstallScope;
  userAccount?: string;
  uninstallString: string;
  updatedAt: string;
}

export interface Computer {
  id: string;
  classroomId: string;
  hostname: string;
  ipAddress: string;
  macAddress: string;
  status: ComputerStatus;
  lastSeen: string;
  currentUser: string | null;
  cachedUsers: string[];
  localGroups: Record<string, string[]>;
  specs: ComputerSpecs;
  installedSoftware: InstalledSoftwareEntry[];
  /** Список ярлыков/приложений чужих курсов, НЕ заблокированных AppLocker для конкретных логинов */
  unisolatedShortcutsByUser: Record<string, string[]>;
  /** Пользовательские настройки AppLocker (список логинов, к которым уже применена строгая политика видимости) */
  appLockerEnforcedUsers: string[];
}

export interface SoftwareCatalogItem {
  id: string;
  name: string;
  version: string;
  category: string;
  installScope: InstallScope;
  uncPath: string;
  silentInstallArgs: string;
  silentUninstallArgs: string;
  checkCommand: string;
  sizeLabel: string;
  requiresWsl2?: boolean;
}

export interface Profile {
  id: string;
  name: string;
  description: string;
  softwareIds: string[];
  requiredLocalGroups: string[];
  networkShareAccess?: string;
  appLockerBlockedApps: string[];
}

export interface CourseModule {
  id: string;
  title: string;
  hours: number;
  completed: boolean;
}

export interface Course {
  id: string;
  name: string;
  profileId: string;
  adSecurityGroup: string;
  accentColor: string;
  hiddenShortcutsForOtherCourses: string[];
  pricePerMonth: number;
  durationMonths: number;
  teacherName: string;
  description: string;
  modules?: CourseModule[];
}

export interface ScheduledAutomationJob {
  id: string;
  name: string;
  cronLabel: string;
  actionType: 'wake_on_lan' | 'shutdown' | 'compliance_scan';
  targetLabel: string;
  enabled: boolean;
  lastRunAt: string;
}

export interface GuestAccount {
  id: string;
  username: string;
  purpose: string;
  expiresAt: string;
  classroomId: string;
  active: boolean;
}

export interface SecurityPolicies {
  require2faStaff: boolean;
  blockOverduePortalAccess: boolean;
  guestAutoExpireDays: number;
}

export interface Student {
  id: string;
  anonymizedCode: string;
  fullName: string;
  samAccountName: string;
  accountStatus: 'active' | 'locked' | 'disabled';
  courseIds: string[];
  adGroups: string[];
  shareAccess: string[];
  lastLoginComputerId: string | null;
  tempPassword?: string;
  monthlyFee: number;
  totalTuition: number;
  paidAmount: number;
  paymentStatus: PaymentStatus;
  nextPaymentDate: string;
  paymentHistory: PaymentRecord[];
}

export interface ScheduleItem {
  id: string;
  day: 'today' | 'tomorrow';
  startTime: string;
  endTime: string;
  classroomId: string;
  courseId: string;
  studentId: string;
  computerId: string;
}

export interface ComplianceDiscrepancy {
  type: 'missing_software' | 'missing_group' | 'missing_share' | 'extra_shortcut' | 'account_locked' | 'computer_offline';
  label: string;
  details: string;
  softwareId?: string;
  groupName?: string;
  isLocalGroup?: boolean;
  sharePath?: string;
  shortcutName?: string;
}

export interface ComplianceReport {
  id: string;
  checkedAt: string;
  scheduleId: string;
  day: 'today' | 'tomorrow';
  timeRange: string;
  classroomId: string;
  courseId: string;
  studentId: string;
  computerId: string;
  status: ComplianceStatus;
  missingSoftware: string[];
  missingPermissions: string[];
  extraAccess: string[];
  discrepancies: ComplianceDiscrepancy[];
  summaryText: string;
}

export type TaskMutationSpec =
  | {
      kind: 'install_software';
      computerId: string;
      softwareId: string;
      userAccount?: string;
    }
  | {
      kind: 'uninstall_software';
      computerId: string;
      softwareId: string;
      userAccount?: string;
    }
  | {
      kind: 'apply_profile';
      computerId: string;
      profileId: string;
    }
  | {
      kind: 'wake_on_lan';
      computerId: string;
    }
  | {
      kind: 'restart_computer';
      computerId: string;
    }
  | {
      kind: 'shutdown_computer';
      computerId: string;
    }
  | {
      kind: 'add_local_group_member';
      computerId: string;
      groupName: string;
      member: string;
    }
  | {
      kind: 'remove_local_group_member';
      computerId: string;
      groupName: string;
      member: string;
    }
  | {
      kind: 'add_ad_group';
      studentId: string;
      groupName: string;
    }
  | {
      kind: 'remove_ad_group';
      studentId: string;
      groupName: string;
    }
  | {
      kind: 'unlock_student';
      studentId: string;
    }
  | {
      kind: 'reset_student_password';
      studentId: string;
      newPassword: string;
    }
  | {
      kind: 'grant_share_access';
      studentId: string;
      sharePath: string;
    }
  | {
      kind: 'enforce_applocker';
      computerId: string;
      userAccount: string;
    };

export interface PerComputerTaskState {
  computerId: string;
  hostname: string;
  status: 'queued' | 'running' | 'pending_offline' | 'completed' | 'failed';
  progress: number;
  stdout: string[];
  stderr: string[];
}

export interface Task {
  id: string;
  title: string;
  taskType: string;
  targetComputerIds: string[];
  targetStudentIds: string[];
  script: string;
  riskLevel: RiskLevel;
  status: TaskStatus;
  initiator: TaskInitiator;
  createdAt: string;
  approvedAt?: string;
  completedAt?: string;
  perComputer: Record<string, PerComputerTaskState>;
  mutations: TaskMutationSpec[];
}

export interface AuditLog {
  id: string;
  timestamp: string;
  adminUser: string;
  action: string;
  target: string;
  initiator: TaskInitiator | 'system';
  scriptHash: string;
  scriptPreview: string;
  result: 'Выполнено' | 'В очереди' | 'Отклонено' | 'Заблокировано Guardrails' | 'Ожидает ПК (Pending)' | 'Ошибка';
}

export interface GuardrailResult {
  allowed: boolean;
  riskLevel: RiskLevel;
  violations: string[];
  warnings: string[];
}

export interface ScriptProposal {
  id: string;
  title: string;
  description: string;
  taskType: string;
  targetSummary: string;
  targetComputerIds: string[];
  targetStudentIds: string[];
  script: string;
  riskLevel: RiskLevel;
  initiator: TaskInitiator;
  mutations: TaskMutationSpec[];
  guardrail: GuardrailResult;
  decision?: 'pending' | 'approved' | 'rejected' | 'blocked';
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  isVoice?: boolean;
  anonymizationNote?: string;
  proposal?: ScriptProposal;
}
