import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import type { FieldDef, ResourceDef } from '@shared/types';
import { api } from '../lib/api';
import { AdminPageHeader, useAdmin } from './AdminApp';
import { FieldInput, inputClass, parseLines, parseRows } from './fields';

type Row = Record<string, unknown>;

function defaultsFor(resource: ResourceDef): Row {
  const values: Row = {};
  for (const field of resource.fields) {
    if (field.type === 'kv' || field.type === 'lines') values[field.name] = [];
    else if (field.type === 'boolean') values[field.name] = field.default ?? 1;
    else values[field.name] = field.default ?? (field.type === 'number' ? 0 : '');
  }
  return values;
}

function cellValue(row: Row, field: FieldDef | undefined, name: string) {
  const raw = row[name];
  if (field?.type === 'boolean') {
    const on = raw === 1 || raw === '1' || raw === true;
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wider ${
          on ? 'bg-mint/12 text-mint' : 'bg-white/5 text-white/40'
        }`}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${on ? 'bg-mint' : 'bg-white/30'}`} />
        {on ? 'Live' : 'Hidden'}
      </span>
    );
  }
  if (field?.type === 'image') {
    return raw ? (
      <img src={String(raw)} alt="" className="h-9 w-9 rounded-md border border-line/70 object-cover" />
    ) : (
      <span className="text-white/25">—</span>
    );
  }
  if (field?.type === 'select' && field.options) {
    const match = field.options.find((option) => option.value === String(raw));
    if (match) return match.label;
  }
  if (raw === null || raw === undefined || raw === '') return <span className="text-white/25">—</span>;
  const text = String(raw);
  return text.length > 72 ? `${text.slice(0, 72)}…` : text;
}

