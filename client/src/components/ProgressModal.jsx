import React, { useState, useEffect } from 'react';
import { formatDuration } from '../utils/formatters';

export default function ProgressModal({ show, task, onClose, onSave }) {
  const [addMinutes, setAddMinutes] = useState(30);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (show) {
      setAddMinutes(30);
      setError('');
    }
  }, [show, task]);

  if (!show || !task) return null;

  const remaining = Math.max(
    0,
    (task.estimatedMinutes || 0) - (task.completedMinutes || 0)
  );

  async function handleSubmit(e) {
    e.preventDefault();
    if (isSubmitting) return;
    const val = Number(addMinutes);
    if (!Number.isInteger(val) || val <= 0) {
      setError('Please enter a positive whole number of minutes.');
      return;
    }

    setIsSubmitting(true);
    setError('');
    try {
      await onSave(task._id, val);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to record progress.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="modal d-block"
      tabIndex="-1"
      role="dialog"
      style={{ backgroundColor: 'rgba(17, 21, 27, 0.6)' }}
    >
      <div className="modal-dialog modal-dialog-centered">
        <form className="modal-content" onSubmit={handleSubmit}>
          <div className="modal-header">
            <h5 className="modal-title fw-semibold fs-6">Log Progress</h5>
            <button
              type="button"
              className="btn-close"
              onClick={onClose}
              disabled={isSubmitting}
              aria-label="Close"
            />
          </div>
          <div className="modal-body">
            {error && <div className="alert alert-danger py-2 small">{error}</div>}
            <p className="fw-semibold mb-1">{task.title}</p>
            <p className="small text-muted-theme mb-3">
              Completed: {formatDuration(task.completedMinutes)} of{' '}
              {formatDuration(task.estimatedMinutes)} ({formatDuration(remaining)}{' '}
              remaining)
            </p>

            <label className="form-label small fw-semibold">
              Minutes Worked Now
            </label>
            <div className="d-flex gap-2 mb-2 flex-wrap">
              {[15, 30, 45, 60, 90].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`btn btn-sm ${
                    Number(addMinutes) === preset
                      ? 'btn-accent'
                      : 'btn-outline-theme'
                  }`}
                  onClick={() => setAddMinutes(preset)}
                >
                  +{formatDuration(preset)}
                </button>
              ))}
            </div>
            <input
              type="number"
              min="1"
              max={remaining || 1440}
              className="form-control"
              value={addMinutes}
              onChange={(e) => setAddMinutes(Number(e.target.value))}
              required
            />
          </div>
          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-outline-theme btn-sm"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-accent btn-sm"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Saving...' : 'Save Progress'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
