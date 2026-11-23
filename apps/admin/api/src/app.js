const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const mongoose = require('mongoose');
const corsOrigins = require('./utils/corsOrigins');
const notFound = require('./middlewares/notFound');
const globalErrorHandler = require('./middlewares/errorHandler');
const { globalLimiter } = require('./middlewares/rateLimiters');
const authRoutes = require('./routes/authRoutes');
const staffRoutes = require('./routes/staffRoutes');
const auditRoutes = require('./routes/auditRoutes');
const providerApplicationRoutes = require('./routes/providerApplicationRoutes');

const app = express();

// Behind a proxy (Render, Railway, nginx) set TRUST_PROXY=1 in config.env so req.ip is the real client IP.
// Without it every visitor shares the proxy's IP and the rate limits would hit everyone together.
app.set('trust proxy', Number(process.env.TRUST_PROXY) || 0);

app.use(helmet()); // safe default security headers
// Only the frontends listed in CORS_ORIGINS may call the API from a browser (Postman is not affected).
// credentials: true lets the browser send and receive the refresh cookie (the frontend uses credentials: 'include').
app.use(cors({ origin: corsOrigins(), credentials: true }));
if (process.env.NODE_ENV === 'development') app.use(morgan('dev'));

app.use('/api', globalLimiter);
app.use(express.json({ limit: '10kb' }));

app.get('/api/v1/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Tabibi Go API is running',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/staff', staffRoutes);
app.use('/api/v1/audit-logs', auditRoutes);
app.use('/api/v1/provider-applications', providerApplicationRoutes);

app.all('*', notFound);

app.use(globalErrorHandler);

module.exports = app;
