const test = require('node:test');
const assert = require('node:assert/strict');
const {
  analyzeConflictsAndPlan,
  findTasksForDuration,
  getDayAvailability,
  getAvailableMinutesBeforeDeadline,
} = require('../utils/plannerEngine');

function makeSettings(dailyMinutes = 240, overrides = [], unavailableDays = []) {
  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  const weeklyAvailability = {};
  for (const d of days) {
    weeklyAvailability[d] = {
      isAvailable: !unavailableDays.includes(d),
      startTime: '09:00',
      endTime: '21:00',
      productiveMinutes: unavailableDays.includes(d) ? 0 : dailyMinutes,
    };
  }
  return {
    displayName: 'Hafsah',
    weeklyAvailability,
    dateOverrides: overrides,
    theme: 'light',
  };
}

// Reference "now": Monday 2026-03-02 at 08:00 AM local time (before 09:00-21:00 window)
const MON_MORNING = new Date(2026, 2, 2, 8, 0, 0, 0);

function pendingTask(id, estimatedMinutes, deadline) {
  return { _id: id, title: id, estimatedMinutes, deadline, status: 'Pending',
    priority: 'Medium', deadlineType: 'Fixed' };
}

test('Missed morning work does not consume afternoon capacity', () => {
  const result = analyzeConflictsAndPlan([
    pendingTask('early', 240, new Date(2026, 2, 2, 10)),
    pendingTask('later', 180, new Date(2026, 2, 2, 14)),
  ], makeSettings(300), new Date(2026, 2, 2, 9));
  assert.deepEqual(result.taskEvaluations.map(t => t.shortageMinutes), [180, 0]);
  assert.equal(result.summary.atRiskCount, 1);
  assert.equal(result.summary.tightCount, 0);
  assert.deepEqual(result.conflicts.map(c => c.taskId), ['early']);
  assert.deepEqual(result.dailySchedule[0].allocations.map(a => [a.allocatedMinutes, a.riskLevel]),
    [[60, 'At Risk'], [180, 'Safe']]);
});

test('Work outside a one-day view can still fit by Thursday', () => {
  const tasks = [pendingTask('later', 360, new Date(2026, 2, 5, 18))];
  const short = analyzeConflictsAndPlan(tasks, makeSettings(), MON_MORNING, 1);
  assert.equal(short.dailySchedule.length, 1);
  assert.equal(short.dailySchedule[0].allocatedMinutes, 240);
  assert.deepEqual(short.unscheduledWork, []);
  assert.equal(short.deferredWork[0].deferredMinutes, 120);
  const full = analyzeConflictsAndPlan(tasks, makeSettings(), MON_MORNING, 4);
  assert.deepEqual(full.deferredWork, []);
  assert.deepEqual(full.unscheduledWork, []);
  assert.equal(full.dailySchedule[1].allocatedMinutes, 120);
});

test('A short view separates deferred minutes from a true shortage', () => {
  const result = analyzeConflictsAndPlan([
    pendingTask('mixed', 540, new Date(2026, 2, 3, 18)),
  ], makeSettings(), MON_MORNING, 1);
  assert.equal(result.unscheduledWork[0].unscheduledMinutes, 60);
  assert.equal(result.deferredWork[0].deferredMinutes, 240);
});

test('Shared deadline explains both standalone and combined shortages', () => {
  const deadline = new Date(2026, 2, 2, 14);
  const result = analyzeConflictsAndPlan([
    pendingTask('first', 120, deadline), pendingTask('second', 480, deadline),
  ], makeSettings(300), MON_MORNING);
  const [conflict] = result.conflicts;
  assert.equal(conflict.requiredMinutes, 600);
  assert.equal(conflict.shortageMinutes, 300);
  assert.match(conflict.message, /3h.*5h.*short by 5h/);
  assert.equal(result.taskEvaluations[1].reason, conflict.message);
});

test('Case A: 8 hours required with 5 hours available before deadline detects 3-hour shortage', () => {
  // Monday 150m + Tuesday 150m = 300m (5 hours) available before Tuesday 22:00
  const settings = makeSettings(150);
  const tuesdayNight = new Date(2026, 2, 3, 22, 0, 0, 0);

  const tasks = [
    {
      _id: 't1',
      title: 'Assessment Build',
      category: 'Internship',
      priority: 'High',
      deadlineType: 'Fixed',
      deadline: tuesdayNight,
      estimatedMinutes: 480, // 8 hours
      completedMinutes: 0,
      status: 'Pending',
    },
  ];

  const result = analyzeConflictsAndPlan(tasks, settings, MON_MORNING);
  assert.equal(result.taskEvaluations[0].riskLevel, 'At Risk');
  assert.equal(result.taskEvaluations[0].availableBeforeDeadline, 300);
  assert.equal(result.taskEvaluations[0].shortageMinutes, 180); // 3 hours short
  assert.equal(result.conflicts.length, 1);
  assert.equal(result.conflicts[0].shortageMinutes, 180);
});

