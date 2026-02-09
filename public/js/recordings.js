(function () {
  const grid = document.getElementById('recordings-grid');
  const emptyState = document.getElementById('empty-state');
  const playerSection = document.getElementById('player-section');
  const recVideo = document.getElementById('rec-video');
  const confirmOverlay = document.getElementById('confirm-overlay');
  const confirmText = document.getElementById('confirm-text');
  const confirmCancel = document.getElementById('confirm-cancel');
  const confirmDelete = document.getElementById('confirm-delete');

  let pendingDelete = null;

  function formatSize(bytes) {
    if (bytes < 1024) return bytes + ' o';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' Ko';
    if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' Mo';
    return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' Go';
  }

  function formatDate(dateStr) {
    const d = new Date(dateStr);
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function parseFilenameDate(filename) {
    // 2025-02-09_14-30-25.mp4
    const name = filename.replace('.mp4', '');
    const parts = name.split('_');
    if (parts.length >= 2) {
      return parts[0] + ' ' + parts[1].replace(/-/g, ':');
    }
    return name;
  }

  async function loadRecordings() {
    try {
      const res = await fetch('/api/recordings');
      if (res.status === 401) {
        window.location.href = '/login.html';
        return;
      }
      const recordings = await res.json();

      if (recordings.length === 0) {
        grid.style.display = 'none';
        emptyState.style.display = 'block';
        return;
      }

      grid.style.display = 'grid';
      emptyState.style.display = 'none';

      grid.innerHTML = recordings.map(rec => `
        <div class="recording-card">
          <div class="recording-card-header">
            <div class="recording-icon"></div>
            <span class="recording-name">${parseFilenameDate(rec.filename)}</span>
          </div>
          <div class="recording-meta">
            <span>${formatDate(rec.date)}</span>
            <span>${formatSize(rec.size)}</span>
          </div>
          <div class="recording-actions">
            <button class="btn btn-ghost btn-sm" onclick="window._playRecording('${rec.filename}')">Lire</button>
            <button class="btn btn-danger btn-sm" onclick="window._deleteRecording('${rec.filename}')">Supprimer</button>
          </div>
        </div>
      `).join('');
    } catch (e) {
      grid.innerHTML = '<div class="empty-state"><p>Erreur de chargement des enregistrements.</p></div>';
    }
  }

  window._playRecording = function (filename) {
    playerSection.style.display = 'block';
    recVideo.src = '/api/recordings/' + encodeURIComponent(filename);
    recVideo.play().catch(() => {});
    playerSection.scrollIntoView({ behavior: 'smooth' });
  };

  window._deleteRecording = function (filename) {
    pendingDelete = filename;
    confirmText.textContent = `Supprimer "${parseFilenameDate(filename)}" ?`;
    confirmOverlay.classList.add('active');
  };

  confirmCancel.addEventListener('click', () => {
    pendingDelete = null;
    confirmOverlay.classList.remove('active');
  });

  confirmOverlay.addEventListener('click', (e) => {
    if (e.target === confirmOverlay) {
      pendingDelete = null;
      confirmOverlay.classList.remove('active');
    }
  });

  confirmDelete.addEventListener('click', async () => {
    if (!pendingDelete) return;
    const filename = pendingDelete;
    confirmOverlay.classList.remove('active');

    try {
      await fetch('/api/recordings/' + encodeURIComponent(filename), { method: 'DELETE' });
      if (recVideo.src.includes(filename)) {
        recVideo.pause();
        recVideo.src = '';
        playerSection.style.display = 'none';
      }
      loadRecordings();
    } catch (e) {}

    pendingDelete = null;
  });

  // Logout
  document.getElementById('logout-btn').addEventListener('click', async () => {
    await fetch('/api/logout', { method: 'POST' });
    window.location.href = '/login.html';
  });

  // Initial load
  loadRecordings();
})();
