/* ===== WARRANTY MODULE ===== */
const Warranty = {
  render() {
    const orders = DB.getOrders().filter(o => o.status === 'delivered');
    const now = new Date();

    document.getElementById('main-content').innerHTML = `
      <div class="stats-grid" style="grid-template-columns:repeat(3,1fr)">
        <div class="stat-card"><div class="stat-icon green">${Icons.warranty}</div><div class="stat-info"><h3>${orders.filter(o => { const we = Warranty.getWarrantyEnd(o); return we > now; }).length}</h3><p>Garantías Activas</p></div></div>
        <div class="stat-card"><div class="stat-icon red">${Icons.warranty}</div><div class="stat-info"><h3>${orders.filter(o => { const we = Warranty.getWarrantyEnd(o); return we <= now; }).length}</h3><p>Garantías Expiradas</p></div></div>
        <div class="stat-card"><div class="stat-icon orange">${Icons.alertTriangle}</div><div class="stat-info"><h3>${orders.filter(o => { const we = Warranty.getWarrantyEnd(o); const dl = Math.ceil((we - now) / 86400000); return dl > 0 && dl <= 7; }).length}</h3><p>Por Vencer (7 días)</p></div></div>
      </div>

      <div class="table-container" style="animation:fadeInUp 0.4s ease">
        <div class="table-header"><h3>Control de Garantías</h3></div>
        <div style="overflow-x:auto">
        <table class="data-table">
          <thead><tr><th>Orden</th><th>Cliente</th><th>Dispositivo</th><th>Reparación</th><th>Entregado</th><th>Garantía Hasta</th><th>Estado</th></tr></thead>
          <tbody>
            ${orders.length === 0 ? '<tr><td colspan="7" class="empty-state"><p>No hay garantías registradas</p></td></tr>' : ''}
            ${orders.map(o => {
              const delivDate = Warranty.getDeliveryDate(o);
              const warrantyEnd = Warranty.getWarrantyEnd(o);
              const isActive = warrantyEnd > now;
              const daysLeft = Math.ceil((warrantyEnd - now) / 86400000);
              const isExpiringSoon = isActive && daysLeft <= 7;
              return `<tr>
                <td style="color:var(--primary);font-weight:600;cursor:pointer" onclick="Orders.viewOrder('${o.id}')">${o.id}</td>
                <td>${Utils.escapeHtml(o.clientName)}</td>
                <td>${o.brand} ${o.model}</td>
                <td style="max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${Utils.escapeHtml(o.problem)}</td>
                <td>${Utils.formatDate(delivDate.toISOString())}</td>
                <td>${Utils.formatDate(warrantyEnd.toISOString())}</td>
                <td>${isActive ?
                  (isExpiringSoon ? `<span class="badge badge-repairing">⏳ ${daysLeft}d restantes</span>` : `<span class="badge badge-ready">✅ Activa (${daysLeft}d)</span>`) :
                  '<span class="badge badge-cancelled">❌ Expirada</span>'}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
        </div>
      </div>`;
  },

  getDeliveryDate(order) {
    const h = order.history?.find(h => h.status === 'delivered');
    return h ? new Date(h.date) : new Date(order.createdAt);
  },

  getWarrantyEnd(order) {
    const delivDate = this.getDeliveryDate(order);
    return new Date(delivDate.getTime() + (order.warranty || 30) * 86400000);
  }
};
