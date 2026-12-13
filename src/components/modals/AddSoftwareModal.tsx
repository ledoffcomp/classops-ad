import React, { useState } from 'react';
import { Package, X } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import type { InstallScope } from '../../types/domain';
import { Modal } from '../common/Modal';

interface AddSoftwareModalProps {
  open: boolean;
  onClose: () => void;
}

export const AddSoftwareModal: React.FC<AddSoftwareModalProps> = ({ open, onClose }) => {
  const { addSoftwareCatalogItem } = useApp();
  const [name, setName] = useState('');
  const [version, setVersion] = useState('1.0.0');
  const [category, setCategory] = useState('Разработка');
  const [installScope, setInstallScope] = useState<InstallScope>('machine');
  const [uncPath, setUncPath] = useState('\\\\FILESRV\\SoftwareRepo$\\Custom\\Setup.msi');
  const [silentInstallArgs, setSilentInstallArgs] = useState('/qn /norestart');
  const silentUninstallArgs = 'msiexec /x {APP-GUID} /qn';
  const [checkCommand, setCheckCommand] = useState('Test-Path "C:\\Program Files\\CustomApp\\app.exe"');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addSoftwareCatalogItem({
      name: name.trim(),
      version: version.trim(),
      category,
      installScope,
      uncPath,
      silentInstallArgs,
      silentUninstallArgs,
      checkCommand,
      sizeLabel: '45 МБ',
    });
    setName('');
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} titleId="add-software-modal-title" maxWidthClass="max-w-lg">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
        <div className="flex items-center gap-2.5">
          <Package className="h-5 w-5 text-[var(--accent-primary)]" />
          <h2 id="add-software-modal-title" className="text-base font-semibold text-[var(--text-primary)]">
            Регистрация дистрибутива из File Share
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

      <form onSubmit={handleSubmit} className="space-y-3 overflow-y-auto p-5 text-sm">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="add-sw-name" className="block text-xs font-medium text-[var(--text-secondary)]">
              Название ПО
            </label>
            <input
              id="add-sw-name"
              name="add-sw-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Например: PyCharm Community"
              className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="add-sw-version" className="block text-xs font-medium text-[var(--text-secondary)]">
              Версия
            </label>
            <input
              id="add-sw-version"
              name="add-sw-version"
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-xs"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="add-sw-category" className="block text-xs font-medium text-[var(--text-secondary)]">
              Категория
            </label>
            <input
              id="add-sw-category"
              name="add-sw-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="add-sw-scope" className="block text-xs font-medium text-[var(--text-secondary)]">
              Область установки
            </label>
            <select
              id="add-sw-scope"
              name="add-sw-scope"
              value={installScope}
              onChange={(e) => setInstallScope(e.target.value as InstallScope)}
              className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-sm"
            >
              <option value="machine">Общесистемная (Machine)</option>
              <option value="user">В профиль ученика (User)</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="add-sw-unc" className="block text-xs font-medium text-[var(--text-secondary)]">
            UNC-путь на сервере
          </label>
          <input
            id="add-sw-unc"
            name="add-sw-unc"
            value={uncPath}
            onChange={(e) => setUncPath(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-xs"
          />
        </div>

        <div>
          <label htmlFor="add-sw-args" className="block text-xs font-medium text-[var(--text-secondary)]">
            Ключи тихой установки
          </label>
          <input
            id="add-sw-args"
            name="add-sw-args"
            value={silentInstallArgs}
            onChange={(e) => setSilentInstallArgs(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-xs"
          />
        </div>

        <div>
          <label htmlFor="add-sw-check" className="block text-xs font-medium text-[var(--text-secondary)]">
            Команда проверки наличия
          </label>
          <input
            id="add-sw-check"
            name="add-sw-check"
            value={checkCommand}
            onChange={(e) => setCheckCommand(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-xs"
          />
        </div>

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
            Добавить в каталог
          </button>
        </div>
      </form>
    </Modal>
  );
};
