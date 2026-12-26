import React, { useState, useEffect } from 'react';
import ConfirmModal from '../components/ConfirmModal';

const WEEKDAYS = [
  { key: 'monday', label: 'Monday' },
  { key: 'tuesday', label: 'Tuesday' },
  { key: 'wednesday', label: 'Wednesday' },
  { key: 'thursday', label: 'Thursday' },
  { key: 'friday', label: 'Friday' },
  { key: 'saturday', label: 'Saturday' },
  { key: 'sunday', label: 'Sunday' },
];

export default function SettingsPage({
  user,
  settings,
  theme,
  onToggleTheme,
  onUpdateProfile,
  onSaveSettings,
  onLoadSampleData,
  onLogout,
}) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [headline, setHeadline] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [weeklyAvailability, setWeeklyAvailability] = useState({});
  const [dateOverrides, setDateOverrides] = useState([]);
  const [newOverrideDate, setNewOverrideDate] = useState('');
  const [newOverrideHours, setNewOverrideHours] = useState(2);
  const [newOverrideAvailable, setNewOverrideAvailable] = useState(true);
  const [newOverrideNote, setNewOverrideNote] = useState('');
  const [isSavingAvail, setIsSavingAvail] = useState(false);

  const [showSampleConfirm, setShowSampleConfirm] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);

  useEffect(() => {
    if (user) {
      setFirstName(user.firstName || '');
      setLastName(user.lastName || '');
      setHeadline(user.headline || '');
    }
  }, [user]);

  useEffect(() => {
    if (!settings) return;
    setWeeklyAvailability(settings.weeklyAvailability || {});
    setDateOverrides(settings.dateOverrides || []);
  }, [settings]);

  function updateDayField(dayKey, field, value) {
    setWeeklyAvailability((prev) => ({
      ...prev,
      [dayKey]: {
        ...prev[dayKey],
        [field]: value,
      },
    }));
  }

  function handleAddOverride() {
    if (!newOverrideDate) return;
    if (dateOverrides.some((o) => o.date === newOverrideDate)) return;
    const mins = newOverrideAvailable
      ? Math.round(Number(newOverrideHours) * 60)
      : 0;
    setDateOverrides((prev) => [
      ...prev,
      {
        date: newOverrideDate,
        isAvailable: newOverrideAvailable,
        startTime: '09:00',
        endTime: '21:00',
        productiveMinutes: mins,
        note: newOverrideNote.trim(),
      },
    ]);
    setNewOverrideDate('');
    setNewOverrideNote('');
  }

  function handleRemoveOverride(dateStr) {
    setDateOverrides((prev) => prev.filter((o) => o.date !== dateStr));
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    if (isSavingProfile || !firstName.trim()) return;
    setIsSavingProfile(true);
    try {
      await onUpdateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        headline: headline.trim(),
      });
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handleSaveAvailability(e) {
    e.preventDefault();
    if (isSavingAvail) return;
    setIsSavingAvail(true);
    try {
      await onSaveSettings({
        displayName: firstName.trim() || user?.firstName || 'User',
        weeklyAvailability,
        dateOverrides,
        theme,
      });
    } finally {
      setIsSavingAvail(false);
    }
  }

  async function handleConfirmSeed() {
    setIsSeeding(true);
    try {
      await onLoadSampleData(true);
      setShowSampleConfirm(false);
    } finally {
      setIsSeeding(false);
    }
  }

  return (
    <div className="d-flex flex-column gap-4">
      {/* Account Profile */}
      <form onSubmit={handleSaveProfile} className="surface-card">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <h6 className="fw-semibold mb-0">Profile</h6>
          <button
            type="button"
            className="btn btn-outline-theme btn-sm"
            onClick={onLogout}
          >
            <i className="bi bi-box-arrow-right me-1" />
            Sign Out
          </button>
        </div>

        <div className="row g-3">
          <div className="col-md-4">
            <label className="form-label small fw-medium mb-1">First Name *</label>
            <input
              type="text"
              className="form-control"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              maxLength={40}
              required
            />
          </div>
          <div className="col-md-4">
            <label className="form-label small fw-medium mb-1">Last Name</label>
            <input
              type="text"
              className="form-control"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              maxLength={40}
            />
          </div>
          <div className="col-md-4">
            <label className="form-label small fw-medium mb-1">Email</label>
            <input
              type="email"
              className="form-control"
              value={user?.email || ''}
              disabled
            />
          </div>
          <div className="col-md-8">
            <label className="form-label small fw-medium mb-1">
              Role / Program
            </label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g., Final-year BCA Student"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              maxLength={80}
            />
          </div>
          <div className="col-md-4 d-flex align-items-end justify-content-md-end">
            <button
              type="submit"
              className="btn btn-sage btn-sm px-3"
              disabled={isSavingProfile}
            >
              {isSavingProfile ? 'Saving...' : 'Update Profile'}
            </button>
          </div>
        </div>
      </form>

      {/* Appearance */}
      <div className="surface-card d-flex flex-wrap align-items-center justify-content-between gap-3">
        <div>
          <h6 className="fw-semibold mb-1">Appearance</h6>
          <p className="text-secondary-theme small mb-0">
            Choose between Sage &amp; Sand light mode or Graphite dark mode.
          </p>
        </div>
        <button
          type="button"
          className="theme-pill-toggle px-3 py-2"
          onClick={onToggleTheme}
        >
          <i className={`bi ${theme === 'dark' ? 'bi-moon-stars-fill' : 'bi-sun-fill text-accent'}`} />
          <span>{theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
        </button>
      </div>

      {/* Availability & Overrides */}
      <form onSubmit={handleSaveAvailability} className="d-flex flex-column gap-4">
        <div className="surface-card">
          <h6 className="fw-semibold mb-1">Weekly Availability</h6>
          <p className="text-secondary-theme small mb-3">
            <strong>Active window (From – To)</strong> sets when you are available
            for same-day deadlines, while <strong>Productive hrs/day</strong> caps
            your realistic daily workload within that window.
          </p>

          <div className="d-flex flex-column gap-2">
            {WEEKDAYS.map(({ key, label }) => {
              const day = weeklyAvailability[key] || {
                isAvailable: true,
                startTime: '09:00',
                endTime: '21:00',
                productiveMinutes: 240,
              };
              const hoursValue = Number((day.productiveMinutes / 60).toFixed(2));

              return (
                <div
                  key={key}
                  className="subtle-panel p-3 row g-3 align-items-center mx-0"
                >
                  <div className="col-12 col-lg-3">
                    <div className="form-check form-switch mb-0">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        checked={Boolean(day.isAvailable)}
                        onChange={(e) =>
                          updateDayField(key, 'isAvailable', e.target.checked)
                        }
                        id={`avail-${key}`}
                      />
                      <label
                        className="form-check-label fw-medium small"
                        htmlFor={`avail-${key}`}
                      >
                        {label}
                      </label>
                    </div>
                  </div>

                  <div className="col-sm-6 col-lg-3">
                    <div className="input-group input-group-sm">
                      <span className="input-group-text">From</span>
                      <input
                        type="time"
                        className="form-control"
                        value={day.startTime || '09:00'}
                        disabled={!day.isAvailable}
                        onChange={(e) =>
                          updateDayField(key, 'startTime', e.target.value)
                        }
                      />
                    </div>
                  </div>

                  <div className="col-sm-6 col-lg-3">
                    <div className="input-group input-group-sm">
                      <span className="input-group-text">To</span>
                      <input
                        type="time"
                        className="form-control"
                        value={day.endTime || '21:00'}
                        disabled={!day.isAvailable}
                        onChange={(e) =>
                          updateDayField(key, 'endTime', e.target.value)
                        }
                      />
                    </div>
                  </div>

                  <div className="col-12 col-lg-3">
                    <div className="input-group input-group-sm">
                      <input
                        type="number"
                        min="0"
                        max="16"
                        step="0.5"
                        className="form-control"
                        value={day.isAvailable ? hoursValue : 0}
                        disabled={!day.isAvailable}
                        onChange={(e) =>
                          updateDayField(
                            key,
                            'productiveMinutes',
                            Math.round(Math.max(0, Number(e.target.value)) * 60)
                          )
                        }
                      />
                      <span className="input-group-text">hrs/day</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="surface-card">
          <h6 className="fw-semibold mb-1">Date-Specific Adjustments</h6>
          <p className="text-secondary-theme small mb-3">
            Override a specific date (for example, an exam day or holiday).
          </p>

          <div className="row g-2 align-items-end mb-3">
            <div className="col-sm-6 col-md-3">
              <label className="form-label small text-secondary-theme mb-1">
                Date
              </label>
              <input
                type="date"
                className="form-control form-control-sm"
                value={newOverrideDate}
                onChange={(e) => setNewOverrideDate(e.target.value)}
              />
            </div>
            <div className="col-sm-6 col-md-2">
              <label className="form-label small text-secondary-theme mb-1">
                Status
              </label>
              <select
                className="form-select form-select-sm"
                value={newOverrideAvailable ? 'yes' : 'no'}
                onChange={(e) => setNewOverrideAvailable(e.target.value === 'yes')}
              >
                <option value="yes">Available</option>
                <option value="no">Unavailable</option>
              </select>
            </div>
            <div className="col-sm-6 col-md-2">
              <label className="form-label small text-secondary-theme mb-1">
                Hours
              </label>
              <input
                type="number"
                min="0"
                max="16"
                step="0.5"
                className="form-control form-control-sm"
                value={newOverrideAvailable ? newOverrideHours : 0}
                disabled={!newOverrideAvailable}
                onChange={(e) => setNewOverrideHours(Number(e.target.value))}
              />
            </div>
            <div className="col-sm-6 col-md-3">
              <label className="form-label small text-secondary-theme mb-1">
                Note
              </label>
              <input
                type="text"
                className="form-control form-control-sm"
                placeholder="e.g., University exam"
                value={newOverrideNote}
                onChange={(e) => setNewOverrideNote(e.target.value)}
              />
            </div>
            <div className="col-12 col-md-2">
              <button
                type="button"
                className="btn btn-outline-theme btn-sm w-100"
                onClick={handleAddOverride}
              >
                Add Date
              </button>
            </div>
          </div>

          {dateOverrides.length > 0 && (
            <div className="d-flex flex-column gap-2">
              {dateOverrides.map((ov) => (
                <div
                  key={ov.date}
                  className="subtle-panel p-2 px-3 d-flex align-items-center justify-content-between small"
                >
                  <div>
                    <span className="fw-semibold">{ov.date}</span> —{' '}
                    {ov.isAvailable
                      ? `${(ov.productiveMinutes / 60).toFixed(1)}h available`
                      : 'Unavailable'}
                    {ov.note ? ` (${ov.note})` : ''}
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost-theme btn-sm text-status-danger p-0 px-1"
                    onClick={() => handleRemoveOverride(ov.date)}
                  >
                    <i className="bi bi-x-circle" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="d-flex justify-content-end">
          <button
            type="submit"
            className="btn btn-accent px-4"
            disabled={isSavingAvail}
          >
            {isSavingAvail ? 'Saving...' : 'Save Availability'}
          </button>
        </div>
      </form>

      {/* Demonstration Sample Data */}
      <div className="surface-card">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div>
            <h6 className="fw-semibold mb-1">Sample Demonstration Tasks</h6>
            <p className="text-secondary-theme small mb-0">
              Load realistic tasks into your account to test conflict detection
              and daily workload planning.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-outline-theme btn-sm"
            onClick={() => setShowSampleConfirm(true)}
          >
            Load Sample Tasks
          </button>
        </div>
      </div>

      <ConfirmModal
        show={showSampleConfirm}
        title="Load Sample Tasks?"
        message="This will replace your current tasks with a curated set of sample tasks. Your availability settings will stay intact."
        confirmLabel="Load Sample Data"
        confirmVariant="primary"
        isBusy={isSeeding}
        onConfirm={handleConfirmSeed}
        onCancel={() => setShowSampleConfirm(false)}
      />
    </div>
  );
}
