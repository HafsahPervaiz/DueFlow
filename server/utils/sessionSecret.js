module.exports = function requireSessionSecret(value) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error('SESSION_SECRET is required. Set it in server/.env or the server environment.');
  }
  return value;
};
