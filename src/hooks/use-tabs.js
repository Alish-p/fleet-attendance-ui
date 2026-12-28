import { useNavigate } from 'react-router';
import { useMemo, useState, useCallback } from 'react';

import { useSearchParams } from 'src/routes/hooks';

// ----------------------------------------------------------------------

export function useTabs(defaultValue) {
  const [value, setValue] = useState(defaultValue);

  const onChange = useCallback((event, newValue) => {
    setValue(newValue);
  }, []);

  const memoizedValue = useMemo(() => ({ value, setValue, onChange }), [onChange, value]);

  return memoizedValue;
}

// ----------------------------------------------------------------------

export function useUrlTabs(defaultValue = 'overview', validTabs = [], paramName = 'tab') {
  const navigate = useNavigate();
  const searchParams = useSearchParams();

  const value = useMemo(() => {
    const tabParam = searchParams.get(paramName);
    return validTabs.includes(tabParam) ? tabParam : defaultValue;
  }, [searchParams, validTabs, defaultValue, paramName]);

  const onChange = useCallback(
    (_event, newValue) => {
      const next = new URLSearchParams(searchParams);
      if (newValue === defaultValue) {
        next.delete(paramName);
      } else {
        next.set(paramName, newValue);
      }
      const qs = next.toString();
      navigate(qs ? `?${qs}` : '.', { replace: true });
    },
    [searchParams, defaultValue, paramName, navigate]
  );

  return useMemo(() => ({ value, onChange }), [value, onChange]);
}
