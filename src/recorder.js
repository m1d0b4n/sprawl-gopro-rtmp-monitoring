const { spawn } = require('child_process');
const EventEmitter = require('events');
const fs = require('fs');
const path = require('path');
const config = require('../config');

class Recorder extends EventEmitter {
  constructor() {
    super();
    this.ffmpegProcess = null;
    this.currentFilename = null;
    this.streamPath = '/live/gopro';

    if (!fs.existsSync(config.recording.path)) {
      fs.mkdirSync(config.recording.path, { recursive: true });
    }
  }

  setStreamPath(streamPath) {
    this.streamPath = streamPath;
  }

  startRecording() {
    if (this.ffmpegProcess) return;

    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const timestamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
    this.currentFilename = `${timestamp}.mp4`;
    const outputPath = path.join(config.recording.path, this.currentFilename);
    const rtmpUrl = `rtmp://127.0.0.1:${config.rtmp.port}${this.streamPath}`;

    this.ffmpegProcess = spawn(config.ffmpegPath, [
      '-i', rtmpUrl,
      '-c', 'copy',
      '-movflags', 'frag_keyframe+empty_moov',
      '-v', 'quiet',
      outputPath
    ], { stdio: ['pipe', 'ignore', 'pipe'] });

    this.ffmpegProcess.stderr.on('data', () => {});

    this.ffmpegProcess.on('close', (code) => {
      console.log(`[Recorder] Enregistrement termine: ${this.currentFilename} (code: ${code})`);
      this.ffmpegProcess = null;
    });

    this.emit('recording-start', this.currentFilename);
    console.log(`[Recorder] Enregistrement demarre: ${this.currentFilename}`);
  }

  stopRecording() {
    if (!this.ffmpegProcess) return;

    const filename = this.currentFilename;
    try {
      this.ffmpegProcess.stdin.write('q');
    } catch (e) {
      try { this.ffmpegProcess.kill(); } catch (e2) {}
    }
    this.ffmpegProcess = null;
    this.emit('recording-stop', filename);
    console.log(`[Recorder] Enregistrement arrete: ${filename}`);
  }

  isRecording() {
    return this.ffmpegProcess !== null;
  }

  getRecordings() {
    if (!fs.existsSync(config.recording.path)) return [];

    return fs.readdirSync(config.recording.path)
      .filter(f => f.endsWith('.mp4'))
      .map(filename => {
        const filepath = path.join(config.recording.path, filename);
        const stats = fs.statSync(filepath);
        return {
          filename,
          size: stats.size,
          date: stats.mtime
        };
      })
      .sort((a, b) => b.date - a.date);
  }

  cleanOldRecordings() {
    const maxAge = config.recording.maxAgeDays * 24 * 60 * 60 * 1000;
    const now = Date.now();

    this.getRecordings().forEach(rec => {
      if (now - new Date(rec.date).getTime() > maxAge) {
        const filepath = path.join(config.recording.path, rec.filename);
        try {
          fs.unlinkSync(filepath);
          console.log(`[Recorder] Ancien enregistrement supprime: ${rec.filename}`);
        } catch (e) {}
      }
    });
  }
}

module.exports = { Recorder };
