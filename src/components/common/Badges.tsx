import React from 'react';
import type { ComplianceStatus, ComputerStatus, RiskLevel, TaskStatus } from '../../types/domain';

export const ComputerStatusBadge: React.FC<{ status: ComputerStatus }> = ({ status }) => {
  if (status === 'online') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-[4px] border border-emerald-600/25 bg-emerald-500/10 px-1.5 py-0.5 text-[11px] font-medium text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300">
        <span className="h-1.5 w-1.5 rounded-[2px] bg-emerald-600 dark:bg-emerald-400" />
        Онлайн
      </span>
    );
  }
  if (status === 'running_task') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-[4px] border border-[var(--accent-primary)]/30 bg-[var(--accent-soft)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--accent-primary)]">
        <span className="h-1.5 w-1.5 animate-pulse rounded-[2px] bg-[var(--accent-primary)]" />
        Задача
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
      <span className="h-1.5 w-1.5 rounded-[2px] bg-[var(--text-muted)]" />
      Оффлайн
    </span>
  );
};

export const ComplianceBadge: React.FC<{ status: ComplianceStatus }> = ({ status }) => {
  switch (status) {
    case 'OK':
      return (
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-[4px] border border-emerald-600/25 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
          Готово (OK)
        </span>
      );
    case 'Missing':
      return (
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-[4px] border border-red-600/25 bg-red-500/10 px-2 py-0.5 text-[11px] font-medium text-red-800 dark:border-red-500/35 dark:bg-red-500/15 dark:text-red-300">
          <span className="h-1.5 w-1.5 rounded-full bg-red-600 dark:bg-red-400" />
          Доустановить ПО
        </span>
      );
    case 'Warning':
      return (
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-[4px] border border-amber-600/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-900 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-600 dark:bg-amber-400" />
          Лишнее ПО / права
        </span>
      );
    case 'Offline':
      return (
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--text-muted)]" />
          ПК оффлайн
        </span>
      );
  }
};

export const RiskBadge: React.FC<{ risk: RiskLevel }> = ({ risk }) => {
  if (risk === 'low') {
    return (
      <span className="inline-flex items-center rounded-[4px] border border-emerald-600/25 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300">
        Риск: низкий
      </span>
    );
  }
  if (risk === 'medium') {
    return (
      <span className="inline-flex items-center rounded-[4px] border border-amber-600/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-900 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300">
        Риск: средний
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-[4px] border border-red-600/30 bg-red-500/10 px-2 py-0.5 text-[11px] font-medium text-red-800 dark:border-red-500/35 dark:bg-red-500/15 dark:text-red-300">
      Риск: высокий
    </span>
  );
};

export const TaskStatusBadge: React.FC<{ status: TaskStatus }> = ({ status }) => {
  const map: Record<TaskStatus, { label: string; cls: string }> = {
    pending_approval: {
      label: 'Ждёт подтверждения',
      cls: 'border-amber-600/30 bg-amber-500/10 text-amber-900 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300',
    },
    queued: {
      label: 'В очереди',
      cls: 'border-[var(--border-subtle)] bg-[var(--bg-recessed)] text-[var(--text-secondary)]',
    },
    running: {
      label: 'Выполняется',
      cls: 'border-[var(--accent-primary)]/30 bg-[var(--accent-soft)] text-[var(--accent-primary)]',
    },
    pending_offline: {
      label: 'Ожидает ПК (Pending)',
      cls: 'border-purple-600/25 bg-purple-500/10 text-purple-800 dark:border-purple-500/35 dark:bg-purple-500/15 dark:text-purple-300',
    },
    completed: {
      label: 'Выполнено',
      cls: 'border-emerald-600/25 bg-emerald-500/10 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300',
    },
    failed: {
      label: 'Ошибка',
      cls: 'border-red-600/30 bg-red-500/10 text-red-800 dark:border-red-500/35 dark:bg-red-500/15 dark:text-red-300',
    },
    rejected: {
      label: 'Отклонено',
      cls: 'border-[var(--border-subtle)] bg-[var(--bg-recessed)] text-[var(--text-muted)]',
    },
    blocked: {
      label: 'Заблокировано Guardrails',
      cls: 'border-red-600/40 bg-red-500/15 font-semibold text-red-900 dark:border-red-500/45 dark:bg-red-500/20 dark:text-red-200',
    },
  };
  const cfg = map[status];
  return (
    <span className={`inline-flex items-center rounded-[4px] border px-2 py-0.5 text-[11px] font-medium ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
};
