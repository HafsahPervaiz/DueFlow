const PRIORITY_RANK = { High: 1, Medium: 2, Low: 3 };
const WEEKDAY_KEYS = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

function formatDuration(totalMinutes) {
  const mins = Math.max(0, Math.round(totalMinutes || 0));
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  if (hours === 0) return `${rem}m`;
  if (rem === 0) return `${hours}h`;
  return `${hours}h ${rem}m`;
}

function toLocalDateKey(date) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseTimeOnDate(date, timeStr) {
  const [hh, mm] = (timeStr || '09:00').split(':').map(Number);
  const d = new Date(date);
  d.setHours(hh, mm, 0, 0);
  return d;
}

function formatReadableDeadline(date) {
  return new Date(date).toLocaleString('en-IN', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getRawDayConfig(date, settings) {
  const dateKey = toLocalDateKey(date);
  const overrides = settings?.dateOverrides || [];
  const override = overrides.find((item) => item.date === dateKey);
  if (override) {
    return {
      isAvailable: Boolean(override.isAvailable),
      startTime: override.startTime || '09:00',
      endTime: override.endTime || '21:00',
      productiveMinutes: Number(override.productiveMinutes || 0),
      isOverride: true,
      note: override.note || '',
    };
  }

  const weekdayKey = WEEKDAY_KEYS[new Date(date).getDay()];
  const dayConfig = settings?.weeklyAvailability?.[weekdayKey];
  if (!dayConfig) {
    return {
      isAvailable: true,
      startTime: '09:00',
      endTime: '21:00',
      productiveMinutes: 240,
      isOverride: false,
      note: '',
    };
  }

  return {
    isAvailable: Boolean(dayConfig.isAvailable),
    startTime: dayConfig.startTime || '09:00',
    endTime: dayConfig.endTime || '21:00',
    productiveMinutes: Number(dayConfig.productiveMinutes || 0),
    isOverride: false,
    note: '',
  };
}

/**
 * Returns productive availability for a given calendar day relative to referenceNow.
 * Past days return 0. Today is capped by remaining minutes inside [startTime, endTime].
 */
function getDayAvailability(date, settings, referenceNow = new Date()) {
  const target = new Date(date);
  target.setHours(0, 0, 0, 0);

  const today = new Date(referenceNow);
  today.setHours(0, 0, 0, 0);

  const config = getRawDayConfig(target, settings);
  const windowStart = parseTimeOnDate(target, config.startTime);
  const windowEnd = parseTimeOnDate(target, config.endTime);
  const windowMinutes = Math.max(0, Math.floor((windowEnd - windowStart) / 60000));
  const configuredCap = config.isAvailable ? Math.min(config.productiveMinutes, windowMinutes) : 0;

  if (!config.isAvailable || configuredCap <= 0 || target < today) {
    return {
      dateKey: toLocalDateKey(target),
      isAvailable: false,
      configuredMinutes: configuredCap,
      availableMinutes: 0,
      startTime: config.startTime,
      endTime: config.endTime,
      isOverride: config.isOverride,
      note: config.note,
    };
  }

  if (target.getTime() === today.getTime()) {
    const effectiveStart = referenceNow > windowStart ? referenceNow : windowStart;
    const remainingInWindow = Math.max(0, Math.floor((windowEnd - effectiveStart) / 60000));
    const availableToday = Math.min(configuredCap, remainingInWindow);
    return {
      dateKey: toLocalDateKey(target),
      isAvailable: availableToday > 0,
      configuredMinutes: configuredCap,
      availableMinutes: availableToday,
      startTime: config.startTime,
      endTime: config.endTime,
      isOverride: config.isOverride,
      note: config.note,
    };
  }

  return {
    dateKey: toLocalDateKey(target),
    isAvailable: configuredCap > 0,
    configuredMinutes: configuredCap,
    availableMinutes: configuredCap,
    startTime: config.startTime,
    endTime: config.endTime,
    isOverride: config.isOverride,
    note: config.note,
  };
}

/**
 * Computes total available productive minutes between referenceNow and deadlineDate.
 * Handles same-day deadlines and partial deadline-day windows accurately.
 */
function getAvailableMinutesBeforeDeadline(deadlineDate, settings, referenceNow = new Date()) {
  const deadline = new Date(deadlineDate);
  const now = new Date(referenceNow);

  if (deadline <= now) {
    return 0;
  }

  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);

  const deadlineDayStart = new Date(deadline);
  deadlineDayStart.setHours(0, 0, 0, 0);

  let totalMinutes = 0;
  const cursor = new Date(todayStart);

  while (cursor <= deadlineDayStart) {
    const dayAvail = getDayAvailability(cursor, settings, now);
    if (dayAvail.availableMinutes > 0) {
      if (cursor.getTime() === deadlineDayStart.getTime()) {
        // Cap the deadline day by how much of its window falls before the exact deadline time
        const windowStart = parseTimeOnDate(cursor, dayAvail.startTime);
        const windowEnd = parseTimeOnDate(cursor, dayAvail.endTime);
        const effectiveStart =
          cursor.getTime() === todayStart.getTime() && now > windowStart ? now : windowStart;
        const effectiveEnd = deadline < windowEnd ? deadline : windowEnd;
        const minutesBeforeCutoff = Math.max(0, Math.floor((effectiveEnd - effectiveStart) / 60000));
        totalMinutes += Math.min(dayAvail.availableMinutes, minutesBeforeCutoff);
      } else {
        totalMinutes += dayAvail.availableMinutes;
      }
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return totalMinutes;
}

function sortActiveTasks(tasks) {
  return [...tasks].sort((a, b) => {
    const deadlineDiff = new Date(a.deadline) - new Date(b.deadline);
    if (deadlineDiff !== 0) return deadlineDiff;
    return (PRIORITY_RANK[a.priority] || 2) - (PRIORITY_RANK[b.priority] || 2);
  });
}

function getTaskRemainingMinutes(task) {
  if (task.status === 'Completed') return 0;
  return Math.max(0, (task.estimatedMinutes || 0) - (task.completedMinutes || 0));
}

/**
 * Core conflict detection, risk classification, actionable suggestions,
 * and flexible daily workload distribution.
 */
function analyzeConflictsAndPlan(tasks, settings, referenceNow = new Date(), horizonDays = 14) {
  const now = new Date(referenceNow);
  const allTasks = tasks || [];

  const activeTasks = allTasks.filter((t) => t.status !== 'Completed');
  const completedTasks = allTasks.filter((t) => t.status === 'Completed');

  const overdueTasks = [];
  const upcomingActiveTasks = [];

  for (const task of activeTasks) {
    if (new Date(task.deadline) <= now) {
      overdueTasks.push(task);
    } else {
      upcomingActiveTasks.push(task);
    }
  }

  const sortedOverdue = sortActiveTasks(overdueTasks);
  const sortedUpcoming = sortActiveTasks(upcomingActiveTasks);

  const taskEvaluations = [];
  const conflicts = [];
  let reservedMinutes = 0;

  // Evaluate overdue tasks first
  for (const task of sortedOverdue) {
    const remaining = getTaskRemainingMinutes(task);
    taskEvaluations.push({
      taskId: String(task._id || task.id || ''),
      title: task.title,
      category: task.category,
      priority: task.priority,
      deadlineType: task.deadlineType,
      deadline: task.deadline,
      estimatedMinutes: task.estimatedMinutes,
      completedMinutes: task.completedMinutes || 0,
      remainingMinutes: remaining,
      availableBeforeDeadline: 0,
      shortageMinutes: remaining,
      riskLevel: 'Overdue',
      reason: `Deadline passed (${formatReadableDeadline(task.deadline)}) with ${formatDuration(remaining)} remaining.`,
    });

    conflicts.push({
      type: 'Overdue',
      severity: 'Overdue',
      taskId: String(task._id || task.id || ''),
      taskTitle: task.title,
      deadline: task.deadline,
      deadlineType: task.deadlineType,
      requiredMinutes: remaining,
      availableMinutes: 0,
      shortageMinutes: remaining,
      message: `"${task.title}" is overdue (${formatReadableDeadline(task.deadline)}) with ${formatDuration(remaining)} of work remaining.`,
      suggestions: buildConflictSuggestions(task, sortedUpcoming, remaining, true),
    });
  }

  // Evaluate upcoming tasks cumulatively
  for (let i = 0; i < sortedUpcoming.length; i++) {
    const task = sortedUpcoming[i];
    const remaining = getTaskRemainingMinutes(task);
    const availableBeforeDeadline = getAvailableMinutesBeforeDeadline(task.deadline, settings, now);
    // Earlier work that missed its cutoff cannot occupy later slots.
    const cumulativeRemaining = reservedMinutes + remaining;
    reservedMinutes = Math.min(cumulativeRemaining, availableBeforeDeadline);
    const individualShortage = Math.max(0, remaining - availableBeforeDeadline);
    const cumulativeShortage = Math.max(0, cumulativeRemaining - availableBeforeDeadline);

    let riskLevel = 'Safe';
    let reason = `Sufficient time available (${formatDuration(availableBeforeDeadline)} available for ${formatDuration(cumulativeRemaining)} planned work).`;

    if (cumulativeShortage > 0 || individualShortage > 0) {
      riskLevel = 'At Risk';
      if (individualShortage > 0) {
        reason = `"${task.title}" alone requires ${formatDuration(remaining)}, but only ${formatDuration(availableBeforeDeadline)} is available before its deadline (short by ${formatDuration(individualShortage)}).`;
        if (cumulativeShortage > individualShortage) {
          reason += ` Including earlier scheduled work, ${formatDuration(cumulativeRemaining)} is needed with ${formatDuration(availableBeforeDeadline)} available (short by ${formatDuration(cumulativeShortage)}).`;
        }
      } else {
        reason = `You have ${formatDuration(cumulativeRemaining)} of remaining work due by ${formatReadableDeadline(task.deadline)}, but only ${formatDuration(availableBeforeDeadline)} of productive time available (short by ${formatDuration(cumulativeShortage)}).`;
      }

      const tasksUpToHere = sortedUpcoming.slice(0, i + 1);
      conflicts.push({
        type: individualShortage > 0 ? 'Individual Shortage' : 'Cumulative Overload',
        severity: 'At Risk',
        taskId: String(task._id || task.id || ''),
        taskTitle: task.title,
        deadline: task.deadline,
        deadlineType: task.deadlineType,
        requiredMinutes: cumulativeRemaining,
        availableMinutes: availableBeforeDeadline,
        shortageMinutes: Math.max(individualShortage, cumulativeShortage),
        message: reason,
        suggestions: buildConflictSuggestions(
          task,
          tasksUpToHere,
          Math.max(individualShortage, cumulativeShortage),
          false
        ),
      });
    } else if (availableBeforeDeadline > 0) {
      const bufferMinutes = availableBeforeDeadline - cumulativeRemaining;
      const utilisation = cumulativeRemaining / availableBeforeDeadline;
      if (bufferMinutes < 60 || utilisation >= 0.85) {
        riskLevel = 'Tight';
        reason = `Tight schedule: ${formatDuration(cumulativeRemaining)} needed out of ${formatDuration(availableBeforeDeadline)} available (${formatDuration(bufferMinutes)} buffer).`;
      }
    }

    taskEvaluations.push({
      taskId: String(task._id || task.id || ''),
      title: task.title,
      category: task.category,
      priority: task.priority,
      deadlineType: task.deadlineType,
      deadline: task.deadline,
      estimatedMinutes: task.estimatedMinutes,
      completedMinutes: task.completedMinutes || 0,
      remainingMinutes: remaining,
      availableBeforeDeadline,
      shortageMinutes: Math.max(individualShortage, cumulativeShortage),
      riskLevel,
      reason,
    });
  }

  // Flexible Daily Workload Distribution
  const dailySchedule = [];
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);

  for (let offset = 0; offset < horizonDays; offset++) {
    const dayDate = new Date(todayStart);
    dayDate.setDate(todayStart.getDate() + offset);
    const avail = getDayAvailability(dayDate, settings, now);
    dailySchedule.push({
      dateKey: avail.dateKey,
      isAvailable: avail.isAvailable,
      capacityMinutes: avail.availableMinutes,
      configuredMinutes: avail.configuredMinutes,
      allocatedMinutes: 0,
      remainingCapacity: avail.availableMinutes,
      startTime: avail.startTime,
      endTime: avail.endTime,
      isOverride: avail.isOverride,
      note: avail.note,
      allocations: [],
      deadlinesOnDay: [],
    });
  }

  // Attach deadline markers to days
  for (const task of allTasks) {
    const dKey = toLocalDateKey(task.deadline);
    const daySlot = dailySchedule.find((d) => d.dateKey === dKey);
    if (daySlot) {
      daySlot.deadlinesOnDay.push({
        taskId: String(task._id || task.id || ''),
        title: task.title,
        status: task.status,
        priority: task.priority,
        deadlineType: task.deadlineType,
        deadline: task.deadline,
      });
    }
  }

  const unscheduledWork = [];
  const deferredWork = [];

  // Allocate upcoming tasks into available days up to their deadline
  for (const [index, task] of sortedUpcoming.entries()) {
    const evaluation = taskEvaluations[sortedOverdue.length + index];
    const taskId = String(task._id || task.id || '');
    let toAllocate = getTaskRemainingMinutes(task);
    if (toAllocate <= 0) continue;

    const taskDeadline = new Date(task.deadline);
    const deadlineKey = toLocalDateKey(taskDeadline);

    for (const daySlot of dailySchedule) {
      if (toAllocate <= 0) break;
      if (daySlot.dateKey > deadlineKey) break;
      if (!daySlot.isAvailable || daySlot.remainingCapacity <= 0) continue;

      let usableOnDay = daySlot.remainingCapacity;

      // On the deadline day itself, only use capacity that occurs before the deadline time
      if (daySlot.dateKey === deadlineKey) {
        const dayDate = new Date(`${daySlot.dateKey}T00:00:00`);
        const windowStart = parseTimeOnDate(dayDate, daySlot.startTime);
        const windowEnd = parseTimeOnDate(dayDate, daySlot.endTime);
        const effectiveStart =
          daySlot.dateKey === toLocalDateKey(now) && now > windowStart ? now : windowStart;
        const effectiveEnd = taskDeadline < windowEnd ? taskDeadline : windowEnd;
        const beforeCutoff = Math.max(0, Math.floor((effectiveEnd - effectiveStart) / 60000));
        usableOnDay = Math.min(usableOnDay, Math.max(0, beforeCutoff - daySlot.allocatedMinutes));
      }

      if (usableOnDay <= 0) continue;

      const chunk = Math.min(toAllocate, usableOnDay);
      daySlot.allocations.push({
        taskId,
        title: task.title,
        category: task.category,
        priority: task.priority,
        deadlineType: task.deadlineType,
        deadline: task.deadline,
        allocatedMinutes: chunk,
        riskLevel: evaluation.riskLevel,
      });
      daySlot.allocatedMinutes += chunk;
      daySlot.remainingCapacity -= chunk;
      toAllocate -= chunk;
    }

    const shortage = evaluation.shortageMinutes;
    const deferredMinutes = toAllocate - shortage;
    if (deferredMinutes > 0) {
      deferredWork.push({ taskId, title: task.title, deadline: task.deadline, deferredMinutes });
    }
    if (shortage > 0) {
      unscheduledWork.push({
        taskId,
        title: task.title,
        deadline: task.deadline,
        unscheduledMinutes: shortage,
        reason: `Could not fit ${formatDuration(shortage)} before ${formatReadableDeadline(task.deadline)} within available capacity.`,
      });
    }
  }

  const todaySlot = dailySchedule[0] || {
    capacityMinutes: 0,
    allocatedMinutes: 0,
    allocations: [],
  };

  const totalRemainingMinutes = activeTasks.reduce(
    (sum, t) => sum + getTaskRemainingMinutes(t),
    0
  );
  const atRiskCount = taskEvaluations.filter(
    (e) => e.riskLevel === 'At Risk' || e.riskLevel === 'Overdue'
  ).length;
  const tightCount = taskEvaluations.filter((e) => e.riskLevel === 'Tight').length;

  const todayUtilisation =
    todaySlot.capacityMinutes > 0
      ? Math.round((todaySlot.allocatedMinutes / todaySlot.capacityMinutes) * 100)
      : todaySlot.allocatedMinutes > 0
      ? 100
      : 0;

  return {
    generatedAt: now.toISOString(),
    summary: {
      totalTasks: allTasks.length,
      activeTasks: activeTasks.length,
      completedTasks: completedTasks.length,
      overdueCount: sortedOverdue.length,
      atRiskCount,
      tightCount,
      totalRemainingMinutes,
      todayAvailableMinutes: todaySlot.capacityMinutes,
      todayAllocatedMinutes: todaySlot.allocatedMinutes,
      todayUtilisationPercent: todayUtilisation,
    },
    accomplishments: computeAccomplishments(completedTasks, now),
    taskEvaluations,
    conflicts,
    dailySchedule,
    unscheduledWork,
    deferredWork,
  };
}

/**
 * Computes real completion statistics (today, this week, this month),
 * recent completion history, and simple milestone badges.
 */
function computeAccomplishments(completedTasks, referenceNow = new Date()) {
  const now = new Date(referenceNow);
  const todayKey = toLocalDateKey(now);
  const monthPrefix = todayKey.slice(0, 7);

  // Start of current week (Monday 00:00 local time)
  const weekStart = new Date(now);
  weekStart.setHours(0, 0, 0, 0);
  const day = weekStart.getDay();
  const diffToMon = day === 0 ? -6 : 1 - day;
  weekStart.setDate(weekStart.getDate() + diffToMon);

  let completedToday = 0;
  let completedThisWeek = 0;
  let completedThisMonth = 0;

  const datedList = [];

  for (const task of completedTasks) {
    const doneDate = new Date(task.completedAt || task.updatedAt || now);
    const doneKey = toLocalDateKey(doneDate);

    if (doneKey === todayKey) completedToday += 1;
    if (doneDate >= weekStart && doneDate <= now) completedThisWeek += 1;
    if (doneKey.startsWith(monthPrefix)) completedThisMonth += 1;

    datedList.push({
      taskId: String(task._id || task.id || ''),
      title: task.title,
      category: task.category,
      estimatedMinutes: task.estimatedMinutes,
      completedAt: doneDate.toISOString(),
    });
  }

  datedList.sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));

  const totalCompleted = completedTasks.length;
  const milestones = [
    {
      id: 'first',
      label: 'First Step',
      description: 'Complete your first task',
      earned: totalCompleted >= 1,
    },
    {
      id: 'today',
      label: 'Daily Momentum',
      description: 'Complete at least 1 task today',
      earned: completedToday >= 1,
    },
    {
      id: 'five',
      label: 'Steady Pace',
      description: 'Complete 5 tasks overall',
      earned: totalCompleted >= 5,
    },
    {
      id: 'ten',
      label: 'Deadline Pro',
      description: 'Complete 10 tasks overall',
      earned: totalCompleted >= 10,
    },
  ];

  return {
    totalCompleted,
    completedToday,
    completedThisWeek,
    completedThisMonth,
    recentCompleted: datedList.slice(0, 5),
    milestones,
  };
}

