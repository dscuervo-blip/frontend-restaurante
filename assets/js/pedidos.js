const PedidosModule = (() => {
  let _all       = [];
  let _productos = [];
  let _items     = [];   // items del nuevo pedido
  let _filtroEstado = '';

  // ── INIT ──────────────────────────────────────────────────
  async function init() {
    await load();
  }

  // ── LOAD PEDIDOS ──────────────────────────────────────────
  async function load() {
    showLoading();
    try {
      const res = await fetch(`${API.PEDIDOS}/pedidos`, { headers: Auth.getHeaders() });
      const raw = await handleResponse(res);
      _all = Array.isArray(raw) ? raw : (raw.data || raw.pedidos || []);
      renderTable();
      updateStats();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      hideLoading();
    }
  }

  // ── RENDER TABLE ──────────────────────────────────────────
  function renderTable() {
    const q     = document.getElementById('search-pedidos').value.toLowerCase();
    const list  = _all.filter(p => {
      const matchQ = !q || String(p.id).includes(q) || String(p.mesa_id || '').includes(q);
      const matchE = !_filtroEstado || p.estado === _filtroEstado;
      return matchQ && matchE;
    });

    const tbody = document.getElementById('pedidos-tbody');
    if (!list.length) {
      tbody.innerHTML = emptyRow(7, 'No hay pedidos para mostrar');
      return;
    }

    tbody.innerHTML = list.map(p => {
      const itemCount = p.items?.length || p.detalles?.length || '—';
      return `
      <tr>
        <td><strong>#${p.id}</strong></td>
        <td>Mesa <strong>${p.mesa_id || p.mesa?.numero || '—'}</strong></td>
        <td><span class="badge bg-light text-secondary">${itemCount} items</span></td>
        <td><strong class="text-orange">${formatCurrency(p.total || 0)}</strong></td>
        <td>${estadoBadge(p.estado, 'pedido')}</td>
        <td>${formatDateTime(p.created_at || p.fecha)}</td>
        <td class="action-btns">
          <button class="btn btn-sm btn-outline-primary me-1" onclick="PedidosModule.openDetalle(${p.id})" title="Ver detalle">
            <i class="fas fa-eye"></i>
          </button>
          ${p.estado !== 'entregado' && p.estado !== 'cancelado' ? `
          <button class="btn btn-sm btn-outline-success me-1" onclick="PedidosModule.avanzarEstado(${p.id})" title="Avanzar estado">
            <i class="fas fa-arrow-right"></i>
          </button>` : ''}
          ${p.estado === 'pendiente' ? `
          <button class="btn btn-sm btn-outline-danger" onclick="PedidosModule.cancelar(${p.id})" title="Cancelar">
            <i class="fas fa-times"></i>
          </button>` : ''}
        </td>
      </tr>`;
    }).join('');
  }

  function updateStats() {
    const today = new Date().toDateString();
    document.getElementById('cnt-pendientes').textContent = _all.filter(p => p.estado === 'pendiente').length;
    document.getElementById('cnt-preparando').textContent = _all.filter(p => p.estado === 'preparando').length;
    const entregadosHoy = _all.filter(p => p.estado === 'entregado' && new Date(p.created_at || p.fecha).toDateString() === today);
    document.getElementById('cnt-entregados').textContent = entregadosHoy.length;
    const ventas = entregadosHoy.reduce((s, p) => s + (p.total || 0), 0);
    document.getElementById('cnt-ventas').textContent = formatCurrency(ventas);
  }

  // ── FILTER / TABS ─────────────────────────────────────────
  function setEstadoFilter(el, estado) {
    _filtroEstado = estado;
    document.querySelectorAll('#status-tabs .status-tab').forEach(t => t.classList.remove('active'));
    el.classList.add('active');
    renderTable();
  }

  function filter() { renderTable(); }

  // ── OPEN DETAIL ───────────────────────────────────────────
  async function openDetalle(id) {
    document.getElementById('pedidoDetalleTitle').textContent = `Pedido #${id}`;
    document.getElementById('pedido-detalle-body').innerHTML =
      '<div class="text-center py-4"><span class="spinner-border"></span></div>';
    document.getElementById('pedido-estado-btns').innerHTML = '';
    new bootstrap.Modal(document.getElementById('pedidoDetalleModal')).show();

    try {
      const res = await fetch(`${API.PEDIDOS}/pedidos/${id}`, { headers: Auth.getHeaders() });
      const p   = await handleResponse(res);
      renderDetalle(p);
    } catch (err) {
      document.getElementById('pedido-detalle-body').innerHTML =
        `<div class="alert alert-danger">${err.message}</div>`;
    }
  }

  function renderDetalle(p) {
    const items   = p.items || p.detalles || [];
    const itemsHtml = items.length
      ? items.map(i => `
          <div class="pedido-item-row">
            <span class="item-name">${i.nombre || i.producto?.nombre || 'Producto'}</span>
            <span class="badge bg-light text-dark">x${i.cantidad || i.qty || 1}</span>
            <span class="item-price">${formatCurrency((i.precio || i.precio_unitario || 0) * (i.cantidad || i.qty || 1))}</span>
          </div>`).join('')
      : '<p class="text-muted">Sin items</p>';

    document.getElementById('pedido-detalle-body').innerHTML = `
      <div class="row g-3 mb-3">
        <div class="col-sm-4">
          <div class="text-muted" style="font-size:.72rem;">MESA</div>
          <div class="fw-700">Mesa #${p.mesa_id || p.mesa?.numero || '—'}</div>
        </div>
        <div class="col-sm-4">
          <div class="text-muted" style="font-size:.72rem;">ESTADO</div>
          <div>${estadoBadge(p.estado, 'pedido')}</div>
        </div>
        <div class="col-sm-4">
          <div class="text-muted" style="font-size:.72rem;">FECHA / HORA</div>
          <div class="fw-600" style="font-size:.85rem;">${formatDateTime(p.created_at || p.fecha)}</div>
        </div>
        ${p.cliente || p.cliente_nombre ? `
        <div class="col-sm-4">
          <div class="text-muted" style="font-size:.72rem;">CLIENTE</div>
          <div class="fw-600">${p.cliente || p.cliente_nombre}</div>
        </div>` : ''}
        ${p.notas ? `
        <div class="col-12">
          <div class="text-muted" style="font-size:.72rem;">NOTAS</div>
          <div class="text-secondary">${p.notas}</div>
        </div>` : ''}
      </div>
      <hr>
      <h6 class="fw-700 mb-2">Detalle del pedido</h6>
      ${itemsHtml}
      <div class="pedido-total-row">
        <span class="pedido-total-label">Total:</span>
        <span class="pedido-total-value">${formatCurrency(p.total || 0)}</span>
      </div>`;

    // Action buttons
    const btnContainer = document.getElementById('pedido-estado-btns');
    const flujo = { pendiente: 'preparando', preparando: 'listo', listo: 'entregado' };
    const labels = { preparando: '🔥 Preparando', listo: '🔔 Listo', entregado: '✅ Entregado' };

    if (flujo[p.estado]) {
      const next = flujo[p.estado];
      btnContainer.innerHTML = `
        <button class="btn btn-success btn-sm" onclick="PedidosModule.cambiarEstado(${p.id}, '${next}')">
          <i class="fas fa-arrow-right me-1"></i>${labels[next]}
        </button>
        ${p.estado === 'pendiente' ? `<button class="btn btn-danger btn-sm ms-2" onclick="PedidosModule.cancelar(${p.id})">
          <i class="fas fa-times me-1"></i>Cancelar
        </button>` : ''}`;
    }
  }

  // ── OPEN CREATE ───────────────────────────────────────────
  async function openCreate() {
    _items = [];
    document.getElementById('pedido-form').reset();
    document.getElementById('pedido-items-list').innerHTML =
      `<div class="text-muted text-center py-3 border rounded" id="items-empty-msg" style="font-size:.85rem;">
        <i class="fas fa-shopping-cart fa-2x d-block mb-2 opacity-50"></i>Agrega productos al pedido
      </div>`;
    document.getElementById('pedido-total-row').classList.add('d-none');
    await Promise.all([loadMesasModal(), loadProductosModal()]);
    new bootstrap.Modal(document.getElementById('pedidoModal')).show();
  }

  async function loadMesasModal() {
    try {
      const res  = await fetch(`${API.RESERVAS}/mesas?estado=disponible`, { headers: Auth.getHeaders() });
      const raw  = await handleResponse(res);
      const list = Array.isArray(raw) ? raw : (raw.data || raw.mesas || []);
      const sel  = document.getElementById('f-ped-mesa');
      sel.innerHTML = '<option value="">Seleccionar mesa...</option>' +
        list.filter(m => m.estado === 'disponible' || !m.estado).map(m =>
          `<option value="${m.id}">Mesa #${m.numero} (${m.capacidad} pers.)</option>`).join('');
    } catch { /* non-fatal */ }
  }

  async function loadProductosModal() {
    try {
      const res  = await fetch(`${API.PRODUCTOS}/productos?disponible=true`, { headers: Auth.getHeaders() });
      const raw  = await handleResponse(res);
      _productos = Array.isArray(raw) ? raw : (raw.data || raw.productos || []);
      const sel  = document.getElementById('f-ped-producto');
      sel.innerHTML = '<option value="">Seleccionar producto...</option>' +
        _productos.filter(p => p.disponible !== false).map(p =>
          `<option value="${p.id}" data-precio="${p.precio}">${p.nombre} — ${formatCurrency(p.precio)}</option>`
        ).join('');
    } catch { /* non-fatal */ }
  }

  // ── ADD ITEM ──────────────────────────────────────────────
  function addItem() {
    const sel   = document.getElementById('f-ped-producto');
    const qty   = parseInt(document.getElementById('f-ped-qty').value) || 1;
    const id    = parseInt(sel.value);
    if (!id) { showToast('Selecciona un producto', 'warning'); return; }

    const prod  = _productos.find(p => p.id === id);
    if (!prod) return;

    const exist = _items.find(i => i.id === id);
    if (exist) {
      exist.cantidad += qty;
    } else {
      _items.push({ id: prod.id, nombre: prod.nombre, precio: prod.precio, cantidad: qty });
    }

    sel.value = '';
    document.getElementById('f-ped-qty').value = 1;
    renderItemsList();
  }

  function removeItem(id) {
    _items = _items.filter(i => i.id !== id);
    renderItemsList();
  }

  function renderItemsList() {
    const container = document.getElementById('pedido-items-list');
    const totalRow  = document.getElementById('pedido-total-row');

    if (!_items.length) {
      container.innerHTML = `
        <div class="text-muted text-center py-3 border rounded" id="items-empty-msg" style="font-size:.85rem;">
          <i class="fas fa-shopping-cart fa-2x d-block mb-2 opacity-50"></i>Agrega productos al pedido
        </div>`;
      totalRow.classList.add('d-none');
      return;
    }

    const total = _items.reduce((s, i) => s + i.precio * i.cantidad, 0);
    container.innerHTML = _items.map(i => `
      <div class="pedido-item-row">
        <span class="item-name fw-600">${i.nombre}</span>
        <div class="d-flex align-items-center gap-1 item-qty">
          <button type="button" class="btn btn-sm btn-outline-secondary py-0 px-1" onclick="PedidosModule.changeQty(${i.id}, -1)">−</button>
          <span class="fw-600">${i.cantidad}</span>
          <button type="button" class="btn btn-sm btn-outline-secondary py-0 px-1" onclick="PedidosModule.changeQty(${i.id}, 1)">+</button>
        </div>
        <span class="item-price">${formatCurrency(i.precio * i.cantidad)}</span>
        <button type="button" class="btn btn-sm btn-outline-danger py-0 px-1 ms-1" onclick="PedidosModule.removeItem(${i.id})">
          <i class="fas fa-times" style="font-size:.65rem;"></i>
        </button>
      </div>`).join('');

    document.getElementById('pedido-total').textContent = formatCurrency(total);
    totalRow.classList.remove('d-none');
  }

  function changeQty(id, delta) {
    const item = _items.find(i => i.id === id);
    if (!item) return;
    item.cantidad = Math.max(1, item.cantidad + delta);
    renderItemsList();
  }

  // ── SAVE NEW PEDIDO ───────────────────────────────────────
  async function save(e) {
    e.preventDefault();
    if (!_items.length) { showToast('Agrega al menos un producto', 'warning'); return; }

    const btn  = document.getElementById('save-pedido-btn');
    const data = {
      mesa_id:  parseInt(document.getElementById('f-ped-mesa').value),
      cliente:  document.getElementById('f-ped-cliente').value.trim() || null,
      notas:    document.getElementById('f-ped-notas').value.trim() || null,
      estado:   'pendiente',
      items: _items.map(i => ({
        producto_id: i.id,
        cantidad:    i.cantidad,
        precio:      i.precio,
      })),
      total: _items.reduce((s, i) => s + i.precio * i.cantidad, 0),
    };

    btn.disabled = true;
    btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Creando...';
    try {
      const res = await fetch(`${API.PEDIDOS}/pedidos`, {
        method: 'POST',
        headers: Auth.getHeaders(),
        body: JSON.stringify(data)
      });
      await handleResponse(res);
      bootstrap.Modal.getInstance(document.getElementById('pedidoModal')).hide();
      showToast('Pedido creado y enviado a cocina');
      await load();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-paper-plane me-1"></i>Crear Pedido';
    }
  }

  // ── CAMBIAR ESTADO ────────────────────────────────────────
  async function cambiarEstado(id, estado) {
    showLoading();
    try {
      const res = await fetch(`${API.PEDIDOS}/pedidos/${id}/estado`, {
        method: 'PATCH',
        headers: Auth.getHeaders(),
        body: JSON.stringify({ estado })
      });
      await handleResponse(res);
      showToast(`Estado actualizado → ${estado}`);
      const modalEl = document.getElementById('pedidoDetalleModal');
      const m = bootstrap.Modal.getInstance(modalEl);
      if (m) m.hide();
      await load();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      hideLoading();
    }
  }

  async function avanzarEstado(id) {
    const flujo = { pendiente: 'preparando', preparando: 'listo', listo: 'entregado' };
    const p = _all.find(x => x.id === id);
    if (!p || !flujo[p.estado]) return;
    await cambiarEstado(id, flujo[p.estado]);
  }

  async function cancelar(id) {
    const ok = await confirmDelete('¿Cancelar este pedido?');
    if (!ok) return;
    await cambiarEstado(id, 'cancelado');
  }

  return {
    init, load, renderTable, filter, setEstadoFilter,
    openDetalle, openCreate, addItem, removeItem, changeQty,
    save, cambiarEstado, avanzarEstado, cancelar
  };
})();
