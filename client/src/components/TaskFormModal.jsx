import React, { useState, useEffect } from 'react';
import { toDateTimeLocalValue } from '../utils/formatters';

const CATEGORIES = ['Academic', 'Internship', 'Work', 'Personal', 'Other'];
const PRIORITIES = ['High', 'Medium', 'Low'];
const STATUSES = ['Pending', 'In Progress', 'Completed'];
const DEADLINE_TYPES = ['Flexible', 'Fixed'];

function getDefaultDeadlineValue() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(18, 0, 0, 0);
  return toDateTimeLocalValue(d);
}

export default function TaskFormModal({
  show,
  initialTask,
  onClose,
  onSave,
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Academic');
  const [deadline, setDeadline] = useState(getDefaultDeadlineValue());
  const [estHours, setEstHours] = useState(1);
  const [estMinutes, setEstMinutes] = useState(0);
  const [compHours, setCompHours] = useState(0);
  const [compMinutes, setCompMinutes] = useState(0);
  const [priority, setPriority] = useState('Medium');
  const [status, setStatus] = useState('Pending');
  const [deadlineType, setDeadlineType] = useState('Flexible');
  const [resourceLink, setResourceLink] = useState('');
  const [subtasks, setSubtasks] = useState([]);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!show) return;
    setFieldErrors({});
    setSubmitError('');
    setNewSubtaskTitle('');
    if (initialTask) {
      setTitle(initialTask.title || '');
      setDescription(initialTask.description || '');
      setCategory(initialTask.category || 'Academic');
      setDeadline(toDateTimeLocalValue(initialTask.deadline));
      const est = initialTask.estimatedMinutes || 60;
      setEstHours(Math.floor(est / 60));
      setEstMinutes(est % 60);
      const comp = initialTask.completedMinutes || 0;
      setCompHours(Math.floor(comp / 60));
      setCompMinutes(comp % 60);
      setPriority(initialTask.priority || 'Medium');
      setStatus(initialTask.status || 'Pending');
      setDeadlineType(initialTask.deadlineType || 'Flexible');
      setResourceLink(initialTask.resourceLink || '');
      setSubtasks(
        Array.isArray(initialTask.subtasks)
          ? initialTask.subtasks.map((s) => ({ ...s }))
          : []
      );
    } else {
      setTitle('');
      setDescription('');
      setCategory('Academic');
      setDeadline(getDefaultDeadlineValue());
      setEstHours(1);
      setEstMinutes(30);
      setCompHours(0);
      setCompMinutes(0);
      setPriority('Medium');
      setStatus('Pending');
      setDeadlineType('Flexible');
      setResourceLink('');
      setSubtasks([]);
    }
  }, [show, initialTask]);

  if (!show) return null;

  function handleAddSubtask() {
    const trimmed = newSubtaskTitle.trim();
    if (!trimmed) return;
    setSubtasks((prev) => [...prev, { title: trimmed, isCompleted: false }]);
    setNewSubtaskTitle('');
  }

  function handleToggleSubtask(index) {
    setSubtasks((prev) =>
      prev.map((item, i) =>
        i === index ? { ...item, isCompleted: !item.isCompleted } : item
      )
    );
  }

  function handleRemoveSubtask(index) {
    setSubtasks((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (isSubmitting) return;

    const nextErrors = {};
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      nextErrors.title = 'Task title is required.';
    }

    const totalEstimated = Number(estHours) * 60 + Number(estMinutes);
    const totalCompleted = Number(compHours) * 60 + Number(compMinutes);

    if (!Number.isInteger(totalEstimated) || totalEstimated < 5) {
      nextErrors.duration = 'Estimated duration must be at least 5 minutes.';
    } else if (!Number.isInteger(totalCompleted) || totalCompleted < 0) {
      nextErrors.duration = 'Completed duration cannot be negative.';
    } else if (totalCompleted > totalEstimated) {
      nextErrors.duration = 'Completed duration cannot exceed estimated duration.';
    }

    if (resourceLink.trim()) {
      try {
        const parsed = new URL(resourceLink.trim());
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          nextErrors.resourceLink = 'Link must start with http:// or https://';
        }
      } catch {
        nextErrors.resourceLink = 'Please enter a valid URL.';
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setSubmitError('');
    setIsSubmitting(true);
    try {
      await onSave({
        title: trimmedTitle,
        description: description.trim(),
        category,
        deadline: new Date(deadline).toISOString(),
        estimatedMinutes: totalEstimated,
        completedMinutes: totalCompleted,
        priority,
        status,
        deadlineType,
        resourceLink: resourceLink.trim(),
        subtasks,
      });
      onClose();
    } catch (err) {
      setSubmitError(err.message || 'Could not save task.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="modal d-block"
      tabIndex="-1"
      role="dialog"
      style={{ backgroundColor: 'rgba(17, 21, 27, 0.6)', overflowY: 'auto' }}
    >
      <div className="modal-dialog modal-lg modal-dialog-centered">
        <form className="modal-content" onSubmit={handleSubmit}>
          <div className="modal-header">
            <h5 className="modal-title fw-semibold fs-6">
              {initialTask ? 'Edit Task' : 'New Task'}
            </h5>
            <button
              type="button"
              className="btn-close"
              onClick={onClose}
              disabled={isSubmitting}
              aria-label="Close"
            />
          </div>

          <div className="modal-body d-flex flex-column gap-4">
            {submitError && (
              <div className="alert alert-danger py-2 small mb-0">
                {submitError}
              </div>
            )}

            {/* Group 1: Core Details */}
            <div>
              <div className="small fw-semibold text-muted-theme mb-2">
                Task Details
              </div>
              <div className="row g-3">
                <div className="col-12">
                  <label className="form-label small fw-medium mb-1">
                    Title *
                  </label>
                  <input
                    type="text"
                    className={`form-control ${
                      fieldErrors.title ? 'is-invalid' : ''
                    }`}
                    placeholder="e.g., Complete technical assessment"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={150}
                    required
                  />
                  {fieldErrors.title && (
                    <div className="invalid-feedback">{fieldErrors.title}</div>
                  )}
                </div>

                <div className="col-md-4">
                  <label className="form-label small fw-medium mb-1">
                    Category
                  </label>
                  <select
                    className="form-select"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-4">
                  <label className="form-label small fw-medium mb-1">
                    Priority
                  </label>
                  <select
                    className="form-select"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-4">
                  <label className="form-label small fw-medium mb-1">
                    Status
                  </label>
                  <select
                    className="form-select"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Group 2: Schedule & Effort */}
            <div>
              <div className="small fw-semibold text-muted-theme mb-2">
                Schedule &amp; Effort
              </div>
              <div className="row g-3">
                <div className="col-md-7">
                  <label className="form-label small fw-medium mb-1">
                    Deadline Date &amp; Time *
                  </label>
                  <input
                    type="datetime-local"
                    className="form-control"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    required
                  />
                </div>

                <div className="col-md-5">
                  <label className="form-label small fw-medium mb-1">
                    Deadline Type
                  </label>
                  <select
                    className="form-select"
                    value={deadlineType}
                    onChange={(e) => setDeadlineType(e.target.value)}
                  >
                    {DEADLINE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t} {t === 'Fixed' ? '(Hard deadline)' : '(Movable)'}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-6">
                  <label className="form-label small fw-medium mb-1">
                    Estimated Effort
                  </label>
                  <div className="input-group">
                    <input
                      type="number"
                      min="0"
                      max="168"
                      className="form-control"
                      value={estHours}
                      onChange={(e) =>
                        setEstHours(Math.max(0, Number(e.target.value)))
                      }
                    />
                    <span className="input-group-text">hrs</span>
                    <input
                      type="number"
                      min="0"
                      max="59"
                      step="5"
                      className="form-control"
                      value={estMinutes}
                      onChange={(e) =>
                        setEstMinutes(
                          Math.min(59, Math.max(0, Number(e.target.value)))
                        )
                      }
                    />
                    <span className="input-group-text">min</span>
                  </div>
                </div>

                <div className="col-md-6">
                  <label className="form-label small fw-medium mb-1">
                    Completed So Far
                  </label>
                  <div className="input-group">
                    <input
                      type="number"
                      min="0"
                      max="168"
                      className="form-control"
                      value={compHours}
                      onChange={(e) =>
                        setCompHours(Math.max(0, Number(e.target.value)))
                      }
                    />
                    <span className="input-group-text">hrs</span>
                    <input
                      type="number"
                      min="0"
                      max="59"
                      step="5"
                      className="form-control"
                      value={compMinutes}
                      onChange={(e) =>
                        setCompMinutes(
                          Math.min(59, Math.max(0, Number(e.target.value)))
                        )
                      }
                    />
                    <span className="input-group-text">min</span>
                  </div>
                </div>

                {fieldErrors.duration && (
                  <div className="col-12">
                    <div className="small text-status-danger">
                      {fieldErrors.duration}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Group 3: Optional Notes, Link & Subtasks */}
            <div>
              <div className="small fw-semibold text-muted-theme mb-2">
                Optional Notes &amp; Subtasks
              </div>
              <div className="row g-3">
                <div className="col-md-7">
                  <label className="form-label small text-muted-theme mb-1">
                    Notes
                  </label>
                  <textarea
                    className="form-control form-control-sm"
                    rows="2"
                    placeholder="Optional syllabus, topics, or submission notes"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    maxLength={1000}
                  />
                </div>

                <div className="col-md-5">
                  <label className="form-label small text-muted-theme mb-1">
                    Resource Link
                  </label>
                  <input
                    type="url"
                    className={`form-control form-control-sm ${
                      fieldErrors.resourceLink ? 'is-invalid' : ''
                    }`}
                    placeholder="https://..."
                    value={resourceLink}
                    onChange={(e) => setResourceLink(e.target.value)}
                  />
                  {fieldErrors.resourceLink && (
                    <div className="invalid-feedback">
                      {fieldErrors.resourceLink}
                    </div>
                  )}
                </div>

                <div className="col-12">
                  <label className="form-label small text-muted-theme mb-1">
                    Subtasks
                  </label>
                  <div className="input-group input-group-sm mb-2">
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Add a step..."
                      value={newSubtaskTitle}
                      onChange={(e) => setNewSubtaskTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddSubtask();
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="btn btn-outline-theme"
                      onClick={handleAddSubtask}
                    >
                      <i className="bi bi-plus-lg me-1" />
                      Add
                    </button>
                  </div>

                  {subtasks.length > 0 && (
                    <div className="subtle-panel p-2">
                      {subtasks.map((sub, idx) => (
                        <div
                          key={sub._id || idx}
                          className="d-flex align-items-center justify-content-between py-1 px-2"
                        >
                          <div className="form-check mb-0">
                            <input
                              className="form-check-input"
                              type="checkbox"
                              checked={Boolean(sub.isCompleted)}
                              onChange={() => handleToggleSubtask(idx)}
                              id={`subtask-edit-${idx}`}
                            />
                            <label
                              className={`form-check-label small ${
                                sub.isCompleted
                                  ? 'text-decoration-line-through text-muted-theme'
                                  : ''
                              }`}
                              htmlFor={`subtask-edit-${idx}`}
                            >
                              {sub.title}
                            </label>
                          </div>
                          <button
                            type="button"
                            className="btn btn-ghost-theme btn-sm text-status-danger p-0 px-1"
                            onClick={() => handleRemoveSubtask(idx)}
                            aria-label="Remove subtask"
                          >
                            <i className="bi bi-trash" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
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
              {isSubmitting
                ? 'Saving...'
                : initialTask
                ? 'Save Changes'
                : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
