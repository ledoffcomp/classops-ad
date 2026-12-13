import React, { useState } from 'react';
import {
  Ban,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  Eye,
  Hash,
  ScrollText,
  Server,
  ShieldAlert,
  UserCog,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { Modal } from '../common/Modal';

export const AuditLogView: React.FC = () => {
  const { auditLogs } = useApp();
  const [filterResult, setFilterResult] = useState<string>('all');
  const [previewScript, setPreviewScript] = useState<{ title: string; script: string } | null>(
    null
  );

  const filtered = auditLogs.filter(
    (log) => filterResult === 'all' || log.result === filterResult
  );

  const handleExportCsv = () => {
    const header = 'Timestamp;Admin;Action;Target;Initiator;ScriptHash;Result';
    const rows = filtered.map(
      (l) =>
        `"${l.timestamp}";"${l.adminUser}";"${l.action.replace(/"/g, '""')}";"${l.target}";"${l.initiator}";"${l.scriptHash}";"${l.result}"`
    );
    const blob = new Blob(['\uFEFF' + [header, ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `classops-audit-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderInitiator = (initiator: string) => {
    if (initiator === 'ai') {
      return (
        <span className="inline-flex items-center gap-1">
          <Bot className="h-3.5 w-3.5 text-blue-500" /> ИИ
        </span>
      );
    }
    if (initiator === 'compliance') {
      return (
        <span className="inline-flex items-center gap-1">
          <ClipboardCheck className="h-3.5 w-3.5 text-emerald-500" /> Compliance
        </span>
      );
    }
    if (initiator === 'system') {
      return (
        <span className="inline-flex items-center gap-1">
          <Server className="h-3.5 w-3.5 text-slate-500" /> Система
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1">
        <UserCog className="h-3.5 w-3.5 text-indigo-500" /> Админ
      </span>
    );
  };

  const renderResultBadge = (result: string) => {
    if (result === 'Выполнено') {
      return (
        <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
          <CheckCircle2 className="h-3 w-3" /> {result}
        </span>
      );
    }
    if (result === 'Заблокировано Guardrails') {
      return (
        <span className="inline-flex items-center gap-1 rounded bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-800 dark:bg-red-500/20 dark:text-red-300">
          <ShieldAlert className="h-3 w-3" /> {result}
        </span>
      );
    }
    if (result === 'Ожидает ПК (Pending)') {
      return (
        <span className="inline-flex items-center gap-1 rounded bg-purple-50 px-2 py-0.5 text-[11px] font-medium text-purple-700 dark:bg-purple-500/15 dark:text-purple-300">
          <Clock className="h-3 w-3" /> {result}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
        <Ban className="h-3 w-3" /> {result}
      </span>
    );
  };

  return (
    <div className="space-y-5">
      <div className="lab-page-header">
        <div>
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-[var(--text-primary)] sm:text-2xl">
            Неизменяемый журнал аудита
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Все сканирования, подтверждения и отклонения администратора, заблокированные Guardrails команды и хэши скриптов.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            id="audit-result-filter"
            name="audit-result-filter"
            aria-label="Фильтр результатов аудита"
            value={filterResult}
            onChange={(e) => setFilterResult(e.target.value)}
            className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs"
          >
            <option value="all">Все результаты</option>
            <option value="Выполнено">Выполнено</option>
            <option value="Отклонено">Отклонено</option>
            <option value="Заблокировано Guardrails">Заблокировано Guardrails</option>
            <option value="Ожидает ПК (Pending)">Ожидает ПК (Pending)</option>
          </select>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)]"
          >
            <Download className="h-3.5 w-3.5" />
            Экспорт CSV
          </button>
        </div>
      </div>

      <div className="lab-panel overflow-hidden rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-recessed)] text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">Время</th>
                <th className="px-4 py-3 font-medium">Действие</th>
                <th className="px-4 py-3 font-medium">Цель</th>
                <th className="px-4 py-3 font-medium">Инициатор</th>
                <th className="px-4 py-3 font-medium">Хэш скрипта</th>
                <th className="px-4 py-3 font-medium">Результат</th>
                <th className="px-4 py-3 text-right font-medium">Скрипт</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filtered.map((log) => (
                <tr key={log.id} className="hover:bg-[var(--bg-recessed)]/50">
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-[var(--text-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {new Date(log.timestamp).toLocaleTimeString('ru-RU')}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium text-[var(--text-primary)]">
                    <div>{log.action}</div>
                    <div className="text-[11px] text-[var(--text-muted)]">{log.adminUser}</div>
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-[var(--text-secondary)]">
                    {log.target}
                  </td>
                  <td className="px-4 py-3 text-[var(--text-secondary)]">
                    {renderInitiator(log.initiator)}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-[var(--text-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <Hash className="h-3 w-3" />
                      {log.scriptHash.replace('sha256:', '')}
                    </span>
                  </td>
                  <td className="px-4 py-3">{renderResultBadge(log.result)}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewScript({ title: log.action, script: log.scriptPreview })
                      }
                      className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:bg-[var(--bg-recessed)]"
                    >
                      <Eye className="h-3 w-3" />
                      Код
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(previewScript)}
        onClose={() => setPreviewScript(null)}
        titleId="audit-script-modal-title"
        maxWidthClass="max-w-2xl"
        zIndexClass="z-50"
      >
        {previewScript && (
          <div className="p-5">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div
                id="audit-script-modal-title"
                className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]"
              >
                <ScrollText className="h-4 w-4 text-[var(--accent-primary)]" />
                {previewScript.title}
              </div>
              <button
                type="button"
                onClick={() => setPreviewScript(null)}
                className="rounded-sm border border-[var(--border-subtle)] px-2.5 py-1 text-xs text-[var(--text-muted)] hover:bg-[var(--bg-recessed)] hover:text-[var(--text-primary)]"
              >
                Закрыть
              </button>
            </div>
            <pre className="mt-3 max-h-80 overflow-auto rounded-md bg-slate-950 p-3.5 font-mono text-xs text-slate-100">
              {previewScript.script}
            </pre>
          </div>
        )}
      </Modal>
    </div>
  );
};