export default function ResourcePage() {
  const { resource: key = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { schema } = useAdmin();
  const resource = schema.resources.find((item) => item.key === key);

  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Row | null>(null);
  const [values, setValues] = useState<Row>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const listFields = useMemo(() => {
    if (!resource) return [] as { name: string; field?: FieldDef }[];
    return resource.listFields.map((name) => ({
      name,
      field: resource.fields.find((field) => field.name === name),
    }));
  }, [resource]);

  const load = useCallback(
    async (search = '') => {
      if (!key) return;
      setLoading(true);
      try {
        const result = await api.get<{ items: Row[] }>(
          `/api/admin/${key}${search ? `?q=${encodeURIComponent(search)}` : ''}`,
        );
        setRows(result.items);
        setError(null);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : 'Could not load entries.');
      } finally {
        setLoading(false);
      }
    },
    [key],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const openNew = useCallback(() => {
    if (!resource) return;
    setEditing({});
    setValues(defaultsFor(resource));
    setError(null);
    setNotice(null);
  }, [resource]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      openNew();
      setSearchParams({}, { replace: true });
    }
  }, [openNew, searchParams, setSearchParams]);

  async function openEdit(id: number) {
    setError(null);
    setNotice(null);
    try {
      const result = await api.get<{ item: Row }>(`/api/admin/${key}/${id}`);
      setEditing(result.item);
      const next: Row = { ...result.item };
      for (const field of resource?.fields ?? []) {
        if (field.type === 'kv') next[field.name] = parseRows(result.item[field.name]);
        if (field.type === 'lines') next[field.name] = parseLines(result.item[field.name]);
        if (field.type === 'password') next[field.name] = '';
      }
      setValues(next);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Could not load the entry.');
    }
  }

  async function save() {
    if (!resource) return;
    setSaving(true);
    setError(null);
    try {
      const payload: Row = {};
      for (const field of resource.fields) {
        if (field.type === 'password' && !values[field.name]) continue;
        if (field.readOnly && editing?.id) continue;
        if (field.type === 'number') payload[field.name] = Number(values[field.name] ?? 0);
        else if (field.type === 'boolean') payload[field.name] = values[field.name] ? 1 : 0;
        else if (field.type === 'kv') payload[field.name] = parseRows(values[field.name]);
        else if (field.type === 'lines') payload[field.name] = parseLines(values[field.name]);
        else payload[field.name] = values[field.name] ?? '';
      }

      if (editing?.id) {
        await api.put(`/api/admin/${key}/${editing.id}`, payload);
        setNotice(`${resource.singular} updated.`);
      } else {
        await api.post(`/api/admin/${key}`, payload);
        setNotice(`${resource.singular} created.`);
      }
      setEditing(null);
      await load(query);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save the entry.');
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: number) {
    if (!resource) return;
    if (!window.confirm(`Delete this ${resource.singular.toLowerCase()}? This cannot be undone.`)) return;
    try {
      await api.delete(`/api/admin/${key}/${id}`);
      setNotice(`${resource.singular} deleted.`);
      await load(query);
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Could not delete the entry.');
    }
  }

  if (!resource) {
    return <p className="text-sm text-white/50">Unknown content type.</p>;
  }

  return (
    <>
      <AdminPageHeader
        title={resource.label}
        description={resource.description}
        action={
          <button type="button" onClick={openNew} className="btn-primary text-sm">
            New {resource.singular.toLowerCase()}
          </button>
        }
      />

      {error && (
        <p role="alert" className="mb-4 rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-sm text-rose-200">
          {error}
        </p>
      )}
      {notice && (
        <p className="mb-4 rounded-lg border border-mint/30 bg-mint/10 px-3 py-2 text-sm text-mint">{notice}</p>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input
          className={`${inputClass} max-w-sm`}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') void load(query);
          }}
          placeholder={`Search ${resource.label.toLowerCase()}…`}
        />
        <button type="button" onClick={() => void load(query)} className="btn-ghost text-sm">
          Search
        </button>
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              void load('');
            }}
            className="text-xs text-white/40 hover:text-mint"
          >
            Reset
          </button>
        )}
        <span className="ml-auto text-xs text-white/35">
          {rows.length} {rows.length === 1 ? 'entry' : 'entries'}
        </span>
      </div>

      <div className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-line/70 bg-white/[0.02]">
                {listFields.map((column) => (
                  <th
                    key={column.name}
                    className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/35"
                  >
                    {column.field?.label ?? column.name.replace(/_/g, ' ')}
                  </th>
                ))}
                <th className="px-4 py-3 text-right text-[10px] font-semibold uppercase tracking-[0.14em] text-white/35">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/50">
              {loading ? (
                <tr>
                  <td colSpan={listFields.length + 1} className="px-4 py-10 text-center text-white/35">
                    Loading…
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={listFields.length + 1} className="px-4 py-10 text-center text-white/35">
                    No entries yet.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={String(row.id)} className="transition hover:bg-white/[0.025]">
                    {listFields.map((column) => (
                      <td key={column.name} className="max-w-[22rem] px-4 py-3 text-white/75">
                        {cellValue(row, column.field, column.name)}
                      </td>
                    ))}
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void openEdit(Number(row.id))}
                        className="rounded-md border border-line px-2.5 py-1 text-xs text-white/65 transition hover:border-mint/50 hover:text-mint"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void remove(Number(row.id))}
                        className="ml-2 rounded-md border border-line px-2.5 py-1 text-xs text-white/45 transition hover:border-rose-400/50 hover:text-rose-300"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
          <div className="flex h-full w-full max-w-2xl flex-col border-l border-line/70 bg-coal shadow-2xl">
            <div className="flex items-center justify-between border-b border-line/70 px-5 py-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  {editing.id ? `Edit ${resource.singular.toLowerCase()}` : `New ${resource.singular.toLowerCase()}`}
                </h2>
                <p className="text-xs text-white/35">Changes are written to the live database.</p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="grid h-9 w-9 place-items-center rounded-lg border border-line text-white/50 transition hover:text-white"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                void save();
              }}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
                {resource.fields.map((field) => (
                  <div key={field.name}>
                    <label htmlFor={`field-${field.name}`} className="mb-1.5 block text-xs font-medium text-white/60">
                      {field.label}
                      {field.required && <span className="ml-1 text-mint">*</span>}
                    </label>
                    <FieldInput
                      field={field}
                      value={values[field.name]}
                      options={schema.options}
                      onChange={(value) => setValues((current) => ({ ...current, [field.name]: value }))}
                    />
                    {field.help && field.type !== 'text' && field.type !== 'slug' && (
                      <p className="mt-1 text-[11px] text-white/30">{field.help}</p>
                    )}
                  </div>
                ))}
              </div>

              {error && (
                <p className="mx-5 mb-3 rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-sm text-rose-200">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 border-t border-line/70 px-5 py-4">
                <button type="button" onClick={() => setEditing(null)} className="btn-ghost text-sm">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary text-sm disabled:opacity-60">
                  {saving ? 'Saving…' : editing.id ? 'Save changes' : `Create ${resource.singular.toLowerCase()}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
