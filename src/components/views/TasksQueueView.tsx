import React, { useState } from 'react';
import {
  Bot,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Download,
  Layers,
  Monitor,
  Power,
  Shield,
  Terminal,
  UserCog,
  Wrench,
} from 'lucide-react';
import { buildPowerActionProposal } from '../../engine/taskSimulator';
import { useApp } from '../../store/AppContext';
import { RiskBadge, TaskStatusBadge } from '../common/Badges';

export const TasksQueueView: React.FC = () => {
  const { tasks, computers, proposeAction } = useApp();
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(tasks[0]?.id ?? null);

  const getTaskIcon = (taskType: string) => {
    if (taskType.includes('install') || taskType.includes('docker')) {
      return <Download className="h-4 w-4 text-blue-500" />;
    }
    if (taskType.includes('profile')) {
      return <Layers className="h-4 w-4 text-indigo-500" />;
    }
    if (taskType.includes('wake') || taskType.includes('restart')) {
      return <Power className="h-4 w-4 text-purple-500" />;
    }
    if (taskType.includes('compliance')) {
      return <Wrench className="h-4 w-4 text-emerald-500" />;
    }
    return <Shield className="h-4 w-4 text-slate-500" />;
  };

  const getInitiatorBadge = (initiator: string) => {
    if (initiator === 'ai') {
      return (
        <span className="inline-flex items-center gap-1">
          <Bot className="h-3 w-3 text-blue-500" /> ИИ-ассистент
        </span>
      );
    }
    if (initiator === 'compliance') {
      return (
        <span className="inline-flex items-center gap-1">
          <ClipboardCheck className="h-3 w-3 text-emerald-500" /> Compliance
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1">
        <UserCog className="h-3 w-3 text-slate-500" /> Вручную
      </span>
    );
  };

  return (
    <div className="space-y-5">
      <div className="lab-page-header">
        <div>
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-[var(--text-primary)] sm:text-2xl">
            Очередь задач WinRM
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Мониторинг удаленного выполнения скриптов (<span className="font-mono">ThrottleLimit = 5</span>). Задачи для выключенных ПК переходят в статус Pending и запускаются после выхода в сеть.
          </p>
        </div>
      </div>

      {tasks.length === 0 ? (
        <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-muted)]">
          Очередь задач пуста. Запустите действие из дашборда, вкладки готовности или ИИ-ассистента.
        </div>
      ) : (
        <div className="space-y-3">
          {tasks.map((task) => {
            const pcStates = Object.values(task.perComputer);
            const total = pcStates.length || 1;
            const completed = pcStates.filter((s) => s.status === 'completed').length;
            const avgProgress =
              pcStates.length === 0
                ? 100
                : Math.round(pcStates.reduce((acc, s) => acc + s.progress, 0) / total);
            const isExpanded = expandedTaskId === task.id;
            const offlinePendingPcs = pcStates
              .filter((s) => s.status === 'pending_offline')
              .map((s) => computers.find((c) => c.id === s.computerId))
              .filter((c): c is NonNullable<typeof c> => Boolean(c));

            return (
              <div
                key={task.id}
                className="lab-panel lab-panel-interactive overflow-hidden rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-[var(--bg-recessed)]/40">
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => setExpandedTaskId(isExpanded ? null : task.id)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                    )}
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-recessed)]">
                      {getTaskIcon(task.taskType)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[var(--text-primary)]">
                          {task.title}
                        </span>
                        <TaskStatusBadge status={task.status} />
                        <RiskBadge risk={task.riskLevel} />
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
                        {getInitiatorBadge(task.initiator)}
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Monitor className="h-3 w-3" />
                          Узлов: {completed} / {pcStates.length}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                          <Clock className="h-3 w-3" />
                          {new Date(task.createdAt).toLocaleTimeString('ru-RU')}
                        </span>
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-3">
                    {offlinePendingPcs.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const prop = buildPowerActionProposal(offlinePendingPcs, 'wake_on_lan');
                          proposeAction({ ...prop, initiator: 'manual' });
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-purple-700"
                      >
                        <Power className="h-3.5 w-3.5" />
                        Включить ПК (WoL)
                      </button>
                    )}

                    <div className="w-32">
                      <div className="mb-1 flex justify-between text-[11px] text-[var(--text-muted)]">
                        <span>Прогресс</span>
                        <span className="tabular-nums font-mono font-semibold">{avgProgress}%</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-[var(--bg-recessed)]">
                        <div
                          className="h-full rounded-full bg-[var(--accent-primary)] transition-[width] duration-300"
                          style={{ width: `${avgProgress}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-recessed)]/50 p-5 space-y-4">
                    {pcStates.length > 0 && (
                      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                        {pcStates.map((ps) => (
                          <div
                            key={ps.computerId}
                            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs"
                          >
                            <div className="flex items-center justify-between">
                              <span className="inline-flex items-center gap-1.5 font-mono font-bold text-[var(--text-primary)]">
                                <Monitor className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                                {ps.hostname}
                              </span>
                              <span className="tabular-nums font-mono text-[11px] text-[var(--text-muted)]">
                                {ps.status === 'pending_offline'
                                  ? 'Ожидает (Pending)'
                                  : ps.status === 'completed'
                                  ? '100% OK'
                                  : `${ps.progress}%`}
                              </span>
                            </div>
                            <div className="mt-2 max-h-24 overflow-y-auto rounded bg-slate-950 p-2 font-mono text-[11px] leading-relaxed text-emerald-300">
                              {ps.stdout.map((line, i) => (
                                <div key={i}>{line}</div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div>
                      <div className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
                        <Terminal className="h-3.5 w-3.5" />
                        Выполняемый PowerShell-скрипт
                      </div>
                      <pre className="max-h-44 overflow-auto rounded-lg bg-slate-950 p-3 font-mono text-[11px] text-slate-200">
                        {task.script}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
