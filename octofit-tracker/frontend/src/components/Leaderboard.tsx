import { getJson } from '../api/client.js';
import { useApiResource } from '../api/useApiResource.js';
import type { LeaderboardEntry } from '../api/types.js';
import { ResourcePanel } from './ResourcePanel.js';

const path = '/api/leaderboard';

export default function Leaderboard() {
  const state = useApiResource(() => getJson<{ leaderboard: LeaderboardEntry[] }>(path), path);
  return (
    <ResourcePanel
      title="Leaderboard"
      description="Compare team point totals."
      state={state}
      isEmpty={(data) => data.leaderboard.length === 0}
      emptyMessage="No rankings yet."
      errorMessage="Unable to load the leaderboard."
    >
      {(data) => (
        <table className="table">
          <thead>
            <tr><th scope="col">Rank</th><th scope="col">Team</th><th scope="col">Points</th></tr>
          </thead>
          <tbody>
            {data.leaderboard.map((entry) => (
              <tr key={entry.teamName}>
                <td>{entry.rank}</td>
                <td>{entry.teamName}</td>
                <td>{entry.totalPoints}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </ResourcePanel>
  );
}

