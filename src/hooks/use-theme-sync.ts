// src/hooks/use-theme-sync.ts

import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import { getMe } from '@/api/endpoints';
import { applyTheme } from '@/lib/apply-theme';

export function useThemeSync(enabled: boolean) {
  const me = useQuery({ queryKey: ['me'], queryFn: getMe, enabled });
  const theme = enabled ? me.data?.settings?.theme : 'system';

  useEffect(() => {
    if (theme) applyTheme(theme);
  }, [theme]);
}
