// The frontend URLs allowed to call the API from a browser (CORS_ORIGINS in config.env, separated by commas).
// Used by cors in app.js and by middlewares/checkOrigin.js.

module.exports = () =>
  process.env.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
