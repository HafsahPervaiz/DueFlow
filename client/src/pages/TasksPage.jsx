import React, { useState, useMemo } from 'react';
import {
  formatDateTime,
  formatDuration,
  getRiskBadgeClass,
} from '../utils/formatters';
import EmptyState from '../components/EmptyState';

export default function TasksPage({
  tasks,
  planner,
  onOpenNewTask,
  onEditTask,
  onDeleteTask,
  onToggleTask,
  onToggleSubtask,
  onOpenProgressModal,
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [deadlineTypeFilter, setDeadlineTypeFilter] = useState('All');
  const [sortBy, setSortBy] = useState('deadline');

  const evalMap = useMemo(() => {
    const map = new Map();
    (planner?.taskEvaluations || []).forEach((e) => map.set(e.taskId, e));
    return map;
  }, [planner]);

  const filteredTasks = useMemo(() => {
    const priorityRank = { High: 1, Medium: 2, Low: 3 };
    const q = search.trim().toLowerCase();

    return [...(tasks || [])]
      .filter((t) => {
        if (statusFilter !== 'All' && t.status !== statusFilter) return false;
        if (categoryFilter !== 'All' && t.category !== categoryFilter) return false;
        if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
        if (deadlineTypeFilter !== 'All' && t.deadlineType !== deadlineTypeFilter)
          return false;
        if (
          q &&
          !t.title.toLowerCase().includes(q) &&
          !(t.description || '').toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'priority') {
          const rankDiff =
            (priorityRank[a.priority] || 2) - (priorityRank[b.priority] || 2);
          if (rankDiff !== 0) return rankDiff;
        }
        return new Date(a.deadline) - new Date(b.deadline);
      });
  }, [
    tasks,
    search,
    statusFilter,
    categoryFilter,
    priorityFilter,
    deadlineTypeFilter,
    sortBy,
  ]);

  return (
    <div className="d-flex flex-column gap-4">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
        <div>
          <h4 className="fw-bold mb-1">Tasks &amp; Subtasks</h4>
          <p className="text-muted-theme small mb-0">
            Manage commitments, break down large tasks, and record partial progress.
          </p>
        </div>
        <button type="button" className="btn btn-teal btn-sm" onClick={onOpenNewTask}>
          <i className="bi bi-plus-lg me-1" />
          Add Task
        </button>
      </div>

      {/* Filters */}
      <div className="surface-card">
        <div className="row g-2 align-items-end">
          <div className="col-md-4">
            <label className="form-label small text-muted-theme mb-1">Search</label>
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="Search title or notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label small text-muted-theme mb-1">Status</label>
            <select
              className="form-select form-select-sm"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label small text-muted-theme mb-1">Category</label>
            <select
              className="form-select form-select-sm"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="All">All Categories</option>
              <option value="Academic">Academic</option>
              <option value="Internship">Internship</option>
              <option value="Work">Work</option>
              <option value="Personal">Personal</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label small text-muted-theme mb-1">Priority</label>
            <select
              className="form-select form-select-sm"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
            >
              <option value="All">All Priorities</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label small text-muted-theme mb-1">Sort By</label>
            <select
              className="form-select form-select-sm"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="deadline">Earliest Deadline</option>
              <option value="priority">Highest Priority</option>
            </select>
          </div>
        </div>
        <div className="d-flex align-items-center gap-2 mt-2">
          <span className="small text-muted-theme">Deadline type:</span>
          {['All', 'Fixed', 'Flexible'].map((type) => (
            <button
              key={type}
              type="button"
              className={`btn btn-sm py-0 px-2 ${
                deadlineTypeFilter === type ? 'btn-teal' : 'btn-outline-theme'
              }`}
              onClick={() => setDeadlineTypeFilter(type)}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Task List */}
      {filteredTasks.length === 0 ? (
        <div className="surface-card">
          <EmptyState
            title="No matching tasks"
            description="Try clearing your filters or create a new task to get started."
            actionLabel="Create Task"
            onAction={onOpenNewTask}
          />
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          {filteredTasks.map((task) => {
            const evaluation = evalMap.get(task._id);
            const isCompleted = task.status === 'Completed';
            const remaining = isCompleted
              ? 0
              : Math.max(0, task.estimatedMinutes - (task.completedMinutes || 0));
            const effortPercent =
              task.estimatedMinutes > 0
                ? Math.min(
                    100,
                    Math.round(
                      ((isCompleted ? task.estimatedMinutes : task.completedMinutes || 0) /
                        task.estimatedMinutes) *
                        100
                    )
                  )
                : 0;
            const totalSubs = task.subtasks?.length || 0;
            const doneSubs =
              task.subtasks?.filter((s) => s.isCompleted).length || 0;

            return (
              <div key={task._id} className="surface-card">
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
                  <div className="flex-grow-1">
                    <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                      <span
                        className={`fw-bold fs-6 ${
                          isCompleted ? 'text-decoration-line-through text-muted-theme' : ''
                        }`}
                      >
                        {task.title}
                      </span>
                      <span className="pill-soft">{task.category}</span>
                      <span className="pill-blue">{task.priority}</span>
                      <span className="badge text-bg-secondary">
                        {task.deadlineType}
                      </span>
                      {!isCompleted && evaluation && (
                        <span className={getRiskBadgeClass(evaluation.riskLevel)}>
                          {evaluation.riskLevel}
                        </span>
                      )}
                      {isCompleted && (
                        <span className="risk-badge risk-safe">Completed</span>
                      )}
                    </div>

                    {task.description && (
                      <p className="small text-secondary-theme mb-2">
                        {task.description}
                      </p>
                    )}

                    <div className="d-flex flex-wrap gap-3 small text-muted-theme mb-2">
                      <span>
                        <i className="bi bi-calendar-event me-1" />
                        Due: {formatDateTime(task.deadline)}
                      </span>
                      <span>
                        <i className="bi bi-hourglass-split me-1" />
                        {isCompleted
                          ? `Completed (${formatDuration(task.estimatedMinutes)})`
                          : `${formatDuration(remaining)} remaining of ${formatDuration(
                              task.estimatedMinutes
                            )}`}
                      </span>
                      {task.resourceLink && (
                        <a
                          href={task.resourceLink}
                          target="_blank"
                          rel="noreferrer"
                          className="text-decoration-none"
                        >
                          <i className="bi bi-box-arrow-up-right me-1" />
                          Resource
                        </a>
                      )}
                    </div>

                    {/* Effort bar */}
                    <div className="d-flex align-items-center gap-2 mb-2" style={{ maxWidth: '340px' }}>
                      <div className="progress flex-grow-1" style={{ height: '6px' }}>
                        <div
                          className="progress-bar"
                          style={{
                            width: `${effortPercent}%`,
                            backgroundColor: 'var(--accent-primary)',
                          }}
                        />
                      </div>
                      <span className="small text-muted-theme">{effortPercent}%</span>
                    </div>

                    {/* Subtasks */}
                    {totalSubs > 0 && (
                      <div className="subtle-panel p-2 mt-2">
                        <div className="small fw-semibold mb-1">
                          Subtasks ({doneSubs}/{totalSubs} steps)
                        </div>
                        <div className="d-flex flex-column gap-1">
                          {task.subtasks.map((sub, idx) => (
                            <div key={sub._id || idx} className="form-check mb-0">
                              <input
                                className="form-check-input"
                                type="checkbox"
                                checked={Boolean(sub.isCompleted)}
                                onChange={() => onToggleSubtask(task, idx)}
                                id={`task-${task._id}-sub-${idx}`}
                              />
                              <label
                                className={`form-check-label small ${
                                  sub.isCompleted
                                    ? 'text-decoration-line-through text-muted-theme'
                                    : ''
                                }`}
                                htmlFor={`task-${task._id}-sub-${idx}`}
                              >
                                {sub.title}
                              </label>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="d-flex flex-wrap gap-2">
                    <button
                      type="button"
                      className={`btn btn-sm ${
                        isCompleted ? 'btn-outline-theme' : 'btn-teal'
                      }`}
                      onClick={() => onToggleTask(task._id)}
                    >
                      <i
                        className={`bi ${
                          isCompleted ? 'bi-arrow-counterclockwise' : 'bi-check2'
                        } me-1`}
                      />
                      {isCompleted ? 'Reopen' : 'Complete'}
                    </button>
                    {!isCompleted && (
                      <button
                        type="button"
                        className="btn btn-outline-theme btn-sm"
                        onClick={() => onOpenProgressModal(task)}
                      >
                        <i className="bi bi-clock-history me-1" />
                        Log Time
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-outline-theme btn-sm"
                      onClick={() => onEditTask(task)}
                    >
                      <i className="bi bi-pencil" />
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-danger btn-sm"
                      onClick={() => onDeleteTask(task)}
                    >
                      <i className="bi bi-trash" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
