const express = require('express');
const session = require('express-session');
const http = require('http');
const path = require('path');
const config = require('../config');
const { requireAuth } = require('./auth');
const { createApiRoutes } = require('./api-routes');

function createWebServer(deps) {
  const app = express();

  app.use(express.json());
  app.use(express.urlencoded({ extended: false }));
  app.use(session(config.session));

  // Public routes (no auth)
  app.get('/login.html', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'login.html'));
  });
  app.use('/css', express.static(path.join(__dirname, '..', 'public', 'css')));
  app.get('/js/login.js', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'js', 'login.js'));
  });

  // API routes
  app.use('/api', createApiRoutes(deps));

  // Auth middleware for everything else
  app.use(requireAuth);

  // Protected static files
  app.use(express.static(path.join(__dirname, '..', 'public')));

  // FLV proxy - pipe from node-media-server (port 8888) through Express with auth
  app.get('/live/:name.flv', (req, res) => {
    const name = req.params.name;
    const proxyReq = http.get(`http://127.0.0.1:8888/live/${name}.flv`, (proxyRes) => {
      if (proxyRes.statusCode !== 200) {
        res.status(502).end();
        return;
      }
      res.writeHead(200, {
        'Content-Type': 'video/x-flv',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive'
      });
      proxyRes.pipe(res);
    });
    proxyReq.on('error', () => {
      if (!res.headersSent) res.status(502).end();
    });
    req.on('close', () => proxyReq.destroy());
  });

  // Root redirect
  app.get('/', (req, res) => {
    res.redirect('/dashboard.html');
  });

  return app;
}

module.exports = { createWebServer };
