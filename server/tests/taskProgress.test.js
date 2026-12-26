const test = require('node:test');
const assert = require('node:assert/strict');
const Task = require('../models/Task');
const { recordProgress, toggleTaskStatus, updateTask } = require('../controllers/taskController');
const { analyzeConflictsAndPlan } = require('../utils/plannerEngine');

function setup(t) {
  const task = {
    _id: '123456789012345678901234',
    title: 'Practice',
    deadline: new Date('2030-01-02T18:00:00'),
    status: 'Pending',
    estimatedMinutes: 60,
    completedMinutes: 0,
    save: t.mock.fn(async () => {}),
  };
  t.mock.method(Task, 'findOne', async () => task);
  async function run(handler, body = {}) {
    const req = { params: { id: task._id }, session: { userId: 'mock' }, body };
    const saves = task.save.mock.callCount();
    await handler(req, { json: result => assert.equal(result.success, true) }, assert.fail);
    assert.equal(task.save.mock.callCount(), saves + 1);
  }
  return { task, run };
}

function checkPlan(task, completed, minutes) {
  const { summary, accomplishments } = analyzeConflictsAndPlan(
    [task], {}, task.completedAt || new Date('2030-01-01T09:00:00'), 2
  );
  assert.equal(summary.activeTasks, 1 - completed);
  assert.equal(summary.completedTasks, completed);
  assert.equal(accomplishments.totalCompleted, completed);
  assert.equal(accomplishments.completedToday, completed);
  assert.equal(summary.totalRemainingMinutes, minutes);
}

for (const handler of [toggleTaskStatus, updateTask]) {
  test(handler.name + ' reopens a fully logged task with its full estimate available', async t => {
    const { task, run } = setup(t);
    await run(recordProgress, { addMinutes: 60 });
    assert.equal(task.status, 'Completed');
    assert.ok(task.completedAt instanceof Date);
    checkPlan(task, 1, 0);
    await run(handler, { status: 'In Progress' });
    assert.equal(task.status, 'Pending');
    assert.equal(task.completedMinutes, 0);
    assert.equal(task.completedAt, null);
    checkPlan(task, 0, 60);
  });
}

for (const minutes of [0, 25]) {
  test('Reopening preserves ' + minutes + ' logged minutes after manual completion', async t => {
    const { task, run } = setup(t);
    if (minutes) await run(recordProgress, { addMinutes: minutes });
    await run(toggleTaskStatus);
    checkPlan(task, 1, 0);
    await run(toggleTaskStatus);
    assert.equal(task.status, minutes ? 'In Progress' : 'Pending');
    assert.equal(task.completedMinutes, minutes);
    assert.equal(task.completedAt, null);
    checkPlan(task, 0, 60 - minutes);
  });
}
