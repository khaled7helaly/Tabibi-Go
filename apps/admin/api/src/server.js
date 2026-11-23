const path = require('path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

process.on('uncaughtException', (err) => {
  console.log('UNCAUGHT EXCEPTION! Shutting down...');
  console.log(err.name, err.message);
  process.exit(1);
});

// Resolve config.env relative to this file so the server works from any cwd.
dotenv.config({ path: path.join(__dirname, '..', 'config.env'), quiet: true });
// Stop early if config.env is incomplete. Print variable NAMES only, never values.
// (Token and session lifetimes are not here: they live in SESSION_POLICY in src/utils/constants.js)
const REQUIRED_ENV = ['MONGO_URI', 'JWT_SECRET', 'CORS_ORIGINS', 'MFA_ENCRYPTION_KEY'];
const envProblems = REQUIRED_ENV.filter((name) => !process.env[name]).map(
  (name) => `${name} (missing)`
);
if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
  envProblems.push('JWT_SECRET (must be at least 32 characters)');
}
// Encrypts the two-factor secrets: exactly 32 random bytes, written in base64
if (process.env.MFA_ENCRYPTION_KEY && Buffer.from(process.env.MFA_ENCRYPTION_KEY, 'base64').length !== 32) {
  envProblems.push('MFA_ENCRYPTION_KEY (must be 32 random bytes in base64, see config.env.example)');
}
if (envProblems.length) {
  console.log(`Fix these in config.env: ${envProblems.join(', ')}`);
  process.exit(1);
}

const app = require('./app');

// Reject query operators ($gt, $ne ...) that arrive inside user input. Our own operators use mongoose.trusted().
mongoose.set('sanitizeFilter', true);

const port = process.env.PORT || 3000;
let server;

mongoose
  .connect(process.env.MONGO_URI)
  .then((conn) => {
    console.log(`DB connection successful (${conn.connection.name})`);
    server = app.listen(port, () => {
      console.log(`App running on port ${port}...`);
    });
  })
  .catch((err) => {
    console.log('DB connection failed! Shutting down...');
    console.log(err.name, err.message);
    process.exit(1);
  });

process.on('unhandledRejection', (err) => {
  console.log('UNHANDLED REJECTION! Shutting down...');
  console.log(err.name, err.message);
  if (server) server.close(() => process.exit(1));
  else process.exit(1);
});
