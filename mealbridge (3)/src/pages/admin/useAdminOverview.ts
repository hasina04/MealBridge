import { useCallback, useEffect, useState } from 'react';
import { useRealtime } from '../../context/RealtimeContext';
import { api } from '../../services/api';

type AdminOverviewData = Awaited<ReturnType<typeof api.getAdminOverview>>;

export function useAdminOverview() {
  const { lastEventTick } = useRealtime();
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    try {
      setError('');
      const res = await api.getAdminOverview();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load administrator data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload, lastEventTick]);

  return { data, loading, error, reload };
}
