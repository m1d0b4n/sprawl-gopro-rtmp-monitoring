const express = require('express');
const path = require('path');
const fs = require('fs');
const { login, requireAuth } = require('./auth');
const config = require('../config');
const os = require('os');

function getLocalIP() {
  const interfaces = os.networkInterfaces();
  const candidates = [];
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        candidates.push(iface.address);
      }
    }
  }
  return candidates.find(ip => ip.startsWith('192.168.')) || candidates[0] || '127.0.0.1';
}

function createApiRoutes(deps) {
  const { motionDetector, recorder, sseManager, getStreamStatus } = deps;
  const router = express.Router();

  // --- Public ---
  router.post('/login', (req, res) => {
    const { username, password } = req.body;
    if (login(username, password)) {
      req.session.user = username;
      return res.json({ success: true });
    }
    return res.status(401).json({ error: 'Identifiants incorrects' });
  });

  // --- Protected ---
  router.use(requireAuth);

  router.post('/logout', (req, res) => {
    req.session.destroy();
    res.json({ success: true });
  });

  router.get('/status', (req, res) => {
    res.json({
      stream: {
        connected: getStreamStatus(),
        path: '/live/gopro'
      },
      motion: {
        enabled: motionDetector.enabled,
        detected: motionDetector.motionActive
      },
      recording: {
        active: recorder.isRecording(),
        filename: recorder.currentFilename
      },
      rtmpUrl: `rtmp://${getLocalIP()}:${config.rtmp.port}/live/gopro`
    });
  });

  router.get('/events', (req, res) => {
    sseManager.addClient(req, res);
  });

  router.get('/recordings', (req, res) => {
    res.json(recorder.getRecordings());
  });

  router.get('/recordings/:filename', (req, res) => {
    const filename = req.params.filename;
    if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
      return res.status(400).json({ error: 'Nom de fichier invalide' });
    }
    const filepath = path.join(config.recording.path, filename);
    if (!fs.existsSync(filepath)) {
      return res.status(404).json({ error: 'Fichier non trouve' });
    }
    res.sendFile(filepath);
  });

  router.delete('/recordings/:filename', (req, res) => {
    const filename = req.params.filename;
    if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
      return res.status(400).json({ error: 'Nom de fichier invalide' });
    }
    const filepath = path.join(config.recording.path, filename);
    if (!fs.existsSync(filepath)) {
      return res.status(404).json({ error: 'Fichier non trouve' });
    }
    fs.unlinkSync(filepath);
    res.json({ success: true });
  });

  router.post('/motion/toggle', (req, res) => {
    const { enabled } = req.body;
    motionDetector.setEnabled(enabled);
    res.json({ enabled: motionDetector.enabled });
  });

  return router;
}

module.exports = { createApiRoutes };
