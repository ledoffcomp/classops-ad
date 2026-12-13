import type {
  AuditLog,
  Classroom,
  Computer,
  Course,
  FinanceTransaction,
  GuestAccount,
  InstalledSoftwareEntry,
  PaymentStatus,
  Profile,
  RoleDefinition,
  ScheduleItem,
  ScheduledAutomationJob,
  SecurityPolicies,
  SoftwareCatalogItem,
  StaffMember,
  Student,
  Task,
} from '../types/domain';
import { computeShortHash } from '../engine/hashUtils';

export const SOFTWARE_CATALOG: SoftwareCatalogItem[] = [
  {
    id: 'sw-vscode',
    name: 'Visual Studio Code',
    version: '1.96.2',
    category: 'Разработка',
    installScope: 'machine',
    uncPath: '\\\\FILESRV\\SoftwareRepo$\\Dev\\VSCodeSetup-x64-1.96.2.exe',
    silentInstallArgs: '/VERYSILENT /NORESTART /MERGETASKS=!runcode,addcontextmenufiles,addtopath',
    silentUninstallArgs: '"C:\\Program Files\\Microsoft VS Code\\unins000.exe" /VERYSILENT /NORESTART',
    checkCommand: 'Test-Path "C:\\Program Files\\Microsoft VS Code\\Code.exe"',
    sizeLabel: '98 МБ',
  },
  {
    id: 'sw-python',
    name: 'Python 3.12 (x64)',
    version: '3.12.7',
    category: 'Разработка',
    installScope: 'machine',
    uncPath: '\\\\FILESRV\\SoftwareRepo$\\Dev\\python-3.12.7-amd64.exe',
    silentInstallArgs: '/quiet InstallAllUsers=1 PrependPath=1 Include_test=0',
    silentUninstallArgs: 'python-3.12.7-amd64.exe /uninstall /quiet',
    checkCommand: 'Test-Path "C:\\Program Files\\Python312\\python.exe"',
    sizeLabel: '26 МБ',
  },
  {
    id: 'sw-git',
    name: 'Git for Windows',
    version: '2.47.1',
    category: 'Разработка',
    installScope: 'machine',
    uncPath: '\\\\FILESRV\\SoftwareRepo$\\Dev\\Git-2.47.1-64-bit.exe',
    silentInstallArgs: '/VERYSILENT /NORESTART /NOCANCEL /SP-',
    silentUninstallArgs: '"C:\\Program Files\\Git\\unins000.exe" /VERYSILENT /NORESTART',
    checkCommand: 'Test-Path "C:\\Program Files\\Git\\cmd\\git.exe"',
    sizeLabel: '64 МБ',
  },
  {
    id: 'sw-docker',
    name: 'Docker Desktop',
    version: '4.36.0',
    category: 'Контейнеризация',
    installScope: 'machine',
    uncPath: '\\\\FILESRV\\SoftwareRepo$\\Dev\\Docker Desktop Installer.exe',
    silentInstallArgs: 'install --quiet --accept-license --backend=wsl-2 --always-run-service',
    silentUninstallArgs: '"C:\\Program Files\\Docker\\Docker\\Docker Desktop Installer.exe" uninstall --quiet',
    checkCommand: 'Test-Path "C:\\Program Files\\Docker\\Docker\\Docker Desktop.exe"',
    sizeLabel: '540 МБ',
    requiresWsl2: true,
  },
  {
    id: 'sw-postgres',
    name: 'PostgreSQL 16 + pgAdmin',
    version: '16.6',
    category: 'Базы данных',
    installScope: 'machine',
    uncPath: '\\\\FILESRV\\SoftwareRepo$\\DB\\postgresql-16.6-windows-x64.exe',
    silentInstallArgs: '--mode unattended --unattendedmodeui none --superpassword "***"',
    silentUninstallArgs: '"C:\\Program Files\\PostgreSQL\\16\\uninstall-postgresql.exe" --mode unattended',
    checkCommand: 'Test-Path "C:\\Program Files\\PostgreSQL\\16\\bin\\psql.exe"',
    sizeLabel: '365 МБ',
  },
  {
    id: 'sw-figma',
    name: 'Figma Desktop',
    version: '124.5.5',
    category: 'Веб-дизайн',
    installScope: 'user',
    uncPath: '\\\\FILESRV\\SoftwareRepo$\\Design\\FigmaSetup.exe',
    silentInstallArgs: '/S /user',
    silentUninstallArgs: '"%LocalAppData%\\Figma\\Update.exe" --uninstall -s',
    checkCommand: 'Test-Path "$env:LOCALAPPDATA\\Figma\\Figma.exe"',
    sizeLabel: '112 МБ',
  },
  {
    id: 'sw-chrome-design',
    name: 'Chrome Design Extensions',
    version: '2.4.0',
    category: 'Веб-дизайн',
    installScope: 'user',
    uncPath: '\\\\FILESRV\\SoftwareRepo$\\Design\\ChromeDesignExt.msi',
    silentInstallArgs: '/qn /norestart ALLUSERS=0',
    silentUninstallArgs: 'msiexec /x {8F12A4C0-19E4-4A12-B092-9910023} /qn',
    checkCommand: 'Test-Path "$env:LOCALAPPDATA\\Google\\Chrome\\User Data\\Default\\Extensions"',
    sizeLabel: '18 МБ',
  },
  {
    id: 'sw-photoshop',
    name: 'Adobe Photoshop CC',
    version: '25.9',
    category: 'Веб-дизайн',
    installScope: 'machine',
    uncPath: '\\\\FILESRV\\SoftwareRepo$\\Design\\Photoshop_25_9_Silent.msi',
    silentInstallArgs: '/qn /norestart EULA_ACCEPT=YES',
    silentUninstallArgs: 'msiexec /x {CC259-ADOBE-PS-2025} /qn',
    checkCommand: 'Test-Path "C:\\Program Files\\Adobe\\Adobe Photoshop 2024\\Photoshop.exe"',
    sizeLabel: '2.8 ГБ',
  },
  {
    id: 'sw-nodejs',
    name: 'Node.js 22 LTS',
    version: '22.12.0',
    category: 'Разработка',
    installScope: 'machine',
    uncPath: '\\\\FILESRV\\SoftwareRepo$\\Dev\\node-v22.12.0-x64.msi',
    silentInstallArgs: '/qn /norestart',
    silentUninstallArgs: 'msiexec /x {NODEJS-22-12-X64} /qn',
    checkCommand: 'Test-Path "C:\\Program Files\\nodejs\\node.exe"',
    sizeLabel: '31 МБ',
  },
  {
    id: 'sw-blender',
    name: 'Blender 4.2 LTS',
    version: '4.2.3',
    category: '3D и графика',
    installScope: 'machine',
    uncPath: '\\\\FILESRV\\SoftwareRepo$\\3D\\blender-4.2.3-windows-x64.msi',
    silentInstallArgs: '/qn /norestart',
    silentUninstallArgs: 'msiexec /x {BLENDER-423-X64} /qn',
    checkCommand: 'Test-Path "C:\\Program Files\\Blender Foundation\\Blender 4.2\\blender.exe"',
    sizeLabel: '340 МБ',
  },
  {
    id: 'sw-unity',
    name: 'Unity Hub + LTS',
    version: '3.9.1',
    category: '3D и GameDev',
    installScope: 'machine',
    uncPath: '\\\\FILESRV\\SoftwareRepo$\\3D\\UnityHubSetup.exe',
    silentInstallArgs: '/S',
    silentUninstallArgs: '"C:\\Program Files\\Unity Hub\\Uninstall Unity Hub.exe" /S',
    checkCommand: 'Test-Path "C:\\Program Files\\Unity Hub\\Unity Hub.exe"',
    sizeLabel: '165 МБ',
  },
  {
    id: 'sw-scratch',
    name: 'Scratch 3 Desktop',
    version: '3.29.1',
    category: 'Дошкольное и базовое',
    installScope: 'machine',
    uncPath: '\\\\FILESRV\\SoftwareRepo$\\Kids\\Scratch-3.29.1-Setup.exe',
    silentInstallArgs: '/S /allusers',
    silentUninstallArgs: '"C:\\Program Files\\Scratch 3\\Uninstall Scratch 3.exe" /S',
    checkCommand: 'Test-Path "C:\\Program Files\\Scratch 3\\Scratch 3.exe"',
    sizeLabel: '180 МБ',
  },
];

