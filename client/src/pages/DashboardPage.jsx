import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  formatDateTime,
  formatDuration,
  getGreeting,
  getRiskBadgeClass,
} from '../utils/formatters';

function CapacityRing({ percent, allocated, available }) {
  const clamped = Math.min(100, Math.max(0, percent || 0));
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="d-flex align-items-center gap-3">
      <svg width="92" height="92" viewBox="0 0 92 92" className="flex-shrink-0">
        <circle
          cx="46"
          cy="46"
          r={radius}
          fill="none"
          stroke="var(--border-color)"
          strokeWidth="7"
        />
        <circle
          cx="46"
          cy="46"
          r={radius}
          fill="none"
          stroke={
            clamped > 95 ? 'var(--status-danger)' : 'var(--accent-primary)'
          }
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 46 46)"
        />
        <text
          x="46"
          y="50"
          textAnchor="middle"
          fill="var(--text-primary)"
          fontSize="15"
          fontWeight="600"
        >
          {clamped}%
        </text>
      </svg>
      <div>
        <div className="fw-semibold">
          {formatDuration(allocated)} planned
        </div>
        <div className="small text-secondary-theme">
          of {formatDuration(available)} available today
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage({
  settings,
  tasks,
  planner,
  onOpenNewTask,
  onEditTask,
  onOpenProgressModal,
}) {
  const navigate = useNavigate();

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
    month: 'long',
    day: 'numeric',
  });

  const taskMap = new Map((tasks || []).map((t) => [t._id, t]));

  return (
    <div className="d-flex flex-column gap-4">
      {/* Greeting */}
      <div className="d-flex flex-wrap align-items-baseline justify-content-between gap-2">
        <div>
          <h4 className="fw-semibold mb-1">{getGreeting(settings?.displayName)}</h4>
          <p className="text-secondary-theme small mb-0">{todayFormatted}</p>
        </div>
        <Link to="/planner#time-finder" className="btn btn-outline-theme btn-sm">
          <i className="bi bi-clock me-1" />
          Available Time Finder
        </Link>
      </div>

      {/* Contextual Conflict Warning */}
      {conflicts.length > 0 && (
        <div className="conflict-banner d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div className="d-flex align-items-start gap-2">
            <i className="bi bi-exclamation-triangle text-status-danger mt-1" />
            <div>
              <div className="fw-semibold small">{conflicts[0].message}</div>
              {conflicts.length > 1 && (
                <div className="small text-secondary-theme">
                  +{conflicts.length - 1} more deadline{' '}
                  {conflicts.length - 1 === 1 ? 'conflict' : 'conflicts'} detected
                </div>
              )}
            </div>
          </div>
          <Link to="/planner" className="btn btn-outline-theme btn-sm flex-shrink-0">
            Review Plan
          </Link>
        </div>
      )}

      {/* First-use Guidance when no tasks exist */}
      {summary.totalTasks === 0 ? (
        <div className="surface-card">
          <h6 className="fw-semibold mb-2">Getting Started with DueFlow</h6>
          <p className="small text-secondary-theme mb-3">
            Set your realistic daily hours and add your upcoming deadlines to see
            where conflicts occur.
          </p>
          <div className="d-flex flex-column gap-2 mb-3">
            <div className="d-flex align-items-center gap-2 small">
              <i className="bi bi-1-circle text-accent" />
              <span>
                <Link to="/settings" className="text-decoration-none fw-medium">
                  Configure your weekly availability
                </Link>{' '}
                (or load sample tasks to explore).
              </span>
            </div>
            <div className="d-flex align-items-center gap-2 small">
              <i className="bi bi-2-circle text-accent" />
              <span>
                <button
                  type="button"
                  className="btn btn-link p-0 small fw-medium text-decoration-none align-baseline"
                  onClick={onOpenNewTask}
                >
                  Create your first task
                </button>{' '}
                with its deadline and estimated effort.
              </span>
            </div>
            <div className="d-flex align-items-center gap-2 small">
              <i className="bi bi-3-circle text-accent" />
              <span>Review your suggested daily workload in the Weekly Planner.</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="row g-4">
          {/* Left Column (Larger): Today's Recommended Tasks & Upcoming Deadlines */}
          <div className="col-lg-7 d-flex flex-column gap-4">
            <div className="surface-card p-0 overflow-hidden">
              <div className="d-flex align-items-center justify-content-between px-3 py-3 border-bottom" style={{ borderColor: 'var(--border-color)' }}>
                <h6 className="fw-semibold mb-0">Today&apos;s Recommended Tasks</h6>
                <Link to="/planner" className="small text-decoration-none text-accent">
                  Weekly view
                </Link>
              </div>

              {!todayPlan?.isAvailable ? (
                <div className="p-3 small text-secondary-theme">
                  Today is marked unavailable in Settings.
                </div>
              ) : todayPlan.allocations.length === 0 ? (
                <div className="p-3 small text-secondary-theme">
                  No tasks scheduled for today. You have{' '}
                  {formatDuration(todayPlan.capacityMinutes)} of open capacity.
                </div>
              ) : (
                <div>
                  {todayPlan.allocations.map((alloc, idx) => {
                    const fullTask = taskMap.get(alloc.taskId);
                    return (
                      <div
                        key={`${alloc.taskId}-${idx}`}
                        className="list-row d-flex align-items-center justify-content-between gap-2"
                      >
                        <div className="min-w-0">
                          <button
                            type="button"
                            className="btn btn-link p-0 text-start fw-medium text-decoration-none text-truncate d-block"
                            style={{ color: 'var(--text-primary)', maxWidth: '100%' }}
                            onClick={() => fullTask && onEditTask(fullTask)}
                          >
                            {alloc.title}
                          </button>
                          <div className="small text-muted-theme">
                            {alloc.category} • {alloc.priority} priority
                          </div>
                        </div>

                        <div className="d-flex align-items-center gap-2 flex-shrink-0">
                          <span className="accent-pill">
                            {formatDuration(alloc.allocatedMinutes)}
                          </span>
                          {fullTask && (
                            <>
                              <button
                                type="button"
                                className="btn btn-ghost-theme btn-sm py-1 px-2"
                                title="Start focus session"
                                onClick={() =>
                                  navigate(`/focus?taskId=${fullTask._id}`)
                                }
                              >
                                <i className="bi bi-play-circle" />
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline-theme btn-sm py-0 px-2"
                                onClick={() => onOpenProgressModal(fullTask)}
                              >
                                Log
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Upcoming Deadlines */}
            <div className="surface-card p-0 overflow-hidden">
              <div className="d-flex align-items-center justify-content-between px-3 py-3 border-bottom" style={{ borderColor: 'var(--border-color)' }}>
                <h6 className="fw-semibold mb-0">Upcoming Deadlines</h6>
                <Link to="/tasks" className="small text-decoration-none text-accent">
                  All tasks
                </Link>
              </div>

              {evaluations.length === 0 ? (
                <div className="p-3 small text-secondary-theme">
                  All tasks are completed.
                </div>
              ) : (
                <div>
                  {evaluations.slice(0, 5).map((item) => {
                    const fullTask = taskMap.get(item.taskId);
                    return (
                      <div
                        key={item.taskId}
                        className="list-row d-flex flex-wrap align-items-center justify-content-between gap-2"
                      >
                        <div className="min-w-0">
                          <button
                            type="button"
                            className="btn btn-link p-0 text-start fw-medium text-decoration-none text-truncate d-block"
                            style={{ color: 'var(--text-primary)', maxWidth: '100%' }}
                            onClick={() => fullTask && onEditTask(fullTask)}
                          >
                            {item.title}
                          </button>
                          <div className="small text-muted-theme">
                            {formatDateTime(item.deadline)} •{' '}
                            {formatDuration(item.remainingMinutes)} left
                          </div>
                        </div>
                        <span className={getRiskBadgeClass(item.riskLevel)}>
                          {item.riskLevel}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Column (Smaller): Compact Workload Summary & Capacity */}
          <div className="col-lg-5 d-flex flex-column gap-4">
            <div className="surface-card">
              <h6 className="fw-semibold mb-3">Today&apos;s Capacity</h6>
              <CapacityRing
                percent={summary.todayUtilisationPercent}
                allocated={summary.todayAllocatedMinutes}
                available={summary.todayAvailableMinutes}
              />
              {planner?.unscheduledWork?.length > 0 && (
                <div className="mt-3 pt-3 border-top small text-status-danger" style={{ borderColor: 'var(--border-color)' }}>
                  {planner.unscheduledWork.length} task
                  {planner.unscheduledWork.length === 1 ? '' : 's'} cannot fit
                  within available hours before deadline.
                </div>
              )}
            </div>

            <div className="d-flex flex-column gap-2">
              <Link to="/tasks?filter=active" className="kpi-link">
                <div className="d-flex align-items-center justify-content-between">
                  <div className="d-flex align-items-center gap-3">
                    <span
                      className="d-inline-flex align-items-center justify-content-center rounded-3"
                      style={{
                        width: '36px',
                        height: '36px',
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--accent-primary)',
                      }}
                    >
                      <i className="bi bi-list-task" />
                    </span>
                    <div>
                      <div className="small text-secondary-theme">Active Tasks</div>
                      <div className="fw-semibold fs-5 lh-sm">
                        {summary.activeTasks}
                      </div>
                    </div>
                  </div>
                  <i className="bi bi-chevron-right text-muted-theme small" />
                </div>
              </Link>

              <Link to="/tasks?filter=at-risk" className="kpi-link">
                <div className="d-flex align-items-center justify-content-between">
                  <div className="d-flex align-items-center gap-3">
                    <span
                      className="d-inline-flex align-items-center justify-content-center rounded-3"
                      style={{
                        width: '36px',
                        height: '36px',
                        backgroundColor:
                          summary.atRiskCount > 0
                            ? 'var(--status-danger-bg)'
                            : 'var(--status-success-bg)',
                        color:
                          summary.atRiskCount > 0
                            ? 'var(--status-danger)'
                            : 'var(--status-success)',
                      }}
                    >
                      <i className="bi bi-exclamation-circle" />
                    </span>
                    <div>
                      <div className="small text-secondary-theme">
                        At Risk / Overdue
                      </div>
                      <div className="fw-semibold fs-5 lh-sm">
                        {summary.atRiskCount}
                      </div>
                    </div>
                  </div>
                  <i className="bi bi-chevron-right text-muted-theme small" />
                </div>
              </Link>

              <Link to="/tasks?filter=completed" className="kpi-link">
                <div className="d-flex align-items-center justify-content-between">
                  <div className="d-flex align-items-center gap-3">
                    <span
                      className="d-inline-flex align-items-center justify-content-center rounded-3"
                      style={{
                        width: '36px',
                        height: '36px',
                        backgroundColor: 'var(--status-success-bg)',
                        color: 'var(--status-success)',
                      }}
                    >
                      <i className="bi bi-check2-circle" />
                    </span>
                    <div>
                      <div className="small text-secondary-theme">Completed</div>
                      <div className="fw-semibold fs-5 lh-sm">
                        {summary.completedTasks}
                      </div>
                    </div>
                  </div>
                  <i className="bi bi-chevron-right text-muted-theme small" />
                </div>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
