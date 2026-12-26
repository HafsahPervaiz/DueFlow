const test = require('node:test');
const assert = require('node:assert/strict');
const User = require('../models/User');
const Settings = require('../models/Settings');
const Task = require('../models/Task');
const auth = require('../controllers/authController');
const tasks = require('../controllers/taskController');
const { getSettings } = require('../controllers/settingsController');
const { getPlannerOverview } = require('../controllers/plannerController');
const { seedUser } = require('../utils/seedRunner');
const requireSecret = require('../utils/sessionSecret');

const a = 'a'.repeat(24);
const b = 'b'.repeat(24);
const id = '1'.repeat(24);

async function call(handler, overrides = {}) {
  const req = { session: { userId: b }, query: {}, params: { id }, body: {}, ...overrides };
  const res = {
    code: 200,
    status(code) { this.code = code; return this; },
    json(body) { this.body = body; },
    clearCookie(name) { this.cleared = name; },
  };
  await handler(req, res, err => { throw err; });
  return res;
}

test('Session secret must be configured and nonblank', () => {
  for (const value of [undefined, '', '   ']) {
    assert.throws(() => requireSecret(value), /SESSION_SECRET/);
  }
  assert.equal(requireSecret('test-only'), 'test-only');
});

test('Reject malformed registration and login fields before account lookup', async t => {
  t.mock.method(User, 'findOne', () => assert.fail('Unexpected lookup'));
  const valid = { firstName: 'Test', email: 'test@example.invalid', password: 'test-only' };
  for (const handler of [auth.login, auth.register]) {
    for (const fields of [{ email: [] }, { email: 'invalid' }, { password: {} }]) {
      assert.equal((await call(handler, { body: { ...valid, ...fields } })).code, 400);
    }
  }
  for (const fields of [{ firstName: 1 }, { headline: [] }, { lastName: {} }, { password: '      ' }]) {
    assert.equal((await call(auth.register, { body: { ...valid, ...fields } })).code, 400);
  }
});

test('Registration rotates the session and saves the new owner before success', async t => {
  t.mock.method(User, 'findOne', async () => null);
  t.mock.method(User, 'create', async data => {
    assert.equal(data.email, 'test@example.invalid');
    assert.ok(data.passwordHash && !data.password);
    return { _id: a, firstName: data.firstName };
  });
  t.mock.method(Settings, 'create', async data => assert.equal(data.userId, a));
  let saved = false;
  const req = {
    body: { firstName: 'Test', email: ' TEST@example.invalid ', password: 'test-only' },
    session: { userId: b, regenerate(done) {
      req.session = { save(callback) {
        assert.equal(req.session.userId, a);
        saved = true;
        callback();
      } };
      done();
    } },
  };
  const res = { status(code) { assert.equal(code, 201); return this; },
    json() { assert.ok(saved); } };
  await auth.register(req, res, err => { throw err; });
  assert.ok(saved);
});

test('Logout forwards destruction errors and clears the cookie on success', async () => {
  const session = { destroy: done => done(new Error('store unavailable')) };
  await assert.rejects(call(auth.logout, { session }), /store unavailable/);
  session.destroy = done => done();
  assert.equal((await call(auth.logout, { session })).cleared, 'dueflow.sid');
});

test('Seed replacement affects only an explicitly verified owner', async t => {
  let rows = [{ userId: a }, { userId: b, title: 'Keep' }];
  t.mock.method(User, 'findById', async value => value === a ? { _id: a } : null);
  t.mock.method(Settings, 'findOne', async filter => {
    assert.deepEqual(filter, { userId: a });
    return filter;
  });
  t.mock.method(Task, 'countDocuments', async filter => {
    assert.deepEqual(filter, { userId: a });
    return 1;
  });
  t.mock.method(Task, 'deleteMany', async filter => {
    assert.deepEqual(filter, { userId: a });
    rows = rows.filter(row => row.userId !== filter.userId);
  });
  t.mock.method(Task, 'insertMany', async samples => {
    assert.ok(samples.length && samples.every(row => row.userId === a));
    rows.push(...samples);
    return samples;
  });
  for (const target of [undefined, 'invalid', id]) {
    await assert.rejects(seedUser(target, true), /user/i);
  }
  await assert.rejects(seedUser(a, false), /replace/);
  assert.equal(rows.length, 2);
  await seedUser(a, true);
  assert.deepEqual(rows.filter(row => row.userId === b), [{ userId: b, title: 'Keep' }]);
  assert.ok(rows.some(row => row.userId === a && row.title));
});

test('Foreign task reads, edits, deletion, progress and toggles return 404', async t => {
  const lookup = async filter => {
    assert.deepEqual(filter, { _id: id, userId: b });
    return null;
  };
  t.mock.method(Task, 'findOne', lookup);
  t.mock.method(Task, 'findOneAndDelete', lookup);
  for (const handler of [tasks.getTaskById, tasks.updateTask, tasks.deleteTask,
    tasks.recordProgress, tasks.toggleTaskStatus]) {
    assert.equal((await call(handler)).code, 404);
  }
});

test('Task creation ignores a submitted owner', async t => {
  t.mock.method(Task, 'create', async payload => payload);
  const body = { title: 'Test task', estimatedMinutes: 60, userId: a,
    deadline: new Date(Date.now() + 86400000).toISOString(), category: 'Academic',
    priority: 'Medium', status: 'Pending', deadlineType: 'Fixed' };
  assert.equal((await call(tasks.createTask, { body })).body.data.userId, b);
});

test('Lists, settings, planner and accomplishments use the session account', async t => {
  const rows = [{ userId: a, status: 'Completed' }];
  t.mock.method(Task, 'find', filter => {
    assert.deepEqual(filter, { userId: b });
    return { sort: () => rows.filter(row => row.userId === filter.userId) };
  });
  t.mock.method(Settings, 'findOne', async filter => {
    assert.deepEqual(filter, { userId: b });
    return { userId: b };
  });
  assert.deepEqual((await call(tasks.getTasks)).body.data, []);
  assert.equal((await call(getSettings)).body.data.userId, b);
  const plan = (await call(getPlannerOverview)).body.data;
  assert.equal(plan.summary.totalTasks, 0);
  assert.equal(plan.accomplishments.totalCompleted, 0);
});
