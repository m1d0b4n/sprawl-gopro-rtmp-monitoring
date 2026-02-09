const fs = require('fs');
const config = require('./config');
const { startRtmpServer } = require('./src/rtmp-server');
const { createWebServer } = require('./src/web-server');
const { MotionDetector } = require('./src/motion-detector');
const { Recorder } = require('./src/recorder');
const { initAuth } = require('./src/auth');
const { SSEManager } = require('./src/sse-manager');

// Ensure directories exist
[config.recording.path, config.auth.dataDir, config.mediaRoot].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Initialize auth (create default user if needed)
initAuth();

// Create instances
const motionDetector = new MotionDetector();
const recorder = new Recorder();
const sseManager = new SSEManager();

// Track stream status
let streamConnected = false;

// Start RTMP server
const nms = startRtmpServer();

// Start web server
const app = createWebServer({
  motionDetector,
  recorder,
  sseManager,
  getStreamStatus: () => streamConnected
});

app.listen(config.port, () => {
  console.log(`[Web] Serveur web demarre sur le port ${config.port}`);
});

// Wire RTMP events
nms.on('postPublish', (id, streamPath) => {
  console.log(`[Stream] Connecte: ${streamPath}`);
  streamConnected = true;
  recorder.setStreamPath(streamPath);
  motionDetector.start(streamPath);
  sseManager.broadcast({ type: 'stream', status: 'connected', streamPath });
});

nms.on('donePublish', (id, streamPath) => {
  console.log(`[Stream] Deconnecte: ${streamPath}`);
  streamConnected = false;
  motionDetector.stop();
  recorder.stopRecording();
  sseManager.broadcast({ type: 'stream', status: 'disconnected' });
});

// Wire motion events
motionDetector.on('motion-start', () => {
  console.log('[Motion] Mouvement detecte !');
  recorder.startRecording();
  sseManager.broadcast({ type: 'motion', detected: true });
});

motionDetector.on('motion-end', () => {
  console.log('[Motion] Fin du mouvement');
  recorder.stopRecording();
  sseManager.broadcast({ type: 'motion', detected: false });
});

// Wire recorder events
recorder.on('recording-start', (filename) => {
  sseManager.broadcast({ type: 'recording', active: true, filename });
});

recorder.on('recording-stop', (filename) => {
  sseManager.broadcast({ type: 'recording', active: false, filename });
});

// Periodic cleanup of old recordings (every hour)
setInterval(() => recorder.cleanOldRecordings(), 60 * 60 * 1000);

// Get local IP for display
function getLocalIP() {
  const os = require('os');
  const interfaces = os.networkInterfaces();
  const candidates = [];
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        candidates.push(iface.address);
      }
    }
  }
  // Prefer 192.168.x.x (real LAN) over virtual adapters (172.x, 10.x, etc.)
  return candidates.find(ip => ip.startsWith('192.168.')) || candidates[0] || '127.0.0.1';
}

const localIP = getLocalIP();

console.log(`
==========================================
  SPRAWL - Serveur de Surveillance
==========================================

  Interface web : http://localhost:${config.port}
  RTMP endpoint : rtmp://localhost:${config.rtmp.port}/live/gopro

  Pour la GoPro, utilisez :
  rtmp://${localIP}:${config.rtmp.port}/live/gopro

  Identifiants par defaut : admin / admin

==========================================
`);
