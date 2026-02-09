const NodeMediaServer = require('node-media-server');
const config = require('../config');

function startRtmpServer() {
  const nmsConfig = {
    logType: 2,
    rtmp: config.rtmp,
    http: {
      port: 8888,
      mediaroot: config.mediaRoot,
      allow_origin: '*'
    }
    // trans module removed due to bug in v2.7.1 - HLS handled by hls-transcoder.js
  };

  const nms = new NodeMediaServer(nmsConfig);
  nms.run();
  return nms;
}

module.exports = { startRtmpServer };
