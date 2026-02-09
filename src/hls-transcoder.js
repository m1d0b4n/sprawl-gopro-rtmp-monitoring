const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const config = require('../config');

class HlsTranscoder {
  constructor() {
    this.ffmpegProcess = null;
  }

  start(streamPath) {
    if (this.ffmpegProcess) this.stop();

    const rtmpUrl = `rtmp://127.0.0.1:${config.rtmp.port}${streamPath}`;

    // Parse stream path to create output directory: /live/gopro -> media/live/gopro
    const parts = streamPath.split('/').filter(Boolean);
    const outputDir = path.join(config.mediaRoot, ...parts);

    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const outputPath = path.join(outputDir, 'index.m3u8');

    this.ffmpegProcess = spawn(config.ffmpegPath, [
      '-i', rtmpUrl,
      '-c:v', 'copy',
      '-c:a', 'aac',
      '-f', 'hls',
      '-hls_time', '2',
      '-hls_list_size', '3',
      '-hls_flags', 'delete_segments',
      '-hls_segment_filename', path.join(outputDir, 'seg%03d.ts'),
      outputPath
    ]);

    this.ffmpegProcess.stderr.on('data', () => {});

    this.ffmpegProcess.on('close', (code) => {
      console.log(`[HLS] Transcodage termine (code: ${code})`);
      this.ffmpegProcess = null;
      // Clean up HLS files
      this._cleanup(outputDir);
    });

    console.log(`[HLS] Transcodage demarre: ${streamPath}`);
  }

  stop() {
    if (!this.ffmpegProcess) return;

    try {
      this.ffmpegProcess.stdin.write('q');
    } catch (e) {
      try { this.ffmpegProcess.kill(); } catch (e2) {}
    }
    this.ffmpegProcess = null;
    console.log('[HLS] Transcodage arrete');
  }

  _cleanup(dir) {
    try {
      if (!fs.existsSync(dir)) return;
      const files = fs.readdirSync(dir);
      for (const file of files) {
        if (file.endsWith('.ts') || file.endsWith('.m3u8')) {
          fs.unlinkSync(path.join(dir, file));
        }
      }
    } catch (e) {}
  }
}

module.exports = { HlsTranscoder };
