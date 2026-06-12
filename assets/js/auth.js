const Auth = {
  TOKEN_KEY: 'restaurante_token',
  USER_KEY:  'restaurante_user',

  async login(usuario, contrasena) {
    const payload = JSON.stringify({ usuario, contrasena });
    console.log('[Auth] Enviando →', payload);          // DEBUG temporal

    const res = await fetch(`${API.AUTH}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload
    });

    const text = await res.text();
    console.log('[Auth] Respuesta ←', res.status, text); // DEBUG temporal
    let data;
    try { data = JSON.parse(text); } catch { data = { mensaje: text }; }
    if (!res.ok) throw new Error(data.mensaje || data.message || `Error ${res.status}`);
    localStorage.setItem(this.TOKEN_KEY, data.token);
    localStorage.setItem(this.USER_KEY, JSON.stringify(data.usuario || data));
    return data;
  },

  async logout() {
    try {
      await fetch(`${API.AUTH}/logout`, {
        method: 'POST',
        headers: this.getHeaders()
      });
    } catch (_) {}
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    window.location.href = this._root() + 'index.html';
  },

  getToken()        { return localStorage.getItem(this.TOKEN_KEY); },
  getUser()         { return JSON.parse(localStorage.getItem(this.USER_KEY) || 'null'); },
  isAuthenticated() { return !!this.getToken(); },

  checkAuth() {
    if (!this.isAuthenticated()) {
      window.location.href = this._root() + 'index.html';
    }
  },

  getHeaders() {
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.getToken()}`
    };
  },

  _root() {
    return window.location.pathname.includes('/pages/') ? '../' : '';
  }
};

// ==================== LOGIN PAGE ====================
function initLoginPage() {
  if (Auth.isAuthenticated()) {
    window.location.href = 'dashboard.html';
    return;
  }

  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn   = document.getElementById('login-btn');
    const errEl = document.getElementById('login-error');
    const usuario   = document.getElementById('usuario').value.trim();
    const contrasena = document.getElementById('password').value;

    btn.disabled = true;
    btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Ingresando...';
    errEl.classList.add('d-none');

    try {
      await Auth.login(usuario, contrasena);
      window.location.href = 'dashboard.html';
    } catch (err) {
      let msg = err.message || 'Credenciales inválidas';
      if (msg === 'Failed to fetch' || msg.includes('fetch')) {
        msg = 'No se pudo conectar al servidor. Verifique que ms-auth esté en ejecución en el puerto 8001.';
      }
      errEl.innerHTML = `<i class="fas fa-exclamation-circle me-2"></i>${msg}`;
      errEl.classList.remove('d-none');
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-sign-in-alt me-2"></i>Ingresar';
    }
  });
}
