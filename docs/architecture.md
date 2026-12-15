# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Keep pages thin. All data access goes through one shared API client in `octofit-tracker/frontend/src`. Each route renders a loading state (`role="status"`), an empty state, or an error state (`role="alert"`), and the page contract tests check those states on every route.
- Logic tier decision: Express routes in `octofit-tracker/backend/src` validate input and map errors to 4xx responses (never 500 for bad IDs or missing fields). Business rules such as points and leaderboard totals live in services, not in route handlers.
- Data tier decision: Mongoose models enforce required fields with `validateSync()`-visible errors (User: name, email, fitnessGoal; Team: name, mascot, members defaults to `[]`; Activity: user, team, type, minutes, points, occurredAt; Workout: title, focus, minutes, difficulty). Seed data stays idempotent and must not touch unrelated records.
- Activity tracking approach: `POST /api/activities` checks that `userId` and `teamId` are well-formed ObjectIds and that both documents exist. It returns `400` for missing or malformed fields and `404` for unknown references. The server computes `points` and `occurredAt`, then stores `user`, `team`, `type`, and `minutes`.
- Team management approach: `POST /api/teams` returns `400` when `name` is missing. Created teams keep `name` and `mascot`, and optional `members` are stored as user IDs. `GET /api/teams` returns members.
- Leaderboard approach: Aggregate activity `points` by team with a MongoDB aggregation, sort descending, and return `teamName`, `totalPoints`, and a 1-based `rank`.
- Workout suggestions approach: Read the user by email (`404` if absent), then compare the user's goal and recent activity types with each workout's `focus`. Put the best match first and include a `reason` that names the matching goal or activity.

### Baseline (before implementation)

- Data tier: 4 of 5 tests fail. Only the seed test passes. The failing tests expect required-field validation on User, Team, Activity, and Workout.
- API: 4 of 4 tests fail. Activity POST and teams POST both return `501` instead of `400`. The leaderboard returns `[]`. Workout suggestions return the wrong workout.
- Frontend: 15 of 15 tests fail. Every page still shows "Implementation pending".

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`. A failure means a model is missing a required-field rule or a default, or the seed script no longer stays idempotent.
- API command: `npm run test:api --prefix octofit-tracker/backend`. A `501` or empty result means the route is still a stub. A `500` means an unhandled cast or server error, which the contract forbids for bad input. A wrong `suggestions[0]` means the ranking logic is wrong.
- Frontend command: `npm test --prefix octofit-tracker/frontend`. A failure on the "Implementation pending" text means the page is still a placeholder. A missing `role="alert"` or `role="status"` means the accessible state is missing.
- Backend build command: `npm run build --prefix octofit-tracker/backend`. A failure means a TypeScript type error in the backend.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`. A failure means a TypeScript or Vite error in the frontend.

Run the data tests after each model change, the API tests after each route or service change, and the frontend tests once the API tests pass. Run both builds before handing off.