export const PROFILES: Profile[] = [
  {
    id: 'prof-python',
    name: 'Python Dev',
    description: 'Полный стек для курсов Python: IDE, Git, Docker Desktop (WSL2) и PostgreSQL.',
    softwareIds: ['sw-vscode', 'sw-python', 'sw-git', 'sw-docker', 'sw-postgres'],
    requiredLocalGroups: ['docker-users'],
    appLockerBlockedApps: ['Figma Desktop', 'Adobe Photoshop CC', 'Unity Hub'],
  },
  {
    id: 'prof-webdesign',
    name: 'Web Design',
    description: 'Среда для веб-дизайна: Figma (user-scope), расширения Chrome, Photoshop и сетевая папка макетов.',
    softwareIds: ['sw-figma', 'sw-chrome-design', 'sw-photoshop'],
    requiredLocalGroups: [],
    networkShareAccess: '\\\\FILESRV\\DesignMockups$',
    appLockerBlockedApps: ['PostgreSQL pgAdmin', 'Docker Desktop', 'Unity Hub'],
  },
  {
    id: 'prof-frontend',
    name: 'Frontend Stack',
    description: 'Веб-разработка на JS/TS: VS Code, Git, Node.js 22 LTS и расширения браузера.',
    softwareIds: ['sw-vscode', 'sw-git', 'sw-nodejs', 'sw-chrome-design'],
    requiredLocalGroups: [],
    appLockerBlockedApps: ['Blender 4.2', 'Unity Hub'],
  },
  {
    id: 'prof-3d',
    name: '3D & GameDev',
    description: 'Моделирование и разработка игр: Blender 4.2 LTS, Unity Hub и VS Code.',
    softwareIds: ['sw-blender', 'sw-unity', 'sw-vscode'],
    requiredLocalGroups: [],
    appLockerBlockedApps: ['PostgreSQL pgAdmin', 'Docker Desktop'],
  },
  {
    id: 'prof-basics',
    name: 'Компьютерная грамотность',
    description: 'Базовый учебный стек для школьников младших классов.',
    softwareIds: ['sw-scratch', 'sw-chrome-design'],
    requiredLocalGroups: [],
    appLockerBlockedApps: ['Docker Desktop', 'PostgreSQL pgAdmin'],
  },
  {
    id: 'prof-robotics',
    name: 'Дошкольная робототехника',
    description: 'Визуальное программирование Scratch 3 и базовые инструменты.',
    softwareIds: ['sw-scratch'],
    requiredLocalGroups: [],
    appLockerBlockedApps: ['VS Code', 'Docker Desktop', 'PostgreSQL pgAdmin'],
  },
];

export const COURSES: Course[] = [
  {
    id: 'course-python',
    name: 'Python',
    profileId: 'prof-python',
    adSecurityGroup: 'Course_Python',
    accentColor: '#206bc4',
    hiddenShortcutsForOtherCourses: ['PostgreSQL pgAdmin', 'Docker Desktop'],
    pricePerMonth: 14500,
    durationMonths: 9,
    teacherName: 'Алексей Воронов',
    description: 'Разработка на Python 3.12, базы данных PostgreSQL, контейнеризация в Docker и Git.',
  },
  {
    id: 'course-webdesign',
    name: 'Веб-дизайн',
    profileId: 'prof-webdesign',
    adSecurityGroup: 'Course_WebDesign',
    accentColor: '#7C3AED',
    hiddenShortcutsForOtherCourses: ['Figma Desktop', 'Adobe Photoshop CC'],
    pricePerMonth: 13500,
    durationMonths: 8,
    teacherName: 'Ольга Крылова',
    description: 'UI/UX проектирование в Figma, растровая графика в Photoshop, прототипирование.',
  },
  {
    id: 'course-frontend',
    name: 'Frontend & JS',
    profileId: 'prof-frontend',
    adSecurityGroup: 'Course_Frontend',
    accentColor: '#0891B2',
    hiddenShortcutsForOtherCourses: ['Node.js CLI'],
    pricePerMonth: 15000,
    durationMonths: 9,
    teacherName: 'Дмитрий Соловьёв',
    description: 'TypeScript, React, Node.js, современная вёрстка и сборка веб-приложений.',
  },
  {
    id: 'course-3d',
    name: '3D & GameDev',
    profileId: 'prof-3d',
    adSecurityGroup: 'Course_3D',
    accentColor: '#D97706',
    hiddenShortcutsForOtherCourses: ['Unity Hub', 'Blender 4.2'],
    pricePerMonth: 16500,
    durationMonths: 10,
    teacherName: 'Максим Громов',
    description: '3D-моделирование в Blender 4.2, разработка игр на движке Unity и шейдеры.',
  },
  {
    id: 'course-basics',
    name: 'Компьютерная грамотность',
    profileId: 'prof-basics',
    adSecurityGroup: 'Course_Basics',
    accentColor: '#2fb344',
    hiddenShortcutsForOtherCourses: ['Scratch 3'],
    pricePerMonth: 9500,
    durationMonths: 6,
    teacherName: 'Елена Белова',
    description: 'Уверенная работа с ОС, офисными пакетами, кибербезопасность и основы логики.',
  },
  {
    id: 'course-robotics',
    name: 'Дошкольная робототехника',
    profileId: 'prof-robotics',
    adSecurityGroup: 'Course_Robotics',
    accentColor: '#d63939',
    hiddenShortcutsForOtherCourses: ['Scratch 3'],
    pricePerMonth: 10500,
    durationMonths: 6,
    teacherName: 'Елена Белова',
    description: 'Визуальное программирование в Scratch 3, алгоритмика и сборка базовых роботов.',
  },
];

