import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { BootstrapPayload, SettingsMap } from '@shared/types';
import { api } from './api';

interface SiteState {
  data: BootstrapPayload | null;
  loading: boolean;
  error: string | null;
  settings: SettingsMap;
  refresh: () => Promise<void>;
}

const SiteContext = createContext<SiteState | null>(null);

export function SiteProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const payload = await api.get<BootstrapPayload>('/api/bootstrap');
      setData(payload);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load site content.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const value = useMemo<SiteState>(
    () => ({ data, loading, error, settings: data?.settings ?? {}, refresh: load }),
    [data, loading, error, load],
  );

  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export function useSite(): SiteState {
  const context = useContext(SiteContext);
  if (!context) throw new Error('useSite must be used inside SiteProvider');
  return context;
}

export function useSettings(): SettingsMap {
  return useSite().settings;
}

export function setting(settings: SettingsMap, key: string, fallback = ''): string {
  const value = settings[key];
  return value === undefined || value === '' ? fallback : value;
}

export function isEnabled(settings: SettingsMap, key: string): boolean {
  const value = settings[key];
  return value === '1' || value === 'true';
}
