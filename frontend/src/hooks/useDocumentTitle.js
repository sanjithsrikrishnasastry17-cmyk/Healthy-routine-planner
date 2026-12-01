import { useEffect } from 'react';
export function useDocumentTitle(title) {
  useEffect(() => { document.title = title ? `${title} · HealthyRoutine Planner` : 'HealthyRoutine Planner'; }, [title]);
}
