import React from 'react';
import { Link } from 'react-router-dom';
import {
  formatDateTime,
  formatDuration,
  getGreeting,
  getRiskBadgeClass,
} from '../utils/formatters';
import EmptyState from '../components/EmptyState';

export default function DashboardPage({
  settings,
  tasks,
  planner,
  onOpenNewTask,
  onOpenProgressModal,
}) {
  const summary = planner?.summary || {
    totalTasks: 0,
    activeTasks: 0,
    completedTasks: 0,
    overdueCount: 0,
    atRiskCount: 0,
    tightCount: 0,
    totalRemainingMinutes: 0,
    todayAvailableMinutes: 0,
    todayAllocatedMinutes: 0,
    todayUtilisationPercent: 0,
  };

  const todayPlan = planner?.dailySchedule?.[0];
  const conflicts = planner?.conflicts || [];
  const evaluations = planner?.taskEvaluations || [];

  const todayFormatted = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const taskMap = new Map((tasks || []).map((t) => [t._id, t]));

  return (
    <div className="d-flex flex-column gap-4">
      {/* Header */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
        <div>
          <h4 className="fw-bold mb-1">{getGreeting(settings?.displayName)}</h4>
          <p className="text-muted-theme small mb-0">{todayFormatted}</p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Link to="/planner" className="btn btn-outline-theme btn-sm">
            <i className="bi bi-clock-history me-1" />
            Available Time Finder
          </Link>
          <button
            type="button"
            className="btn btn-teal btn-sm"
            onClick={onOpenNewTask}
          >
            <i className="bi bi-plus-lg me-1" />
            New Task
          </button>
        </div>
      </div>

      {/* Summary Row */}
      <div className="row g-3">
        <div className="col-sm-6 col-xl-3">
          <div className="surface-card h-100">
            <div className="text-muted-theme small fw-medium mb-1">Active Tasks</div>
            <div className="fs-3 fw-bold">{summary.activeTasks}</div>
            <div className="small text-secondary-theme mt-1">
              {summary.completedTasks} completed overall
            </div>
          </div>
        </div>

        <div className="col-sm-6 col-xl-3">
          <div className="surface-card h-100">
            <div className="text-muted-theme small fw-medium mb-1">
              Tasks at Risk
            </div>
            <div
              className={`fs-3 fw-bold ${
                summary.atRiskCount > 0 ? 'text-danger' : 'text-success'
              }`}
            >
              {summary.atRiskCount}
            </div>
            <div className="small text-secondary-theme mt-1">
              {summary.overdueCount} overdue, {summary.tightCount} tight
            </div>
          </div>
        </div>

        <div className="col-sm-6 col-xl-3">
          <div className="surface-card h-100">
            <div className="text-muted-theme small fw-medium mb-1">
              Today&apos;s Suggested Load
            </div>
            <div className="fs-3 fw-bold">
              {formatDuration(summary.todayAllocatedMinutes)}
            </div>
            <div className="small text-secondary-theme mt-1">
              of {formatDuration(summary.todayAvailableMinutes)} available today
            </div>
          </div>
        </div>

        <div className="col-sm-6 col-xl-3">
          <div className="surface-card h-100">
            <div className="text-muted-theme small fw-medium mb-1">
              Today&apos;s Utilisation
            </div>
            <div className="fs-3 fw-bold">{summary.todayUtilisationPercent}%</div>
            <div className="progress mt-2" style={{ height: '6px' }}>
              <div
                className="progress-bar"
                role="progressbar"
                style={{
                  width: `${Math.min(100, summary.todayUtilisationPercent)}%`,
                  backgroundColor:
                    summary.todayUtilisationPercent > 95
                      ? '#dc2626'
                      : 'var(--accent-primary)',
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      {summary.totalTasks === 0 ? (
        <div className="surface-card">
          <EmptyState
            title="No tasks planned yet"
            description="Add your upcoming assignments, assessments, or commitments to detect deadline conflicts and generate a realistic daily plan."
            actionLabel="Create Your First Task"
            onAction={onOpenNewTask}
          />
        </div>
      ) : (
        <div className="row g-4">
          {/* Left Column: Conflicts & Suggestions */}
          <div className="col-lg-7 d-flex flex-column gap-4">
            <div className="surface-card">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <h6 className="fw-bold mb-0">
                  <i className="bi bi-exclamation-diamond me-2 text-warning" />
                  Deadline Conflict Warnings
                </h6>
                <span className="pill-soft">{conflicts.length} active</span>
              </div>

              {conflicts.length === 0 ? (
                <div className="subtle-panel p-3 d-flex align-items-center gap-3">
                  <i className="bi bi-shield-check fs-4 text-success" />
                  <div>
                    <div className="fw-semibold small">No deadline conflicts detected</div>
                    <div className="text-muted-theme small">
                      Your pending workload fits within your configured productive hours.
                    </div>
                  </div>
                </div>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {conflicts.map((conflict, idx) => (
                    <div
                      key={`${conflict.taskId}-${idx}`}
                      className="subtle-panel p-3"
                    >
                      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                        <span className={getRiskBadgeClass(conflict.severity)}>
                          {conflict.severity}
                        </span>
                        <span className="small text-muted-theme">
                          {conflict.deadlineType} deadline •{' '}
                          {formatDateTime(conflict.deadline)}
                        </span>
                      </div>
                      <p className="fw-semibold small mb-2">{conflict.message}</p>
                      {conflict.suggestions?.length > 0 && (
                        <ul className="small text-secondary-theme mb-0 ps-3">
                          {conflict.suggestions.map((s, sIdx) => (
                            <li key={sIdx}>{s}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Upcoming Commitments */}
            <div className="surface-card">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <h6 className="fw-bold mb-0">Upcoming Commitments</h6>
                <Link to="/tasks" className="small text-decoration-none">
                  View all tasks
                </Link>
              </div>

              {evaluations.length === 0 ? (
                <p className="text-muted-theme small mb-0">
                  All tasks are completed!
                </p>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {evaluations.slice(0, 5).map((item) => {
                    const fullTask = taskMap.get(item.taskId);
                    return (
                      <div
                        key={item.taskId}
                        className="subtle-panel p-2 px-3 d-flex flex-wrap align-items-center justify-content-between gap-2"
                      >
                        <div>
                          <div className="fw-semibold small">{item.title}</div>
                          <div className="text-muted-theme" style={{ fontSize: '0.78rem' }}>
                            {formatDateTime(item.deadline)} • {item.category} •{' '}
                            {formatDuration(item.remainingMinutes)} left
                          </div>
                        </div>
                        <div className="d-flex align-items-center gap-2">
                          <span className={getRiskBadgeClass(item.riskLevel)}>
                            {item.riskLevel}
                          </span>
                          {fullTask && (
                            <button
                              type="button"
                              className="btn btn-outline-theme btn-sm py-0 px-2"
                              title="Log progress"
                              onClick={() => onOpenProgressModal(fullTask)}
                            >
                              <i className="bi bi-plus-circle" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Today's Suggested Workload */}
          <div className="col-lg-5">
            <div className="surface-card h-100">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <h6 className="fw-bold mb-0">Today&apos;s Suggested Plan</h6>
                <Link to="/planner" className="small text-decoration-none">
                  Full week
                </Link>
              </div>

              {!todayPlan?.isAvailable ? (
                <div className="subtle-panel p-3 small text-muted-theme">
                  Today is marked as unavailable in your schedule. You can adjust
                  your availability in Settings if you plan to work today.
                </div>
              ) : todayPlan.allocations.length === 0 ? (
                <div className="subtle-panel p-3 small text-muted-theme">
                  No upcoming work needs to be scheduled for today. You have{' '}
                  {formatDuration(todayPlan.capacityMinutes)} of open capacity.
                </div>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {todayPlan.allocations.map((alloc, idx) => {
                    const fullTask = taskMap.get(alloc.taskId);
                    return (
                      <div
                        key={`${alloc.taskId}-${idx}`}
                        className="subtle-panel p-3 d-flex align-items-center justify-content-between gap-2"
                      >
                        <div>
                          <div className="fw-semibold small">{alloc.title}</div>
                          <div className="text-muted-theme" style={{ fontSize: '0.78rem' }}>
                            {alloc.category} • {alloc.priority} priority
                          </div>
                        </div>
                        <div className="d-flex align-items-center gap-2">
                          <span className="pill-blue">
                            {formatDuration(alloc.allocatedMinutes)}
                          </span>
                          {fullTask && (
                            <button
                              type="button"
                              className="btn btn-outline-theme btn-sm py-0 px-2"
                              onClick={() => onOpenProgressModal(fullTask)}
                              title="Log progress"
                            >
                              Log
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {planner?.unscheduledWork?.length > 0 && (
                <div className="mt-3 p-3 rounded-3 border border-danger small">
                  <div className="fw-semibold text-danger mb-1">
                    Unscheduled Overflow
                  </div>
                  {planner.unscheduledWork.map((u) => (
                    <div key={u.taskId} className="text-secondary-theme">
                      • {u.title}: {formatDuration(u.unscheduledMinutes)} could not fit
                      before deadline.
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
