function requireAuth(req, res, next) {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Please log in to continue.',
    });
  }
  next();
}

/**
 * Lightweight CSRF protection for cookie-based sessions.
 * Browsers block cross-origin custom headers unless explicitly allowed by CORS.
 */
function csrfProtect(req, res, next) {
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method)) {
    return next();
  }

  const requestedWith = req.get('X-Requested-With');
  if (requestedWith !== 'DueFlow') {
    return res.status(403).json({
      success: false,
      message: 'Blocked potential cross-site request.',
    });
  }
  next();
}

module.exports = {
  requireAuth,
  csrfProtect,
};