test('Case B: Early deadline shortage is NOT masked by later weekly availability', () => {
  // 180m (3h) available today (Monday) before Tuesday 08:30 AM; 480m available later in the week
  const settings = makeSettings(180);
  const tuesdayEarly = new Date(2026, 2, 3, 8, 30, 0, 0); // before Tuesday 09:00 window starts!

  const tasks = [
    {
      _id: 't1',
      title: 'Early Exam Prep',
      category: 'Academic',
      priority: 'High',
      deadlineType: 'Fixed',
      deadline: tuesdayEarly,
      estimatedMinutes: 300, // 5 hours
      completedMinutes: 0,
      status: 'Pending',
    },
  ];

  const result = analyzeConflictsAndPlan(tasks, settings, MON_MORNING);
  assert.equal(result.taskEvaluations[0].availableBeforeDeadline, 180);
  assert.equal(result.taskEvaluations[0].shortageMinutes, 120); // 2 hours short
  assert.equal(result.taskEvaluations[0].riskLevel, 'At Risk');
});

test('Case C: Completed task does not consume future workload capacity', () => {
  const settings = makeSettings(240);
  const tuesdayNight = new Date(2026, 2, 3, 22, 0, 0, 0);

  const tasks = [
    {
      _id: 'done1',
      title: 'Already Finished',
      category: 'Academic',
      priority: 'High',
      deadlineType: 'Fixed',
      deadline: tuesdayNight,
      estimatedMinutes: 480,
      completedMinutes: 480,
      status: 'Completed',
    },
    {
      _id: 'active1',
      title: 'Remaining Task',
      category: 'Work',
      priority: 'Medium',
      deadlineType: 'Flexible',
      deadline: tuesdayNight,
      estimatedMinutes: 120,
      completedMinutes: 0,
      status: 'Pending',
    },
  ];

  const result = analyzeConflictsAndPlan(tasks, settings, MON_MORNING);
  assert.equal(result.summary.completedTasks, 1);
  assert.equal(result.summary.activeTasks, 1);
  assert.equal(result.summary.totalRemainingMinutes, 120);
  assert.equal(result.dailySchedule[0].allocatedMinutes, 120);
  assert.equal(result.conflicts.length, 0);
});

test('Case D: Partial progress reduces scheduled work to remaining minutes only', () => {
  const settings = makeSettings(240);
  const wedNight = new Date(2026, 2, 4, 22, 0, 0, 0);

  const tasks = [
    {
      _id: 'p1',
      title: 'Halfway Task',
      category: 'Internship',
      priority: 'High',
      deadlineType: 'Fixed',
      deadline: wedNight,
      estimatedMinutes: 300, // 5 hours
      completedMinutes: 120, // 2 hours done -> 3 hours (180m) left
      status: 'In Progress',
    },
  ];

  const result = analyzeConflictsAndPlan(tasks, settings, MON_MORNING);
  assert.equal(result.taskEvaluations[0].remainingMinutes, 180);
  assert.equal(result.dailySchedule[0].allocatedMinutes, 180);
  assert.equal(result.summary.totalRemainingMinutes, 180);
});

test('Unavailable days and date overrides are respected', () => {
  // Tuesday is unavailable; Monday has 120m, Wednesday has 120m
  const settings = makeSettings(120, [], ['tuesday']);
  const wedNight = new Date(2026, 2, 4, 22, 0, 0, 0);

  const avail = getAvailableMinutesBeforeDeadline(wedNight, settings, MON_MORNING);
  assert.equal(avail, 240);

  // Now add a date override making Tuesday available for 60m
  const overrideSettings = makeSettings(
    120,
    [
      {
        date: '2026-03-03',
        isAvailable: true,
        startTime: '10:00',
        endTime: '14:00',
        productiveMinutes: 60,
        note: 'Extra study slot',
      },
    ],
    ['tuesday']
  );

  const availWithOverride = getAvailableMinutesBeforeDeadline(
    wedNight,
    overrideSettings,
    MON_MORNING
  );
  assert.equal(availWithOverride, 300);
});

test('Same-day deadline and current time cap available hours accurately', () => {
  const settings = makeSettings(240); // 09:00 - 21:00, 4h max
  const midDayNow = new Date(2026, 2, 2, 19, 30, 0, 0); // 1.5 hours left until 21:00
  const todayAvail = getDayAvailability(midDayNow, settings, midDayNow);
  assert.equal(todayAvail.availableMinutes, 90);
});

test('Overdue tasks are flagged as Overdue and generate conflicts', () => {
  const settings = makeSettings(240);
  const yesterday = new Date(2026, 2, 1, 18, 0, 0, 0);

  const tasks = [
    {
      _id: 'old1',
      title: 'Missed Submission',
      category: 'Academic',
      priority: 'High',
      deadlineType: 'Fixed',
      deadline: yesterday,
      estimatedMinutes: 60,
      completedMinutes: 0,
      status: 'Pending',
    },
  ];

  const result = analyzeConflictsAndPlan(tasks, settings, MON_MORNING);
  assert.equal(result.summary.overdueCount, 1);
  assert.equal(result.taskEvaluations[0].riskLevel, 'Overdue');
  assert.equal(result.conflicts[0].severity, 'Overdue');
});

