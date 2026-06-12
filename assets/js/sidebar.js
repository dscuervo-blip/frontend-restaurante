function renderLayout(activePage, pageTitle) {
  const root = window.location.pathname.includes('/pages/') ? '../' : '';
  const user = Auth.getUser() || {};

  const navLinks = [
    { id: 'dashboard', icon: 'tachometer-alt', label: 'Dashboard',  href: `${root}dashboard.html` },
    { id: 'mesas',     icon: 'chair',           label: 'Mesas',      href: `${root}pages/mesas.html` },
    { id: 'reservas',  icon: 'calendar-check',  label: 'Reservas',   href: `${root}pages/reservas.html` },
    { id: 'productos', icon: 'utensils',         label: 'Productos',  href: `${root}pages/productos.html` },
    { id: 'pedidos',   icon: 'receipt',          label: 'Pedidos',    href: `${root}pages/pedidos.html` },
  ];

  const navItems = navLinks.map(l => `
    <li class="nav-item">
      <a class="nav-link ${activePage === l.id ? 'active' : ''}" href="${l.href}">
        <i class="fas fa-${l.icon} nav-icon"></i>
        <span class="nav-label">${l.label}</span>
      </a>
    </li>`).join('');

  const userName = user.nombre || user.name || user.email || 'Usuario';
  const userRole = user.rol   || user.role  || 'Staff';

  document.getElementById('sidebar-container').innerHTML = `
    <aside class="sidebar" id="sidebar">
      <div class="sidebar-brand">
        <i class="fas fa-utensils sidebar-logo"></i>
        <span class="sidebar-brand-text">RestauranteApp</span>
      </div>
      <nav class="sidebar-nav">
        <p class="sidebar-section-title">NAVEGACIÓN</p>
        <ul class="nav flex-column">${navItems}</ul>
      </nav>
      <div class="sidebar-footer">
        <div class="sidebar-user">
          <div class="sidebar-avatar"><i class="fas fa-user"></i></div>
          <div class="sidebar-user-info">
            <span class="sidebar-user-name">${userName}</span>
            <span class="sidebar-user-role">${userRole}</span>
          </div>
        </div>
        <button class="btn-logout" onclick="Auth.logout()" title="Cerrar sesión">
          <i class="fas fa-sign-out-alt"></i>
        </button>
      </div>
    </aside>
    <div class="sidebar-backdrop" id="sidebarBackdrop" onclick="closeSidebar()"></div>`;

  document.getElementById('topbar-container').innerHTML = `
    <header class="topbar">
      <div class="topbar-start">
        <button class="topbar-toggle d-lg-none" onclick="openSidebar()">
          <i class="fas fa-bars"></i>
        </button>
        <div class="topbar-title">
          <h4 class="mb-0">${pageTitle}</h4>
        </div>
      </div>
      <div class="topbar-end">
        <span class="topbar-date">
          <i class="fas fa-calendar-alt me-1"></i>
          <span id="topbar-date-text"></span>
        </span>
      </div>
    </header>`;

  document.getElementById('topbar-date-text').textContent =
    new Date().toLocaleDateString('es-CO', {
      weekday: 'short', year: 'numeric', month: 'short', day: 'numeric'
    });
}

function openSidebar() {
  document.getElementById('sidebar').classList.add('open');
  document.getElementById('sidebarBackdrop').classList.add('show');
}
function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarBackdrop').classList.remove('show');
}

// Shared confirm + loading modals injected into every protected page
function injectSharedModals() {
  const html = `
    <!-- Loading overlay -->
    <div id="loading-overlay" class="loading-overlay d-none">
      <div class="loading-spinner">
        <div class="spinner-border text-primary" style="width:3rem;height:3rem;" role="status"></div>
        <p class="mt-3 text-white">Cargando...</p>
      </div>
    </div>

    <!-- Confirm modal -->
    <div class="modal fade" id="confirmModal" tabindex="-1">
      <div class="modal-dialog modal-sm modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header bg-danger text-white">
            <h6 class="modal-title"><i class="fas fa-exclamation-triangle me-2"></i>Confirmar</h6>
            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <p id="confirmMessage" class="mb-0">¿Confirmar esta acción?</p>
          </div>
          <div class="modal-footer py-2">
            <button id="cancelConfirmBtn" type="button" class="btn btn-sm btn-secondary" data-bs-dismiss="modal">Cancelar</button>
            <button id="confirmBtn" type="button" class="btn btn-sm btn-danger">Eliminar</button>
          </div>
        </div>
      </div>
    </div>`;
  document.body.insertAdjacentHTML('beforeend', html);
}
