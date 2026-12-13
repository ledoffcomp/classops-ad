import React, { useState } from 'react';
import { Layers, ShieldCheck, X } from 'lucide-react';
import { buildApplyProfileProposal } from '../../engine/taskSimulator';
import { useApp } from '../../store/AppContext';
import type { Computer } from '../../types/domain';
import { SoftwareIcon } from '../common/BrandIcons';
import { Modal } from '../common/Modal';

interface ApplyProfileModalProps {
  open: boolean;
  onClose: () => void;
  targetComputers: Computer[];
  defaultProfileId?: string;
}

export const ApplyProfileModal: React.FC<ApplyProfileModalProps> = ({
  open,
  onClose,
  targetComputers,
  defaultProfileId,
}) => {
  const { profiles, softwareCatalog, proposeAction } = useApp();
  const [selectedProfileId, setSelectedProfileId] = useState(
    defaultProfileId ?? profiles[0]?.id ?? ''
  );

  if (!open) return null;

  const selectedProfile = profiles.find((p) => p.id === selectedProfileId) ?? profiles[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProfile || targetComputers.length === 0) return;
    const proposal = buildApplyProfileProposal(targetComputers, selectedProfile, softwareCatalog);
    onClose();
    proposeAction({
      ...proposal,
      initiator: 'manual',
    });
  };

  return (
    <Modal open={open} onClose={onClose} titleId="apply-profile-modal-title" maxWidthClass="max-w-lg">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
        <div className="flex items-center gap-2.5">
          <Layers className="h-5 w-5 text-[var(--accent-primary)]" />
          <h2 id="apply-profile-modal-title" className="text-base font-semibold text-[var(--text-primary)]">
            Применить профиль ПО курса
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
            <div className="text-xs text-[var(--text-muted)]">
              Целевых компьютеров: {targetComputers.length}
            </div>
            <div className="mt-1 font-mono text-xs text-[var(--text-primary)]">
              {targetComputers.slice(0, 5).map((c) => c.hostname).join(', ')}
              {targetComputers.length > 5 ? ` и ещё ${targetComputers.length - 5}` : ''}
            </div>
          </div>

          <div>
            <label
              htmlFor="modal-apply-profile-select"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Выберите профиль (бандл ПО и прав)
            </label>
            <select
              id="modal-apply-profile-select"
              name="modal-apply-profile-select"
              value={selectedProfileId}
              onChange={(e) => setSelectedProfileId(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
            >
              {profiles.map((prof) => (
                <option key={prof.id} value={prof.id}>
                  {prof.name}
                </option>
              ))}
            </select>
          </div>

          {selectedProfile && (
            <div className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-recessed)] p-3.5 text-xs">
              <p className="text-[var(--text-secondary)]">{selectedProfile.description}</p>
              <div>
                <div className="mb-1.5 font-medium text-[var(--text-primary)]">Состав ПО:</div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedProfile.softwareIds.map((id) => {
                    const sw = softwareCatalog.find((s) => s.id === id);
                    return (
                      <span
                        key={id}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px]"
                      >
                        <SoftwareIcon catalogId={id} name={sw?.name} size={14} />
                        {sw?.name ?? id}
                      </span>
                    );
                  })}
                </div>
              </div>
              {selectedProfile.requiredLocalGroups.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="font-medium text-[var(--text-primary)]">Локальные группы: </span>
                  <span className="font-mono text-[var(--text-secondary)]">
                    {selectedProfile.requiredLocalGroups.join(', ')}
                  </span>
                </div>
              )}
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
              Сформировать скрипт развертывания
            </button>
          </div>
        </form>
    </Modal>
  );
};
