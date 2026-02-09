const { spawn } = require('child_process');
const EventEmitter = require('events');
const config = require('../config');

class MotionDetector extends EventEmitter {
  constructor() {
    super();
    this.ffmpegProcess = null;
    this.previousFrame = null;
    this.motionActive = false;
    this.cooldownTimer = null;
    this.frameSize = config.motion.width * config.motion.height;
    this.buffer = Buffer.alloc(0);
    this.enabled = false;
  }

  start(streamPath) {
    if (this.ffmpegProcess) this.stop();

    const rtmpUrl = `rtmp://127.0.0.1:${config.rtmp.port}${streamPath}`;

    this.ffmpegProcess = spawn(config.ffmpegPath, [
      '-i', rtmpUrl,
      '-vf', `fps=${config.motion.fps},scale=${config.motion.width}:${config.motion.height}`,
      '-f', 'rawvideo',
      '-pix_fmt', 'gray',
      '-an',
      '-v', 'quiet',
      'pipe:1'
    ]);

    this.ffmpegProcess.stdout.on('data', (data) => {
      this._processData(data);
    });

    this.ffmpegProcess.stderr.on('data', () => {});

    this.ffmpegProcess.on('close', (code) => {
      console.log(`[Motion] Processus ffmpeg termine (code: ${code})`);
      this.ffmpegProcess = null;
    });

    console.log('[Motion] Detection de mouvement demarree');
  }

  _processData(data) {
    this.buffer = Buffer.concat([this.buffer, data]);

    while (this.buffer.length >= this.frameSize) {
      const frame = this.buffer.subarray(0, this.frameSize);
      this.buffer = this.buffer.subarray(this.frameSize);
      this._analyzeFrame(frame);
    }
  }

  _analyzeFrame(frame) {
    if (!this.enabled) return;

    if (this.previousFrame) {
      let changedPixels = 0;

      for (let i = 0; i < this.frameSize; i++) {
        if (Math.abs(frame[i] - this.previousFrame[i]) > config.motion.sensitivity) {
          changedPixels++;
        }
      }

      const changePercent = (changedPixels / this.frameSize) * 100;

      if (changePercent > config.motion.threshold) {
        if (this.cooldownTimer) {
          clearTimeout(this.cooldownTimer);
          this.cooldownTimer = null;
        }
        if (!this.motionActive) {
          this.motionActive = true;
          this.emit('motion-start');
        }
      } else {
        if (this.motionActive && !this.cooldownTimer) {
          this.cooldownTimer = setTimeout(() => {
            this.motionActive = false;
            this.cooldownTimer = null;
            this.emit('motion-end');
          }, config.motion.cooldown);
        }
      }
    }

    this.previousFrame = Buffer.from(frame);
  }

  stop() {
    if (this.ffmpegProcess) {
      try {
        this.ffmpegProcess.stdin.write('q');
      } catch (e) {
        this.ffmpegProcess.kill();
      }
      this.ffmpegProcess = null;
    }
    if (this.cooldownTimer) {
      clearTimeout(this.cooldownTimer);
      this.cooldownTimer = null;
    }
    this.previousFrame = null;
    this.buffer = Buffer.alloc(0);
    if (this.motionActive) {
      this.motionActive = false;
      this.emit('motion-end');
    }
    console.log('[Motion] Detection de mouvement arretee');
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled && this.motionActive) {
      this.motionActive = false;
      if (this.cooldownTimer) {
        clearTimeout(this.cooldownTimer);
        this.cooldownTimer = null;
      }
      this.emit('motion-end');
    }
  }
}

module.exports = { MotionDetector };
