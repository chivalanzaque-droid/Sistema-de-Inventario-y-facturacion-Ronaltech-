/* ===== REPORTS MODULE ===== */
const Reports = {
  render() {
    const orders = DB.getOrders();
    const clients = DB.getClients();
    const inventory = DB.getInventory();
    const paidOrders = orders.filter(o => o.paymentStatus === 'paid');
    const totalIncome = paidOrders.reduce((s, o) => s + (o.finalCost || o.estimatedCost || 0), 0);
    const now = new Date();
    const thisMonth = orders.filter(o => { 
      if (!o.createdAt) return false;
      const d = new Date(o.createdAt); 
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); 
    });
    const monthIncome = thisMonth.filter(o => o.paymentStatus === 'paid').reduce((s, o) => s + (Number(o.finalCost) || Number(o.estimatedCost) || 0), 0);

    const deviceCount = {}, brandCount = {}, techCount = {}, repairTypes = {};
    orders.forEach(o => {
      if (o.deviceType) deviceCount[o.deviceType] = (deviceCount[o.deviceType] || 0) + 1;
      if (o.brand) brandCount[o.brand] = (brandCount[o.brand] || 0) + 1;
      if (o.technician) techCount[o.technician] = (techCount[o.technician] || 0) + 1;
    });
    const topBrands = Object.entries(brandCount).sort((a, b) => b[1] - a[1]).slice(0, 6);

    document.getElementById('main-content').innerHTML = `
      <div class="stats-grid">
        <div class="stat-card"><div class="stat-icon green">${Icons.dollar}</div><div class="stat-info"><h3>${Utils.formatCurrency(totalIncome)}</h3><p>Ingresos Totales</p></div></div>
        <div class="stat-card"><div class="stat-icon cyan">${Icons.dollar}</div><div class="stat-info"><h3>${Utils.formatCurrency(monthIncome)}</h3><p>Ingresos del Mes</p></div></div>
        <div class="stat-card"><div class="stat-icon purple">${Icons.orders}</div><div class="stat-info"><h3>${orders.length}</h3><p>Total Órdenes</p></div></div>
        <div class="stat-card"><div class="stat-icon orange">${Icons.clients}</div><div class="stat-info"><h3>${clients.length}</h3><p>Total Clientes</p></div></div>
      </div>

      <div style="display:flex;gap:0.6rem;margin-bottom:1.25rem;flex-wrap:wrap">
        <button class="btn btn-secondary btn-sm" onclick="Reports.exportOrders()">${Icons.excel} Exportar Órdenes</button>
        <button class="btn btn-secondary btn-sm" onclick="Reports.exportClients()">${Icons.excel} Exportar Clientes</button>
        <button class="btn btn-secondary btn-sm" onclick="Reports.exportInventory()">${Icons.excel} Exportar Inventario</button>
      </div>

      <div class="charts-grid">
        <div class="chart-card glass-card" style="animation:fadeInUp 0.5s ease 0.2s backwards">
          <h3>Ingresos Mensuales</h3>
          <div class="chart-canvas-wrapper"><canvas id="rpt-monthly"></canvas></div>
        </div>
        <div class="chart-card glass-card" style="animation:fadeInUp 0.5s ease 0.3s backwards">
          <h3>Marcas Más Atendidas</h3>
          <div class="chart-canvas-wrapper"><canvas id="rpt-brands"></canvas></div>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;align-items:start;min-width:0;">
        <div class="glass-card" style="animation:fadeInUp 0.5s ease 0.35s backwards">
          <h3 style="font-size:0.95rem;margin-bottom:1rem">📊 Productividad por Técnico</h3>
          ${Object.entries(techCount).map(([t, c]) => `
            <div style="display:flex;align-items:center;justify-content:space-between;padding:0.6rem 0;border-bottom:1px solid var(--border-color)">
              <span style="font-size:0.85rem;font-weight:500">${Utils.escapeHtml(t)}</span>
              <span class="badge badge-received">${c} órdenes</span>
            </div>`).join('') || '<p style="color:var(--text-muted);font-size:0.82rem">Sin datos</p>'}
        </div>
        <div class="glass-card" style="animation:fadeInUp 0.5s ease 0.4s backwards">
          <h3 style="font-size:0.95rem;margin-bottom:1rem">📱 Tipos de Dispositivo</h3>
          ${Object.entries(deviceCount).map(([t, c]) => `
            <div style="display:flex;align-items:center;justify-content:space-between;padding:0.6rem 0;border-bottom:1px solid var(--border-color)">
              <span style="font-size:0.85rem">${t}</span>
              <div style="display:flex;align-items:center;gap:0.75rem">
                <div style="width:80px;height:6px;background:var(--border-color);border-radius:3px;overflow:hidden">
                  <div style="width:${(c/orders.length*100)}%;height:100%;background:var(--primary);border-radius:3px"></div>
                </div>
                <span class="badge badge-diagnosis">${c}</span>
              </div>
            </div>`).join('') || '<p style="color:var(--text-muted);font-size:0.82rem">Sin datos</p>'}
        </div>
      </div>`;

    if (typeof Chart !== 'undefined') {
      // Monthly income chart
      const months = [], mIncomes = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        months.push(d.toLocaleDateString('es-MX', { month: 'short' }));
        mIncomes.push(paidOrders.filter(o => { const od = new Date(o.createdAt); return od.getMonth() === d.getMonth() && od.getFullYear() === d.getFullYear(); }).reduce((s, o) => s + (o.finalCost || o.estimatedCost || 0), 0));
      }
      new Chart(document.getElementById('rpt-monthly'), {
        type: 'bar',
        data: { labels: months, datasets: [{ label: 'Ingresos', data: mIncomes, backgroundColor: 'rgba(0,229,255,0.25)', borderColor: '#00E5FF', borderWidth: 1, borderRadius: 8 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#8A95A9', font: { family: 'Space Grotesk' } } }, y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#8A95A9', font: { family: 'Space Grotesk' } } } } }
      });
      new Chart(document.getElementById('rpt-brands'), {
        type: 'doughnut',
        data: { labels: topBrands.map(d => d[0]), datasets: [{ data: topBrands.map(d => d[1]), backgroundColor: ['#00E5FF','#7C4DFF','#00E676','#FFAB00','#FF5252','#448AFF'], borderWidth: 0 }] },
        options: { responsive: true, maintainAspectRatio: false, cutout: '60%', plugins: { legend: { position: 'bottom', labels: { color: '#8A95A9', padding: 12, font: { size: 11, family: 'Space Grotesk' }, usePointStyle: true } } } }
      });
    }
  },

  _exportXLSX(data, filename, sheetName) {
    if (typeof XLSX === 'undefined') { Toast.show('Librería de Excel no disponible', 'error'); return; }
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    XLSX.writeFile(wb, filename);
    Toast.show('Archivo exportado correctamente', 'success');
  },

  exportOrders() {
    const data = DB.getOrders().map(o => ({ Orden: o.id, Cliente: o.clientName, Teléfono: o.clientPhone, Dispositivo: `${o.brand} ${o.model}`, Tipo: o.deviceType, Problema: o.problem, Estado: Utils.statusLabel(o.status), Técnico: o.technician, 'Costo Est.': o.estimatedCost, 'Costo Final': o.finalCost, Pago: Utils.paymentLabel(o.paymentStatus), Fecha: Utils.formatDate(o.createdAt) }));
    this._exportXLSX(data, `RonalTech_Ordenes_${new Date().toISOString().slice(0,10)}.xlsx`, 'Órdenes');
  },
  exportClients() {
    const data = DB.getClients().map(c => ({ Nombre: c.name, Teléfono: c.phone, Email: c.email, Dirección: c.address, Notas: c.notes, 'Fecha Registro': Utils.formatDate(c.createdAt) }));
    this._exportXLSX(data, `RonalTech_Clientes_${new Date().toISOString().slice(0,10)}.xlsx`, 'Clientes');
  },
  exportInventory() {
    const data = DB.getInventory().map(i => ({ Pieza: i.name, Categoría: i.category, Stock: i.quantity, 'Stock Mín': i.minStock, Costo: i.cost, Precio: i.price, Proveedor: i.supplier }));
    this._exportXLSX(data, `RonalTech_Inventario_${new Date().toISOString().slice(0,10)}.xlsx`, 'Inventario');
  }
};
