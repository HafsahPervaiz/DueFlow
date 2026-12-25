import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import {
  formatDateTime,
  formatDuration,
  toLocalDateKey,
} from '../utils/formatters';

const TIME_PRESETS = [15, 30, 45, 60, 120];

export default function WeeklyPlannerPage({
  tasks,
  planner,
  onEditTask,
}) {
  const navigate = useNavigate();
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedMinutes, setSelectedMinutes] = useState(30);
  const [customMinutes, setCustomMinutes] = useState('30');
  const [finderResult, setFinderResult] = useState(null);
  const [finderLoading, setFinderLoading] = useState(false);
  const [finderError, setFinderError] = useState('');

  const todayKey = toLocalDateKey(new Date());
  const taskMap = useMemo(
    () => new Map((tasks || []).map((t) => [t._id, t])),
    [tasks]
  );

  const weekDays = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const dayOfWeek = start.getDay();
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    start.setDate(start.getDate() + diffToMonday + weekOffset * 7);

    const scheduleMap = new Map(
      (planner?.dailySchedule || []).map((d) => [d.dateKey, d])
    );

    const result = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const key = toLocalDateKey(d);
      const slot = scheduleMap.get(key);
      const deadlines = (tasks || []).filter(
        (t) => toLocalDateKey(t.deadline) === key
      );

      result.push({
        date: d,
        dateKey: key,
        isToday: key === todayKey,
        isPast: key < todayKey,
        slot: slot || null,
        deadlines,
      });
    }
    return result;
  }, [weekOffset, planner, tasks, todayKey]);

  const weekRangeLabel = useMemo(() => {
    if (weekDays.length === 0) return '';
    const opts = { month: 'short', day: 'numeric' };
    return `${weekDays[0].date.toLocaleDateString(
      'en-IN',
      opts
    )} – ${weekDays[6].date.toLocaleDateString('en-IN', opts)}`;
  }, [weekDays]);

  async function runTimeFinder(mins) {
    const parsed = Number(mins);
    if (!Number.isInteger(parsed) || parsed < 5 || parsed > 1440) {
      setFinderError('Enter a whole number between 5 and 1440 minutes.');
      return;
    }
    setSelectedMinutes(parsed);
    setFinderLoading(true);
    setFinderError('');
    try {
      const res = await api.getAvailableTimeMatches(parsed);
      setFinderResult(res.data);
    } catch (err) {
      setFinderError(err.message || 'Could not search available tasks.');
    } finally {
      setFinderLoading(false);
    }
  }

  return (
    <div className="d-flex flex-column gap-4">
      {/* Week Header & Navigation */}
      <div className="surface-card">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
          <div>
            <h6 className="fw-semibold mb-0">{weekRangeLabel}</h6>
            <div className="small text-secondary-theme">
              Daily suggested workload within your available hours
            </div>
          </div>

          <div className="btn-group btn-group-sm" role="group" aria-label="Week navigation">
            <button
              type="button"
              className="btn btn-outline-theme"
              onClick={() => setWeekOffset((w) => w - 1)}
            >
              <i className="bi bi-chevron-left me-1" />
              Prev
            </button>
            <button
              type="button"
              className={`btn ${
                weekOffset === 0 ? 'btn-accent' : 'btn-outline-theme'
              }`}
              onClick={() => setWeekOffset(0)}
            >
              This Week
            </button>
            <button
              type="button"
              className="btn btn-outline-theme"
              onClick={() => setWeekOffset((w) => w + 1)}
            >
              Next
              <i className="bi bi-chevron-right ms-1" />
            </button>
          </div>
        </div>

        {/* Responsive 7-day calendar layout */}
        <div className="row row-cols-1 row-cols-md-2 row-cols-xl-4 g-3">
          {weekDays.map((day) => {
            const cap = day.slot?.capacityMinutes || 0;
            const alloc = day.slot?.allocatedMinutes || 0;
            const util = cap > 0 ? Math.round((alloc / cap) * 100) : 0;
            const isOverloaded =
              day.deadlines.some((d) => d.status !== 'Completed') &&
              cap === 0 &&
              !day.isPast;

            return (
              <div key={day.dateKey} className="col">
                <div
                  className="subtle-panel p-3 h-100 d-flex flex-column gap-2"
                  style={{
                    opacity: day.isPast ? 0.65 : 1,
                    borderColor: day.isToday
                      ? 'var(--accent-primary)'
                      : isOverloaded
                      ? 'var(--status-danger)'
                      : 'var(--border-color)',
                    borderWidth: day.isToday ? '2px' : '1px',
                  }}
                >
                  <div className="d-flex align-items-center justify-content-between gap-1">
                    <div className="d-flex align-items-center gap-2">
                      <span className="fw-semibold small">
                        {day.date.toLocaleDateString('en-IN', {
                          weekday: 'short',
                          day: 'numeric',
                          month: 'short',
                        })}
                      </span>
                      {day.isToday && <span className="accent-pill">Today</span>}
                    </div>
                    <span className="small text-secondary-theme">
                      {day.slot
                        ? `${formatDuration(alloc)} / ${formatDuration(cap)}`
                        : day.isPast
                        ? 'Past'
                        : '—'}
                    </span>
                  </div>

                  {day.slot && (
                    <div className="progress" style={{ height: '4px' }}>
                      <div
                        className="progress-bar"
                        style={{
                          width: `${Math.min(100, util)}%`,
                          backgroundColor:
                            util >= 95
                              ? 'var(--status-warning)'
                              : 'var(--accent-primary)',
                        }}
                      />
                    </div>
                  )}

                  {isOverloaded && (
                    <div className="small text-status-danger fw-medium">
                      <i className="bi bi-exclamation-circle me-1" />
                      Deadline on unavailable day
                    </div>
                  )}

                  {day.slot?.allocations?.length > 0 && (
                    <div className="d-flex flex-column gap-1 mt-1">
                      {day.slot.allocations.map((a, idx) => {
                        const fullTask = taskMap.get(a.taskId);
                        return (
                          <button
                            key={`${a.taskId}-${idx}`}
                            type="button"
                            onClick={() => fullTask && onEditTask(fullTask)}
                            className="btn btn-link text-decoration-none p-1 px-2 rounded d-flex align-items-center justify-content-between small text-start"
                            style={{
                              backgroundColor: 'var(--bg-surface)',
                              color: 'var(--text-primary)',
                              border: '1px solid var(--border-color)',
                            }}
                          >
                            <span className="text-truncate me-2">{a.title}</span>
                            <span className="text-accent fw-semibold flex-shrink-0">
                              {formatDuration(a.allocatedMinutes)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {day.deadlines.length > 0 && (
                    <div className="d-flex flex-column gap-1 mt-auto pt-2 border-top" style={{ borderColor: 'var(--border-color)' }}>
                      <div
                        className="text-muted-theme fw-semibold"
                        style={{ fontSize: '0.7rem' }}
                      >
                        DUE
                      </div>
                      {day.deadlines.map((dl) => (
                        <div
                          key={dl._id}
                          className="d-flex align-items-center justify-content-between small gap-1"
                        >
                          <span
                            className={`text-truncate ${
                              dl.status === 'Completed'
                                ? 'text-decoration-line-through text-muted-theme'
                                : 'fw-medium'
                            }`}
                          >
                            {dl.title}
                          </span>
                          <span className="meta-pill flex-shrink-0">
                            {dl.status === 'Completed' ? 'Done' : dl.deadlineType}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Available Time Finder */}
      <div id="time-finder" className="surface-card">
        <div className="mb-3">
          <h6 className="fw-semibold mb-1">Available Time Finder</h6>
          <p className="text-secondary-theme small mb-0">
            Select how much spare time you have to see which pending tasks fit.
          </p>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
          {TIME_PRESETS.map((preset) => {
            const isActive = selectedMinutes === preset && finderResult !== null;
            return (
              <button
                key={preset}
                type="button"
                className={`btn btn-sm ${
                  isActive ? 'btn-accent' : 'btn-outline-theme'
                }`}
                onClick={() => {
                  setCustomMinutes(String(preset));
                  runTimeFinder(preset);
                }}
              >
                {formatDuration(preset)}
              </button>
            );
          })}

          <div className="input-group input-group-sm" style={{ maxWidth: '240px' }}>
            <input
              type="number"
              min="5"
              max="1440"
              className="form-control"
              aria-label="Custom minutes"
              value={customMinutes}
              onChange={(e) => setCustomMinutes(e.target.value)}
            />
            <span className="input-group-text">Minutes</span>
            <button
              type="button"
              className="btn btn-accent"
              onClick={() => runTimeFinder(customMinutes)}
              disabled={finderLoading}
            >
              {finderLoading ? 'Finding...' : 'Find'}
            </button>
          </div>
        </div>

        {finderError && (
          <div className="alert alert-danger py-2 small">{finderError}</div>
        )}

        {finderResult && (
          <div className="subtle-panel p-3">
            <div className="fw-medium small mb-2">{finderResult.message}</div>

            {finderResult.matchingTasks.length > 0 && (
              <div className="d-flex flex-column gap-2">
                {finderResult.matchingTasks.map((t) => {
                  const fullTask = taskMap.get(t.taskId);
                  return (
                    <div
                      key={t.taskId}
                      className="d-flex flex-wrap align-items-center justify-content-between gap-2 p-2 px-3 rounded"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-color)',
                      }}
                    >
                      <div>
                        <div className="fw-medium small">{t.title}</div>
                        <div className="text-muted-theme small">
                          Due {formatDateTime(t.deadline)} • {t.priority} priority •{' '}
                          {formatDuration(t.remainingMinutes)} needed
                        </div>
                      </div>
                      <div className="d-flex align-items-center gap-2">
                        {fullTask && (
                          <button
                            type="button"
                            className="btn btn-outline-theme btn-sm"
                            onClick={() => onEditTask(fullTask)}
                          >
                            Open
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-accent btn-sm"
                          onClick={() => navigate(`/focus?taskId=${t.taskId}`)}
                        >
                          Focus
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {finderResult.matchingTasks.length === 0 &&
              finderResult.partialSuggestions.length > 0 && (
                <div className="d-flex flex-column gap-2 mt-2">
                  {finderResult.partialSuggestions.map((t) => {
                    const fullTask = taskMap.get(t.taskId);
                    return (
                      <div
                        key={t.taskId}
                        className="d-flex flex-wrap align-items-center justify-content-between gap-2 p-2 px-3 rounded"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          border: '1px solid var(--border-color)',
                        }}
                      >
                        <div>
                          <div className="fw-medium small">{t.title}</div>
                          <div className="text-muted-theme small">
                            Due {formatDateTime(t.deadline)} •{' '}
                            {formatDuration(t.remainingMinutes)} total left
                          </div>
                        </div>
                        <div className="d-flex align-items-center gap-2">
                          {fullTask && (
                            <button
                              type="button"
                              className="btn btn-outline-theme btn-sm"
                              onClick={() => onEditTask(fullTask)}
                            >
                              Open
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-accent btn-sm"
                            onClick={() => navigate(`/focus?taskId=${t.taskId}`)}
                          >
                            Focus {formatDuration(finderResult.availableMinutes)}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
          </div>
        )}
      </div>
    </div>
  );
}
