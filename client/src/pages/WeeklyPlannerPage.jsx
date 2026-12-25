import React, { useState, useMemo } from 'react';
import { api } from '../services/api';
import {
  formatDateTime,
  formatDuration,
  getRiskBadgeClass,
  toLocalDateKey,
} from '../utils/formatters';

const TIME_PRESETS = [15, 30, 45, 60, 120];

export default function WeeklyPlannerPage({ tasks, planner }) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedMinutes, setSelectedMinutes] = useState(30);
  const [customMinutes, setCustomMinutes] = useState('30');
  const [finderResult, setFinderResult] = useState(null);
  const [finderLoading, setFinderLoading] = useState(false);
  const [finderError, setFinderError] = useState('');

  const todayKey = toLocalDateKey(new Date());

  const weekDays = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    // Start week on Monday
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
    return `${weekDays[0].date.toLocaleDateString('en-IN', opts)} – ${weekDays[6].date.toLocaleDateString('en-IN', opts)}`;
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
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
        <div>
          <h4 className="fw-bold mb-1">Weekly Planner &amp; Time Finder</h4>
          <p className="text-muted-theme small mb-0">
            Review suggested daily workload and find tasks that fit spare time slots.
          </p>
        </div>

        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            className="btn btn-outline-theme btn-sm"
            onClick={() => setWeekOffset((w) => w - 1)}
          >
            <i className="bi bi-chevron-left" /> Prev
          </button>
          <button
            type="button"
            className="btn btn-outline-theme btn-sm"
            onClick={() => setWeekOffset(0)}
            disabled={weekOffset === 0}
          >
            Current Week
          </button>
          <button
            type="button"
            className="btn btn-outline-theme btn-sm"
            onClick={() => setWeekOffset((w) => w + 1)}
          >
            Next <i className="bi bi-chevron-right" />
          </button>
        </div>
      </div>

      {/* Week Grid */}
      <div className="surface-card">
        <div className="d-flex align-items-center justify-content-between mb-3">
          <h6 className="fw-bold mb-0">{weekRangeLabel}</h6>
          <span className="small text-muted-theme">
            Suggested allocations respect deadlines and daily capacity
          </span>
        </div>

        <div className="row g-3">
          {weekDays.map((day) => {
            const cap = day.slot?.capacityMinutes || 0;
            const alloc = day.slot?.allocatedMinutes || 0;
            const util = cap > 0 ? Math.round((alloc / cap) * 100) : 0;
            const isOverloaded =
              day.deadlines.some((d) => d.status !== 'Completed') &&
              cap === 0 &&
              !day.isPast;

            return (
              <div key={day.dateKey} className="col-md-6 col-xl-4">
                <div
                  className="subtle-panel p-3 h-100 d-flex flex-column gap-2"
                  style={
                    day.isToday
                      ? {
                          borderColor: 'var(--accent-primary)',
                          borderWidth: '2px',
                        }
                      : undefined
                  }
                >
                  <div className="d-flex align-items-center justify-content-between">
                    <div>
                      <span className="fw-bold small">
                        {day.date.toLocaleDateString('en-IN', {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                      {day.isToday && (
                        <span className="pill-soft ms-2">Today</span>
                      )}
                    </div>
                    {day.slot ? (
                      <span className="small text-muted-theme">
                        {formatDuration(alloc)} / {formatDuration(cap)}
                      </span>
                    ) : (
                      <span className="small text-muted-theme">
                        {day.isPast ? 'Past' : 'Beyond 21d horizon'}
                      </span>
                    )}
                  </div>

                  {day.slot && (
                    <div className="progress" style={{ height: '5px' }}>
                      <div
                        className="progress-bar"
                        style={{
                          width: `${Math.min(100, util)}%`,
                          backgroundColor:
                            util >= 95 ? '#d97706' : 'var(--accent-primary)',
                        }}
                      />
                    </div>
                  )}

                  {isOverloaded && (
                    <div className="small text-danger fw-medium">
                      <i className="bi bi-exclamation-circle me-1" />
                      Deadline on unavailable day
                    </div>
                  )}

                  {/* Allocations */}
                  {day.slot?.allocations?.length > 0 && (
                    <div className="d-flex flex-column gap-1 mt-1">
                      <div className="text-muted-theme" style={{ fontSize: '0.72rem' }}>
                        SUGGESTED WORK
                      </div>
                      {day.slot.allocations.map((a, idx) => (
                        <div
                          key={`${a.taskId}-${idx}`}
                          className="d-flex align-items-center justify-content-between small p-1 px-2 rounded"
                          style={{ backgroundColor: 'var(--bg-surface)' }}
                        >
                          <span className="text-truncate me-2">{a.title}</span>
                          <span className="pill-blue flex-shrink-0">
                            {formatDuration(a.allocatedMinutes)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Deadlines */}
                  {day.deadlines.length > 0 && (
                    <div className="d-flex flex-column gap-1 mt-auto pt-2">
                      <div className="text-muted-theme" style={{ fontSize: '0.72rem' }}>
                        DEADLINES
                      </div>
                      {day.deadlines.map((dl) => (
                        <div
                          key={dl._id}
                          className="d-flex align-items-center justify-content-between small"
                        >
                          <span
                            className={`text-truncate me-2 ${
                              dl.status === 'Completed'
                                ? 'text-decoration-line-through text-muted-theme'
                                : 'fw-medium'
                            }`}
                          >
                            {dl.title}
                          </span>
                          <span
                            className={
                              dl.status === 'Completed'
                                ? 'risk-badge risk-safe'
                                : 'badge text-bg-secondary'
                            }
                          >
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
      <div className="surface-card">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div>
            <h6 className="fw-bold mb-1">
              <i className="bi bi-lightning-charge me-2 text-warning" />
              Available Time Finder
            </h6>
            <p className="text-muted-theme small mb-0">
              Have spare time between classes or meetings? Find tasks you can finish right now.
            </p>
          </div>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
          {TIME_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              className={`btn btn-sm ${
                selectedMinutes === preset && finderResult
                  ? 'btn-teal'
                  : 'btn-outline-theme'
              }`}
              onClick={() => {
                setCustomMinutes(String(preset));
                runTimeFinder(preset);
              }}
            >
              {formatDuration(preset)}
            </button>
          ))}

          <div className="input-group input-group-sm" style={{ maxWidth: '210px' }}>
            <input
              type="number"
              min="5"
              max="1440"
              className="form-control"
              value={customMinutes}
              onChange={(e) => setCustomMinutes(e.target.value)}
              placeholder="Custom min"
            />
            <button
              type="button"
              className="btn btn-teal"
              onClick={() => runTimeFinder(customMinutes)}
              disabled={finderLoading}
            >
              {finderLoading ? 'Finding...' : 'Find Tasks'}
            </button>
          </div>
        </div>

        {finderError && (
          <div className="alert alert-danger py-2 small">{finderError}</div>
        )}

        {finderResult && (
          <div className="subtle-panel p-3">
            <div className="fw-semibold small mb-2">{finderResult.message}</div>

            {finderResult.matchingTasks.length > 0 && (
              <div className="d-flex flex-column gap-2">
                {finderResult.matchingTasks.map((t) => (
                  <div
                    key={t.taskId}
                    className="d-flex flex-wrap align-items-center justify-content-between gap-2 p-2 px-3 rounded"
                    style={{ backgroundColor: 'var(--bg-surface)' }}
                  >
                    <div>
                      <div className="fw-semibold small">{t.title}</div>
                      <div className="text-muted-theme" style={{ fontSize: '0.78rem' }}>
                        Due {formatDateTime(t.deadline)} • {t.priority} priority •{' '}
                        {t.category}
                      </div>
                    </div>
                    <div className="d-flex align-items-center gap-2">
                      {t.isOverdue && (
                        <span className={getRiskBadgeClass('Overdue')}>Overdue</span>
                      )}
                      <span className="pill-soft">
                        {formatDuration(t.remainingMinutes)} needed
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {finderResult.matchingTasks.length === 0 &&
              finderResult.partialSuggestions.length > 0 && (
                <div className="d-flex flex-column gap-2 mt-2">
                  <div className="small text-muted-theme">
                    Suggested partial-progress options:
                  </div>
                  {finderResult.partialSuggestions.map((t) => (
                    <div
                      key={t.taskId}
                      className="d-flex flex-wrap align-items-center justify-content-between gap-2 p-2 px-3 rounded"
                      style={{ backgroundColor: 'var(--bg-surface)' }}
                    >
                      <div>
                        <div className="fw-semibold small">{t.title}</div>
                        <div className="text-muted-theme" style={{ fontSize: '0.78rem' }}>
                          Due {formatDateTime(t.deadline)} • {formatDuration(t.remainingMinutes)} total left
                        </div>
                      </div>
                      <span className="pill-blue">
                        Make {formatDuration(finderResult.availableMinutes)} progress
                      </span>
                    </div>
                  ))}
                </div>
              )}
          </div>
        )}
      </div>
    </div>
  );
}
