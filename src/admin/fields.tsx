import { useRef, useState } from 'react';
import type { FieldDef } from '@shared/types';
import { api } from '../lib/api';

export type FieldValue = unknown;
export type OptionSets = Record<string, { value: string; label: string }[]>;

export function parseRows(value: unknown): { label: string; value: string }[] {
  if (Array.isArray(value)) return value as { label: string; value: string }[];
  if (typeof value !== 'string' || !value.trim()) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function parseLines(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value !== 'string' || !value.trim()) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return value.split('\n');
  }
}

const inputClass =
  'w-full rounded-xl border border-line/80 bg-ink/60 px-3.5 py-2.5 text-sm text-white/90 outline-none transition focus:border-mint/60 focus:ring-2 focus:ring-mint/15 placeholder:text-white/25';

function ImageField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    try {
      const result = await api.upload<{ url: string }>('/api/admin/upload', file);
      onChange(result.url);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Upload failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-start gap-3">
        <div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-xl border border-line/80 bg-ink/70">
          {value ? (
            <img src={value} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="text-[10px] uppercase tracking-widest text-white/30">No image</span>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <input
            className={inputClass}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder="/art/example.svg or /media/uploads/..."
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={busy}
              className="rounded-lg border border-line bg-raised/70 px-3 py-1.5 text-xs font-medium text-white/80 transition hover:border-mint/50 hover:text-mint disabled:opacity-50"
            >
              {busy ? 'Uploading…' : 'Upload image'}
            </button>
            {value && (
              <button
                type="button"
                onClick={() => onChange('')}
                className="rounded-lg border border-line px-3 py-1.5 text-xs text-white/50 transition hover:border-rose-400/50 hover:text-rose-300"
              >
                Clear
              </button>
            )}
          </div>
          {error && <p className="text-xs text-rose-300">{error}</p>}
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/avif,image/gif,image/svg+xml"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void upload(file);
          event.target.value = '';
        }}
      />
    </div>
  );
}

interface FieldInputProps {
  field: FieldDef;
  value: FieldValue;
  options: OptionSets;
  onChange: (value: FieldValue) => void;
}

export function FieldInput({ field, value, options, onChange }: FieldInputProps) {
  const id = `field-${field.name}`;

  if (field.type === 'boolean') {
    const checked = value === 1 || value === '1' || value === true;
    return (
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(checked ? 0 : 1)}
        className={`flex h-10 w-full items-center justify-between rounded-xl border px-3.5 text-sm transition ${
          checked ? 'border-mint/50 bg-mint/10 text-mint' : 'border-line/80 bg-ink/60 text-white/50'
        }`}
      >
        <span>{checked ? 'Visible' : 'Hidden'}</span>
        <span
          className={`relative h-5 w-9 rounded-full transition ${checked ? 'bg-mint/70' : 'bg-white/15'}`}
        >
          <span
            className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${
              checked ? 'left-4.5' : 'left-0.5'
            }`}
          />
        </span>
      </button>
    );
  }

  if (field.type === 'select') {
    const list = field.optionsFrom ? options[field.optionsFrom] ?? [] : field.options ?? [];
    return (
      <select
        id={id}
        className={inputClass}
        value={value == null ? '' : String(value)}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">— none —</option>
        {list.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    );
  }

  if (field.type === 'textarea' || field.type === 'longtext') {
    return (
      <textarea
        id={id}
        className={`${inputClass} ${field.type === 'longtext' ? 'min-h-52 font-mono text-[13px]' : 'min-h-24'}`}
        value={typeof value === 'string' ? value : ''}
        onChange={(event) => onChange(event.target.value)}
        placeholder={field.help}
      />
    );
  }

  if (field.type === 'number') {
    return (
      <input
        id={id}
        type="number"
        className={inputClass}
        value={typeof value === 'number' || typeof value === 'string' ? value : 0}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    );
  }

  if (field.type === 'image') {
    return <ImageField value={typeof value === 'string' ? value : ''} onChange={onChange} />;
  }

  if (field.type === 'kv') {
    const rows = parseRows(value);
    return (
      <div className="space-y-2">
        {rows.map((row, index) => (
          <div key={index} className="flex gap-2">
            <input
              className={inputClass}
              value={row.label}
              placeholder="Label"
              onChange={(event) => {
                const next = rows.slice();
                next[index] = { ...row, label: event.target.value };
                onChange(next);
              }}
            />
            <input
              className={inputClass}
              value={row.value}
              placeholder="Value"
              onChange={(event) => {
                const next = rows.slice();
                next[index] = { ...row, value: event.target.value };
                onChange(next);
              }}
            />
            <button
              type="button"
              onClick={() => onChange(rows.filter((_, i) => i !== index))}
              className="shrink-0 rounded-lg border border-line px-2.5 text-white/40 transition hover:border-rose-400/50 hover:text-rose-300"
              aria-label="Remove row"
            >
              ×
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => onChange([...rows, { label: '', value: '' }])}
          className="rounded-lg border border-dashed border-line px-3 py-1.5 text-xs text-white/50 transition hover:border-mint/50 hover:text-mint"
        >
          + Add specification
        </button>
      </div>
    );
  }

  if (field.type === 'lines') {
    const lines = parseLines(value);
    return (
      <div className="space-y-1">
        <textarea
          id={id}
          className={`${inputClass} min-h-28`}
          value={lines.join('\n')}
          onChange={(event) => onChange(event.target.value.split('\n').filter((line) => line.trim() !== ''))}
        />
        <p className="text-xs text-white/35">One item per line.</p>
      </div>
    );
  }

  return (
    <input
      id={id}
      type={field.type === 'email' ? 'email' : field.type === 'password' ? 'password' : 'text'}
      className={inputClass}
      value={typeof value === 'string' ? value : ''}
      onChange={(event) => onChange(event.target.value)}
      placeholder={field.help ?? field.label}
      autoComplete={field.type === 'password' ? 'new-password' : 'off'}
    />
  );
}

export { inputClass };
