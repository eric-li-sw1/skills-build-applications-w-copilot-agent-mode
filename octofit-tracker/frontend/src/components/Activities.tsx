import { getJson } from '../api/client.js';
import { useApiResource } from '../api/useApiResource.js';
import type { Activity } from '../api/types.js';
import { ResourcePanel } from './ResourcePanel.js';

const path = '/api/activities';

export default function Activities() {
  const state = useApiResource(() => getJson<{ activities: Activity[] }>(path), path);
  return (
    <ResourcePanel
      title="Activities"
      description="Track student activity minutes and points."
      state={state}
      isEmpty={(data) => data.activities.length === 0}
      emptyMessage="No activities logged yet."
      errorMessage="Unable to load activities."
    >
      {(data) => (
        <table className="table">
          <thead>
            <tr><th scope="col">Type</th><th scope="col">Minutes</th><th scope="col">Points</th></tr>
          </thead>
          <tbody>
            {data.activities.map((activity, index) => (
              <tr key={activity._id ?? index}>
                <td>{activity.type}</td>
                <td>{activity.minutes}</td>
                <td>{activity.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </ResourcePanel>
  );
}

