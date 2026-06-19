const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const jwt = require('jsonwebtoken');

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'pitstop-secret-dev';

const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://localhost:3001';
const DRIVER_SERVICE_URL = process.env.DRIVER_SERVICE_URL || 'http://localhost:3002';
const RACE_SERVICE_URL = process.env.RACE_SERVICE_URL || 'http://localhost:3003';

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'gateway' });
});

// Public routes — no JWT needed
const forwardBody = (proxyReq, req, res) => {
  if (!req.body || !Object.keys(req.body).length) return;
  const bodyData = JSON.stringify(req.body);
  proxyReq.setHeader('Content-Type', 'application/json');
  proxyReq.setHeader('Content-Length', Buffer.byteLength(bodyData));
  proxyReq.write(bodyData);
};

app.use('/auth', createProxyMiddleware({
  target: AUTH_SERVICE_URL,
  changeOrigin: true,
  onProxyReq: forwardBody,
}));

const authenticate = (req, res, next) => {
  const authHeader = req.headers['authorization'];

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid Authorization header' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

// Protected routes — JWT required
app.use('/drivers', authenticate, createProxyMiddleware({
  target: DRIVER_SERVICE_URL,
  changeOrigin: true,
  onProxyReq: forwardBody,
}));

app.use('/races', authenticate, createProxyMiddleware({
  target: RACE_SERVICE_URL,
  changeOrigin: true,
  onProxyReq: forwardBody,
}));

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.listen(PORT, () => {
  console.log(`gateway running on port ${PORT}`);
});