import { Activity, Team, User, Workout } from '../models/index.js';

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
const RECENT_ACTIVITY_LIMIT = 20;
const GOAL_WEIGHT = 2;
// Maps an activity type to the workout focus it trains; unknown types contribute nothing.
const ACTIVITY_FOCUS: Record<string, string> = {
  run: 'endurance',
  cycle: 'endurance',
  swim: 'endurance',
  row: 'endurance',
  strength: 'strength',
  lift: 'strength',
  yoga: 'mobility',
  stretch: 'mobility',
  walk: 'mobility',
};

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

function asRecord(input: unknown): Record<string, unknown> {
  return input && typeof input === 'object' ? (input as Record<string, unknown>) : {};
}

function requireText(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim() === '') throw httpError(400, `${field} is required`);
  return value.trim();
}

function requireObjectId(value: unknown, field: string): string {
  if (typeof value !== 'string' || !OBJECT_ID_PATTERN.test(value)) throw httpError(400, `${field} must be a valid id`);
  return value;
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  const body = asRecord(input);
  const userId = requireObjectId(body.userId, 'userId');
  const teamId = requireObjectId(body.teamId, 'teamId');
  const type = requireText(body.type, 'type').toLowerCase();
  if (typeof body.minutes !== 'number' || !Number.isFinite(body.minutes) || body.minutes <= 0) {
    throw httpError(400, 'minutes must be a positive number');
  }
  const [userExists, teamExists] = await Promise.all([User.exists({ _id: userId }), Team.exists({ _id: teamId })]);
  if (!userExists) throw httpError(404, 'user not found');
  if (!teamExists) throw httpError(404, 'team not found');
  // One point per minute keeps the scoring rule simple; occurredAt is set by the server.
  return Activity.create({ user: userId, team: teamId, type, minutes: body.minutes, points: body.minutes, occurredAt: new Date() });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  const body = asRecord(input);
  const name = requireText(body.name, 'name');
  const mascot = requireText(body.mascot, 'mascot');
  if (body.members !== undefined && !Array.isArray(body.members)) throw httpError(400, 'members must be an array of ids');
  const members = [...new Set(((body.members as unknown[] | undefined) ?? []).map((id) => requireObjectId(id, 'members')))];
  if (members.length > 0) {
    const found = await User.countDocuments({ _id: { $in: members } });
    if (found !== members.length) throw httpError(404, 'member not found');
  }
  return Team.create({ name, mascot, members });
}

export async function getLeaderboard() {
  const [teams, totals] = await Promise.all([
    Team.find().select('name').lean(),
    Activity.aggregate<{ _id: unknown; totalPoints: number }>([{ $group: { _id: '$team', totalPoints: { $sum: '$points' } } }]),
  ]);
  const pointsByTeam = new Map(totals.map((entry) => [String(entry._id), entry.totalPoints]));
  return teams
    .map((team) => ({ teamName: team.name ?? '', totalPoints: pointsByTeam.get(String(team._id)) ?? 0 }))
    .sort((a, b) => b.totalPoints - a.totalPoints || a.teamName.localeCompare(b.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.trim().toLowerCase() }).lean();
  if (!user) throw httpError(404, 'user not found');

  const recent = await Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(RECENT_ACTIVITY_LIMIT).lean();
  // Insertion order puts the goal first, so it wins ties.
  const scores = new Map<string, number>();
  const addScore = (focus: string, points: number) => scores.set(focus, (scores.get(focus) ?? 0) + points);
  if (user.fitnessGoal) addScore(user.fitnessGoal, GOAL_WEIGHT);
  const typesByFocus = new Map<string, Set<string>>();
  for (const activity of recent) {
    const focus: string | undefined = ACTIVITY_FOCUS[activity.type];
    if (!focus) continue;
    addScore(focus, 1);
    typesByFocus.set(focus, (typesByFocus.get(focus) ?? new Set<string>()).add(activity.type));
  }
  const topFocus = [...scores.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const topTypes = topFocus ? [...(typesByFocus.get(topFocus) ?? [])] : [];

  const workouts = await Workout.find().sort({ _id: 1 }).lean();
  return workouts
    .map((workout) => ({ workout, score: scores.get(workout.focus) ?? 0 }))
    .sort((a, b) => b.score - a.score)
    .map(({ workout }) => ({
      ...workout,
      reason: !topFocus || workout.focus !== topFocus
        ? 'Alternative option; this focus is not your strongest match yet.'
        : `Matches ${topFocus} focus based on your ${[
          user.fitnessGoal === topFocus ? `${topFocus} goal` : null,
          topTypes.length ? `recent ${topTypes.join(', ')} activity` : null,
        ].filter(Boolean).join(' and ')}.`,
    }));
}

export { User };
