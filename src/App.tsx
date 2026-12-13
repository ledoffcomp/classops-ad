import React, { useEffect, useState } from 'react';
import { Eye, Lock, ShieldAlert, X } from 'lucide-react';
import { AiAssistantPanel } from './components/ai/AiAssistantPanel';
import { AnimatedPortalBackdrop } from './components/common/AnimatedPortalBackdrop';
import { CommandPalette } from './components/common/CommandPalette';
import { TopNavbar } from './components/layout/TopNavbar';
import { ScriptApprovalModal } from './components/modals/ScriptApprovalModal';
import { AdminControlView } from './components/views/AdminControlView';
import { AuthView } from './components/views/AuthView';
import { ClassroomDetailView } from './components/views/ClassroomDetailView';
import { ClassroomsDashboard } from './components/views/ClassroomsDashboard';
import { ComputerDetailView } from './components/views/ComputerDetailView';
import { FinanceView } from './components/views/FinanceView';
import { HomeDashboardView } from './components/views/HomeDashboardView';
import { ProgramsView } from './components/views/ProgramsView';
import { StudentDetailView } from './components/views/StudentDetailView';
import { StudentPortalView } from './components/views/StudentPortalView';
import { TeacherPortalView } from './components/views/TeacherPortalView';
import { UsersView } from './components/views/UsersView';
import { AppProvider, useApp } from './store/AppContext';
import type { NavSection } from './types/domain';

const SECTION_ORDER: NavSection[] = [
  'home',
  'infrastructure',
  'finance',
  'programs',
  'users',
  'admin',
];

const MainWorkspace: React.FC = () => {
  const {
    section,
    selectedClassroomId,
    selectedComputerId,
    selectedStudentId,
    authUser,
    currentRole,
    getSectionPermission,
    openSection,
    rbacNotice,
    clearRbacNotice,
  } = useApp();
  const [cmdOpen, setCmdOpen] = useState(false);
  const [teacherAdminMode, setTeacherAdminMode] = useState(false);

  useEffect(() => {
    if (!authUser || authUser.portal !== 'teacher') {
      setTeacherAdminMode(false);
    }
  }, [authUser]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const renderContent = () => {
    if (selectedStudentId) {
      return <StudentDetailView />;
    }
    if (section === 'home') {
      return <HomeDashboardView />;
    }
    if (section === 'infrastructure') {
      if (selectedComputerId) return <ComputerDetailView />;
      if (selectedClassroomId) return <ClassroomDetailView />;
      return <ClassroomsDashboard />;
    }
    if (section === 'finance') return <FinanceView />;
    if (section === 'programs') return <ProgramsView />;
    if (section === 'users') return <UsersView />;
    if (section === 'admin') return <AdminControlView />;
    return <HomeDashboardView />;
  };

  if (!authUser) {
    return <AuthView />;
  }

  if (authUser.portal === 'student') {
    return <StudentPortalView />;
  }

  if (authUser.portal === 'teacher' && !teacherAdminMode) {
    return <TeacherPortalView onSwitchToAdmin={() => setTeacherAdminMode(true)} />;
  }

  const currentPermission = getSectionPermission(section);
  const canUseAi =
    getSectionPermission('admin') === 'full' ||
    getSectionPermission('infrastructure') === 'full';
  const firstAllowedSection = SECTION_ORDER.find((s) => getSectionPermission(s) !== 'none');

  return (
    <div className="noc-canvas flex min-h-dvh w-full min-w-0 flex-col text-[var(--text-primary)]">
      <AnimatedPortalBackdrop variant="admin" />
      <TopNavbar onOpenCommandPalette={() => setCmdOpen(true)} />
      <div className="flex min-w-0 flex-1">
        <main className="mx-auto w-full max-w-[1440px] min-w-0 flex-1 px-4 py-5 sm:px-6">
          {rbacNotice && (
            <div
              role="alert"
              className="mb-4 flex items-center justify-between gap-2 rounded-md border border-rose-500/35 bg-rose-500/12 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300"
            >
              <span className="flex items-center gap-2 font-medium">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                {rbacNotice}
              </span>
              <button
                type="button"
                onClick={clearRbacNotice}
                aria-label="Закрыть уведомление"
                className="rounded p-1 hover:bg-rose-500/15"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          {authUser.portal === 'teacher' && teacherAdminMode && (
            <div className="mb-4 flex items-center justify-between gap-2 rounded-md border border-[#8E00D5]/30 bg-[#8E00D5]/10 px-3.5 py-2 text-xs">
              <span className="font-medium text-[var(--text-primary)]">
                Вы переключились в административный контур (RBAC · Преподаватель)
              </span>
              <button
                type="button"
                onClick={() => setTeacherAdminMode(false)}
                className="rounded bg-[#8E00D5] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#7600b0]"
              >
                ← Вернуться в Кабинет преподавателя
              </button>
            </div>
          )}
          {currentPermission === 'none' ? (
            <div className="tabler-card mx-auto mt-10 max-w-lg p-6 text-center">
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-rose-500/10 text-rose-500">
                <Lock className="h-5 w-5" />
              </div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Доступ к разделу ограничен политикой RBAC
              </h2>
              <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                Ваша текущая роль «{currentRole?.name ?? authUser.roleTitle}» не имеет прав на
                просмотр этого раздела. Изменить права можно во вкладке «Пользователи → Роли и права RBAC».
              </p>
              {firstAllowedSection && (
                <button
                  type="button"
                  onClick={() => openSection(firstAllowedSection)}
                  className="mt-4 inline-flex h-8 items-center rounded bg-[#206bc4] px-4 text-xs font-medium text-white transition hover:bg-[#1a569d]"
                >
                  Перейти в доступный раздел
                </button>
              )}
            </div>
          ) : (
            <>
              {currentPermission === 'read' && (
                <div className="mb-4 flex items-center gap-2 rounded-md border border-blue-500/30 bg-blue-500/10 px-3.5 py-2 text-xs text-blue-700 dark:text-blue-300">
                  <Eye className="h-4 w-4 shrink-0" />
                  <span>
                    Режим <strong>«Только чтение»</strong> (RBAC · {currentRole?.name ?? authUser.roleTitle}) —
                    просмотр разрешён, критичные действия и запуск WinRM-команд ограничены.
                  </span>
                </div>
              )}
              {renderContent()}
            </>
          )}
        </main>
        {canUseAi && <AiAssistantPanel />}
      </div>
      <ScriptApprovalModal />
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <MainWorkspace />
    </AppProvider>
  );
}

export default App;
