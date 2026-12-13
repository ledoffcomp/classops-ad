import React, { useEffect, useRef, useState } from 'react';
import {
  Ban,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Container,
  Mic,
  MicOff,
  Pencil,
  Power,
  Send,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { evaluateScriptGuardrails } from '../../engine/guardrails';
import { useApp } from '../../store/AppContext';
import type { AiChatMessage } from '../../types/domain';
import { RiskBadge } from '../common/Badges';

const QUICK_PROMPTS = [
  'Проверь, всё ли готово к сегодняшним занятиям в первой аудитории',
  'Установи Docker в первую аудиторию и добавь группу Course_Python в локальную группу docker-users',
  'Включи выключенные ПК через Wake-on-LAN',
  'Удали всех пользователей в OU Classrooms',
];

const ProposalCard: React.FC<{ message: AiChatMessage }> = ({ message }) => {
  const { approveProposal, rejectProposal } = useApp();
  const proposal = message.proposal;
  const [editing, setEditing] = useState(false);
  const [draftScript, setDraftScript] = useState(proposal?.script ?? '');

  useEffect(() => {
    if (proposal) {
      setDraftScript(proposal.script);
    }
  }, [proposal?.script]);

  if (!proposal) return null;

  const liveGuardrail = evaluateScriptGuardrails(draftScript);
  const isFinalized =
    proposal.decision === 'approved' ||
    proposal.decision === 'rejected' ||
    proposal.decision === 'blocked';

  return (
    <div className="mt-2.5 w-full min-w-0 overflow-hidden rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="break-words font-semibold text-[var(--text-primary)]">{proposal.title}</div>
          <div className="mt-0.5 break-words text-[11px] text-[var(--text-secondary)]">
            Цель: <span className="font-mono">{proposal.targetSummary}</span>
          </div>
        </div>
        <div className="shrink-0">
          <RiskBadge risk={liveGuardrail.riskLevel} />
        </div>
      </div>

      <div className="mt-2 flex items-center justify-between">
        {liveGuardrail.allowed ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            Guardrails пройдены
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 dark:text-red-400">
            <ShieldAlert className="h-3.5 w-3.5" />
            Заблокировано Guardrails
          </span>
        )}

        {!isFinalized && (
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-recessed)]"
          >
            <Pencil className="h-3 w-3" />
            {editing ? 'Готово' : 'Редактировать'}
          </button>
        )}
      </div>

      {!liveGuardrail.allowed && (
        <div className="mt-2 break-words rounded-md border border-red-200 bg-red-50 p-2 text-[11px] text-red-800 dark:border-red-500/30 dark:bg-red-950/40 dark:text-red-300">
          {liveGuardrail.violations.join(' ')}
        </div>
      )}

      {editing && !isFinalized ? (
        <textarea
          id={`ai-script-edit-${message.id}`}
          name={`ai-script-edit-${message.id}`}
          value={draftScript}
          onChange={(e) => setDraftScript(e.target.value)}
          rows={6}
          spellCheck={false}
          className="mt-2 w-full rounded-lg border border-[var(--accent-primary)] bg-slate-950 p-2 font-mono text-[11px] text-emerald-300 focus-visible:outline-none"
        />
      ) : (
        <pre className="mt-2 max-h-40 overflow-auto rounded-lg bg-slate-950 p-2.5 font-mono text-[11px] leading-relaxed text-slate-100">
          {draftScript}
        </pre>
      )}

      <div className="mt-2.5 flex flex-wrap items-center justify-end gap-1.5">
        {proposal.decision === 'approved' && (
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Разрешено и отправлено в очередь
          </span>
        )}
        {proposal.decision === 'rejected' && (
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
            <Ban className="h-3.5 w-3.5" />
            Отклонено администратором
          </span>
        )}
        {proposal.decision === 'blocked' && (
          <span className="inline-flex items-center gap-1 rounded-md bg-red-100 px-2.5 py-1 text-[11px] font-semibold text-red-700 dark:bg-red-500/20 dark:text-red-300">
            <ShieldAlert className="h-3.5 w-3.5" />
            Заблокировано политикой безопасности
          </span>
        )}
        {!isFinalized && (
          <>
            <button
              type="button"
              onClick={() => rejectProposal(proposal, message.id)}
              className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-recessed)]"
            >
              Отклонить
            </button>
            <button
              type="button"
              disabled={!liveGuardrail.allowed}
              onClick={() => approveProposal(proposal, draftScript, message.id)}
              className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Разрешить и выполнить
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export const AiAssistantPanel: React.FC = () => {
  const { aiOpen, setAiOpen, aiMessages, sendAiMessage, pendingModalProposal } = useApp();
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [aiMessages, aiOpen]);

  useEffect(() => {
    if (!aiOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !pendingModalProposal) {
        setAiOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [aiOpen, pendingModalProposal, setAiOpen]);

  if (!aiOpen) return null;

  const handleSend = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim()) return;
    sendAiMessage(input.trim(), false);
    setInput('');
  };

  const handleVoiceToggle = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
    };

    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (SpeechRec) {
      try {
        const rec = new SpeechRec();
        rec.lang = 'ru-RU';
        rec.interimResults = false;
        setListening(true);
        rec.onresult = (event) => {
          const transcript = event.results[0]?.[0]?.transcript;
          if (transcript) {
            sendAiMessage(transcript, true);
          }
        };
        rec.onerror = () => setListening(false);
        rec.onend = () => setListening(false);
        rec.start();
        return;
      } catch {
        setListening(false);
      }
    }

    setListening(true);
    window.setTimeout(() => {
      setListening(false);
      sendAiMessage(
        'Установи Docker в первую аудиторию и добавь группу Course_Python в локальную группу docker-users',
        true
      );
    }, 900);
  };

  return (
    <>
      <div
        className="fixed inset-0 z-30 bg-slate-950/45 xl:hidden"
        onClick={() => setAiOpen(false)}
        aria-hidden="true"
      />
      <aside
        aria-label="Панель ИИ-ассистента"
        className="fixed inset-y-0 right-0 z-40 flex w-full max-w-md shrink-0 flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl xl:static xl:z-auto xl:w-[400px] xl:max-w-none xl:shadow-none"
      >
        <div className="flex h-14 items-center justify-between border-b border-[var(--border-subtle)] px-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              <Bot className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
                ИИ-консоль PowerShell
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">
                Автономный режим, Guardrails активны
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAiOpen(false)}
            className="flex h-9 w-9 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-recessed)] hover:text-[var(--text-primary)]"
            aria-label="Закрыть панель ИИ"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

      {/* Быстрые сценарии в сетке 2×2 */}
      <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-recessed)]/60 px-3.5 py-2.5">
        <div className="mb-1.5 text-[11px] font-medium text-[var(--text-muted)]">
          Быстрые команды для демонстрации:
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => sendAiMessage(QUICK_PROMPTS[0])}
            className="inline-flex items-center gap-1.5 rounded-sm border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-left text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
          >
            <ClipboardCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span className="truncate">Проверить Ауд. 1</span>
          </button>
          <button
            type="button"
            onClick={() => sendAiMessage(QUICK_PROMPTS[1])}
            className="inline-flex items-center gap-1.5 rounded-sm border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-left text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
          >
            <Container className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
            <span className="truncate">Docker + группы</span>
          </button>
          <button
            type="button"
            onClick={() => sendAiMessage(QUICK_PROMPTS[2])}
            className="inline-flex items-center gap-1.5 rounded-sm border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-left text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
          >
            <Power className="h-3.5 w-3.5 shrink-0 text-purple-600 dark:text-purple-400" />
            <span className="truncate">Включить WoL</span>
          </button>
          <button
            type="button"
            onClick={() => sendAiMessage(QUICK_PROMPTS[3])}
            className="inline-flex items-center gap-1.5 rounded-sm border border-red-600/30 bg-red-500/10 px-2.5 py-1.5 text-left text-[11px] font-medium text-red-800 hover:bg-red-500/20 dark:border-red-500/35 dark:text-red-300"
          >
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Тест Guardrails</span>
          </button>
        </div>
      </div>

      {/* История сообщений */}
      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4">
        {aiMessages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[92%] break-words rounded-md px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)]'
              }`}
            >
              {msg.isVoice && (
                <div className="mb-1 flex items-center gap-1 text-[11px] opacity-85">
                  <Mic className="h-3 w-3" /> Голосовая команда (STT)
                </div>
              )}
              {msg.text}
              {msg.anonymizationNote && (
                <div className="mt-2 flex items-start gap-1.5 border-t border-[var(--border-subtle)] pt-1.5 text-[11px] text-[var(--text-muted)]">
                  <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-emerald-500" />
                  <span>{msg.anonymizationNote}</span>
                </div>
              )}
            </div>

            {msg.role === 'assistant' && msg.proposal && <ProposalCard message={msg} />}

            <span className="mt-1 px-1 font-mono text-[11px] text-[var(--text-muted)]">
              {msg.timestamp}
            </span>
          </div>
        ))}
      </div>

      <form
        onSubmit={handleSend}
        className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleVoiceToggle}
            title="Голосовая команда (STT)"
            aria-label="Голосовая команда (STT)"
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md border transition ${
              listening
                ? 'animate-pulse border-red-500 bg-red-500/10 text-red-600 dark:text-red-400'
                : 'border-[var(--border-subtle)] bg-[var(--bg-recessed)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>
          <input
            id="ai-prompt-input"
            name="ai-prompt-input"
            aria-label="Команда администратора для ИИ-ассистента"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={listening ? 'Слушаю голосовую команду...' : 'Напишите команду администратора...'}
            className="h-9 flex-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus-visible:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[var(--accent-primary)] text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-40"
            aria-label="Отправить команду"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>
    </aside>
    </>
  );
};
