const MesasModule = (() => {
  let _all  = [];
  let _edit = null;
  let _view = 'grid';

  // ── INIT ──────────────────────────────────────────────────
  function init() { load(); }

  // ── LOAD ──────────────────────────────────────────────────
  async function load() {
    showLoading();
    try {
      const res = await fetch(`${API.RESERVAS}/mesas`, { headers: Auth.getHeaders() });
      const raw = await handleResponse(res);
      _all = Array.isArray(raw) ? raw : (raw.data || raw.mesas || []);
      render();
      updateStats();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      hideLoading();
    }
  }

  // ── RENDER ────────────────────────────────────────────────
  function render(list = _all) {
    renderGrid(list);
    renderTable(list);
  }

  function renderGrid(list) {
    const grid = document.getElementById('mesas-grid');
    if (!list.length) {
      grid.innerHTML = `<div class="col-12">${emptyRow(1, 'No hay mesas registradas')}</div>`;
      return;
    }
    grid.innerHTML = list.map(m => `
      <div class="col-6 col-sm-4 col-md-3 col-xl-2">
        <div class="mesa-card ${m.estado}" onclick="MesasModule.openEdit(${m.id})">
          <div class="mesa-card-icon">
            <i class="fas fa-chair"></i>
          </div>
          <div class="mesa-card-number">#${m.numero}</div>
          <div class="mesa-card-cap"><i class="fas fa-users me-1"></i>${m.capacidad} pers.</div>
          <div class="mt-2">${estadoBadge(m.estado, 'mesa')}</div>
          ${m.ubicacion ? `<div class="mesa-card-loc mt-1">${m.ubicacion}</div>` : ''}
          <div class="mt-2 d-flex justify-content-center gap-1">
            <button class="btn btn-sm btn-outline-secondary py-0 px-1"
              onclick="event.stopPropagation(); MesasModule.cycleStatus(${m.id})"
              title="Cambiar estado">
              <i class="fas fa-sync-alt" style="font-size:.65rem;"></i>
            </button>
            <button class="btn btn-sm btn-outline-danger py-0 px-1"
              onclick="event.stopPropagation(); MesasModule.remove(${m.id})"
              title="Eliminar">
              <i class="fas fa-trash" style="font-size:.65rem;"></i>
            </button>
          </div>
        </div>
      </div>`).join('');
  }

  function renderTable(list) {
    const tbody = document.getElementById('mesas-tbody');
    if (!list.length) {
      tbody.innerHTML = emptyRow(5, 'No hay mesas registradas');
      return;
    }
    tbody.innerHTML = list.map(m => `
      <tr>
        <td><strong>#${m.numero}</strong></td>
        <td><i class="fas fa-users me-1 text-muted"></i>${m.capacidad} personas</td>
        <td>${m.ubicacion || '<span class="text-muted">—</span>'}</td>
        <td>${estadoBadge(m.estado, 'mesa')}</td>
        <td class="action-btns">
          <button class="btn btn-sm btn-outline-primary me-1" onclick="MesasModule.openEdit(${m.id})" title="Editar">
            <i class="fas fa-edit"></i>
          </button>
          <button class="btn btn-sm btn-outline-success me-1" onclick="MesasModule.cycleStatus(${m.id})" title="Cambiar estado">
            <i class="fas fa-exchange-alt"></i>
          </button>
          <button class="btn btn-sm btn-outline-danger" onclick="MesasModule.remove(${m.id})" title="Eliminar">
            <i class="fas fa-trash"></i>
          </button>
        </td>
      </tr>`).join('');
  }

  function updateStats() {
    document.getElementById('cnt-total').textContent       = _all.length;
    document.getElementById('cnt-disponibles').textContent = _all.filter(m => m.estado === 'disponible').length;
    document.getElementById('cnt-ocupadas').textContent    = _all.filter(m => m.estado === 'ocupada').length;
    document.getElementById('cnt-reservadas').textContent  = _all.filter(m => m.estado === 'reservada').length;
  }

  // ── FILTER ────────────────────────────────────────────────
  function filter(query) {
    const q      = (query ?? document.getElementById('search-mesas').value).toLowerCase();
    const estado = document.getElementById('filter-estado').value;
    const list   = _all.filter(m => {
      const matchQ = !q || String(m.numero).includes(q) || (m.ubicacion || '').toLowerCase().includes(q);
      const matchE = !estado || m.estado === estado;
      return matchQ && matchE;
    });
    render(list);
  }

  // ── VIEW TOGGLE ───────────────────────────────────────────
  function setView(v) {
    _view = v;
    document.getElementById('view-grid').classList.toggle('d-none', v !== 'grid');
    document.getElementById('view-list').classList.toggle('d-none', v !== 'list');
    document.getElementById('btn-grid-view').classList.toggle('active', v === 'grid');
    document.getElementById('btn-list-view').classList.toggle('active', v === 'list');
  }

  // ── OPEN MODALS ───────────────────────────────────────────
  function openCreate() {
    _edit = null;
    document.getElementById('mesa-form').reset();
    document.getElementById('mesaModalLabel').textContent = 'Nueva Mesa';
    new bootstrap.Modal(document.getElementById('mesaModal')).show();
  }

  function openEdit(id) {
    const m = _all.find(x => x.id === id);
    if (!m) return;
    _edit = id;
    document.getElementById('mesaModalLabel').textContent = `Editar Mesa #${m.numero}`;
    document.getElementById('f-mesa-numero').value    = m.numero;
    document.getElementById('f-mesa-capacidad').value = m.capacidad;
    document.getElementById('f-mesa-ubicacion').value = m.ubicacion || '';
    document.getElementById('f-mesa-estado').value    = m.estado;
    new bootstrap.Modal(document.getElementById('mesaModal')).show();
  }

  // ── SAVE (CREATE / UPDATE) ─────────────────────────────────
  async function save(e) {
    e.preventDefault();
    const btn  = document.getElementById('save-mesa-btn');
    const data = {
      numero:    parseInt(document.getElementById('f-mesa-numero').value),
      capacidad: parseInt(document.getElementById('f-mesa-capacidad').value),
      ubicacion: document.getElementById('f-mesa-ubicacion').value || null,
      estado:    document.getElementById('f-mesa-estado').value,
    };
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Guardando...';
    try {
      const url    = _edit ? `${API.RESERVAS}/mesas/${_edit}` : `${API.RESERVAS}/mesas`;
      const method = _edit ? 'PUT' : 'POST';
      const res    = await fetch(url, { method, headers: Auth.getHeaders(), body: JSON.stringify(data) });
      await handleResponse(res);
      bootstrap.Modal.getInstance(document.getElementById('mesaModal')).hide();
      showToast(_edit ? 'Mesa actualizada correctamente' : 'Mesa creada correctamente');
      await load();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-save me-1"></i>Guardar';
    }
  }

  // ── CYCLE STATUS ──────────────────────────────────────────
  async function cycleStatus(id) {
    const m = _all.find(x => x.id === id);
    if (!m) return;
    const order = ['disponible', 'ocupada', 'reservada', 'mantenimiento'];
    const next  = order[(order.indexOf(m.estado) + 1) % order.length];
    showLoading();
    try {
      const res = await fetch(`${API.RESERVAS}/mesas/${id}/estado`, {
        method: 'PATCH',
        headers: Auth.getHeaders(),
        body: JSON.stringify({ estado: next })
      });
      await handleResponse(res);
      showToast(`Estado → ${next}`);
      await load();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      hideLoading();
    }
  }

  // ── REMOVE ────────────────────────────────────────────────
  async function remove(id) {
    const m = _all.find(x => x.id === id);
    if (!m) return;
    const ok = await confirmDelete(`¿Eliminar Mesa #${m.numero}? Esta acción no se puede deshacer.`);
    if (!ok) return;
    showLoading();
    try {
      const res = await fetch(`${API.RESERVAS}/mesas/${id}`, {
        method: 'DELETE',
        headers: Auth.getHeaders()
      });
      await handleResponse(res);
      showToast('Mesa eliminada');
      await load();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      hideLoading();
    }
  }

  return { init, load, openCreate, openEdit, save, cycleStatus, remove, filter, setView };
})();
