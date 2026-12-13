import React, { useState } from 'react';
import { FileSpreadsheet, Upload, X } from 'lucide-react';
import { parseScheduleCsv, SAMPLE_SCHEDULE_CSV } from '../../engine/csvImport';
import { useApp } from '../../store/AppContext';
import { Modal } from '../common/Modal';

interface CsvImportModalProps {
  open: boolean;
  onClose: () => void;
}

export const CsvImportModal: React.FC<CsvImportModalProps> = ({ open, onClose }) => {
  const { classrooms, courses, students, computers, addScheduleItems } = useApp();
  const [csvText, setCsvText] = useState(SAMPLE_SCHEDULE_CSV);
  const [errors, setErrors] = useState<string[]>([]);

  if (!open) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCsvText(reader.result);
      }
    };
    reader.readAsText(file, 'UTF-8');
  };

  const handleImport = () => {
    const result = parseScheduleCsv(csvText, { classrooms, courses, students, computers });
    if (result.errors.length > 0 && result.items.length === 0) {
      setErrors(result.errors);
      return;
    }
    setErrors(result.errors);
    if (result.items.length > 0) {
      addScheduleItems(result.items);
      if (result.errors.length === 0) {
        onClose();
      }
    }
  };

  return (
    <Modal open={open} onClose={onClose} titleId="csv-import-modal-title" maxWidthClass="max-w-2xl">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
        <div className="flex items-center gap-2.5">
          <FileSpreadsheet className="h-5 w-5 text-[var(--accent-primary)]" />
          <h2 id="csv-import-modal-title" className="text-base font-semibold text-[var(--text-primary)]">
            Импорт расписания из CSV / Excel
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

      <div className="space-y-4 overflow-y-auto p-5 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-[var(--text-secondary)]">
            Формат: <code className="font-mono">day;startTime;endTime;classroom;course;studentLogin;hostname</code>
          </span>
          <label
            htmlFor="csv-file-upload"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-recessed)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--border-subtle)]"
          >
            <Upload className="h-3.5 w-3.5" />
            Загрузить .csv файл
            <input
              id="csv-file-upload"
              name="csv-file-upload"
              type="file"
              accept=".csv,.txt"
              onChange={handleFileUpload}
              className="sr-only"
            />
          </label>
        </div>

        <textarea
          id="csv-schedule-textarea"
          name="csv-schedule-textarea"
          aria-label="Содержимое CSV-расписания"
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          rows={7}
          spellCheck={false}
          className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus-visible:outline-none"
        />

          {errors.length > 0 && (
            <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-xs text-red-800 dark:border-red-500/30 dark:bg-red-950/30 dark:text-red-300">
              {errors.map((err, i) => (
                <div key={i}>• {err}</div>
              ))}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-recessed)]"
            >
              Закрыть
            </button>
            <button
              type="button"
              onClick={handleImport}
              className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
            >
              Импортировать в расписание
            </button>
          </div>
        </div>
    </Modal>
  );
};