test('Available Time Finder returns tasks fitting within duration ordered by deadline and priority', () => {
  const tasks = [
    {
      _id: 'a',
      title: 'Long Task',
      category: 'Academic',
      priority: 'High',
      deadline: new Date(2026, 2, 3, 18, 0),
      deadlineType: 'Fixed',
      estimatedMinutes: 90,
      completedMinutes: 0,
      status: 'Pending',
    },
    {
      _id: 'b',
      title: 'Quick Revision',
      category: 'Personal',
      priority: 'Low',
      deadline: new Date(2026, 2, 4, 18, 0),
      deadlineType: 'Flexible',
      estimatedMinutes: 25,
      completedMinutes: 0,
      status: 'Pending',
    },
    {
      _id: 'c',
      title: 'Urgent Short Review',
      category: 'Internship',
      priority: 'High',
      deadline: new Date(2026, 2, 3, 12, 0),
      deadlineType: 'Fixed',
      estimatedMinutes: 30,
      completedMinutes: 0,
      status: 'Pending',
    },
  ];

  const res30 = findTasksForDuration(tasks, 30, MON_MORNING);
  assert.equal(res30.matchingTasks.length, 2);
  assert.equal(res30.matchingTasks[0].taskId, 'c'); // earlier deadline first
  assert.equal(res30.matchingTasks[1].taskId, 'b');

  const res15 = findTasksForDuration(tasks, 15, MON_MORNING);
  assert.equal(res15.matchingTasks.length, 0);
  assert.ok(res15.partialSuggestions.length > 0);
});

test('Empty task list produces clean zeroed summary without errors', () => {
  const settings = makeSettings(240);
  const result = analyzeConflictsAndPlan([], settings, MON_MORNING);
  assert.equal(result.summary.totalTasks, 0);
  assert.equal(result.summary.activeTasks, 0);
  assert.equal(result.conflicts.length, 0);
  assert.equal(result.dailySchedule[0].allocatedMinutes, 0);
  assert.equal(result.accomplishments.completedToday, 0);
});

test('Multiple tasks sharing a deadline trigger cumulative shortage and Fixed vs Flexible suggestions', () => {
  const settings = makeSettings(180); // 3h today + 3h tomorrow = 6h before tomorrow night
  const tuesdayNight = new Date(2026, 2, 3, 22, 0, 0, 0);

  const tasks = [
    {
      _id: 'f1',
      title: 'Fixed Exam',
      category: 'Academic',
      priority: 'High',
      deadlineType: 'Fixed',
      deadline: tuesdayNight,
      estimatedMinutes: 240, // 4h
      completedMinutes: 0,
      status: 'Pending',
    },
    {
      _id: 'fl1',
      title: 'Flexible Revision',
      category: 'Personal',
      priority: 'Low',
      deadlineType: 'Flexible',
      deadline: tuesdayNight,
      estimatedMinutes: 240, // 4h -> total 8h vs 6h available = 2h shortage
      completedMinutes: 0,
      status: 'Pending',
    },
  ];

  const result = analyzeConflictsAndPlan(tasks, settings, MON_MORNING);
  assert.equal(result.conflicts.length, 1);
  assert.equal(result.conflicts[0].shortageMinutes, 120);
  assert.ok(
    result.conflicts[0].suggestions.some((s) => s.includes('Flexible Revision'))
  );
});

test('Accomplishments accurately count today, this week, and this month completions', () => {
  const settings = makeSettings(240);
  const todayDone = new Date(2026, 2, 2, 7, 30, 0, 0);
  const lastMonthDone = new Date(2026, 1, 15, 14, 0, 0, 0);

  const tasks = [
    {
      _id: 'd1',
      title: 'Morning Review',
      category: 'Academic',
      priority: 'Medium',
      deadlineType: 'Flexible',
      deadline: todayDone,
      estimatedMinutes: 45,
      completedMinutes: 45,
      status: 'Completed',
      completedAt: todayDone,
    },
    {
      _id: 'd2',
      title: 'Last Month Task',
      category: 'Work',
      priority: 'Low',
      deadlineType: 'Flexible',
      deadline: lastMonthDone,
      estimatedMinutes: 60,
      completedMinutes: 60,
      status: 'Completed',
      completedAt: lastMonthDone,
    },
  ];

  const result = analyzeConflictsAndPlan(tasks, settings, MON_MORNING);
  assert.equal(result.accomplishments.totalCompleted, 2);
  assert.equal(result.accomplishments.completedToday, 1);
  assert.equal(result.accomplishments.completedThisWeek, 1);
  assert.equal(result.accomplishments.completedThisMonth, 1);
  assert.equal(result.accomplishments.milestones.find((m) => m.id === 'first').earned, true);
  assert.equal(result.accomplishments.milestones.find((m) => m.id === 'today').earned, true);
});
