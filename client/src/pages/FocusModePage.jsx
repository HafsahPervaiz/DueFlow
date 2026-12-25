import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { formatDuration } from '../utils/formatters';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';

export default function FocusModePage({
  tasks,
  onRecordProgress,
  onOpenNewTask,
}) {
  const [searchParams] = useSearchParams();
  const activeTasks = (tasks || []).filter((t) => t.status !== 'Completed');

  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [presetMinutes, setPresetMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [showConfirmLog, setShowConfirmLog] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const requestedId = searchParams.get('taskId');
    if (requestedId && activeTasks.some((t) => t._id === requestedId)) {
      setSelectedTaskId(requestedId);
      return;
    }
    if (!selectedTaskId && activeTasks.length > 0) {
      setSelectedTaskId(activeTasks[0]._id);
    }
  }, [searchParams, activeTasks, selectedTaskId]);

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

  async function handleConfirmFinish() {
    if (!selectedTaskId || elapsedSeconds < 60) return;
    const minsToLog = Math.max(1, Math.round(elapsedSeconds / 60));
    setIsSaving(true);
    try {
      await onRecordProgress(selectedTaskId, minsToLog);
      setShowConfirmLog(false);
      handleReset();
    } finally {
      setIsSaving(false);
    }
  }

  const selectedTask = activeTasks.find((t) => t._id === selectedTaskId);
  const remainingForTask = selectedTask
    ? Math.max(
        0,
        selectedTask.estimatedMinutes - (selectedTask.completedMinutes || 0)
      )
    : 0;

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const elapsedMins = Math.max(1, Math.round(elapsedSeconds / 60));

  if (activeTasks.length === 0) {
    return (
      <div className="surface-card mx-auto" style={{ maxWidth: '520px' }}>
        <EmptyState
          icon="bi-stopwatch"
          title="No active tasks for focus"
          description="Create an active task first, then start a distraction-free focus session."
          actionLabel="Create Task"
          onAction={onOpenNewTask}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto w-100" style={{ maxWidth: '560px' }}>
      <div className="surface-card d-flex flex-column gap-4">
        <div>
          <label className="form-label small text-secondary-theme mb-1">
            Focusing On
          </label>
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
          {selectedTask && (
            <div className="small text-muted-theme mt-1">
              {selectedTask.category} • {formatDuration(remainingForTask)}{' '}
              remaining
            </div>
          )}
        </div>

        <div className="d-flex justify-content-center gap-2">
          {[25, 50].map((mins) => (
            <button
              key={mins}
              type="button"
              className={`btn btn-sm ${
                presetMinutes === mins ? 'btn-accent' : 'btn-outline-theme'
              }`}
              onClick={() => selectPreset(mins)}
              disabled={isRunning}
            >
              {mins} min
            </button>
          ))}
        </div>

        <div className="text-center py-4 subtle-panel">
          <div
            className="fw-semibold"
            style={{
              fontSize: '3.25rem',
              letterSpacing: '0.04em',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {mm}:{ss}
          </div>
          <div className="small text-secondary-theme mt-1">
            Elapsed: {Math.floor(elapsedSeconds / 60)}m {elapsedSeconds % 60}s
          </div>
        </div>

        <div className="d-flex flex-wrap justify-content-center gap-2">
          {!isRunning ? (
            <button
              type="button"
              className="btn btn-accent px-4"
              onClick={() => setIsRunning(true)}
              disabled={secondsLeft === 0}
            >
              <i className="bi bi-play-fill me-1" />
              {elapsedSeconds > 0 ? 'Resume' : 'Start'}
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
            onClick={() => {
              setIsRunning(false);
              setShowConfirmLog(true);
            }}
            disabled={elapsedSeconds < 60}
          >
            Finish &amp; Log
          </button>
        </div>
      </div>

      <ConfirmModal
        show={showConfirmLog}
        title="Record Focus Effort?"
        message={`Log ${elapsedMins} minute${
          elapsedMins === 1 ? '' : 's'
        } of completed work to "${selectedTask?.title}"?`}
        confirmLabel="Record Progress"
        confirmVariant="primary"
        isBusy={isSaving}
        onConfirm={handleConfirmFinish}
        onCancel={() => setShowConfirmLog(false)}
      />
    </div>
  );
}