function buildConflictSuggestions(targetTask, tasksInWindow, shortageMinutes, isOverdue) {
  const suggestions = [];
  const flexibleCandidates = tasksInWindow.filter((t) => t.deadlineType === 'Flexible');

  if (isOverdue) {
    if (targetTask.deadlineType === 'Flexible') {
      suggestions.push(
        `This is a Flexible commitment. Consider rescheduling its deadline to an upcoming available day.`
      );
    } else {
      suggestions.push(
        `This is a Fixed commitment and already overdue. Prioritise completing or updating its remaining effort (${formatDuration(shortageMinutes)}).`
      );
    }
    return suggestions;
  }

  if (flexibleCandidates.length > 0) {
    // Prefer lower priority flexible tasks first
    const sortedFlex = [...flexibleCandidates].sort(
      (a, b) => (PRIORITY_RANK[b.priority] || 2) - (PRIORITY_RANK[a.priority] || 2)
    );
    const candidate = sortedFlex[0];
    const candidateRem = getTaskRemainingMinutes(candidate);
    const reduction = Math.min(shortageMinutes, candidateRem);
    suggestions.push(
      `Move flexible task "${candidate.title}" (${candidate.priority} priority) to a later deadline — this would free ${formatDuration(reduction)} of your ${formatDuration(shortageMinutes)} shortage.`
    );
  } else {
    suggestions.push(
      `All tasks in this window have Fixed deadlines and cannot be postponed automatically.`
    );
  }

  suggestions.push(
    `Increase productive availability by ${formatDuration(shortageMinutes)} across upcoming days before ${formatReadableDeadline(targetTask.deadline)}.`
  );
  suggestions.push(
    `Review estimated remaining effort or break down "${targetTask.title}" to see if scope can be trimmed.`
  );

  return suggestions;
}

