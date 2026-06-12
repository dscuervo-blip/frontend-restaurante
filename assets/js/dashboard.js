const DashboardModule = (() => {

  async function fetchStat(url, headers) {
    try {
      const res  = await fetch(url, { headers });
      const data = await res.json();
      return Array.isArray(data) ? data.length : (data.total ?? data.count ?? 0);
    } catch { return '?'; }
  }

  async function loadStats() {
    const h = Auth.getHeaders();
    const today = new Date().toISOString().split('T')[0];

    const [mesas, productos, pedidos, reservas] = await Promise.all([
      fetchStat(`${API.RESERVAS}/mesas`,             h),
      fetchStat(`${API.PRODUCTOS}/productos`,         h),
      fetchStat(`${API.PEDIDOS}/pedidos?estado=pendiente,preparando`, h),
      fetchStat(`${API.RESERVAS}/reservas?fecha=${today}`, h),
    ]);

    document.getElementById('stat-mesas').textContent    = mesas;
    document.getElementById('stat-productos').textContent = productos;
    document.getElementById('stat-pedidos').textContent  = pedidos;
    document.getElementById('stat-reservas').textContent = reservas;
  }

  async function loadRecentPedidos() {
    const tbody = document.getElementById('dashboard-pedidos');
    try {
      const res  = await fetch(`${API.PEDIDOS}/pedidos?limit=10&sort=created_at:desc`, {
        headers: Auth.getHeaders()
      });
      const data = await res.json();
      const list = Array.isArray(data) ? data : (data.data || data.pedidos || []);

      if (!list.length) {
        tbody.innerHTML = emptyRow(5, 'No hay pedidos recientes');
        return;
      }

      tbody.innerHTML = list.slice(0, 10).map(p => `
        <tr>
          <td><strong>#${p.id}</strong></td>
          <td>Mesa ${p.mesa_id || p.mesa?.numero || '—'}</td>
          <td>${formatCurrency(p.total || 0)}</td>
          <td>${estadoBadge(p.estado, 'pedido')}</td>
          <td>${formatDateTime(p.created_at || p.fecha)}</td>
        </tr>`).join('');
    } catch {
      tbody.innerHTML = emptyRow(5, 'No se pudo cargar la información');
    }
  }

  async function loadRecentReservas() {
    const list = document.getElementById('dashboard-reservas');
    const today = new Date().toISOString().split('T')[0];
    try {
      const res  = await fetch(`${API.RESERVAS}/reservas?fecha=${today}&limit=6`, {
        headers: Auth.getHeaders()
      });
      const data = await res.json();
      const arr  = Array.isArray(data) ? data : (data.data || data.reservas || []);

      if (!arr.length) {
        list.innerHTML = `<li class="list-group-item text-center text-muted py-4">
          <i class="fas fa-calendar-times d-block fa-2x mb-2 opacity-50"></i>
          Sin reservas para hoy</li>`;
        return;
      }

      list.innerHTML = arr.slice(0, 6).map(r => `
        <li class="list-group-item d-flex align-items-center gap-2 py-2">
          <div class="sidebar-avatar flex-shrink-0" style="width:32px;height:32px;font-size:.75rem;">
            ${(r.cliente_nombre || r.cliente || 'U').charAt(0).toUpperCase()}
          </div>
          <div class="flex-grow-1 min-w-0">
            <div class="fw-600" style="font-size:.82rem;">${r.cliente_nombre || r.cliente || '—'}</div>
            <div class="text-muted" style="font-size:.72rem;">
              Mesa ${r.mesa_id || r.mesa?.numero || '—'} · ${r.hora || formatDateTime(r.fecha_hora)}
            </div>
          </div>
          ${estadoBadge(r.estado, 'reserva')}
        </li>`).join('');
    } catch {
      list.innerHTML = `<li class="list-group-item text-center text-muted">Error al cargar</li>`;
    }
  }

  function init() {
    loadStats();
    loadRecentPedidos();
    loadRecentReservas();
  }

  return { init };
})();