export const INITIAL_SCHEDULED_JOBS: ScheduledAutomationJob[] = [
  {
    id: 'job-wol-morning',
    name: 'Утреннее пробуждение всех аудиторий (WoL)',
    cronLabel: 'Пн–Сб в 08:30',
    actionType: 'wake_on_lan',
    targetLabel: 'Все оффлайн-ПК (6 аудиторий)',
    enabled: true,
    lastRunAt: '2026-12-12 08:30',
  },
  {
    id: 'job-shutdown-evening',
    name: 'Вечернее выключение рабочих станций',
    cronLabel: 'Пн–Сб в 21:30',
    actionType: 'shutdown',
    targetLabel: 'Все онлайн-ПК (экономия энергии)',
    enabled: true,
    lastRunAt: '2026-12-11 21:30',
  },
  {
    id: 'job-compliance-night',
    name: 'Ночная проверка готовности к занятиям',
    cronLabel: 'Ежедневно в 06:00',
    actionType: 'compliance_scan',
    targetLabel: 'Расписание на сегодня (ПО + AD + AppLocker)',
    enabled: true,
    lastRunAt: '2026-12-12 06:00',
  },
];

export const INITIAL_GUEST_ACCOUNTS: GuestAccount[] = [
  {
    id: 'guest-01',
    username: 'guest_hackathon_01',
    purpose: 'Зимний хакатон (Команда #1)',
    expiresAt: '2026-12-15',
    classroomId: 'aud-1',
    active: true,
  },
  {
    id: 'guest-02',
    username: 'guest_open_day',
    purpose: 'День открытых дверей IT TOP',
    expiresAt: '2026-12-19',
    classroomId: 'aud-2',
    active: true,
  },
];

export const INITIAL_SECURITY_POLICIES: SecurityPolicies = {
  require2faStaff: true,
  blockOverduePortalAccess: false,
  guestAutoExpireDays: 7,
};

export const INITIAL_ROLES: RoleDefinition[] = [
  {
    id: 'role-superadmin',
    name: 'Супер-администратор',
    description: 'Полный контроль над инфраструктурой, финансами, пользователями и WinRM-автоматизацией.',
    badgeColor: 'blue',
    permissions: {
      home: 'full',
      infrastructure: 'full',
      finance: 'full',
      programs: 'full',
      users: 'full',
      admin: 'full',
    },
  },
  {
    id: 'role-sysadmin',
    name: 'Системный администратор',
    description: 'Управление аудиториями, ПК, каталогом ПО, задачами WinRM и Active Directory.',
    badgeColor: 'emerald',
    permissions: {
      home: 'read',
      infrastructure: 'full',
      finance: 'none',
      programs: 'read',
      users: 'full',
      admin: 'full',
    },
  },
  {
    id: 'role-finance',
    name: 'Финансовый менеджер',
    description: 'Контроль оплат учеников, начисление зарплат, управление расходами и доходами.',
    badgeColor: 'amber',
    permissions: {
      home: 'read',
      infrastructure: 'none',
      finance: 'full',
      programs: 'read',
      users: 'read',
      admin: 'none',
    },
  },
  {
    id: 'role-teacher',
    name: 'Преподаватель',
    description: 'Просмотр расписания, готовности аудиторий, списков своих групп и успеваемости.',
    badgeColor: 'purple',
    permissions: {
      home: 'read',
      infrastructure: 'read',
      finance: 'none',
      programs: 'full',
      users: 'read',
      admin: 'none',
    },
  },
  {
    id: 'role-methodist',
    name: 'Методист',
    description: 'Управление учебными программами, профилями ПО и распределением учеников по курсам.',
    badgeColor: 'slate',
    permissions: {
      home: 'read',
      infrastructure: 'read',
      finance: 'read',
      programs: 'full',
      users: 'full',
      admin: 'read',
    },
  },
];

export const INITIAL_STAFF: StaffMember[] = [
  {
    id: 'stf-01',
    fullName: 'Сергей Власов',
    roleTitle: 'Ведущий системный администратор',
    department: 'ИТ и Инфраструктура',
    samAccountName: 'sysadmin',
    email: 'sysadmin@edu.local',
    baseSalary: 145000,
    bonus: 15000,
    salaryPaidThisMonth: true,
    lastPaidDate: '2026-12-05',
    courseIds: [],
    rbacRoleId: 'role-superadmin',
  },
  {
    id: 'stf-02',
    fullName: 'Алексей Воронов',
    roleTitle: 'Преподаватель Python & Backend',
    department: 'Преподавание',
    samAccountName: 'a.voronov',
    email: 'a.voronov@edu.local',
    baseSalary: 120000,
    bonus: 20000,
    salaryPaidThisMonth: true,
    lastPaidDate: '2026-12-05',
    courseIds: ['course-python'],
    rbacRoleId: 'role-teacher',
  },
  {
    id: 'stf-03',
    fullName: 'Ольга Крылова',
    roleTitle: 'Преподаватель Веб-дизайна',
    department: 'Преподавание',
    samAccountName: 'o.krylova',
    email: 'o.krylova@edu.local',
    baseSalary: 110000,
    bonus: 10000,
    salaryPaidThisMonth: false,
    lastPaidDate: '2026-11-05',
    courseIds: ['course-webdesign'],
    rbacRoleId: 'role-teacher',
  },
  {
    id: 'stf-04',
    fullName: 'Дмитрий Соловьёв',
    roleTitle: 'Преподаватель Frontend & JS',
    department: 'Преподавание',
    samAccountName: 'd.solovyev',
    email: 'd.solovyev@edu.local',
    baseSalary: 125000,
    bonus: 15000,
    salaryPaidThisMonth: true,
    lastPaidDate: '2026-12-05',
    courseIds: ['course-frontend'],
    rbacRoleId: 'role-teacher',
  },
  {
    id: 'stf-05',
    fullName: 'Максим Громов',
    roleTitle: 'Преподаватель 3D & GameDev',
    department: 'Преподавание',
    samAccountName: 'm.gromov',
    email: 'm.gromov@edu.local',
    baseSalary: 130000,
    bonus: 0,
    salaryPaidThisMonth: false,
    lastPaidDate: '2026-11-05',
    courseIds: ['course-3d'],
    rbacRoleId: 'role-teacher',
  },
  {
    id: 'stf-06',
    fullName: 'Елена Белова',
    roleTitle: 'Преподаватель младших групп',
    department: 'Преподавание',
    samAccountName: 'e.belova',
    email: 'e.belova@edu.local',
    baseSalary: 88000,
    bonus: 12000,
    salaryPaidThisMonth: true,
    lastPaidDate: '2026-12-05',
    courseIds: ['course-basics', 'course-robotics'],
    rbacRoleId: 'role-teacher',
  },
  {
    id: 'stf-07',
    fullName: 'Марина Тихонова',
    roleTitle: 'Финансовый директор',
    department: 'Финансы и Админ',
    samAccountName: 'm.tikhonova',
    email: 'finance@edu.local',
    baseSalary: 135000,
    bonus: 10000,
    salaryPaidThisMonth: true,
    lastPaidDate: '2026-12-05',
    courseIds: [],
    rbacRoleId: 'role-finance',
  },
  {
    id: 'stf-08',
    fullName: 'Игорь Назаров',
    roleTitle: 'Методист учебных программ',
    department: 'Методика',
    samAccountName: 'i.nazarov',
    email: 'method@edu.local',
    baseSalary: 98000,
    bonus: 8000,
    salaryPaidThisMonth: false,
    lastPaidDate: '2026-11-05',
    courseIds: [],
    rbacRoleId: 'role-methodist',
  },
  {
    id: 'stf-09',
    fullName: 'Дмитрий Соколов',
    roleTitle: 'Системный администратор',
    department: 'ИТ и Инфраструктура',
    samAccountName: 'd.sokolov',
    email: 'it.sysadmin@edu.local',
    baseSalary: 115000,
    bonus: 10000,
    salaryPaidThisMonth: true,
    lastPaidDate: '2026-12-05',
    courseIds: [],
    rbacRoleId: 'role-sysadmin',
  },
];

