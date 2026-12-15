import type { ReactNode } from 'react';
import type { ResourceState } from '../api/useApiResource.js';

type Props<T> = {
  title: string;
  description: string;
  state: ResourceState<T>;
  isEmpty: (data: T) => boolean;
  emptyMessage: string;
  errorMessage: string;
  children: (data: T) => ReactNode;
};

export function ResourcePanel<T>({ title, description, state, isEmpty, emptyMessage, errorMessage, children }: Props<T>) {
  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">{title}</h2>
        <p>{description}</p>
        {state.status === 'loading' && <p role="status">Loading {title.toLowerCase()}…</p>}
        {state.status === 'error' && <div role="alert" className="alert alert-danger">{errorMessage}</div>}
        {state.status === 'success' && (isEmpty(state.data) ? <p>{emptyMessage}</p> : children(state.data))}
      </div>
    </section>
  );
}
