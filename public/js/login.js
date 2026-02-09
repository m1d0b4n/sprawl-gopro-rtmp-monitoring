document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();

  const username = document.getElementById('username').value;
  const password = document.getElementById('password').value;
  const errorEl = document.getElementById('error-message');
  const btn = e.target.querySelector('button[type="submit"]');

  btn.disabled = true;
  btn.textContent = 'Connexion...';
  errorEl.style.display = 'none';

  try {
    const response = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    if (response.ok) {
      window.location.href = '/dashboard.html';
    } else {
      const data = await response.json();
      errorEl.textContent = data.error || 'Erreur de connexion';
      errorEl.style.display = 'block';
    }
  } catch (err) {
    errorEl.textContent = 'Impossible de contacter le serveur';
    errorEl.style.display = 'block';
  } finally {
    btn.disabled = false;
    btn.textContent = 'Connexion';
  }
});
