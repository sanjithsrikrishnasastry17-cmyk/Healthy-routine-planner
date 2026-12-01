import { createContext, useCallback, useContext, useMemo, useState } from 'react';

// A tiny "data version" counter. After any create/update/delete we bump it,
// and every page/widget that depends on it refetches real data from the API.
const DataContext = createContext({ version: 0, bump: () => {} });

export function DataProvider({ children }) {
  const [version, setVersion] = useState(0);
  const bump = useCallback(() => setVersion((v) => v + 1), []);
  const value = useMemo(() => ({ version, bump }), [version, bump]);
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}
export const useData = () => useContext(DataContext);
