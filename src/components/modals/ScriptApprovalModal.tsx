import React, { useEffect, useState } from 'react';
import { ShieldAlert, ShieldCheck, Terminal, X, Pencil, CheckCircle2, Ban } from 'lucide-react';
import { evaluateScriptGuardrails } from '../../engine/guardrails';
import { useApp } from '../../store/AppContext';
import { RiskBadge } from '../common/Badges';
import { Modal } from '../common/Modal';

export const ScriptApprovalModal: React.FC = () => {
  const { pendingModalProposal, closeModalProposal, approveProposal, rejectProposal } = useApp();
  const [scriptText, setScriptText] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (pendingModalProposal) {
      setScriptText(pendingModalProposal.script);
      setIsEditing(false);
    }
  }, [pendingModalProposal]);

  if (!pendingModalProposal) return null;

  const liveGuardrail = evaluateScriptGuardrails(scriptText);

  const handleApprove = () => {
    approveProposal(pendingModalProposal, scriptText);
  };

  const handleReject = () => {
    rejectProposal(pendingModalProposal);
  };

  return (
    <Modal
      open={Boolean(pendingModalProposal)}
      onClose={closeModalProposal}
      titleId="approval-modal-title"
      maxWidthClass="max-w-3xl"
      zIndexClass="z-50"
    >
      <div className="flex items-start justify-between border-b border-[var(--border-subtle)] px-5 py-4">
        <div className="flex items-start gap-3">
          <div
            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
              liveGuardrail.allowed
                ? 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400'
                : 'bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400'
            }`}
          >
            {liveGuardrail.allowed ? <Terminal className="h-5 w-5" /> : <ShieldAlert className="h-5 w-5" />}
          </div>
          <div>
            <h2 id="approval-modal-title" className="text-base font-semibold text-[var(--text-primary)]">
              Подтверждение выполнения (Human-in-the-Loop)
            </h2>
            <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
              {pendingModalProposal.title}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={closeModalProposal}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] transition hover:bg-[var(--bg-recessed)] hover:text-[var(--text-primary)]"
          aria-label="Закрыть окно"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div className="grid gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-recessed)] p-3.5 text-sm sm:grid-cols-2">
            <div>
              <span className="text-xs text-[var(--text-muted)]">Целевые объекты:</span>
              <p className="mt-0.5 font-mono text-xs font-medium text-[var(--text-primary)]">
                {pendingModalProposal.targetSummary}
              </p>
            </div>
            <div className="flex flex-col items-start sm:items-end">
              <span className="text-xs text-[var(--text-muted)]">Оценка риска и защита:</span>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <RiskBadge risk={liveGuardrail.riskLevel} />
                {liveGuardrail.allowed ? (
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Guardrails: OK
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-md bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800 dark:bg-red-500/20 dark:text-red-300">
                    <Ban className="h-3.5 w-3.5" />
                    Заблокировано
                  </span>
                )}
              </div>
            </div>
            <div className="sm:col-span-2">
              <span className="text-xs text-[var(--text-muted)]">Описание изменений:</span>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {pendingModalProposal.description}
              </p>
            </div>
          </div>

          {!liveGuardrail.allowed && (
            <div className="rounded-lg border border-red-300 bg-red-50 p-3.5 text-xs text-red-800 dark:border-red-500/40 dark:bg-red-950/40 dark:text-red-300">
              <div className="font-semibold">Сработал ограничитель безопасности (Guardrails):</div>
              <ul className="mt-1 list-disc space-y-1 pl-4">
                {liveGuardrail.violations.map((v, i) => (
                  <li key={i}>{v}</li>
                ))}
              </ul>
            </div>
          )}

          {liveGuardrail.warnings.length > 0 && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-300">
              {liveGuardrail.warnings.map((w, i) => (
                <div key={i}>• {w}</div>
              ))}
            </div>
          )}

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Сгенерированный PowerShell-скрипт (WinRM / AD)
              </span>
              <button
                type="button"
                onClick={() => setIsEditing((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-recessed)] hover:text-[var(--text-primary)]"
              >
                <Pencil className="h-3.5 w-3.5" />
                {isEditing ? 'Завершить правку' : 'Редактировать скрипт'}
              </button>
            </div>

            {isEditing ? (
              <textarea
                id="approval-script-editor"
                name="approval-script-editor"
                aria-label="Редактор PowerShell-скрипта"
                value={scriptText}
                onChange={(e) => setScriptText(e.target.value)}
                rows={11}
                spellCheck={false}
                className="w-full rounded-lg border border-[var(--accent-primary)] bg-slate-950 p-3 font-mono text-xs leading-relaxed text-emerald-300 focus-visible:outline-none"
              />
            ) : (
              <pre className="max-h-72 overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-3.5 font-mono text-xs leading-relaxed text-slate-100">
                {scriptText}
              </pre>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-5 py-3.5">
          <span className="text-xs text-[var(--text-muted)]">
            Решение и хэш скрипта фиксируются в неизменяемом журнале аудита.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReject}
              className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-canvas)] hover:text-[var(--text-primary)]"
            >
              Отклонить
            </button>
            <button
              type="button"
              disabled={!liveGuardrail.allowed}
              onClick={handleApprove}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <CheckCircle2 className="h-4 w-4" />
              Разрешить и выполнить
            </button>
          </div>
        </div>
    </Modal>
  );
};
