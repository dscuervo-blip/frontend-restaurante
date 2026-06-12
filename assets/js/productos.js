const ProductosModule = (() => {
  let _all  = [];
  let _cats = [];
  let _edit = null;

  // ── INIT ──────────────────────────────────────────────────
  async function init() {
    await Promise.all([load(), loadCategorias()]);
  }

  // ── LOAD ──────────────────────────────────────────────────
  async function load() {
    showLoading();
    try {
      const res = await fetch(`${API.PRODUCTOS}/productos`, { headers: Auth.getHeaders() });
      const raw = await handleResponse(res);
      _all = Array.isArray(raw) ? raw : (raw.data || raw.productos || []);
      renderCards(_all);
      renderTable(_all);
      updateStats();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      hideLoading();
    }
  }

  async function loadCategorias() {
    try {
      const res  = await fetch(`${API.PRODUCTOS}/categorias`, { headers: Auth.getHeaders() });
      const raw  = await handleResponse(res);
      _cats = Array.isArray(raw) ? raw : (raw.data || raw.categorias || []);
    } catch {
      // fallback: derive from products
      _cats = [...new Set(_all.map(p => p.categoria).filter(Boolean))].map((c, i) => ({ id: c, nombre: c }));
    }
    populateCatSelects();
  }

  function populateCatSelects() {
    const filterSel = document.getElementById('filter-categoria');
    const formSel   = document.getElementById('f-prod-categoria');
    const opts = _cats.map(c => `<option value="${c.id ?? c.nombre}">${c.nombre || c}</option>`).join('');
    filterSel.innerHTML = '<option value="">Todas las categorías</option>' + opts;
    formSel.innerHTML   = '<option value="">Seleccionar...</option>' + opts;
    document.getElementById('cnt-categorias').textContent = _cats.length;
  }

  // ── RENDER CARDS ──────────────────────────────────────────
  function renderCards(list) {
    const grid = document.getElementById('productos-grid');
    if (!list.length) {
      grid.innerHTML = `<div class="col-12">${emptyRow(1, 'No hay productos registrados')}</div>`;
      return;
    }
    grid.innerHTML = list.map(p => `
      <div class="col-12 col-sm-6 col-md-4 col-xl-3">
        <div class="producto-card">
          ${p.imagen
            ? `<img src="${p.imagen}" alt="${p.nombre}" class="producto-card-img">`
            : `<div class="producto-card-img-placeholder"><i class="fas fa-utensils"></i></div>`}
          <div class="producto-card-body">
            <div class="d-flex justify-content-between align-items-start mb-1">
              <h6 class="mb-0 fw-700" style="font-size:.9rem;">${p.nombre}</h6>
              ${p.disponible
                ? '<span class="badge bg-success" style="font-size:.65rem;">Disponible</span>'
                : '<span class="badge bg-danger" style="font-size:.65rem;">Agotado</span>'}
            </div>
            ${p.categoria ? `<span class="badge bg-light text-secondary mb-1" style="font-size:.68rem;">${p.categoria}</span>` : ''}
            ${p.descripcion ? `<p class="text-muted mb-2" style="font-size:.78rem;line-height:1.4;">${p.descripcion.slice(0,80)}${p.descripcion.length>80?'…':''}</p>` : ''}
            <div class="d-flex align-items-center justify-content-between mt-2">
              <span class="producto-card-price">${formatCurrency(p.precio)}</span>
              <div class="d-flex gap-1">
                <button class="btn btn-sm btn-outline-primary" onclick="ProductosModule.openEdit(${p.id})" title="Editar">
                  <i class="fas fa-edit" style="font-size:.75rem;"></i>
                </button>
                <button class="btn btn-sm btn-outline-${p.disponible ? 'warning' : 'success'}" onclick="ProductosModule.toggleDisponible(${p.id})" title="${p.disponible ? 'Deshabilitar' : 'Habilitar'}">
                  <i class="fas fa-${p.disponible ? 'eye-slash' : 'eye'}" style="font-size:.75rem;"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger" onclick="ProductosModule.remove(${p.id})" title="Eliminar">
                  <i class="fas fa-trash" style="font-size:.75rem;"></i>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>`).join('');
  }

  // ── RENDER TABLE ──────────────────────────────────────────
  function renderTable(list) {
    const tbody = document.getElementById('productos-tbody');
    if (!list.length) {
      tbody.innerHTML = emptyRow(6, 'No hay productos registrados');
      return;
    }
    tbody.innerHTML = list.map(p => `
      <tr>
        <td><strong>#${p.id}</strong></td>
        <td>
          <div class="d-flex align-items-center gap-2">
            ${p.imagen
              ? `<img src="${p.imagen}" alt="" style="width:36px;height:36px;object-fit:cover;border-radius:6px;">`
              : `<div style="width:36px;height:36px;background:#f1f5f9;border-radius:6px;display:flex;align-items:center;justify-content:center;color:#94a3b8;"><i class="fas fa-utensils" style="font-size:.75rem;"></i></div>`}
            <div>
              <div class="fw-600">${p.nombre}</div>
              ${p.descripcion ? `<div class="text-muted" style="font-size:.72rem;">${p.descripcion.slice(0,50)}…</div>` : ''}
            </div>
          </div>
        </td>
        <td>${p.categoria ? `<span class="badge bg-light text-secondary">${p.categoria}</span>` : '—'}</td>
        <td><strong class="text-orange">${formatCurrency(p.precio)}</strong></td>
        <td>${p.disponible
          ? '<span class="badge bg-success">Sí</span>'
          : '<span class="badge bg-danger">No</span>'}</td>
        <td class="action-btns">
          <button class="btn btn-sm btn-outline-primary me-1" onclick="ProductosModule.openEdit(${p.id})">
            <i class="fas fa-edit"></i>
          </button>
          <button class="btn btn-sm btn-outline-${p.disponible?'warning':'success'} me-1" onclick="ProductosModule.toggleDisponible(${p.id})">
            <i class="fas fa-${p.disponible?'eye-slash':'eye'}"></i>
          </button>
          <button class="btn btn-sm btn-outline-danger" onclick="ProductosModule.remove(${p.id})">
            <i class="fas fa-trash"></i>
          </button>
        </td>
      </tr>`).join('');
  }

  function updateStats() {
    document.getElementById('cnt-total').textContent         = _all.length;
    document.getElementById('cnt-disponibles').textContent   = _all.filter(p => p.disponible).length;
    document.getElementById('cnt-nodisponibles').textContent = _all.filter(p => !p.disponible).length;
  }

  // ── VIEW TOGGLE ───────────────────────────────────────────
  function setView(v) {
    document.getElementById('view-cards').classList.toggle('d-none', v !== 'cards');
    document.getElementById('view-table').classList.toggle('d-none', v !== 'table');
    document.getElementById('btn-card-view').classList.toggle('active', v === 'cards');
    document.getElementById('btn-table-view').classList.toggle('active', v === 'table');
  }

  // ── FILTER ────────────────────────────────────────────────
  function filter() {
    const q    = document.getElementById('search-productos').value.toLowerCase();
    const cat  = document.getElementById('filter-categoria').value;
    const disp = document.getElementById('filter-disponible').value;
    const list = _all.filter(p => {
      const matchQ = !q || p.nombre.toLowerCase().includes(q) || (p.descripcion || '').toLowerCase().includes(q);
      const matchC = !cat  || String(p.categoria_id || p.categoria) === cat;
      const matchD = disp === '' || String(p.disponible) === disp;
      return matchQ && matchC && matchD;
    });
    renderCards(list);
    renderTable(list);
  }

  // ── PREVIEW IMAGE ─────────────────────────────────────────
  function previewImage(url) {
    const container = document.getElementById('img-preview-container');
    const img = document.getElementById('img-preview');
    if (url) {
      img.src = url;
      container.style.display = 'block';
    } else {
      container.style.display = 'none';
    }
  }

  // ── MODALS ────────────────────────────────────────────────
  function openCreate() {
    _edit = null;
    document.getElementById('producto-form').reset();
    document.getElementById('productoModalLabel').textContent = 'Nuevo Producto';
    document.getElementById('f-prod-disponible').checked = true;
    document.getElementById('img-preview-container').style.display = 'none';
    populateCatSelects();
    new bootstrap.Modal(document.getElementById('productoModal')).show();
  }

  function openEdit(id) {
    const p = _all.find(x => x.id === id);
    if (!p) return;
    _edit = id;
    document.getElementById('productoModalLabel').textContent = `Editar: ${p.nombre}`;
    document.getElementById('f-prod-nombre').value      = p.nombre;
    document.getElementById('f-prod-precio').value      = p.precio;
    document.getElementById('f-prod-descripcion').value = p.descripcion || '';
    document.getElementById('f-prod-imagen').value      = p.imagen || '';
    document.getElementById('f-prod-disponible').checked= !!p.disponible;
    document.getElementById('f-prod-cat-nueva').value   = '';
    populateCatSelects();
    document.getElementById('f-prod-categoria').value   = p.categoria_id || p.categoria || '';
    previewImage(p.imagen || '');
    new bootstrap.Modal(document.getElementById('productoModal')).show();
  }

  // ── SAVE ──────────────────────────────────────────────────
  async function save(e) {
    e.preventDefault();
    const btn    = document.getElementById('save-producto-btn');
    const catNew = document.getElementById('f-prod-cat-nueva').value.trim();
    const data   = {
      nombre:      document.getElementById('f-prod-nombre').value.trim(),
      precio:      parseFloat(document.getElementById('f-prod-precio').value),
      descripcion: document.getElementById('f-prod-descripcion').value.trim() || null,
      imagen:      document.getElementById('f-prod-imagen').value.trim() || null,
      disponible:  document.getElementById('f-prod-disponible').checked,
      categoria:   catNew || document.getElementById('f-prod-categoria').value || null,
    };
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Guardando...';
    try {
      const url    = _edit ? `${API.PRODUCTOS}/productos/${_edit}` : `${API.PRODUCTOS}/productos`;
      const method = _edit ? 'PUT' : 'POST';
      const res    = await fetch(url, { method, headers: Auth.getHeaders(), body: JSON.stringify(data) });
      await handleResponse(res);
      bootstrap.Modal.getInstance(document.getElementById('productoModal')).hide();
      showToast(_edit ? 'Producto actualizado' : 'Producto creado');
      await Promise.all([load(), loadCategorias()]);
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-save me-1"></i>Guardar';
    }
  }

  // ── TOGGLE DISPONIBLE ─────────────────────────────────────
  async function toggleDisponible(id) {
    const p = _all.find(x => x.id === id);
    if (!p) return;
    showLoading();
    try {
      const res = await fetch(`${API.PRODUCTOS}/productos/${id}/disponibilidad`, {
        method: 'PATCH',
        headers: Auth.getHeaders(),
        body: JSON.stringify({ disponible: !p.disponible })
      });
      await handleResponse(res);
      showToast(`Producto ${p.disponible ? 'deshabilitado' : 'habilitado'}`);
      await load();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      hideLoading();
    }
  }

  // ── REMOVE ────────────────────────────────────────────────
  async function remove(id) {
    const p = _all.find(x => x.id === id);
    if (!p) return;
    const ok = await confirmDelete(`¿Eliminar "${p.nombre}"?`);
    if (!ok) return;
    showLoading();
    try {
      const res = await fetch(`${API.PRODUCTOS}/productos/${id}`, {
        method: 'DELETE',
        headers: Auth.getHeaders()
      });
      await handleResponse(res);
      showToast('Producto eliminado');
      await load();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      hideLoading();
    }
  }

  return { init, load, openCreate, openEdit, save, toggleDisponible, remove, filter, setView, previewImage };
})();
