const ReservasModule = (() => {
  let _all  = [];
  let _edit = null;

  // ── INIT ──────────────────────────────────────────────────
  async function init() {
    await Promise.all([load(), loadMesas()]);
    setDefaultDate();
  }

  function setDefaultDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('f-res-fecha').min = today;
  }

  // ── LOAD RESERVAS ─────────────────────────────────────────
  async function load() {
    showLoading();
    try {
      const res = await fetch(`${API.RESERVAS}/reservas`, { headers: Auth.getHeaders() });
      const raw = await handleResponse(res);
      _all = Array.isArray(raw) ? raw : (raw.data || raw.reservas || []);
      renderTable(_all);
      updateStats();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      hideLoading();
    }
  }

  // ── LOAD MESAS (for select) ────────────────────────────────
  async function loadMesas() {
    try {
      const res  = await fetch(`${API.RESERVAS}/mesas`, { headers: Auth.getHeaders() });
      const raw  = await handleResponse(res);
      const list = Array.isArray(raw) ? raw : (raw.data || raw.mesas || []);
      const sel  = document.getElementById('f-res-mesa');
      const prev = sel.value;
      sel.innerHTML = '<option value="">Seleccionar mesa...</option>' +
        list.map(m => `<option value="${m.id}">Mesa #${m.numero} — ${m.capacidad} pers. (${m.ubicacion || 'sin ubicación'})</option>`).join('');
      if (prev) sel.value = prev;
    } catch { /* non-fatal */ }
  }

  // ── RENDER TABLE ──────────────────────────────────────────
  function renderTable(list) {
    const tbody = document.getElementById('reservas-tbody');
    if (!list.length) {
      tbody.innerHTML = emptyRow(8, 'No hay reservas registradas');
      return;
    }
    tbody.innerHTML = list.map(r => `
      <tr>
        <td><strong>#${r.id}</strong></td>
        <td>
          <div class="fw-600">${r.cliente_nombre || r.cliente || '—'}</div>
          ${r.email ? `<div class="text-muted" style="font-size:.75rem;">${r.email}</div>` : ''}
        </td>
        <td>${r.telefono || r.cliente_telefono || '—'}</td>
        <td>Mesa #${r.mesa_id || r.mesa?.numero || '—'}</td>
        <td>${formatDateTime(r.fecha_hora || r.fecha)}</td>
        <td><i class="fas fa-users me-1 text-muted"></i>${r.num_personas || r.personas || '—'}</td>
        <td>${estadoBadge(r.estado, 'reserva')}</td>
        <td class="action-btns">
          <button class="btn btn-sm btn-outline-primary me-1" onclick="ReservasModule.openEdit(${r.id})" title="Editar">
            <i class="fas fa-edit"></i>
          </button>
          <button class="btn btn-sm btn-outline-success me-1" onclick="ReservasModule.confirm(${r.id})" title="Confirmar" ${r.estado !== 'pendiente' ? 'disabled' : ''}>
            <i class="fas fa-check"></i>
          </button>
          <button class="btn btn-sm btn-outline-danger" onclick="ReservasModule.remove(${r.id})" title="Cancelar / Eliminar">
            <i class="fas fa-trash"></i>
          </button>
        </td>
      </tr>`).join('');
  }

  function updateStats() {
    document.getElementById('cnt-total').textContent      = _all.length;
    document.getElementById('cnt-pendientes').textContent = _all.filter(r => r.estado === 'pendiente').length;
    document.getElementById('cnt-confirmadas').textContent= _all.filter(r => r.estado === 'confirmada').length;
    document.getElementById('cnt-canceladas').textContent = _all.filter(r => r.estado === 'cancelada').length;
  }

  // ── FILTER ────────────────────────────────────────────────
  function filter() {
    const q      = document.getElementById('search-reservas').value.toLowerCase();
    const fecha  = document.getElementById('filter-fecha').value;
    const estado = document.getElementById('filter-estado').value;

    const list = _all.filter(r => {
      const name  = (r.cliente_nombre || r.cliente || '').toLowerCase();
      const tel   = (r.telefono || r.cliente_telefono || '').toLowerCase();
      const matchQ = !q || name.includes(q) || tel.includes(q) || String(r.id).includes(q);
      const matchF = !fecha || (r.fecha_hora || r.fecha || '').startsWith(fecha);
      const matchE = !estado || r.estado === estado;
      return matchQ && matchF && matchE;
    });
    renderTable(list);
  }

  function clearFilters() {
    document.getElementById('search-reservas').value = '';
    document.getElementById('filter-fecha').value    = '';
    document.getElementById('filter-estado').value   = '';
    renderTable(_all);
  }

  // ── MODALS ────────────────────────────────────────────────
  function openCreate() {
    _edit = null;
    document.getElementById('reserva-form').reset();
    document.getElementById('reservaModalLabel').textContent = 'Nueva Reserva';
    setDefaultDate();
    loadMesas();
    new bootstrap.Modal(document.getElementById('reservaModal')).show();
  }

  function openEdit(id) {
    const r = _all.find(x => x.id === id);
    if (!r) return;
    _edit = id;
    document.getElementById('reservaModalLabel').textContent = `Editar Reserva #${r.id}`;

    const dt = new Date(r.fecha_hora || r.fecha || '');
    document.getElementById('f-res-cliente').value  = r.cliente_nombre || r.cliente || '';
    document.getElementById('f-res-telefono').value = r.telefono || r.cliente_telefono || '';
    document.getElementById('f-res-email').value    = r.email || '';
    document.getElementById('f-res-personas').value = r.num_personas || r.personas || '';
    document.getElementById('f-res-estado').value   = r.estado;
    document.getElementById('f-res-notas').value    = r.notas || '';
    document.getElementById('f-res-mesa').value     = r.mesa_id || '';

    if (!isNaN(dt)) {
      document.getElementById('f-res-fecha').value = dt.toISOString().split('T')[0];
      document.getElementById('f-res-hora').value  = dt.toTimeString().slice(0, 5);
    }

    loadMesas();
    new bootstrap.Modal(document.getElementById('reservaModal')).show();
  }

  // ── SAVE ──────────────────────────────────────────────────
  async function save(e) {
    e.preventDefault();
    const btn    = document.getElementById('save-reserva-btn');
    const fecha  = document.getElementById('f-res-fecha').value;
    const hora   = document.getElementById('f-res-hora').value;
    const data   = {
      cliente_nombre: document.getElementById('f-res-cliente').value.trim(),
      telefono:       document.getElementById('f-res-telefono').value.trim(),
      email:          document.getElementById('f-res-email').value.trim() || null,
      mesa_id:        parseInt(document.getElementById('f-res-mesa').value),
      num_personas:   parseInt(document.getElementById('f-res-personas').value),
      fecha_hora:     `${fecha}T${hora}:00`,
      estado:         document.getElementById('f-res-estado').value,
      notas:          document.getElementById('f-res-notas').value.trim() || null,
    };
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Guardando...';
    try {
      const url    = _edit ? `${API.RESERVAS}/reservas/${_edit}` : `${API.RESERVAS}/reservas`;
      const method = _edit ? 'PUT' : 'POST';
      const res    = await fetch(url, { method, headers: Auth.getHeaders(), body: JSON.stringify(data) });
      await handleResponse(res);
      bootstrap.Modal.getInstance(document.getElementById('reservaModal')).hide();
      showToast(_edit ? 'Reserva actualizada' : 'Reserva creada correctamente');
      await load();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-save me-1"></i>Guardar';
    }
  }

  // ── CONFIRM ───────────────────────────────────────────────
  async function confirm(id) {
    showLoading();
    try {
      const res = await fetch(`${API.RESERVAS}/reservas/${id}/estado`, {
        method: 'PATCH',
        headers: Auth.getHeaders(),
        body: JSON.stringify({ estado: 'confirmada' })
      });
      await handleResponse(res);
      showToast('Reserva confirmada');
      await load();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      hideLoading();
    }
  }

  // ── REMOVE ────────────────────────────────────────────────
  async function remove(id) {
    const ok = await confirmDelete('¿Eliminar esta reserva? Esta acción no se puede deshacer.');
    if (!ok) return;
    showLoading();
    try {
      const res = await fetch(`${API.RESERVAS}/reservas/${id}`, {
        method: 'DELETE',
        headers: Auth.getHeaders()
      });
      await handleResponse(res);
      showToast('Reserva eliminada');
      await load();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      hideLoading();
    }
  }

  return { init, load, openCreate, openEdit, save, confirm, remove, filter, clearFilters };
})();
