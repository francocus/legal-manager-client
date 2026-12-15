import { useCallback, useEffect, useState } from 'react';
import { trashApi } from '../../../../services/api/trashApi';
import { useDashboardData } from '../../../../services/data/dashboardData.context';
import { useToast } from '../../../../shared/toast/toast.context';

export const EMPTY_TRASH = { cases: [], appointments: [], documents: [], users: [] };

const RESTORE_BY_KIND = {
  case: trashApi.restoreCase,
  appointment: trashApi.restoreAppointment,
  document: trashApi.restoreDocument,
  user: trashApi.restoreUser,
};

// Shared state for the four per-module papelera views: one GET /trash feeds
// every page, and each container picks the lists it renders. The papelera is
// an archive of baja'd items with restore only; there is no physical delete
// affordance, so restore is the single row action.
export const useTrash = () => {
  const { showToast } = useToast();
  const { refreshAll } = useDashboardData();
  const [trash, setTrash] = useState(EMPTY_TRASH);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [restoringKey, setRestoringKey] = useState(null);

  const fetchTrash = useCallback(async () => {
    try {
      const data = await trashApi.getTrash();
      setTrash(data);
      setError(null);
    } catch (loadError) {
      // Keep the page standing with a clear inline error instead of an
      // empty-looking papelera.
      setTrash(EMPTY_TRASH);
      setError(loadError.message || 'No se pudo cargar la papelera.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Yield to a callback frame so every setState in this fetch is async (same
  // pattern as DashboardDataProvider); refetches go through reload, which
  // shows the skeletons again while it runs.
  useEffect(() => {
    let active = true;

    (async () => {
      await Promise.resolve();
      if (!active) return;
      await fetchTrash();
    })();

    return () => {
      active = false;
    };
  }, [fetchTrash]);

  const reload = useCallback(async () => {
    setLoading(true);
    await fetchTrash();
  }, [fetchTrash]);

  const restore = useCallback(
    async (kind, id) => {
      const restoreByKind = RESTORE_BY_KIND[kind];
      if (!restoreByKind || id == null || id === '') {
        return;
      }
      setRestoringKey(`${kind}:${id}`);
      try {
        await restoreByKind(id);
        showToast({ variant: 'success', message: 'Restaurado correctamente.' });
        await reload();
        // The restored row now lives in the regular module lists: refresh the
        // shared dashboard data so going back shows it without a page reload.
        await refreshAll?.();
      } catch (restoreError) {
        showToast({
          variant: 'danger',
          message: restoreError.message || 'No se pudo restaurar el registro.',
        });
      } finally {
        setRestoringKey(null);
      }
    },
    [reload, refreshAll, showToast],
  );

  return { trash, loading, error, reload, restore, restoringKey };
};
