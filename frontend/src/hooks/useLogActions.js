import { useCallback } from 'react';
import { createLog, updateLog, deleteLog } from '../services/logService';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { useCelebration } from '../context/CelebrationContext';

/** Create / update / delete log entries, then refresh data and celebrate newly completed goals. */
export function useLogActions() {
  const { bump } = useData();
  const toast = useToast();
  const { celebrate } = useCelebration();

  const save = useCallback(async (id, body, { silent = false } = {}) => {
    const res = id ? await updateLog(id, body) : await createLog(body);
    bump();
    if (!silent) toast.success(id ? 'Entry updated' : 'Entry saved');
    celebrate(res.progress?.newlyCompleted?.map((g) => g.title));
    return res;
  }, [bump, toast, celebrate]);

  const remove = useCallback(async (id) => {
    await deleteLog(id);
    bump();
    toast.success('Entry deleted');
  }, [bump, toast]);

  return { save, remove };
}
