require('dotenv').config();
const path = require('path');
const ffmpegPath = require('ffmpeg-static');

module.exports = {
  port: parseInt(process.env.PORT) || 3000,

  rtmp: {
    port: parseInt(process.env.RTMP_PORT) || 1935,
    chunk_size: 60000,
    gop_cache: true,
    ping: 30,
    ping_timeout: 60
  },

  mediaRoot: path.resolve(__dirname, 'media'),

  session: {
    secret: process.env.SESSION_SECRET || 'sprawl-default-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 24 * 60 * 60 * 1000
    }
  },

  auth: {
    defaultUser: process.env.DEFAULT_USER || 'admin',
    defaultPassword: process.env.DEFAULT_PASSWORD || 'admin',
    dataDir: path.resolve(__dirname, 'data'),
    usersFile: path.resolve(__dirname, 'data', 'users.json')
  },

  motion: {
    sensitivity: parseInt(process.env.MOTION_SENSITIVITY) || 25,
    threshold: parseFloat(process.env.MOTION_THRESHOLD) || 2,
    cooldown: parseInt(process.env.MOTION_COOLDOWN) || 10000,
    fps: 2,
    width: 160,
    height: 120
  },

  recording: {
    path: path.resolve(__dirname, 'recordings'),
    maxAgeDays: parseInt(process.env.RECORDING_MAX_AGE_DAYS) || 7
  },

  ffmpegPath: ffmpegPath
};
