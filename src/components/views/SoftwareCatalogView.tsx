import React, { useState } from 'react';
import {
  Container,
  Download,
  FolderGit2,
  FolderOpen,
  Layers,
  Monitor,
  Package,
  Plus,
  ShieldBan,
  ShieldCheck,
  Terminal,
  User,
} from 'lucide-react';
import { buildApplyProfileProposal, buildInstallSoftwareProposal } from '../../engine/taskSimulator';
import { useApp } from '../../store/AppContext';
import type { Profile, SoftwareCatalogItem } from '../../types/domain';
import { SoftwareIcon } from '../common/BrandIcons';
import { AddSoftwareModal } from '../modals/AddSoftwareModal';

export const SoftwareCatalogView: React.FC = () => {
  const { softwareCatalog, profiles, classrooms, computers, proposeAction, getSectionPermission } =
    useApp();
  const canManageSoftware =
    getSectionPermission('admin') === 'full' ||
    getSectionPermission('infrastructure') === 'full';
  const [subTab, setSubTab] = useState<'catalog' | 'profiles'>('catalog');
  const [addSwOpen, setAddSwOpen] = useState(false);
  const [deployClassroomId, setDeployClassroomId] = useState(classrooms[0]?.id ?? 'aud-1');

  const handleDeploySoftware = (sw: SoftwareCatalogItem) => {
    const targetPcs = computers.filter((c) => c.classroomId === deployClassroomId);
    const prop = buildInstallSoftwareProposal(
      targetPcs,
      sw,
      sw.installScope === 'user' ? targetPcs[0]?.cachedUsers[0] ?? 'm.sokolova' : undefined
    );
    proposeAction({ ...prop, initiator: 'manual' });
  };

  const handleDeployProfile = (profile: Profile) => {
    const targetPcs = computers.filter((c) => c.classroomId === deployClassroomId);
    const prop = buildApplyProfileProposal(targetPcs, profile, softwareCatalog);
    proposeAction({ ...prop, initiator: 'manual' });
  };

  return (
    <div className="space-y-5">
      <div className="lab-page-header">
        <div>
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-[var(--text-primary)] sm:text-2xl">
            Каталог ПО и профили курсов
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Централизованный сетевой репозиторий (<code className="font-mono">\\FILESRV\SoftwareRepo$</code>) и правила изоляции AppLocker для многокурсовых ПК.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs">
            <span className="text-[var(--text-muted)]">Целевая аудитория:</span>
            <select
              id="deploy-classroom-select"
              name="deploy-classroom-select"
              aria-label="Целевая аудитория"
              value={deployClassroomId}
              onChange={(e) => setDeployClassroomId(e.target.value)}
              className="bg-transparent font-semibold text-[var(--text-primary)] focus-visible:outline-none"
            >
              {classrooms.map((c) => (
                <option key={c.id} value={c.id} className="bg-[var(--bg-surface)]">
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            disabled={!canManageSoftware}
            onClick={() => setAddSwOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Plus className="h-3.5 w-3.5" />
            Добавить дистрибутив
          </button>
        </div>
      </div>

      <div className="flex gap-1 border-b border-[var(--border-subtle)]">
        <button
          type="button"
          onClick={() => setSubTab('catalog')}
          className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-xs font-semibold ${
            subTab === 'catalog'
              ? 'border-[var(--accent-primary)] text-[var(--accent-primary)]'
              : 'border-transparent text-[var(--text-secondary)]'
          }`}
        >
          <Package className="h-3.5 w-3.5" />
          Дистрибутивы ({softwareCatalog.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('profiles')}
          className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-xs font-semibold ${
            subTab === 'profiles'
              ? 'border-[var(--accent-primary)] text-[var(--accent-primary)]'
              : 'border-transparent text-[var(--text-secondary)]'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          Профили курсов и AppLocker ({profiles.length})
        </button>
      </div>

      {subTab === 'catalog' ? (
        <div className="lab-panel overflow-hidden rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-recessed)] text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-3 font-medium">Название и категория</th>
                  <th className="px-4 py-3 font-medium">Версия</th>
                  <th className="px-4 py-3 font-medium">Область</th>
                  <th className="px-4 py-3 font-medium">Путь в File Share и ключи</th>
                  <th className="px-4 py-3 text-right font-medium">Развертывание</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {softwareCatalog.map((sw) => (
                  <tr key={sw.id} className="hover:bg-[var(--bg-recessed)]/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <SoftwareIcon catalogId={sw.id} name={sw.name} size={28} />
                        <div>
                          <div className="font-semibold text-[var(--text-primary)]">{sw.name}</div>
                          <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                            <span>{sw.category} · {sw.sizeLabel}</span>
                            {sw.requiresWsl2 && (
                              <span className="inline-flex items-center gap-0.5 rounded bg-sky-50 px-1.5 py-0.5 text-[11px] font-medium text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                                <Container className="h-2.5 w-2.5" /> WSL2
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[var(--text-secondary)]">
                      {sw.version}
                    </td>
                    <td className="px-4 py-3">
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
                        {sw.installScope === 'machine' ? 'Системная' : 'User-scope'}
                      </span>
                    </td>
                    <td className="max-w-md px-4 py-3">
                      <div className="flex items-center gap-1.5 truncate font-mono text-[11px] text-[var(--text-primary)]">
                        <FolderOpen className="h-3.5 w-3.5 shrink-0 text-blue-500" />
                        <span className="truncate">{sw.uncPath}</span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 truncate font-mono text-[11px] text-[var(--text-muted)]">
                        <Terminal className="h-3 w-3 shrink-0" />
                        <span className="truncate">{sw.silentInstallArgs}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={!canManageSoftware}
                        onClick={() => handleDeploySoftware(sw)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--accent-primary)] hover:bg-[var(--accent-soft)] disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Установить в аудиторию
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {profiles.map((prof) => (
            <div
              key={prof.id}
              className="lab-panel lab-panel-interactive flex flex-col justify-between rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
                      <Layers className="h-4 w-4 text-[var(--accent-primary)]" />
                      {prof.name}
                    </h2>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{prof.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeployProfile(prof)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Развернуть
                  </button>
                </div>

                <div>
                  <div className="text-[11px] font-medium text-[var(--text-muted)]">
                    Обязательный софт в профиле:
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {prof.softwareIds.map((swId) => {
                      const sw = softwareCatalog.find((s) => s.id === swId);
                      return (
                        <span
                          key={swId}
                          className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2 py-1 text-xs text-[var(--text-primary)]"
                        >
                          <SoftwareIcon catalogId={swId} name={sw?.name} size={15} />
                          {sw?.name ?? swId}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {prof.requiredLocalGroups.length > 0 && (
                  <div className="flex items-center gap-2 text-xs">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    <span className="text-[var(--text-secondary)]">Локальные группы:</span>
                    <span className="font-mono font-semibold text-[var(--text-primary)]">
                      {prof.requiredLocalGroups.join(', ')}
                    </span>
                  </div>
                )}

                {prof.networkShareAccess && (
                  <div className="flex items-center gap-2 text-xs">
                    <FolderGit2 className="h-4 w-4 text-blue-600" />
                    <span className="text-[var(--text-secondary)]">Сетевая папка:</span>
                    <span className="font-mono text-[var(--text-primary)]">
                      {prof.networkShareAccess}
                    </span>
                  </div>
                )}

                <div className="flex items-start gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-recessed)] p-2.5 text-[11px]">
                  <ShieldBan className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                  <div>
                    <span className="font-semibold text-[var(--text-primary)]">
                      Изоляция AppLocker (скрыто и заблокировано):{' '}
                    </span>
                    <span className="text-[var(--text-secondary)]">
                      {prof.appLockerBlockedApps.join(', ')}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <AddSoftwareModal open={addSwOpen} onClose={() => setAddSwOpen(false)} />
    </div>
  );
};
