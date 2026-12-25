const test = require('node:test');
const assert = require('node:assert/strict');
const { validateTaskPayload, isValidObjectId } = require('../utils/validation');

test('validateTaskPayload accepts a valid task', () => {
  const errors = validateTaskPayload({
    title: 'Complete assessment',
    deadline: new Date(Date.now() + 86400000).toISOString(),
    estimatedMinutes: 120,
    completedMinutes: 30,
    resourceLink: 'https://example.com/docs',
    subtasks: [{ title: 'Step 1', isCompleted: false }],
  });
  assert.equal(errors.length, 0);
});

test('validateTaskPayload rejects empty/whitespace title, invalid dates, negative/inconsistent durations, and bad URLs', () => {
  const errors = validateTaskPayload({
    title: '   ',
    deadline: 'not-a-date',
    estimatedMinutes: 60,
    completedMinutes: 90,
    resourceLink: 'ftp://invalid-scheme',
    subtasks: [{ title: '   ' }],
  });
  assert.ok(errors.length >= 5);
});

test('isValidObjectId validates MongoDB ObjectId strings', () => {
  assert.equal(isValidObjectId('507f1f77bcf86cd799439011'), true);
  assert.equal(isValidObjectId('invalid-id'), false);
});
