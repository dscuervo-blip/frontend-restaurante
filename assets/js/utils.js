// ==================== TOAST ====================
function showToast(message, type = 'success') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container position-fixed bottom-0 end-0 p-3';
    container.style.zIndex = '9999';
    document.body.appendChild(container);
  }
  const toastEl = document.createElement('div');
  const icons = { success: 'check-circle', danger: 'times-circle', warning: 'exclamation-triangle', info: 'info-circle' };
  toastEl.className = `toast align-items-center text-white bg-${type} border-0`;
  toastEl.setAttribute('role', 'alert');
  toastEl.innerHTML = `
    <div class="d-flex">
      <div class="toast-body">
        <i class="fas fa-${icons[type] || 'info-circle'} me-2"></i>${message}
      </div>
      <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
    </div>`;
  container.appendChild(toastEl);
  const toast = new bootstrap.Toast(toastEl, { delay: 3500 });
  toast.show();
  toastEl.addEventListener('hidden.bs.toast', () => toastEl.remove());
}

// ==================== FORMAT ====================
function formatCurrency(amount) {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency', currency: 'COP', minimumFractionDigits: 0
  }).format(amount);
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('es-CO', {
    year: 'numeric', month: 'short', day: 'numeric'
  });
}

function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString('es-CO', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

// ==================== BADGES ====================
function estadoBadge(estado, tipo = 'mesa') {
  const cfg = {
    mesa:     { disponible: 'success', ocupada: 'danger', reservada: 'warning', mantenimiento: 'secondary' },
    reserva:  { pendiente: 'warning', confirmada: 'success', cancelada: 'danger', completada: 'secondary' },
    pedido:   { pendiente: 'warning', preparando: 'info', listo: 'primary', entregado: 'success', cancelado: 'danger' },
  };
  const map   = cfg[tipo] || {};
  const color = map[String(estado)] || 'secondary';
  const label = String(estado).charAt(0).toUpperCase() + String(estado).slice(1);
  return `<span class="badge bg-${color}">${label}</span>`;
}

// ==================== CONFIRM DIALOG ====================
function confirmDelete(msg = '¿Estás seguro de que deseas eliminar este registro?') {
  return new Promise(resolve => {
    document.getElementById('confirmMessage').textContent = msg;
    const modalEl = document.getElementById('confirmModal');
    const modal   = new bootstrap.Modal(modalEl);
    const btnOk   = document.getElementById('confirmBtn');
    const clone   = btnOk.cloneNode(true);
    btnOk.replaceWith(clone);
    clone.addEventListener('click', () => { modal.hide(); resolve(true); });
    modalEl.addEventListener('hidden.bs.modal', () => resolve(false), { once: true });
    modal.show();
  });
}

// ==================== LOADING ====================
function showLoading() {
  const el = document.getElementById('loading-overlay');
  if (el) el.classList.remove('d-none');
}
function hideLoading() {
  const el = document.getElementById('loading-overlay');
  if (el) el.classList.add('d-none');
}

// ==================== FETCH HELPER ====================
async function handleResponse(res) {
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = { message: text }; }
  if (!res.ok) throw new Error(data.mensaje || data.message || data.error || `Error ${res.status}`);
  return data;
}

// ==================== EMPTY STATE ====================
function emptyRow(cols, msg = 'No hay registros') {
  return `<tr><td colspan="${cols}" class="text-center text-muted py-5">
    <i class="fas fa-inbox fa-2x mb-2 d-block opacity-50"></i>${msg}
  </td></tr>`;
}