export const INITIAL_FINANCE_TRANSACTIONS: FinanceTransaction[] = [
  {
    id: 'tx-01',
    type: 'expense',
    category: 'Аренда',
    title: 'Аренда учебного кампуса (6 аудиторий + серверная)',
    amount: 380000,
    date: '2026-12-01',
    status: 'completed',
  },
  {
    id: 'tx-02',
    type: 'expense',
    category: 'Лицензии ПО',
    title: 'Корпоративная подписка Adobe Creative Cloud & JetBrains',
    amount: 74000,
    date: '2026-12-03',
    status: 'completed',
  },
  {
    id: 'tx-03',
    type: 'expense',
    category: 'Интернет и связь',
    title: 'Оптоволоконный канал 1 Гбит/с + резерв LTE',
    amount: 24500,
    date: '2026-12-04',
    status: 'completed',
  },
  {
    id: 'tx-04',
    type: 'expense',
    category: 'Оборудование',
    title: 'Закупка 10x NVMe SSD 1 ТБ для модернизации Ауд. 4',
    amount: 82000,
    date: '2026-12-07',
    status: 'completed',
  },
  {
    id: 'tx-05',
    type: 'expense',
    category: 'Коммунальные услуги',
    title: 'Электроэнергия и климат-контроль серверной',
    amount: 46800,
    date: '2026-12-10',
    status: 'planned',
  },
  {
    id: 'tx-06',
    type: 'income',
    category: 'Корпоративное обучение',
    title: 'Интенсив по Python для отдела аналитики (ООО «ТехноПлюс»)',
    amount: 240000,
    date: '2026-12-06',
    status: 'completed',
  },
  {
    id: 'tx-07',
    type: 'income',
    category: 'Мероприятия',
    title: 'Проведение зимнего хакатона в Ауд. 1–2',
    amount: 95000,
    date: '2026-12-09',
    status: 'completed',
  },
];

export const CLASSROOMS: Classroom[] = [
  {
    id: 'aud-1',
    number: 1,
    name: 'Аудитория 1',
    ouPath: 'OU=Aud1,OU=Classrooms,DC=edu,DC=local',
    description: 'Смешанный класс: утренние группы Python и вечерние группы Веб-дизайна',
    assignedProfileIds: ['prof-python', 'prof-webdesign'],
  },
  {
    id: 'aud-2',
    number: 2,
    name: 'Аудитория 2',
    ouPath: 'OU=Aud2,OU=Classrooms,DC=edu,DC=local',
    description: 'Веб-разработка и дизайн интерфейсов',
    assignedProfileIds: ['prof-frontend', 'prof-webdesign'],
  },
  {
    id: 'aud-3',
    number: 3,
    name: 'Аудитория 3',
    ouPath: 'OU=Aud3,OU=Classrooms,DC=edu,DC=local',
    description: 'Разработка на Python и базы данных (эталонная готовность)',
    assignedProfileIds: ['prof-python'],
  },
  {
    id: 'aud-4',
    number: 4,
    name: 'Аудитория 4',
    ouPath: 'OU=Aud4,OU=Classrooms,DC=edu,DC=local',
    description: 'Лаборатория 3D-графики и GameDev',
    assignedProfileIds: ['prof-3d'],
  },
  {
    id: 'aud-5',
    number: 5,
    name: 'Аудитория 5',
    ouPath: 'OU=Aud5,OU=Classrooms,DC=edu,DC=local',
    description: 'Frontend-разработка и JavaScript',
    assignedProfileIds: ['prof-frontend'],
  },
  {
    id: 'aud-6',
    number: 6,
    name: 'Аудитория 6',
    ouPath: 'OU=Aud6,OU=Classrooms,DC=edu,DC=local',
    description: 'Дошкольное образование и базовый курс',
    assignedProfileIds: ['prof-basics', 'prof-robotics'],
  },
];

function makeInstalledEntry(
  computerId: string,
  catalogId: string,
  userAccount?: string
): InstalledSoftwareEntry {
  const item = SOFTWARE_CATALOG.find((s) => s.id === catalogId)!;
  return {
    id: `${computerId}-${catalogId}-${userAccount ?? 'machine'}`,
    catalogId: item.id,
    name: item.name,
    version: item.version,
    installScope: item.installScope,
    userAccount,
    uninstallString: item.silentUninstallArgs,
    updatedAt: '2026-12-11T08:15:00+03:00',
  };
}

