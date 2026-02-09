(function () {
  const video = document.getElementById('live-video');
  const overlay = document.getElementById('video-overlay');
  const recordingBadge = document.getElementById('recording-badge');
  const motionBadge = document.getElementById('motion-badge');
  const streamDot = document.getElementById('stream-dot');
  const streamText = document.getElementById('stream-text');
  const motionDot = document.getElementById('motion-dot');
  const motionText = document.getElementById('motion-text');
  const recDot = document.getElementById('rec-dot');
  const recText = document.getElementById('rec-text');
  const motionToggle = document.getElementById('motion-toggle');

  const FLV_URL = '/live/gopro.flv';
  let player = null;
  let streamConnected = false;
  let retryTimer = null;

  // --- FLV Player (mpegts.js) ---
  function initPlayer() {
    destroyPlayer();

    if (!mpegts.isSupported()) {
      overlay.querySelector('.video-overlay-text').textContent = 'Navigateur non supporte';
      return;
    }

    player = mpegts.createPlayer({
      type: 'flv',
      isLive: true,
      url: FLV_URL
    }, {
      enableStashBuffer: false,
      stashInitialSize: 64,
      liveBufferLatencyChasing: true,
      liveBufferLatencyMaxLatency: 0.7,
      liveBufferLatencyMinRemain: 0.15,
      autoCleanupSourceBuffer: true,
      autoCleanupMaxBackwardDuration: 5,
      autoCleanupMinBackwardDuration: 2
    });

    player.attachMediaElement(video);
    player.load();
    player.play().catch(() => {});

    player.on(mpegts.Events.ERROR, () => {
      destroyPlayer();
      scheduleRetry();
    });

    player.on(mpegts.Events.MEDIA_INFO, () => {
      overlay.classList.add('hidden');
    });
  }

  function destroyPlayer() {
    if (player) {
      try {
        player.pause();
        player.unload();
        player.detachMediaElement();
        player.destroy();
      } catch (e) {}
      player = null;
    }
  }

  function scheduleRetry() {
    if (retryTimer) return;
    retryTimer = setTimeout(() => {
      retryTimer = null;
      if (streamConnected) initPlayer();
    }, 3000);
  }

  // --- Status Updates ---
  function updateStreamStatus(connected) {
    const changed = streamConnected !== connected;
    streamConnected = connected;
    streamDot.className = 'status-dot' + (connected ? ' active' : '');
    streamText.className = 'status-text' + (connected ? ' active' : '');
    streamText.textContent = connected ? 'Connecte' : 'Deconnecte';

    if (!changed) return;

    if (connected) {
      initPlayer();
    } else {
      overlay.classList.remove('hidden');
      overlay.querySelector('.video-overlay-text').textContent = 'En attente du flux video...';
      destroyPlayer();
    }
  }

  function updateMotionStatus(detected) {
    motionDot.className = 'status-dot' + (detected ? ' warning' : '');
    motionText.className = 'status-text' + (detected ? ' warning' : '');
    motionText.textContent = detected ? 'Detecte' : 'Aucun';
    motionBadge.className = 'motion-badge' + (detected ? ' active' : '');
  }

  function updateRecordingStatus(active) {
    recDot.className = 'status-dot' + (active ? ' recording' : '');
    recText.className = 'status-text' + (active ? ' recording' : '');
    recText.textContent = active ? 'En cours' : 'Inactif';
    recordingBadge.className = 'recording-badge' + (active ? ' active' : '');
  }

  // --- SSE ---
  function connectSSE() {
    const eventSource = new EventSource('/api/events');

    eventSource.onmessage = (event) => {
      const data = JSON.parse(event.data);

      switch (data.type) {
        case 'stream':
          updateStreamStatus(data.status === 'connected');
          break;
        case 'motion':
          updateMotionStatus(data.detected);
          break;
        case 'recording':
          updateRecordingStatus(data.active);
          break;
      }
    };

    eventSource.onerror = () => {
      eventSource.close();
      setTimeout(connectSSE, 5000);
    };
  }

  connectSSE();

  // --- Periodic status poll (backup) ---
  async function pollStatus() {
    try {
      const res = await fetch('/api/status');
      if (res.status === 401) {
        window.location.href = '/login.html';
        return;
      }
      const data = await res.json();
      updateStreamStatus(data.stream.connected);
      updateMotionStatus(data.motion.detected);
      updateRecordingStatus(data.recording.active);
      motionToggle.checked = data.motion.enabled;
      if (data.rtmpUrl) document.getElementById('rtmp-url').textContent = data.rtmpUrl;
    } catch (e) {}
  }

  pollStatus();
  setInterval(pollStatus, 5000);

  // --- Motion toggle ---
  motionToggle.addEventListener('change', async (e) => {
    try {
      await fetch('/api/motion/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: e.target.checked })
      });
    } catch (err) {}
  });

  // --- Logout ---
  document.getElementById('logout-btn').addEventListener('click', async () => {
    await fetch('/api/logout', { method: 'POST' });
    window.location.href = '/login.html';
  });
})();
