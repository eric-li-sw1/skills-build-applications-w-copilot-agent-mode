import { useEffect, useState } from 'react';
export type ResourceState<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; data: T };

// `key` identifies the request, so the effect reruns only when the path changes.
export function useApiResource<T>(load: () => Promise<T>, key: string): ResourceState<T> {
  const [state, setState] = useState<ResourceState<T>>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    setState({ status: 'loading' });
    load()
      .then((data) => {
        if (active) setState({ status: 'success', data });
      })
      .catch((error: unknown) => {
        if (active) setState({ status: 'error', message: error instanceof Error ? error.message : 'Unknown error' });
      });
    return () => {
      active = false;
    };
    // `load` is intentionally omitted: callers pass a new closure each render, and `key` already identifies the request.
  }, [key]);

  return state;
}