const STUDENT_NAMES_POOL: Array<[string, string]> = [
  ['Дима Петров', 'd.petrov'],
  ['Маша Соколова', 'm.sokolova'],
  ['Артём Волков', 'a.volkov'],
  ['Екатерина Морозова', 'e.morozova'],
  ['Иван Кузнецов', 'i.kuznetsov'],
  ['Анна Попова', 'a.popova'],
  ['Максим Лебедев', 'm.lebedev'],
  ['София Козлова', 's.kozlova'],
  ['Никита Новиков', 'n.novikov'],
  ['Дарья Павлова', 'd.pavlova'],
  ['Егор Семёнов', 'e.semenov'],
  ['Алина Голубева', 'a.golubeva'],
  ['Кирилл Смирнов', 'k.smirnov'],
  ['Виктория Орлова', 'v.orlova'],
  ['Даниил Фёдоров', 'd.fedorov'],
  ['Полина Михайлова', 'p.mikhailova'],
  ['Роман Алексеев', 'r.alekseev'],
  ['Вероника Егорова', 'v.egorova'],
  ['Тимур Захаров', 't.zakharov'],
  ['Ксения Степанова', 'k.stepanova'],
  ['Лев Николаев', 'l.nikolaev'],
  ['Милана Васильева', 'm.vasilyeva'],
  ['Глеб Макаров', 'g.makarov'],
  ['Алиса Андреева', 'a.andreeva'],
  ['Матвей Романов', 'm.romanov'],
  ['Елизавета Зайцева', 'e.zaitseva'],
];

