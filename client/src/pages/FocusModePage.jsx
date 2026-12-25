import React, { useState, useEffect } from 'react';
import { formatDuration } from '../utils/formatters';
import EmptyState from '../components/EmptyState';

export default function FocusModePage({
  tasks,
  onRecordProgress,
  onOpenNewTask,
}) {
  const activeTasks = (tasks || []).filter((t) => t.status !== 'Completed');
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [presetMinutes, setPresetMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!selectedTaskId && activeTasks.length > 0) {
      setSelectedTaskId(activeTasks[0]._id);
    }
  }, [activeTasks, selectedTaskId]);

  useEffect(() => {
    if (!isRunning) return undefined;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          return 0;
        }
        return prev - 1;
      });
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [isRunning]);

  function selectPreset(mins) {
    setIsRunning(false);
    setPresetMinutes(mins);
    setSecondsLeft(mins * 60);
    setElapsedSeconds(0);
  }

  function handleReset() {
    setIsRunning(false);
    setSecondsLeft(presetMinutes * 60);
    setElapsedSeconds(0);
  }

  async function handleLogElapsed() {
    if (!selectedTaskId || elapsedSeconds < 60) return;
    const minsToLog = Math.max(1, Math.round(elapsedSeconds / 60));
    setIsSaving(true);
    try {
      await onRecordProgress(selectedTaskId, minsToLog);
      handleReset();
    } finally {
      setIsSaving(false);
    }
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const elapsedMins = Math.floor(elapsedSeconds / 60);

  if (activeTasks.length === 0) {
    return (
      <div className="d-flex flex-column gap-4">
        <div>
          <h4 className="fw-bold mb-1">Focus Mode</h4>
          <p className="text-muted-theme small mb-0">
            Track focused work sessions and log progress directly to your tasks.
          </p>
        </div>
        <div className="surface-card">
          <EmptyState
            title="No active tasks to focus on"
            description="Create a pending task first, then start a 25-minute or 50-minute focus session."
            actionLabel="Create Task"
            onAction={onOpenNewTask}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="d-flex flex-column gap-4">
      <div>
        <h4 className="fw-bold mb-1">Focus Mode</h4>
        <p className="text-muted-theme small mb-0">
          Run a distraction-free timer and save elapsed minutes to your selected task.
        </p>
      </div>

      <div className="surface-card mx-auto w-100" style={{ maxWidth: '580px' }}>
        <div className="mb-3">
          <label className="form-label small fw-semibold">Select Active Task</label>
          <select
            className="form-select"
            value={selectedTaskId}
            onChange={(e) => setSelectedTaskId(e.target.value)}
            disabled={isRunning}
          >
            {activeTasks.map((t) => {
              const rem = Math.max(
                0,
                t.estimatedMinutes - (t.completedMinutes || 0)
              );
              return (
                <option key={t._id} value={t._id}>
                  {t.title} ({formatDuration(rem)} left)
                </option>
              );
            })}
          </select>
        </div>

        <div className="d-flex justify-content-center gap-2 mb-4">
          {[25, 50].map((mins) => (
            <button
              key={mins}
              type="button"
              className={`btn btn-sm ${
                presetMinutes === mins ? 'btn-teal' : 'btn-outline-theme'
              }`}
              onClick={() => selectPreset(mins)}
              disabled={isRunning}
            >
              {mins} Minutes
            </button>
          ))}
        </div>

        <div className="text-center py-4 subtle-panel mb-4">
          <div
            className="fw-bold"
            style={{ fontSize: '3.5rem', letterSpacing: '0.04em' }}
          >
            {mm}:{ss}
          </div>
          <div className="small text-muted-theme mt-1">
            Elapsed this session: {elapsedMins}m {elapsedSeconds % 60}s
          </div>
        </div>

        <div className="d-flex flex-wrap justify-content-center gap-2">
          {!isRunning ? (
            <button
              type="button"
              className="btn btn-teal px-4"
              onClick={() => setIsRunning(true)}
              disabled={secondsLeft === 0}
            >
              <i className="bi bi-play-fill me-1" />
              {elapsedSeconds > 0 ? 'Resume' : 'Start Session'}
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-outline-theme px-4"
              onClick={() => setIsRunning(false)}
            >
              <i className="bi bi-pause-fill me-1" />
              Pause
            </button>
          )}

          <button
            type="button"
            className="btn btn-outline-theme"
            onClick={handleReset}
          >
            Reset
          </button>

          <button
            type="button"
            className="btn btn-outline-theme"
            onClick={handleLogElapsed}
            disabled={elapsedSeconds < 60 || isSaving}
          >
            <i className="bi bi-check2-circle me-1" />
            {isSaving
              ? 'Saving...'
              : `Stop & Log (${elapsedMins}m)`}
          </button>
        </div>
      </div>
    </div>
  );
}
