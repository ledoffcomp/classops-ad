import React, { useState } from 'react';
import { FolderOpen, PackagePlus, Terminal, X } from 'lucide-react';
import { buildInstallSoftwareProposal } from '../../engine/taskSimulator';
import { useApp } from '../../store/AppContext';
import type { Computer } from '../../types/domain';
import { SoftwareIcon } from '../common/BrandIcons';
import { Modal } from '../common/Modal';

interface InstallSoftwareModalProps {
  open: boolean;
  onClose: () => void;
  targetComputers: Computer[];
}

export const InstallSoftwareModal: React.FC<InstallSoftwareModalProps> = ({
  open,
  onClose,
  targetComputers,
}) => {
  const { softwareCatalog, proposeAction } = useApp();
  const [selectedSwId, setSelectedSwId] = useState(softwareCatalog[0]?.id ?? '');
  const [userAccount, setUserAccount] = useState(
    targetComputers[0]?.currentUser ?? targetComputers[0]?.cachedUsers[0] ?? 'm.sokolova'
  );

  if (!open) return null;

  const selectedSw = softwareCatalog.find((s) => s.id === selectedSwId) ?? softwareCatalog[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSw || targetComputers.length === 0) return;
    const proposal = buildInstallSoftwareProposal(
      targetComputers,
      selectedSw,
      selectedSw.installScope === 'user' ? userAccount : undefined
    );
    onClose();
    proposeAction({
      ...proposal,
      initiator: 'manual',
    });
  };

  return (
    <Modal open={open} onClose={onClose} titleId="install-software-modal-title" maxWidthClass="max-w-lg">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
        <div className="flex items-center gap-2.5">
          <PackagePlus className="h-5 w-5 text-[var(--accent-primary)]" />
          <h2 id="install-software-modal-title" className="text-base font-semibold text-[var(--text-primary)]">
            Установить ПО из каталога
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть окно"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-recessed)] hover:text-[var(--text-primary)]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto p-5 text-sm">
          <div>
            <div className="text-xs text-[var(--text-muted)]">Целевые станции ({targetComputers.length}):</div>
            <div className="mt-1 font-mono text-xs text-[var(--text-primary)]">
              {targetComputers.slice(0, 5).map((c) => c.hostname).join(', ')}
              {targetComputers.length > 5 ? ` и ещё ${targetComputers.length - 5}` : ''}
            </div>
          </div>

          <div>
            <label
              htmlFor="modal-install-sw-select"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Дистрибутив из локального репозитория
            </label>
            <select
              id="modal-install-sw-select"
              name="modal-install-sw-select"
              value={selectedSwId}
              onChange={(e) => setSelectedSwId(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
            >
              {softwareCatalog.map((sw) => (
                <option key={sw.id} value={sw.id}>
                  {sw.name} v{sw.version} ({sw.installScope === 'machine' ? 'Системная' : 'Пользовательская'})
                </option>
              ))}
            </select>
          </div>

          {selectedSw && (
            <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-recessed)] p-3.5 text-xs">
              <div className="flex items-center gap-2.5">
                <SoftwareIcon catalogId={selectedSw.id} name={selectedSw.name} size={28} />
                <div>
                  <div className="font-semibold text-[var(--text-primary)]">{selectedSw.name}</div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    v{selectedSw.version} · {selectedSw.category} · {selectedSw.sizeLabel}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <FolderOpen className="h-3.5 w-3.5 shrink-0 text-blue-500" />
                <span className="truncate font-mono text-[var(--text-primary)]">{selectedSw.uncPath}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Terminal className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                <span className="truncate font-mono text-[var(--text-secondary)]">
                  {selectedSw.silentInstallArgs}
                </span>
              </div>
            </div>
          )}

          {selectedSw?.installScope === 'user' && (
            <div>
              <label
                htmlFor="modal-install-user-account"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Профиль пользователя AD (user-scope установка)
              </label>
              <input
                id="modal-install-user-account"
                name="modal-install-user-account"
                type="text"
                value={userAccount}
                onChange={(e) => setUserAccount(e.target.value)}
                placeholder="Например: m.sokolova"
                className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)]"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-recessed)]"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
            >
              Сформировать скрипт установки
            </button>
          </div>
        </form>
    </Modal>
  );
};