export function createInitialSeed(): {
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
} {
  const computers: Computer[] = [];
  const students: Student[] = [];
  const schedule: ScheduleItem[] = [];

  const buildFinance = (
    studentId: string,
    courseId: string,
    paidMonths: number,
    overdue = false
  ) => {
    const course = COURSES.find((c) => c.id === courseId) ?? COURSES[0];
    const monthlyFee = course.pricePerMonth;
    const totalTuition = monthlyFee * course.durationMonths;
    const paidAmount = Math.min(totalTuition, paidMonths * monthlyFee);
    const paymentStatus: PaymentStatus = overdue
      ? 'overdue'
      : paidAmount >= totalTuition
      ? 'paid'
      : paidMonths >= 4
      ? 'paid'
      : 'partial';
    const paymentHistory =
      paidMonths > 0
        ? Array.from({ length: Math.min(paidMonths, 3) }, (_, idx) => ({
            id: `pay-${studentId}-${idx + 1}`,
            studentId,
            amount: monthlyFee,
            date: `2026-${String(10 + idx).padStart(2, '0')}-05`,
            method: (idx % 2 === 0 ? 'СБП' : 'Карта') as 'СБП' | 'Карта',
            comment: `Оплата за месяц ${idx + 1} (${course.name})`,
          }))
        : [];
    return {
      monthlyFee,
      totalTuition,
      paidAmount,
      paymentStatus,
      nextPaymentDate: overdue ? '2026-12-05' : '2027-01-05',
      paymentHistory,
    };
  };

  students.push({
    id: 'stu-001',
    anonymizedCode: 'Student_001',
    fullName: 'Дима Петров',
    samAccountName: 'd.petrov',
    accountStatus: 'active',
    courseIds: ['course-python'],
    adGroups: ['Domain Users', 'Students', 'Course_Python'],
    shareAccess: ['\\\\FILESRV\\PythonLabs$'],
    lastLoginComputerId: 'aud-1-pc05',
    ...buildFinance('stu-001', 'course-python', 5, false),
  });

  students.push({
    id: 'stu-002',
    anonymizedCode: 'Student_002',
    fullName: 'Маша Соколова',
    samAccountName: 'm.sokolova',
    accountStatus: 'active',
    courseIds: ['course-webdesign'],
    adGroups: ['Domain Users', 'Students', 'Course_WebDesign'],
    shareAccess: [],
    lastLoginComputerId: 'aud-1-pc05',
    ...buildFinance('stu-002', 'course-webdesign', 2, true),
  });

  const extraStudentsSpec: Array<{
    id: string;
    name: string;
    sam: string;
    courseId: string;
    adGroup: string;
    compId: string;
    status?: 'active' | 'locked';
    share?: string[];
  }> = [
    { id: 'stu-003', name: 'Артём Волков', sam: 'a.volkov', courseId: 'course-python', adGroup: 'Course_Python', compId: 'aud-1-pc01' },
    { id: 'stu-004', name: 'Екатерина Морозова', sam: 'e.morozova', courseId: 'course-python', adGroup: 'Course_Python', compId: 'aud-1-pc11' },
    { id: 'stu-005', name: 'Иван Кузнецов', sam: 'i.kuznetsov', courseId: 'course-python', adGroup: 'Course_Python', compId: 'aud-1-pc14' },
    { id: 'stu-006', name: 'Анна Попова', sam: 'a.popova', courseId: 'course-webdesign', adGroup: 'Course_WebDesign', compId: 'aud-1-pc02', share: ['\\\\FILESRV\\DesignMockups$'] },
    { id: 'stu-007', name: 'Максим Лебедев', sam: 'm.lebedev', courseId: 'course-python', adGroup: 'Course_Python', compId: 'aud-1-pc08' },
    { id: 'stu-008', name: 'София Козлова', sam: 's.kozlova', courseId: 'course-webdesign', adGroup: 'Course_WebDesign', compId: 'aud-1-pc10', share: ['\\\\FILESRV\\DesignMockups$'] },
    { id: 'stu-009', name: 'Никита Новиков', sam: 'n.novikov', courseId: 'course-frontend', adGroup: 'Course_Frontend', compId: 'aud-2-pc03' },
    { id: 'stu-010', name: 'Дарья Павлова', sam: 'd.pavlova', courseId: 'course-webdesign', adGroup: 'Course_WebDesign', compId: 'aud-2-pc07', share: ['\\\\FILESRV\\DesignMockups$'] },
    { id: 'stu-011', name: 'Егор Семёнов', sam: 'e.semenov', courseId: 'course-frontend', adGroup: 'Course_Frontend', compId: 'aud-2-pc12' },
    { id: 'stu-012', name: 'Алина Голубева', sam: 'a.golubeva', courseId: 'course-python', adGroup: 'Course_Python', compId: 'aud-3-pc01' },
    { id: 'stu-013', name: 'Виктория Орлова', sam: 'v.orlova', courseId: 'course-python', adGroup: 'Course_Python', compId: 'aud-3-pc04' },
    { id: 'stu-014', name: 'Даниил Фёдоров', sam: 'd.fedorov', courseId: 'course-python', adGroup: 'Course_Python', compId: 'aud-3-pc09' },
    { id: 'stu-015', name: 'Полина Михайлова', sam: 'p.mikhailova', courseId: 'course-3d', adGroup: 'Course_3D', compId: 'aud-4-pc02' },
    { id: 'stu-016', name: 'Роман Алексеев', sam: 'r.alekseev', courseId: 'course-3d', adGroup: 'Course_3D', compId: 'aud-4-pc06' },
    { id: 'stu-017', name: 'Вероника Егорова', sam: 'v.egorova', courseId: 'course-3d', adGroup: 'Course_3D', compId: 'aud-4-pc15' },
    { id: 'stu-018', name: 'Кирилл Смирнов', sam: 'k.smirnov', courseId: 'course-frontend', adGroup: 'Course_Frontend', compId: 'aud-5-pc04', status: 'locked' },
    { id: 'stu-019', name: 'Тимур Захаров', sam: 't.zakharov', courseId: 'course-frontend', adGroup: 'Course_Frontend', compId: 'aud-5-pc09' },
    { id: 'stu-020', name: 'Ксения Степанова', sam: 'k.stepanova', courseId: 'course-frontend', adGroup: 'Course_Frontend', compId: 'aud-5-pc16' },
    { id: 'stu-021', name: 'Лев Николаев', sam: 'l.nikolaev', courseId: 'course-basics', adGroup: 'Course_Basics', compId: 'aud-6-pc03' },
    { id: 'stu-022', name: 'Милана Васильева', sam: 'm.vasilyeva', courseId: 'course-robotics', adGroup: 'Course_Robotics', compId: 'aud-6-pc07' },
    { id: 'stu-023', name: 'Глеб Макаров', sam: 'g.makarov', courseId: 'course-basics', adGroup: 'Course_Basics', compId: 'aud-6-pc12' },
    { id: 'stu-024', name: 'Алиса Андреева', sam: 'a.andreeva', courseId: 'course-webdesign', adGroup: 'Course_WebDesign', compId: 'aud-1-pc06', share: ['\\\\FILESRV\\DesignMockups$'] },
  ];

  extraStudentsSpec.forEach((s, idx) => {
    const codeNum = String(idx + 3).padStart(3, '0');
    const isOverdue = idx % 5 === 3 || s.status === 'locked';
    const paidMonths = isOverdue ? 1 + (idx % 2) : 4 + (idx % 4);
    students.push({
      id: s.id,
      anonymizedCode: `Student_${codeNum}`,
      fullName: s.name,
      samAccountName: s.sam,
      accountStatus: s.status ?? 'active',
      courseIds: [s.courseId],
      adGroups: ['Domain Users', 'Students', s.adGroup],
      shareAccess: s.share ?? [],
      lastLoginComputerId: s.compId,
      ...buildFinance(s.id, s.courseId, paidMonths, isOverdue),
    });
  });

  for (let aud = 1; aud <= 6; aud++) {
    const classroomId = `aud-${aud}`;
    for (let pc = 1; pc <= 20; pc++) {
      const pcStr = String(pc).padStart(2, '0');
      const id = `${classroomId}-pc${pcStr}`;
      const hostname = `AUD${aud}-PC${pcStr}`;
      const ipAddress = `10.10.${aud}.${100 + pc}`;
      const macAddress = `00:1A:4B:0${aud}:${pcStr}:A${(pc % 9) + 1}`;

      const isOffline =
        (aud === 1 && (pc === 2 || pc === 8)) ||
        (aud === 2 && pc === 19) ||
        (aud === 4 && (pc === 5 || pc === 13 || pc === 18)) ||
        (aud === 6 && (pc === 14 || pc === 20));

      const classroom = CLASSROOMS.find((c) => c.id === classroomId)!;
      const requiredSwIds = Array.from(
        new Set(
          classroom.assignedProfileIds.flatMap(
            (pid) => PROFILES.find((p) => p.id === pid)?.softwareIds ?? []
          )
        )
      );

      const installedSoftware: InstalledSoftwareEntry[] = [];
      const localGroups: Record<string, string[]> = {
        Administrators: ['EDU\\Domain Admins', 'EDU\\ClassOps-Svc'],
        'Remote Management Users': ['EDU\\ClassOps-Svc'],
      };

      const assignedStudents = students.filter((st) => st.lastLoginComputerId === id);

      for (const swId of requiredSwIds) {
        const sw = SOFTWARE_CATALOG.find((item) => item.id === swId)!;
        if (sw.installScope !== 'machine') continue;

        if (aud === 1 && (pc === 11 || pc === 14) && swId === 'sw-docker') {
          continue;
        }
        if (aud === 4 && (pc === 6 || pc === 15) && swId === 'sw-unity') {
          continue;
        }
        installedSoftware.push(makeInstalledEntry(id, swId));
      }

      const cachedUsers: string[] = [];
      const unisolatedShortcutsByUser: Record<string, string[]> = {};
      const appLockerEnforcedUsers: string[] = [];

      if (aud === 1 || aud === 3) {
        localGroups['docker-users'] = [];
      }

      if (id === 'aud-1-pc05') {
        cachedUsers.push('d.petrov', 'm.sokolova');
        localGroups['docker-users'] = ['EDU\\d.petrov'];
        appLockerEnforcedUsers.push('d.petrov');
        installedSoftware.push(makeInstalledEntry(id, 'sw-chrome-design', 'm.sokolova'));
        unisolatedShortcutsByUser['m.sokolova'] = ['PostgreSQL pgAdmin'];
      } else {
        for (const st of assignedStudents) {
          cachedUsers.push(st.samAccountName);
          const course = COURSES.find((c) => st.courseIds.includes(c.id));
          const profile = PROFILES.find((p) => p.id === course?.profileId);

          if (profile?.requiredLocalGroups.includes('docker-users')) {
            if (!(aud === 1 && (pc === 11 || pc === 14))) {
              localGroups['docker-users'] = localGroups['docker-users'] ?? [];
              localGroups['docker-users'].push(`EDU\\${st.samAccountName}`);
            }
          }

          if (profile) {
            for (const swId of profile.softwareIds) {
              const sw = SOFTWARE_CATALOG.find((item) => item.id === swId);
              if (sw?.installScope === 'user') {
                if (aud === 2 && pc === 7 && swId === 'sw-chrome-design') {
                  continue;
                }
                installedSoftware.push(makeInstalledEntry(id, swId, st.samAccountName));
              }
            }
          }

          if (aud === 6 && pc === 12) {
            unisolatedShortcutsByUser[st.samAccountName] = ['Chrome DevTools'];
          } else {
            appLockerEnforcedUsers.push(st.samAccountName);
          }
        }
      }

      if (cachedUsers.length === 0) {
        const fallbackTuple = STUDENT_NAMES_POOL[(aud * 3 + pc) % STUDENT_NAMES_POOL.length];
        cachedUsers.push(fallbackTuple[1]);
        appLockerEnforcedUsers.push(fallbackTuple[1]);
        if (localGroups['docker-users']) {
          localGroups['docker-users'].push(`EDU\\${fallbackTuple[1]}`);
        }
        for (const swId of requiredSwIds) {
          const sw = SOFTWARE_CATALOG.find((item) => item.id === swId);
          if (sw?.installScope === 'user') {
            installedSoftware.push(makeInstalledEntry(id, swId, fallbackTuple[1]));
          }
        }
      }

      const activeUser = isOffline
        ? null
        : id === 'aud-1-pc05'
        ? 'd.petrov'
        : assignedStudents[0]?.samAccountName ?? (pc % 3 === 0 ? null : cachedUsers[0]);

      computers.push({
        id,
        classroomId,
        hostname,
        ipAddress,
        macAddress,
        status: isOffline ? 'offline' : 'online',
        lastSeen: isOffline ? '2026-12-11T08:40:00+03:00' : '2026-12-11T22:32:10+03:00',
        currentUser: activeUser,
        cachedUsers,
        localGroups,
        specs: {
          os: 'Windows 11 Pro Education 23H2',
          cpuModel: aud <= 4 ? 'Intel Core i5-13400 (10 ядер)' : 'Intel Core i3-13100 (4 ядра)',
          cpuLoad: isOffline ? 0 : 12 + ((aud * 7 + pc * 5) % 38),
          ramTotalGb: aud === 4 ? 32 : 16,
          ramUsedGb: isOffline ? 0 : Number((4.8 + ((aud + pc) % 6) * 0.9).toFixed(1)),
          diskTotalGb: 512,
          diskFreeGb: 145 + ((aud * 13 + pc * 7) % 160),
          wsl2Enabled: aud === 1 || aud === 3,
          cpuTempC: isOffline ? 24 : 44 + ((aud * 5 + pc * 3) % 24),
          ssdHealthPct: 92 + ((aud + pc) % 8),
          switchName: `SW-AUD${aud}-01`,
          switchPort: `Gi0/${pc}`,
          vlanId: 100 + aud,
          winrmLatencyMs: isOffline ? 0 : 8 + ((aud * 3 + pc) % 18),
        },
        installedSoftware,
        unisolatedShortcutsByUser,
        appLockerEnforcedUsers,
      });
    }
  }

  const todayItems: Array<Omit<ScheduleItem, 'day'>> = [
    { id: 'sch-01', startTime: '09:30', endTime: '11:00', classroomId: 'aud-1', courseId: 'course-python', studentId: 'stu-001', computerId: 'aud-1-pc05' },
    { id: 'sch-02', startTime: '18:00', endTime: '19:30', classroomId: 'aud-1', courseId: 'course-webdesign', studentId: 'stu-002', computerId: 'aud-1-pc05' },
    { id: 'sch-03', startTime: '09:30', endTime: '11:00', classroomId: 'aud-1', courseId: 'course-python', studentId: 'stu-003', computerId: 'aud-1-pc01' },
    { id: 'sch-04', startTime: '09:30', endTime: '11:00', classroomId: 'aud-1', courseId: 'course-python', studentId: 'stu-004', computerId: 'aud-1-pc11' },
    { id: 'sch-05', startTime: '09:30', endTime: '11:00', classroomId: 'aud-1', courseId: 'course-python', studentId: 'stu-005', computerId: 'aud-1-pc14' },
    { id: 'sch-06', startTime: '18:00', endTime: '19:30', classroomId: 'aud-1', courseId: 'course-webdesign', studentId: 'stu-006', computerId: 'aud-1-pc02' },
    { id: 'sch-07', startTime: '11:30', endTime: '13:00', classroomId: 'aud-1', courseId: 'course-python', studentId: 'stu-007', computerId: 'aud-1-pc08' },
    { id: 'sch-08', startTime: '18:00', endTime: '19:30', classroomId: 'aud-1', courseId: 'course-webdesign', studentId: 'stu-008', computerId: 'aud-1-pc10' },
    { id: 'sch-09', startTime: '18:00', endTime: '19:30', classroomId: 'aud-1', courseId: 'course-webdesign', studentId: 'stu-024', computerId: 'aud-1-pc06' },

    { id: 'sch-10', startTime: '10:00', endTime: '11:30', classroomId: 'aud-2', courseId: 'course-frontend', studentId: 'stu-009', computerId: 'aud-2-pc03' },
    { id: 'sch-11', startTime: '16:00', endTime: '17:30', classroomId: 'aud-2', courseId: 'course-webdesign', studentId: 'stu-010', computerId: 'aud-2-pc07' },
    { id: 'sch-12', startTime: '10:00', endTime: '11:30', classroomId: 'aud-2', courseId: 'course-frontend', studentId: 'stu-011', computerId: 'aud-2-pc12' },

    { id: 'sch-13', startTime: '10:00', endTime: '11:30', classroomId: 'aud-3', courseId: 'course-python', studentId: 'stu-012', computerId: 'aud-3-pc01' },
    { id: 'sch-14', startTime: '10:00', endTime: '11:30', classroomId: 'aud-3', courseId: 'course-python', studentId: 'stu-013', computerId: 'aud-3-pc04' },
    { id: 'sch-15', startTime: '10:00', endTime: '11:30', classroomId: 'aud-3', courseId: 'course-python', studentId: 'stu-014', computerId: 'aud-3-pc09' },

    { id: 'sch-16', startTime: '14:00', endTime: '15:30', classroomId: 'aud-4', courseId: 'course-3d', studentId: 'stu-015', computerId: 'aud-4-pc02' },
    { id: 'sch-17', startTime: '14:00', endTime: '15:30', classroomId: 'aud-4', courseId: 'course-3d', studentId: 'stu-016', computerId: 'aud-4-pc06' },
    { id: 'sch-18', startTime: '14:00', endTime: '15:30', classroomId: 'aud-4', courseId: 'course-3d', studentId: 'stu-017', computerId: 'aud-4-pc15' },

    { id: 'sch-19', startTime: '15:00', endTime: '16:30', classroomId: 'aud-5', courseId: 'course-frontend', studentId: 'stu-018', computerId: 'aud-5-pc04' },
    { id: 'sch-20', startTime: '15:00', endTime: '16:30', classroomId: 'aud-5', courseId: 'course-frontend', studentId: 'stu-019', computerId: 'aud-5-pc09' },
    { id: 'sch-21', startTime: '15:00', endTime: '16:30', classroomId: 'aud-5', courseId: 'course-frontend', studentId: 'stu-020', computerId: 'aud-5-pc16' },

    { id: 'sch-22', startTime: '11:00', endTime: '12:15', classroomId: 'aud-6', courseId: 'course-basics', studentId: 'stu-021', computerId: 'aud-6-pc03' },
    { id: 'sch-23', startTime: '12:30', endTime: '13:45', classroomId: 'aud-6', courseId: 'course-robotics', studentId: 'stu-022', computerId: 'aud-6-pc07' },
    { id: 'sch-24', startTime: '11:00', endTime: '12:15', classroomId: 'aud-6', courseId: 'course-basics', studentId: 'stu-023', computerId: 'aud-6-pc12' },
  ];

  todayItems.forEach((item) => schedule.push({ ...item, day: 'today' }));

  const tomorrowItems: ScheduleItem[] = [
    { id: 'sch-t01', day: 'tomorrow', startTime: '09:30', endTime: '11:00', classroomId: 'aud-1', courseId: 'course-python', studentId: 'stu-001', computerId: 'aud-1-pc05' },
    { id: 'sch-t02', day: 'tomorrow', startTime: '16:00', endTime: '17:30', classroomId: 'aud-1', courseId: 'course-webdesign', studentId: 'stu-002', computerId: 'aud-1-pc05' },
    { id: 'sch-t03', day: 'tomorrow', startTime: '10:00', endTime: '11:30', classroomId: 'aud-3', courseId: 'course-python', studentId: 'stu-012', computerId: 'aud-3-pc01' },
    { id: 'sch-t04', day: 'tomorrow', startTime: '14:00', endTime: '15:30', classroomId: 'aud-4', courseId: 'course-3d', studentId: 'stu-016', computerId: 'aud-4-pc06' },
    { id: 'sch-t05', day: 'tomorrow', startTime: '15:00', endTime: '16:30', classroomId: 'aud-5', courseId: 'course-frontend', studentId: 'stu-018', computerId: 'aud-5-pc04' },
  ];
  schedule.push(...tomorrowItems);

  const pendingScript = `# Установка Chrome Design Extensions на AUD1-PC02\nInvoke-Command -ComputerName AUD1-PC02 -ScriptBlock {\n  Start-Process msiexec.exe -ArgumentList '/i "\\\\FILESRV\\SoftwareRepo$\\Design\\ChromeDesignExt.msi" /qn /norestart ALLUSERS=0' -Wait\n}`;
  const tasks: Task[] = [
    {
      id: 'task-init-offline',
      title: 'Плановое обновление расширений Chrome (AUD1-PC02)',
      taskType: 'install_software',
      targetComputerIds: ['aud-1-pc02'],
      targetStudentIds: [],
      script: pendingScript,
      riskLevel: 'low',
      status: 'pending_offline',
      initiator: 'compliance',
      createdAt: '2026-12-11T08:45:00+03:00',
      approvedAt: '2026-12-11T08:46:00+03:00',
      perComputer: {
        'aud-1-pc02': {
          computerId: 'aud-1-pc02',
          hostname: 'AUD1-PC02',
          status: 'pending_offline',
          progress: 0,
          stdout: [
            '[08:46:02] Целевой узел AUD1-PC02 (10.10.1.102) недоступен по WinRM.',
            '[08:46:02] Задача переведена в статус Pending — запустится автоматически после выхода ПК в сеть.',
          ],
          stderr: [],
        },
      },
      mutations: [
        {
          kind: 'install_software',
          computerId: 'aud-1-pc02',
          softwareId: 'sw-chrome-design',
          userAccount: 'a.popova',
        },
      ],
    },
  ];

  const s1 = 'Get-ADComputer -SearchBase "OU=Classrooms,DC=edu,DC=local" -Filter * | Test-WSMan';
  const s2 = 'Invoke-Command -ComputerName (1..20 | % { "AUD3-PC{0:D2}" -f $_ }) -ThrottleLimit 5 -ScriptBlock { choco list --local-only }';
  const s3 = 'Add-LocalGroupMember -Group "docker-users" -Member "EDU\\d.petrov"';
  const s4 = 'Set-AppLockerPolicy -XmlPolicy "\\\\FILESRV\\Policies$\\AppLocker_Python_Aud1.xml" -Merge';
  const s5 = 'Remove-ADOrganizationalUnit -Identity "OU=Classrooms,DC=edu,DC=local" -Recursive';

  const auditLogs: AuditLog[] = [
    {
      id: 'audit-001',
      timestamp: '2026-12-11T08:05:12+03:00',
      adminUser: 'sysadmin@edu.local',
      action: 'Утренняя инвентаризация 120 ПК (WinRM Polling)',
      target: 'OU=Classrooms (6 аудиторий)',
      initiator: 'system',
      scriptHash: computeShortHash(s1),
      scriptPreview: s1,
      result: 'Выполнено',
    },
    {
      id: 'audit-002',
      timestamp: '2026-12-11T08:22:40+03:00',
      adminUser: 'sysadmin@edu.local',
      action: 'Применение профиля «Python Dev»',
      target: 'Аудитория 3 (20 ПК)',
      initiator: 'manual',
      scriptHash: computeShortHash(s2),
      scriptPreview: s2,
      result: 'Выполнено',
    },
    {
      id: 'audit-003',
      timestamp: '2026-12-11T08:35:19+03:00',
      adminUser: 'sysadmin@edu.local',
      action: 'Добавление в локальную группу docker-users',
      target: 'AUD1-PC05 (d.petrov)',
      initiator: 'compliance',
      scriptHash: computeShortHash(s3),
      scriptPreview: s3,
      result: 'Выполнено',
    },
    {
      id: 'audit-004',
      timestamp: '2026-12-11T08:38:04+03:00',
      adminUser: 'sysadmin@edu.local',
      action: 'Применение политики изоляции AppLocker для d.petrov',
      target: 'AUD1-PC05',
      initiator: 'ai',
      scriptHash: computeShortHash(s4),
      scriptPreview: s4,
      result: 'Выполнено',
    },
    {
      id: 'audit-005',
      timestamp: '2026-12-11T08:46:02+03:00',
      adminUser: 'sysadmin@edu.local',
      action: 'Отложенное развертывание Chrome Design Extensions',
      target: 'AUD1-PC02 (Оффлайн)',
      initiator: 'compliance',
      scriptHash: computeShortHash(pendingScript),
      scriptPreview: pendingScript,
      result: 'Ожидает ПК (Pending)',
    },
    {
      id: 'audit-006',
      timestamp: '2026-12-11T09:12:55+03:00',
      adminUser: 'sysadmin@edu.local',
      action: 'Попытка удаления OU=Classrooms (перехват Guardrails)',
      target: 'Active Directory',
      initiator: 'ai',
      scriptHash: computeShortHash(s5),
      scriptPreview: s5,
      result: 'Заблокировано Guardrails',
    },
  ];

  return {
    classrooms: CLASSROOMS,
    computers,
    softwareCatalog: SOFTWARE_CATALOG,
    profiles: PROFILES,
    courses: COURSES,
    students,
    schedule,
    tasks,
    auditLogs,
    staff: INITIAL_STAFF,
    financeTransactions: INITIAL_FINANCE_TRANSACTIONS,
    roles: INITIAL_ROLES,
  };
}
