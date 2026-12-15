import { getJson } from '../api/client.js';
import { useApiResource } from '../api/useApiResource.js';
import type { Team } from '../api/types.js';
import { ResourcePanel } from './ResourcePanel.js';

const path = '/api/teams';

export default function Teams() {
  const state = useApiResource(() => getJson<{ teams: Team[] }>(path), path);
  return (
    <ResourcePanel
      title="Teams"
      description="Manage teams and members."
      state={state}
      isEmpty={(data) => data.teams.length === 0}
      emptyMessage="No teams yet."
      errorMessage="Unable to load teams."
    >
      {(data) => (
        <table className="table">
          <thead>
            <tr><th scope="col">Name</th><th scope="col">Mascot</th><th scope="col">Members</th></tr>
          </thead>
          <tbody>
            {data.teams.map((team, index) => (
              <tr key={team._id ?? index}>
                <td>{team.name}</td>
                <td>{team.mascot ?? '—'}</td>
                <td>{team.members.length}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </ResourcePanel>
  );
}

