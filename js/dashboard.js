/* ===== DASHBOARD MODULE ===== */
const Dashboard = {
  render() {
    const orders = DB.getOrders();
    const received = orders.filter(o => o.status === 'received').length;
    const inProgress = orders.filter(o => ['diagnosis', 'repairing'].includes(o.status)).length;
    const ready = orders.filter(o => o.status === 'ready').length;
    const delivered = orders.filter(o => o.status === 'delivered').length;

    const paidOrders = orders.filter(o => o.paymentStatus === 'paid');
    const totalIncome = paidOrders.reduce((s, o) => s + (o.finalCost || o.estimatedCost || 0), 0);
    const weekAgo = new Date(Date.now() - 7 * 86400000);
    const weekIncome = paidOrders.filter(o => new Date(o.createdAt) >= weekAgo).reduce((s, o) => s + (o.finalCost || o.estimatedCost || 0), 0);
    const lowStock = DB.getLowStockItems().length;

    document.getElementById('main-content').innerHTML = `
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon cyan">${Icons.orders}</div>
          <div class="stat-info">
            <h3 id="stat-received">0</h3>
            <p>Recibidos</p>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon orange">${Icons.clock}</div>
          <div class="stat-info">
            <h3 id="stat-progress">0</h3>
            <p>En Progreso</p>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon green">${Icons.check}</div>
          <div class="stat-info">
            <h3 id="stat-ready">0</h3>
            <p>Listos para Entrega</p>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon purple">${Icons.dollar}</div>
          <div class="stat-info">
            <h3 id="stat-income">$0</h3>
            <p>Ingresos Totales</p>
          </div>
        </div>
      </div>

      <div class="charts-grid">
        <div class="chart-card glass-card" style="animation:fadeInUp 0.5s ease 0.2s backwards">
          <h3>Ingresos Semanales</h3>
          <div class="chart-canvas-wrapper"><canvas id="chart-income"></canvas></div>
        </div>
        <div class="chart-card glass-card" style="animation:fadeInUp 0.5s ease 0.3s backwards">
          <h3>Dispositivos Atendidos</h3>
          <div class="chart-canvas-wrapper"><canvas id="chart-devices"></canvas></div>
        </div>
      </div>

      <div class="dashboard-bottom" style="display:grid;grid-template-columns:2fr 1fr;gap:1rem;align-items:start;min-width:0;">
        <div class="table-container" style="animation:fadeInUp 0.5s ease 0.35s backwards">
          <div class="table-header">
            <h3>Órdenes Recientes</h3>
            <button class="btn btn-primary btn-sm" onclick="App.navigate('orders')">${Icons.eye} Ver Todas</button>
          </div>
          <table class="data-table">
            <thead><tr>
              <th>Orden</th><th>Cliente</th><th>Dispositivo</th><th>Estado</th><th>Fecha</th>
            </tr></thead>
            <tbody>
              ${orders.slice(-6).reverse().map(o => `<tr style="cursor:pointer" onclick="Orders.viewOrder('${o.id}')">
                <td style="color:var(--primary);font-weight:600">${o.id}</td>
                <td>${Utils.escapeHtml(o.clientName)}</td>
                <td>${o.brand} ${o.model}</td>
                <td>${Utils.statusBadge(o.status)}</td>
                <td>${Utils.formatDate(o.createdAt)}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>

        <div class="glass-card" style="animation:fadeInUp 0.5s ease 0.4s backwards">
          <h3 style="font-size:0.95rem;margin-bottom:1rem;">🔔 Alertas</h3>
          ${lowStock > 0 ? `<div class="alert-card alert-warning">⚠️ ${lowStock} pieza(s) con stock bajo</div>` : ''}
          ${ready > 0 ? `<div class="alert-card alert-success">📦 ${ready} equipo(s) listos para entrega</div>` : ''}
          ${received > 0 ? `<div class="alert-card alert-info">🔧 ${received} equipo(s) pendientes de diagnóstico</div>` : ''}
          ${lowStock === 0 && ready === 0 && received === 0 ? '<p style="font-size:0.82rem;color:var(--text-muted);">Sin alertas pendientes ✅</p>' : ''}
        </div>
      </div>`;

    setTimeout(() => {
      Utils.animateCounter(document.getElementById('stat-received'), received);
      Utils.animateCounter(document.getElementById('stat-progress'), inProgress);
      Utils.animateCounter(document.getElementById('stat-ready'), ready);
      Utils.animateCurrency(document.getElementById('stat-income'), totalIncome);
    }, 100);

    this.renderCharts(orders);
  },

  renderCharts(orders) {
    if (typeof Chart === 'undefined') return;
    // Income chart
    const incomeCtx = document.getElementById('chart-income');
    if (incomeCtx) {
      const days = [], incomes = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(Date.now() - i * 86400000);
        const dateStr = d.toISOString().slice(0, 10);
        days.push(d.toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric' }));
        incomes.push(orders.filter(o => o.paymentStatus === 'paid' && o.createdAt?.slice(0, 10) === dateStr).reduce((s, o) => s + (o.finalCost || o.estimatedCost || 0), 0));
      }
      new Chart(incomeCtx, {
        type: 'line',
        data: { labels: days, datasets: [{ label: 'Ingresos', data: incomes, borderColor: '#00E5FF', backgroundColor: 'rgba(0,229,255,0.08)', fill: true, tension: 0.4, pointBackgroundColor: '#00E5FF', pointRadius: 4, pointHoverRadius: 6 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#8A95A9', font: { size: 11, family: 'Space Grotesk' } } }, y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#8A95A9', font: { size: 11, family: 'Space Grotesk' } } } } }
      });
    }
    // Devices chart
    const devCtx = document.getElementById('chart-devices');
    if (devCtx) {
      const types = {};
      orders.forEach(o => { types[o.deviceType] = (types[o.deviceType] || 0) + 1; });
      new Chart(devCtx, {
        type: 'doughnut',
        data: { labels: Object.keys(types), datasets: [{ data: Object.values(types), backgroundColor: ['#00E5FF', '#7C4DFF', '#00E676', '#FFAB00', '#FF5252', '#448AFF'], borderWidth: 0, hoverOffset: 6 }] },
        options: { responsive: true, maintainAspectRatio: false, cutout: '65%', plugins: { legend: { position: 'bottom', labels: { color: '#8A95A9', padding: 14, font: { size: 11, family: 'Space Grotesk' }, usePointStyle: true } } } }
      });
    }
  }
};
