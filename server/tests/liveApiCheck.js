require('dotenv').config();
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const app = require('../server');
const User = require('../models/User');
const Task = require('../models/Task');
const Settings = require('../models/Settings');

async function runLiveChecks() {
  const connected = await connectDB();
  if (!connected) {
    console.error('MongoDB connection failed. Cannot run live API/DB checks.');
    process.exit(1);
  }

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  const ts = Date.now();
  const emailA = `test_a_${ts}@dueflow.test`;
  const emailB = `test_b_${ts}@dueflow.test`;
  let userAId = null;
  let userBId = null;

  async function apiCall(path, { method = 'GET', body, cookie, headers = {} } = {}) {
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'DueFlow',
        ...(cookie ? { Cookie: cookie } : {}),
        ...headers,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => null);
    const setCookie = res.headers.get('set-cookie');
    return { status: res.status, data, setCookie };
  }

  try {
    // 1. Health check
    const health = await apiCall('/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.dbConnected, true);

    // 2. Protected route rejected without session
    const unauth = await apiCall('/tasks');
    assert.equal(unauth.status, 401);

    // 3. CSRF protection rejects state-changing call without X-Requested-With
    const csrfRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: emailA, password: 'password123' }),
    });
    assert.equal(csrfRes.status, 403);

    // 4. Register User A & verify password hashing in MongoDB
    const regA = await apiCall('/auth/register', {
      method: 'POST',
      body: {
        firstName: 'TestA',
        lastName: 'User',
        email: emailA,
        password: 'password123',
      },
    });
    assert.equal(regA.status, 201);
    assert.equal(regA.data.data.passwordHash, undefined);
    userAId = regA.data.data._id;
    const cookieA = regA.setCookie.split(';')[0];

    const dbUserA = await User.findById(userAId);
    assert.ok(dbUserA.passwordHash.startsWith('$2'));
    assert.notEqual(dbUserA.passwordHash, 'password123');

    // 5. Register User B
    const regB = await apiCall('/auth/register', {
      method: 'POST',
      body: {
        firstName: 'TestB',
        email: emailB,
        password: 'password456',
      },
    });
    assert.equal(regB.status, 201);
    userBId = regB.data.data._id;
    const cookieB = regB.setCookie.split(';')[0];

    // 6. User A creates a valid task
    const deadline = new Date(Date.now() + 48 * 3600 * 1000).toISOString();
    const createRes = await apiCall('/tasks', {
      method: 'POST',
      cookie: cookieA,
      body: {
        title: 'Live Integration Task',
        category: 'Internship',
        deadline,
        estimatedMinutes: 120,
        priority: 'High',
        deadlineType: 'Fixed',
      },
    });
    assert.equal(createRes.status, 201);
    const taskId = createRes.data.data._id;

    // 7. Invalid task rejected with 400
    const badTask = await apiCall('/tasks', {
      method: 'POST',
      cookie: cookieA,
      body: { title: '   ', deadline, estimatedMinutes: -10 },
    });
    assert.equal(badTask.status, 400);

    // 8. Invalid ObjectId rejected with 400
    const badId = await apiCall('/tasks/not-a-valid-id', { cookie: cookieA });
    assert.equal(badId.status, 400);

    // 9. Isolation: User B cannot see, update, or delete User A's task
    const bList = await apiCall('/tasks', { cookie: cookieB });
    assert.equal(bList.status, 200);
    assert.equal(bList.data.data.length, 0);

    const bGetA = await apiCall(`/tasks/${taskId}`, { cookie: cookieB });
    assert.equal(bGetA.status, 404);

    const bDelA = await apiCall(`/tasks/${taskId}`, {
      method: 'DELETE',
      cookie: cookieB,
    });
    assert.equal(bDelA.status, 404);

    // 10. User A records progress, toggles completion, and verifies planner
    const progRes = await apiCall(`/tasks/${taskId}/progress`, {
      method: 'PATCH',
      cookie: cookieA,
      body: { addMinutes: 30 },
    });
    assert.equal(progRes.status, 200);
    assert.equal(progRes.data.data.completedMinutes, 30);

    const toggleRes = await apiCall(`/tasks/${taskId}/toggle`, {
      method: 'PATCH',
      cookie: cookieA,
    });
    assert.equal(toggleRes.status, 200);
    assert.equal(toggleRes.data.data.status, 'Completed');
    assert.ok(toggleRes.data.data.completedAt);

    const plannerRes = await apiCall('/planner', { cookie: cookieA });
    assert.equal(plannerRes.status, 200);
    assert.equal(plannerRes.data.data.accomplishments.completedToday, 1);

    // 11. Settings & Profile persistence
    const profRes = await apiCall('/auth/profile', {
      method: 'PUT',
      cookie: cookieA,
      body: { firstName: 'UpdatedA', headline: 'BCA Student' },
    });
    assert.equal(profRes.status, 200);
    assert.equal(profRes.data.data.firstName, 'UpdatedA');

    console.log('ALL LIVE API, AUTH, ISOLATION & MONGODB CHECKS PASSED!');
  } finally {
    // Cleanup ONLY isolated test records
    if (userAId) {
      await Task.deleteMany({ userId: userAId });
      await Settings.deleteMany({ userId: userAId });
      await User.deleteOne({ _id: userAId });
    }
    if (userBId) {
      await Task.deleteMany({ userId: userBId });
      await Settings.deleteMany({ userId: userBId });
      await User.deleteOne({ _id: userBId });
    }
    server.close();
    await mongoose.disconnect();
  }
}

runLiveChecks().catch((err) => {
  console.error('Live check failed:', err);
  process.exit(1);
});
