/* ===== UTILITY FUNCTIONS ===== */
const Utils = {
  formatDate(dateStr) {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
  },
  formatDateTime(dateStr) {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  },
  formatCurrency(amount) {
    const s = DB.getSettings();
    const currency = s.currency || 'MXN';
    try {
      return new Intl.NumberFormat('es-MX', { style: 'currency', currency }).format(amount || 0);
    } catch {
      // Fallback for non-ISO currency codes like "Quetzales" or "Q"
      const formatter = new Intl.NumberFormat('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      return `${currency} ${formatter.format(amount || 0)}`;
    }
  },
  statusLabel(status) {
    const map = { received: 'Recibido', diagnosis: 'En Diagnóstico', repairing: 'En Reparación', ready: 'Listo para Entrega', delivered: 'Entregado', cancelled: 'Cancelado' };
    return map[status] || status;
  },
  statusBadge(status) {
    const cls = { received: 'badge-received', diagnosis: 'badge-diagnosis', repairing: 'badge-repairing', ready: 'badge-ready', delivered: 'badge-delivered', cancelled: 'badge-cancelled' };
    return `<span class="badge ${cls[status] || ''}">${this.statusLabel(status)}</span>`;
  },
  paymentLabel(status) {
    return { pending: 'Pendiente', advance: 'Anticipo', paid: 'Pagado' }[status] || status;
  },
  paymentBadge(status) {
    const cls = { pending: 'badge-repairing', advance: 'badge-diagnosis', paid: 'badge-ready' };
    return `<span class="badge ${cls[status] || ''}">${this.paymentLabel(status)}</span>`;
  },
  methodLabel(m) {
    return { cash: 'Efectivo', card: 'Tarjeta', transfer: 'Transferencia' }[m] || '—';
  },
  roleLabel(r) {
    return { admin: 'Administrador', technician: 'Técnico', receptionist: 'Recepcionista' }[r] || r;
  },
  deviceIcon(type) {
    const map = { 'Celular': Icons.phone, 'Tableta': Icons.tablet, 'Laptop': Icons.laptop, 'Consola': Icons.gamepad };
    return map[type] || Icons.phone;
  },
  escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  },
  debounce(fn, ms = 300) {
    let timer;
    return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn.apply(this, args), ms); };
  },
  animateCounter(el, target, duration = 1200) {
    if (!el) return;
    let start = 0;
    const step = (ts) => {
      if (!start) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 4);
      el.textContent = Math.floor(eased * target);
      if (progress < 1) requestAnimationFrame(step);
      else el.textContent = target;
    };
    requestAnimationFrame(step);
  },
  animateCurrency(el, target, duration = 1200) {
    if (!el) return;
    let start = 0;
    const step = (ts) => {
      if (!start) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 4);
      el.textContent = Utils.formatCurrency(Math.floor(eased * target));
      if (progress < 1) requestAnimationFrame(step);
      else el.textContent = Utils.formatCurrency(target);
    };
    requestAnimationFrame(step);
  },
  // Pagination helper
  paginate(arr, page, perPage = 10) {
    const total = arr.length;
    const totalPages = Math.ceil(total / perPage) || 1;
    const p = Math.max(1, Math.min(page, totalPages));
    return { data: arr.slice((p - 1) * perPage, p * perPage), page: p, totalPages, total };
  },
  renderPagination(current, totalPages, onPageChange) {
    if (totalPages <= 1) return '';
    let btns = '';
    btns += `<button class="page-btn" onclick="${onPageChange}(${current - 1})" ${current <= 1 ? 'disabled' : ''}>${Icons.arrowUp.replace('m18 15-6-6-6 6', 'm15 18-6-6 6-6')}</button>`;
    const start = Math.max(1, current - 2);
    const end = Math.min(totalPages, start + 4);
    for (let i = start; i <= end; i++) {
      btns += `<button class="page-btn ${i === current ? 'active' : ''}" onclick="${onPageChange}(${i})">${i}</button>`;
    }
    btns += `<button class="page-btn" onclick="${onPageChange}(${current + 1})" ${current >= totalPages ? 'disabled' : ''}>${Icons.arrowDown.replace('m6 9 6 6 6-6', 'm9 6 6 6-6 6')}</button>`;
    return btns;
  },
  // Date helpers
  isToday(dateStr) {
    return new Date(dateStr).toDateString() === new Date().toDateString();
  },
  daysAgo(dateStr) {
    return Math.floor((Date.now() - new Date(dateStr).getTime()) / 86400000);
  }
};

/* ===== TOAST SYSTEM ===== */
const Toast = {
  container: null,
  init() {
    this.container = document.getElementById('toast-container');
    if (!this.container) {
      this.container = document.createElement('div');
      this.container.className = 'toast-container';
      this.container.id = 'toast-container';
      document.body.appendChild(this.container);
    }
  },
  show(message, type = 'info', duration = 4000) {
    if (!this.container) this.init();
    const colors = { success: 'var(--success)', error: 'var(--danger)', warning: 'var(--warning)', info: 'var(--info)' };
    const iconsSvg = {
      success: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
      error: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" x2="9" y1="9" y2="15"/><line x1="9" x2="15" y1="9" y2="15"/></svg>',
      warning: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" x2="12" y1="9" y2="13"/><line x1="12" x2="12.01" y1="17" y2="17"/></svg>',
      info: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>'
    };
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<span class="toast-icon" style="color:${colors[type]}">${iconsSvg[type] || iconsSvg.info}</span><span class="toast-message">${message}</span><button class="toast-close" onclick="this.parentElement.remove()">${Icons.x}</button>`;
    this.container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(120px)';
      toast.style.transition = '0.4s ease';
      setTimeout(() => toast.remove(), 400);
    }, duration);
  }
};
