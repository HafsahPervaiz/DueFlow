function relativeDate(base, daysOffset, hour = 18, minute = 0) {
  const d = new Date(base);
  d.setDate(d.getDate() + daysOffset);
  d.setHours(hour, minute, 0, 0);
  return d;
}

function buildSampleTasks(referenceNow = new Date()) {
  return [
    {
      title: 'Complete technical recruitment assessment',
      description:
        'Build, test, and document the MERN stack Deadline Conflict Avoidance Planner for Frigga Cloud Labs.',
      category: 'Internship',
      deadline: relativeDate(referenceNow, 2, 20, 0),
      estimatedMinutes: 360,
      completedMinutes: 120,
      priority: 'High',
      status: 'In Progress',
      deadlineType: 'Fixed',
      resourceLink: 'https://react.dev/',
      subtasks: [
        { title: 'Finalise requirements and database schema', isCompleted: true },
        { title: 'Implement backend REST APIs and planner engine', isCompleted: true },
        { title: 'Build React frontend dashboard and planner views', isCompleted: false },
        { title: 'Run unit tests and verify production build', isCompleted: false },
        { title: 'Update README and PROJECT_GUIDE documentation', isCompleted: false },
      ],
    },
    {
      title: 'Prepare for Python practical examination',
      description:
        'Revise file handling, OOP, exception handling, and practice lab programs.',
      category: 'Academic',
      deadline: relativeDate(referenceNow, 1, 17, 0),
      estimatedMinutes: 240,
      completedMinutes: 60,
      priority: 'High',
      status: 'In Progress',
      deadlineType: 'Fixed',
      subtasks: [
        { title: 'Review OOP and inheritance examples', isCompleted: true },
        { title: 'Practice file I/O and CSV parsing questions', isCompleted: false },
        { title: 'Solve 3 mock practical problems', isCompleted: false },
      ],
    },
    {
      title: 'Review internship onboarding documentation',
      description:
        'Read through the assessment guidelines, Git submission checklist, and Code0 extension notes.',
      category: 'Internship',
      deadline: relativeDate(referenceNow, 2, 14, 0),
      estimatedMinutes: 25,
      completedMinutes: 0,
      priority: 'Medium',
      status: 'Pending',
      deadlineType: 'Flexible',
      subtasks: [],
    },
    {
      title: 'Revise JavaScript array & async/await concepts',
      description:
        'Quick 30-minute refresher on Promises, async/await error handling, and array methods for interviews.',
      category: 'Personal',
      deadline: relativeDate(referenceNow, 3, 21, 0),
      estimatedMinutes: 30,
      completedMinutes: 0,
      priority: 'Medium',
      status: 'Pending',
      deadlineType: 'Flexible',
      subtasks: [],
    },
    {
      title: 'Complete university DBMS assignment',
      description: 'Write SQL normalization examples (1NF to BCNF) and ER diagram notes.',
      category: 'Academic',
      deadline: relativeDate(referenceNow, 4, 18, 0),
      estimatedMinutes: 150,
      completedMinutes: 0,
      priority: 'Medium',
      status: 'Pending',
      deadlineType: 'Fixed',
      subtasks: [
        { title: 'Draw ER diagram for library system', isCompleted: false },
        { title: 'Write normalization steps up to BCNF', isCompleted: false },
      ],
    },
    {
      title: 'Prepare technical interview questions',
      description:
        'Prepare concise explanations for MERN architecture, REST APIs, and conflict detection logic.',
      category: 'Internship',
      deadline: relativeDate(referenceNow, 5, 19, 0),
      estimatedMinutes: 90,
      completedMinutes: 0,
      priority: 'Low',
      status: 'Pending',
      deadlineType: 'Flexible',
      subtasks: [],
    },
    {
      title: 'Submit semester project synopsis',
      description: 'Finalised one-page synopsis approved by faculty mentor.',
      category: 'Academic',
      deadline: relativeDate(referenceNow, -1, 17, 0),
      estimatedMinutes: 60,
      completedMinutes: 60,
      priority: 'High',
      status: 'Completed',
      deadlineType: 'Fixed',
      completedAt: relativeDate(referenceNow, -2, 16, 30),
      subtasks: [
        { title: 'Draft problem statement', isCompleted: true },
        { title: 'Get mentor signature', isCompleted: true },
      ],
    },
  ];
}

module.exports = {
  buildSampleTasks,
};
