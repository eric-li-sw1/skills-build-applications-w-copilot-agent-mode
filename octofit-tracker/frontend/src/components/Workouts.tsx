import { getJson } from '../api/client.js';
import { useApiResource } from '../api/useApiResource.js';
import type { WorkoutSuggestion } from '../api/types.js';
import { ResourcePanel } from './ResourcePanel.js';

// The API has no login yet, so the suggestions page shows the seeded demo user.
const DEMO_USER_EMAIL = 'mona@example.com';
const path = `/api/workouts/suggestions/${encodeURIComponent(DEMO_USER_EMAIL)}`;

export default function Workouts() {
  const state = useApiResource(() => getJson<{ suggestions: WorkoutSuggestion[] }>(path), path);
  return (
    <ResourcePanel
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      state={state}
      isEmpty={(data) => data.suggestions.length === 0}
      emptyMessage="No workout suggestions yet."
      errorMessage="Unable to load workout suggestions."
    >
      {(data) => (
        <ul className="list-unstyled">
          {data.suggestions.map((suggestion, index) => (
            <li key={suggestion._id ?? index} className="mb-3">
              <strong>{suggestion.title}</strong>
              <p className="mb-0">{suggestion.reason}</p>
            </li>
          ))}
        </ul>
      )}
    </ResourcePanel>
  );
}

