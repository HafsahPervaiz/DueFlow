import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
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
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [riskFilter, setRiskFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [deadlineTypeFilter, setDeadlineTypeFilter] = useState('All');
  const [sortBy, setSortBy] = useState('deadline');

  // Sync contextual filter from Dashboard links (?filter=active | at-risk | completed)
  useEffect(() => {
    const param = searchParams.get('filter');
    if (param === 'active') {
      setStatusFilter('Active');
      setRiskFilter('All');
    } else if (param === 'at-risk') {
      setStatusFilter('Active');
      setRiskFilter('At Risk');
    } else if (param === 'completed') {
      setStatusFilter('Completed');
      setRiskFilter('All');
    }
  }, [searchParams]);

  const evalMap = useMemo(() => {
    const map = new Map();
    (planner?.taskEvaluations || []).forEach((e) => map.set(e.taskId, e));
    return map;
  }, [planner]);

  const hasActiveFilters =
    search.trim() !== '' ||
    statusFilter !== 'All' ||
    riskFilter !== 'All' ||
    categoryFilter !== 'All' ||
    priorityFilter !== 'All' ||
    deadlineTypeFilter !== 'All';

  function clearAllFilters() {
    setSearch('');
    setStatusFilter('All');
    setRiskFilter('All');
    setCategoryFilter('All');
    setPriorityFilter('All');
    setDeadlineTypeFilter('All');
    setSearchParams({});
  }

  const filteredTasks = useMemo(() => {
    const priorityRank = { High: 1, Medium: 2, Low: 3 };
    const q = search.trim().toLowerCase();

    return [...(tasks || [])]
      .filter((t) => {
        if (statusFilter === 'Active' && t.status === 'Completed') return false;
        if (
          statusFilter !== 'All' &&
          statusFilter !== 'Active' &&
          t.status !== statusFilter
        ) {
          return false;
        }
        if (riskFilter === 'At Risk') {
          const ev = evalMap.get(t._id);
          if (!ev || (ev.riskLevel !== 'At Risk' && ev.riskLevel !== 'Overdue')) {
            return false;
          }
        }
        if (categoryFilter !== 'All' && t.category !== categoryFilter) return false;
        if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
        if (deadlineTypeFilter !== 'All' && t.deadlineType !== deadlineTypeFilter) {
          return false;
        }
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
    evalMap,
    search,
    statusFilter,
    riskFilter,
    categoryFilter,
    priorityFilter,
    deadlineTypeFilter,
    sortBy,
  ]);

  return (
    <div className="d-flex flex-column gap-3">
      {/* Compact Filter Bar */}
      <div className="surface-card py-3">
        <div className="d-flex flex-wrap gap-2 align-items-center">
          <div className="flex-grow-1" style={{ minWidth: '220px' }}>
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="Search tasks by title or notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div style={{ minWidth: '140px' }}>
            <select
              className="form-select form-select-sm"
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active Only</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>
          </div>

          <div style={{ minWidth: '145px' }}>
            <select
              className="form-select form-select-sm"
              aria-label="Filter by category"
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

          <div style={{ minWidth: '130px' }}>
            <select
              className="form-select form-select-sm"
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
            >
              <option value="All">All Priorities</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>

          <div style={{ minWidth: '140px' }}>
            <select
              className="form-select form-select-sm"
              aria-label="Filter by deadline type"
              value={deadlineTypeFilter}
              onChange={(e) => setDeadlineTypeFilter(e.target.value)}
            >
              <option value="All">All Deadlines</option>
              <option value="Fixed">Fixed</option>
              <option value="Flexible">Flexible</option>
            </select>
          </div>

          <div style={{ minWidth: '155px' }}>
            <select
              className="form-select form-select-sm"
              aria-label="Sort tasks"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="deadline">Sort: Deadline</option>
              <option value="priority">Sort: Priority</option>
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              className="btn btn-ghost-theme btn-sm"
              onClick={clearAllFilters}
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Task List */}
      <div className="surface-card p-0 overflow-hidden">
        {(tasks || []).length === 0 ? (
          <EmptyState
            icon="bi-check2-square"
            title="No tasks created yet"
            description="Add your first assignment, exam, or commitment to track deadlines and workload."
            actionLabel="Create Task"
            onAction={onOpenNewTask}
          />
        ) : filteredTasks.length === 0 ? (
          <EmptyState
            icon="bi-funnel"
            title="No matching tasks"
            description="No tasks match your current search or filter criteria."
            actionLabel="Clear Filters"
            onAction={clearAllFilters}
          />
        ) : (
          <div>
            {filteredTasks.map((task) => {
              const evaluation = evalMap.get(task._id);
              const isCompleted = task.status === 'Completed';
              const remaining = isCompleted
                ? 0
                : Math.max(0, task.estimatedMinutes - (task.completedMinutes || 0));
              const totalSubs = task.subtasks?.length || 0;
              const doneSubs =
                task.subtasks?.filter((s) => s.isCompleted).length || 0;

              return (
                <div key={task._id} className="list-row">
                  <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
                    <div className="d-flex align-items-start gap-3 flex-grow-1 min-w-0">
                      <button
                        type="button"
                        className="btn btn-ghost-theme p-0 mt-1 flex-shrink-0"
                        onClick={() => onToggleTask(task._id)}
                        title={isCompleted ? 'Reopen task' : 'Mark completed'}
                        aria-label={isCompleted ? 'Reopen task' : 'Mark completed'}
                      >
                        <i
                          className={`bi fs-5 ${
                            isCompleted
                              ? 'bi-check-circle-fill text-status-success'
                              : 'bi-circle text-muted-theme'
                          }`}
                        />
                      </button>

                      <div className="flex-grow-1 min-w-0">
                        <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                          <button
                            type="button"
                            className={`btn btn-link p-0 text-start fw-semibold text-decoration-none ${
                              isCompleted
                                ? 'text-decoration-line-through text-muted-theme'
                                : ''
                            }`}
                            style={{ color: isCompleted ? undefined : 'var(--text-primary)' }}
                            onClick={() => onEditTask(task)}
                          >
                            {task.title}
                          </button>
                          <span className="meta-pill">{task.category}</span>
                          <span className="meta-pill">{task.priority}</span>
                          <span className="meta-pill">{task.deadlineType}</span>
                          {!isCompleted && evaluation && (
                            <span className={getRiskBadgeClass(evaluation.riskLevel)}>
                              {evaluation.riskLevel}
                            </span>
                          )}
                        </div>

                        <div className="d-flex flex-wrap gap-3 small text-secondary-theme">
                          <span>
                            <i className="bi bi-calendar3 me-1" />
                            {formatDateTime(task.deadline)}
                          </span>
                          <span>
                            <i className="bi bi-hourglass-split me-1" />
                            {isCompleted
                              ? `Done (${formatDuration(task.estimatedMinutes)})`
                              : `${formatDuration(remaining)} left of ${formatDuration(
                                  task.estimatedMinutes
                                )}`}
                          </span>
                          {totalSubs > 0 && (
                            <span>
                              <i className="bi bi-list-check me-1" />
                              {doneSubs}/{totalSubs} steps
                            </span>
                          )}
                          {task.resourceLink && (
                            <a
                              href={task.resourceLink}
                              target="_blank"
                              rel="noreferrer"
                              className="text-decoration-none text-accent"
                            >
                              <i className="bi bi-box-arrow-up-right me-1" />
                              Link
                            </a>
                          )}
                        </div>

                        {totalSubs > 0 && (
                          <div className="mt-2 ps-1 d-flex flex-column gap-1">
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
                                      : 'text-secondary-theme'
                                  }`}
                                  htmlFor={`task-${task._id}-sub-${idx}`}
                                >
                                  {sub.title}
                                </label>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="d-flex align-items-center gap-1 flex-shrink-0">
                      {!isCompleted && (
                        <>
                          <button
                            type="button"
                            className="btn btn-outline-theme btn-sm"
                            onClick={() => navigate(`/focus?taskId=${task._id}`)}
                            title="Start focus session"
                          >
                            <i className="bi bi-stopwatch me-1" />
                            Focus
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-theme btn-sm"
                            onClick={() => onOpenProgressModal(task)}
                          >
                            Log
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        className="btn btn-ghost-theme btn-sm"
                        onClick={() => onEditTask(task)}
                        title="Edit task"
                        aria-label="Edit task"
                      >
                        <i className="bi bi-pencil" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost-theme btn-sm text-status-danger"
                        onClick={() => onDeleteTask(task)}
                        title="Delete task"
                        aria-label="Delete task"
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
    </div>
  );
}
