import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { Activity, Team, User, Workout } from '../src/models/index.js';

let mongo: MongoMemoryServer;
const app = createApp();

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
}, 60_000);
afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});
beforeEach(async () => {
  await Promise.all([Activity.deleteMany({}), Team.deleteMany({}), User.deleteMany({}), Workout.deleteMany({})]);
});

describe('workout suggestions regression', () => {
  it('ignores activity types that match Object.prototype keys', async () => {
    const team = await Team.create({ name: 'Octocats', mascot: 'Mona', members: [] });
    const user = await User.create({ name: 'Mona', email: 'mona@example.com', team: team._id, fitnessGoal: 'endurance' });
    await Activity.create([1, 2, 3].map((minutes) => ({ user: user._id, team: team._id, type: 'constructor', minutes, points: minutes, occurredAt: new Date() })));
    await Workout.create([{ title: 'Intervals', focus: 'endurance', minutes: 30, difficulty: 'moderate' }]);

    const response = await request(app).get('/api/workouts/suggestions/mona%40example.com');
    expect(response.status).toBe(200);
    expect(response.body.suggestions[0].reason).toMatch(/endurance/);
    expect(response.body.suggestions[0].reason).not.toMatch(/function|Object/);
  });

  it('stores emails case-insensitively so mixed-case input is found', async () => {
    await User.create({ name: 'Mona', email: '  Mona@Example.com ', fitnessGoal: 'endurance' });
    const stored = await User.findOne({ name: 'Mona' }).lean();
    expect(stored?.email).toBe('mona@example.com');

    const response = await request(app).get('/api/workouts/suggestions/MONA%40example.com');
    expect(response.status).toBe(200);
  });
});
