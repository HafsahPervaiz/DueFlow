import React, { useState } from 'react';

export default function AuthPage({
  theme,
  onToggleTheme,
  onLogin,
  onRegister,
}) {
  const [mode, setMode] = useState('login');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [headline, setHeadline] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (isSubmitting) return;
    setError('');

    if (mode === 'register' && !firstName.trim()) {
      setError('First name is required.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === 'login') {
        await onLogin({ email: email.trim(), password });
      } else {
        await onRegister({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          password,
          headline: headline.trim(),
        });
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-vh-100 d-flex flex-column justify-content-between p-3 p-md-4">
      <div className="d-flex align-items-center justify-content-between mx-auto w-100" style={{ maxWidth: '960px' }}>
        <div className="d-flex align-items-center gap-2">
          <svg width="30" height="30" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <rect width="32" height="32" rx="8" fill="var(--sage-primary)" />
            <circle cx="16" cy="16" r="8.5" stroke="#FAF6F0" strokeWidth="2.2" />
            <path
              d="M16 11.5V16L19 18.5"
              stroke="#FAF6F0"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <div>
            <div className="fw-bold lh-1">DueFlow</div>
            <small className="text-secondary-theme" style={{ fontSize: '0.74rem' }}>
              Deadline &amp; Workload Planner
            </small>
          </div>
        </div>

        <button
          type="button"
          className="theme-pill-toggle"
          onClick={onToggleTheme}
          aria-label="Toggle light or dark theme"
        >
          <i className={`bi ${theme === 'dark' ? 'bi-moon-stars-fill' : 'bi-sun-fill text-accent'}`} />
          <span>{theme === 'dark' ? 'Dark' : 'Light'}</span>
        </button>
      </div>

      <div className="mx-auto w-100 my-4" style={{ maxWidth: '440px' }}>
        <div className="surface-card p-4">
          <div className="mb-3">
            <h4 className="fw-semibold mb-1">
              {mode === 'login' ? 'Welcome back' : 'Create your account'}
            </h4>
            <p className="text-secondary-theme small mb-0">
              {mode === 'login'
                ? 'Sign in to view your tasks, schedule, and deadline conflicts.'
                : 'Plan your workload and spot deadline conflicts early.'}
            </p>
          </div>

          <div className="btn-group w-100 mb-3" role="group">
            <button
              type="button"
              className={`btn btn-sm ${mode === 'login' ? 'btn-sage' : 'btn-outline-theme'}`}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`btn btn-sm ${mode === 'register' ? 'btn-sage' : 'btn-outline-theme'}`}
              onClick={() => {
                setMode('register');
                setError('');
              }}
            >
              Register
            </button>
          </div>

          {error && <div className="alert alert-danger py-2 small">{error}</div>}

          <form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
            {mode === 'register' && (
              <>
                <div className="row g-2">
                  <div className="col-6">
                    <label className="form-label small fw-medium mb-1">
                      First Name *
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Hafsah"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      maxLength={40}
                      required
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label small fw-medium mb-1">
                      Last Name
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Pervaiz"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      maxLength={40}
                    />
                  </div>
                </div>

                <div>
                  <label className="form-label small fw-medium mb-1">
                    Role / Program (Optional)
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
              </>
            )}

            <div>
              <label className="form-label small fw-medium mb-1">
                Email Address *
              </label>
              <input
                type="email"
                className="form-control"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="form-label small fw-medium mb-1">
                Password *
              </label>
              <input
                type="password"
                className="form-control"
                placeholder={mode === 'register' ? 'At least 6 characters' : 'Enter your password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-accent w-100 py-2 mt-1"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
            </button>
          </form>
        </div>
      </div>

      <div className="text-center small text-muted-theme">
        DueFlow — Deadline Conflict Avoidance &amp; Workload Planner
      </div>
    </div>
  );
}
