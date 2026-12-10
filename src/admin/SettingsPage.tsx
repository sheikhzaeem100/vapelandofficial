import { useEffect, useState } from 'react';
import type { SettingsGroup, SettingsMap } from '@shared/types';
import { api } from '../lib/api';
import { AdminPageHeader, useAdmin } from './AdminApp';
import { FieldInput } from './fields';

export default function SettingsPage() {
  const { schema } = useAdmin();
  const [settings, setSettings] = useState<SettingsMap>({});
  const [groups, setGroups] = useState<SettingsGroup[]>(schema.settingsGroups);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<{ settings: SettingsMap; groups: SettingsGroup[] }>('/api/admin/settings')
      .then((result) => {
        setSettings(result.settings);
        setGroups(result.groups);
      })
      .catch((loadError: unknown) =>
        setError(loadError instanceof Error ? loadError.message : 'Could not load settings.'),
      )
      .finally(() => setLoading(false));
  }, []);

  async function save() {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const result = await api.put<{ settings: SettingsMap; updated: number }>('/api/admin/settings', {
        values: settings,
      });
      setSettings(result.settings);
      setNotice(`Saved ${result.updated} settings. The public site updates immediately.`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save settings.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <AdminPageHeader
        title="Website settings"
        description="Contact details, announcement bar, social links, SEO defaults and footer text used across the public site."
        action={
          <button type="button" onClick={() => void save()} disabled={saving} className="btn-primary text-sm disabled:opacity-60">
            {saving ? 'Saving…' : 'Save all settings'}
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

      {loading ? (
        <p className="text-sm text-white/40">Loading settings…</p>
      ) : (
        <div className="space-y-4">
          {groups.map((group) => (
            <section key={group.title} className="panel p-5">
              <div className="mb-4">
                <h2 className="font-display text-lg font-semibold text-white">{group.title}</h2>
                {group.description && <p className="mt-1 text-sm text-white/40">{group.description}</p>}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {group.fields.map((field) => (
                  <div
                    key={field.name}
                    className={
                      field.type === 'longtext' || field.type === 'textarea' || field.type === 'image'
                        ? 'sm:col-span-2'
                        : ''
                    }
                  >
                    <label htmlFor={`field-${field.name}`} className="mb-1.5 block text-xs font-medium text-white/60">
                      {field.label}
                    </label>
                    <FieldInput
                      field={field}
                      value={settings[field.name] ?? field.default ?? ''}
                      options={schema.options}
                      onChange={(value) =>
                        setSettings((current) => ({ ...current, [field.name]: value == null ? '' : String(value) }))
                      }
                    />
                    {field.help && <p className="mt-1 text-[11px] text-white/30">{field.help}</p>}
                  </div>
                ))}
              </div>
            </section>
          ))}

          <div className="flex justify-end">
            <button type="button" onClick={() => void save()} disabled={saving} className="btn-primary text-sm disabled:opacity-60">
              {saving ? 'Saving…' : 'Save all settings'}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