/**
 * Finds pending tasks that fit within a user's available free time window.
 */
function findTasksForDuration(tasks, availableMinutes, referenceNow = new Date()) {
  const active = (tasks || [])
    .filter((t) => t.status !== 'Completed')
    .map((t) => ({
      taskId: String(t._id || t.id || ''),
      title: t.title,
      category: t.category,
      priority: t.priority,
      deadline: t.deadline,
      deadlineType: t.deadlineType,
      estimatedMinutes: t.estimatedMinutes,
      completedMinutes: t.completedMinutes || 0,
      remainingMinutes: getTaskRemainingMinutes(t),
      isOverdue: new Date(t.deadline) <= new Date(referenceNow),
    }))
    .filter((t) => t.remainingMinutes > 0);

  const sorted = [...active].sort((a, b) => {
    const deadlineDiff = new Date(a.deadline) - new Date(b.deadline);
    if (deadlineDiff !== 0) return deadlineDiff;
    return (PRIORITY_RANK[a.priority] || 2) - (PRIORITY_RANK[b.priority] || 2);
  });

  const exactFits = sorted.filter((t) => t.remainingMinutes <= availableMinutes);
  const partialSuggestions = sorted
    .filter((t) => t.remainingMinutes > availableMinutes)
    .slice(0, 3);

  return {
    availableMinutes,
    matchingTasks: exactFits,
    partialSuggestions,
    message:
      exactFits.length > 0
        ? `Found ${exactFits.length} task${exactFits.length === 1 ? '' : 's'} you can finish within ${formatDuration(availableMinutes)}.`
        : partialSuggestions.length > 0
        ? `No task finishes completely in ${formatDuration(availableMinutes)}, but you can make partial progress on an urgent task below.`
        : 'You have no pending tasks with remaining effort.',
  };
}

module.exports = {
  formatDuration,
  toLocalDateKey,
  getDayAvailability,
  getAvailableMinutesBeforeDeadline,
  analyzeConflictsAndPlan,
  findTasksForDuration,
  getTaskRemainingMinutes,
  computeAccomplishments,
};
