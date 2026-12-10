/* ===== BILLING MODULE ===== */
const Billing = {
  render() {
    const orders = DB.getOrders();
    const paidOrders = orders.filter(o => o.paymentStatus === 'paid');
    const pendingOrders = orders.filter(o => o.paymentStatus === 'pending' && o.status !== 'cancelled');
    const advanceOrders = orders.filter(o => o.paymentStatus === 'advance');
    const totalIncome = paidOrders.reduce((s, o) => s + (o.finalCost || o.estimatedCost || 0), 0);
    const totalPending = pendingOrders.reduce((s, o) => s + (o.estimatedCost || 0), 0);

    document.getElementById('main-content').innerHTML = `
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon green">${Icons.billing}</div>
          <div class="stat-info"><h3 id="b-income">$0</h3><p>Ingresos Cobrados</p></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon orange">${Icons.clock || Icons.billing}</div>
          <div class="stat-info"><h3 id="b-pending">$0</h3><p>Por Cobrar</p></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon purple">${Icons.orders}</div>
          <div class="stat-info"><h3 id="b-count">0</h3><p>Órdenes Pagadas</p></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon blue">${Icons.orders}</div>
          <div class="stat-info"><h3 id="b-adv">0</h3><p>Con Anticipo</p></div>
        </div>
      </div>

      <div class="table-container" style="animation:fadeInUp 0.4s ease 0.2s backwards">
        <div class="table-header">
          <h3>Registro de Cobros</h3>
        </div>
        <table class="data-table">
          <thead><tr><th>Orden</th><th>Cliente</th><th>Dispositivo</th><th>Monto</th><th>Estado Pago</th><th>Método</th><th>Acción</th></tr></thead>
          <tbody>
            ${orders.filter(o => o.status !== 'cancelled').reverse().map(o => `<tr>
              <td style="color:var(--primary);font-weight:600">${o.id}</td>
              <td>${Utils.escapeHtml(o.clientName)}</td>
              <td>${o.brand} ${o.model}</td>
              <td style="font-weight:600">${Utils.formatCurrency(o.finalCost || o.estimatedCost)}</td>
              <td>${Utils.paymentBadge(o.paymentStatus)}</td>
              <td style="color:var(--text-secondary)">${o.paymentMethod === 'cash' ? 'Efectivo' : o.paymentMethod === 'card' ? 'Tarjeta' : o.paymentMethod === 'transfer' ? 'Transferencia' : '—'}</td>
              <td>
                ${o.paymentStatus !== 'paid' ? `<button class="btn btn-success btn-sm" onclick="Billing.markPaid('${o.id}')">Marcar Pagado</button>` : '<span style="color:var(--success);font-size:0.8rem">✓ Pagado</span>'}
              </td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>`;

    setTimeout(() => {
      Utils.animateCurrency(document.getElementById('b-income'), totalIncome);
      Utils.animateCurrency(document.getElementById('b-pending'), totalPending);
      Utils.animateCounter(document.getElementById('b-count'), paidOrders.length);
      Utils.animateCounter(document.getElementById('b-adv'), advanceOrders.length);
    }, 100);
  },

  markPaid(id) {
    const html = `
    <div class="modal-overlay active" id="pay-modal" onclick="if(event.target===this)this.remove()">
      <div class="modal" style="max-width:400px">
        <div class="modal-header"><h3>Registrar Pago</h3><button class="modal-close" onclick="document.getElementById('pay-modal').remove()">${Icons.x}</button></div>
        <div class="modal-body">
          <div class="form-group"><label>Método de Pago</label>
            <select id="pay-method">
              <option value="cash">Efectivo</option>
              <option value="card">Tarjeta</option>
              <option value="transfer">Transferencia</option>
            </select>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="document.getElementById('pay-modal').remove()">Cancelar</button>
          <button class="btn btn-primary" onclick="Billing.confirmPay('${id}')">Confirmar Pago</button>
        </div>
      </div>
    </div>`;
    document.body.insertAdjacentHTML('beforeend', html);
  },

  confirmPay(id) {
    const method = document.getElementById('pay-method').value;
    DB.updateOrder(id, { paymentStatus: 'paid', paymentMethod: method });
    Toast.show('Pago registrado correctamente', 'success');
    document.getElementById('pay-modal')?.remove();
    this.render();
  }
};

/* ===== REPORTS MODULE ===== */
const Reports = {
  render() {
    const orders = DB.getOrders();
    const clients = DB.getClients();
    const inventory = DB.getInventory();

    // Calcs
    const paidOrders = orders.filter(o => o.paymentStatus === 'paid');
    const totalIncome = paidOrders.reduce((s, o) => s + (o.finalCost || o.estimatedCost || 0), 0);
    const now = new Date();
    const thisMonth = orders.filter(o => new Date(o.createdAt).getMonth() === now.getMonth() && new Date(o.createdAt).getFullYear() === now.getFullYear());
    const monthIncome = thisMonth.filter(o => o.paymentStatus === 'paid').reduce((s, o) => s + (o.finalCost || o.estimatedCost || 0), 0);

    // Top devices
    const deviceCount = {};
    orders.forEach(o => { const k = o.brand; deviceCount[k] = (deviceCount[k] || 0) + 1; });
    const topDevices = Object.entries(deviceCount).sort((a, b) => b[1] - a[1]).slice(0, 5);

    // Tech productivity
    const techCount = {};
    orders.forEach(o => { if (o.technician) techCount[o.technician] = (techCount[o.technician] || 0) + 1; });

    // Repair types
    const repairTypes = {};
    orders.forEach(o => { const k = o.deviceType; repairTypes[k] = (repairTypes[k] || 0) + 1; });

    document.getElementById('main-content').innerHTML = `
      <div class="stats-grid">
        <div class="stat-card"><div class="stat-icon green">${Icons.billing}</div><div class="stat-info"><h3>${Utils.formatCurrency(totalIncome)}</h3><p>Ingresos Totales</p></div></div>
        <div class="stat-card"><div class="stat-icon blue">${Icons.billing}</div><div class="stat-info"><h3>${Utils.formatCurrency(monthIncome)}</h3><p>Ingresos del Mes</p></div></div>
        <div class="stat-card"><div class="stat-icon purple">${Icons.orders}</div><div class="stat-info"><h3>${orders.length}</h3><p>Total Órdenes</p></div></div>
        <div class="stat-card"><div class="stat-icon orange">${Icons.clients}</div><div class="stat-info"><h3>${clients.length}</h3><p>Total Clientes</p></div></div>
      </div>

      <div class="charts-grid">
        <div class="chart-card glass-card">
          <h3>Ingresos Mensuales</h3>
          <canvas id="rpt-monthly" height="220"></canvas>
        </div>
        <div class="chart-card glass-card">
          <h3>Marcas Más Atendidas</h3>
          <canvas id="rpt-brands" height="220"></canvas>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;">
        <div class="glass-card" style="animation:fadeInUp 0.5s ease 0.3s backwards">
          <h3 style="font-size:0.95rem;margin-bottom:1rem">Productividad por Técnico</h3>
          ${Object.entries(techCount).map(([t, c]) => `
            <div style="display:flex;align-items:center;justify-content:space-between;padding:0.5rem 0;border-bottom:1px solid var(--border-color)">
              <span style="font-size:0.85rem">${Utils.escapeHtml(t)}</span>
              <span class="badge badge-received">${c} órdenes</span>
            </div>`).join('') || '<p style="color:var(--text-muted);font-size:0.85rem">Sin datos</p>'}
        </div>
        <div class="glass-card" style="animation:fadeInUp 0.5s ease 0.4s backwards">
          <h3 style="font-size:0.95rem;margin-bottom:1rem">Tipos de Dispositivo</h3>
          ${Object.entries(repairTypes).map(([t, c]) => `
            <div style="display:flex;align-items:center;justify-content:space-between;padding:0.5rem 0;border-bottom:1px solid var(--border-color)">
              <span style="font-size:0.85rem">${t}</span>
              <span class="badge badge-diagnosis">${c}</span>
            </div>`).join('') || '<p style="color:var(--text-muted);font-size:0.85rem">Sin datos</p>'}
        </div>
      </div>`;

    // Monthly chart
    if (typeof Chart !== 'undefined') {
      const months = [];
      const mIncomes = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        months.push(d.toLocaleDateString('es-MX', { month: 'short' }));
        const mi = paidOrders.filter(o => { const od = new Date(o.createdAt); return od.getMonth() === d.getMonth() && od.getFullYear() === d.getFullYear(); })
          .reduce((s, o) => s + (o.finalCost || o.estimatedCost || 0), 0);
        mIncomes.push(mi);
      }
      new Chart(document.getElementById('rpt-monthly'), {
        type: 'bar',
        data: { labels: months, datasets: [{ label: 'Ingresos', data: mIncomes, backgroundColor: 'rgba(0,212,255,0.3)', borderColor: '#00D4FF', borderWidth: 1, borderRadius: 6 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#8892A4' } }, y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#8892A4' } } } }
      });
      // Brands chart
      new Chart(document.getElementById('rpt-brands'), {
        type: 'doughnut',
        data: { labels: topDevices.map(d => d[0]), datasets: [{ data: topDevices.map(d => d[1]), backgroundColor: ['#00D4FF','#7B2FFF','#00E676','#FFB300','#FF5252'], borderWidth: 0 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: '#8892A4', padding: 10, font: { size: 11 } } } } }
      });
    }
  }
};

/* ===== WARRANTY MODULE ===== */
const Warranty = {
  render() {
    const orders = DB.getOrders().filter(o => o.status === 'delivered');
    const now = new Date();

    document.getElementById('main-content').innerHTML = `
      <div class="table-container" style="animation:fadeInUp 0.4s ease">
        <div class="table-header"><h3>Garantías Activas</h3></div>
        <table class="data-table">
          <thead><tr><th>Orden</th><th>Cliente</th><th>Dispositivo</th><th>Reparación</th><th>Entrega</th><th>Garantía Hasta</th><th>Estado</th></tr></thead>
          <tbody>
            ${orders.map(o => {
              const deliveredH = o.history?.find(h => h.status === 'delivered');
              const delivDate = deliveredH ? new Date(deliveredH.date) : new Date(o.createdAt);
              const warrantyEnd = new Date(delivDate.getTime() + (o.warranty || 30) * 86400000);
              const isActive = warrantyEnd > now;
              const daysLeft = Math.ceil((warrantyEnd - now) / 86400000);
              return `<tr>
                <td style="color:var(--primary);font-weight:600">${o.id}</td>
                <td>${Utils.escapeHtml(o.clientName)}</td>
                <td>${o.brand} ${o.model}</td>
                <td style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${Utils.escapeHtml(o.problem)}</td>
                <td>${Utils.formatDate(deliveredH?.date)}</td>
                <td>${Utils.formatDate(warrantyEnd.toISOString())}</td>
                <td>${isActive ? `<span class="badge badge-ready">Activa (${daysLeft}d)</span>` : '<span class="badge badge-cancelled">Expirada</span>'}</td>
              </tr>`;
            }).join('') || '<tr><td colspan="7" style="text-align:center;padding:2rem;color:var(--text-muted)">No hay garantías registradas</td></tr>'}
          </tbody>
        </table>
      </div>`;
  }
};

/* ===== SETTINGS MODULE ===== */
const Settings = {
  render() {
    const s = DB.getSettings();
    const users = DB.getUsers();

    document.getElementById('main-content').innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.5rem;">
        <!-- Business Settings -->
        <div class="glass-card" style="animation:fadeInUp 0.4s ease">
          <h3 style="font-size:1rem;margin-bottom:1.25rem;color:var(--primary)">Datos del Negocio</h3>
          <form onsubmit="Settings.saveGeneral(event)">
            <div class="form-group"><label>Nombre del Negocio</label><input id="sf-name" value="${Utils.escapeHtml(s.businessName)}"></div>
            <div class="form-group"><label>Slogan</label><input id="sf-slogan" value="${Utils.escapeHtml(s.slogan)}"></div>
            <div class="form-row">
              <div class="form-group"><label>Impuesto (%)</label><input type="number" id="sf-tax" value="${s.taxRate}" step="0.01"></div>
              <div class="form-group"><label>Días de Garantía</label><input type="number" id="sf-warranty" value="${s.warrantyDays}"></div>
            </div>
            <div class="form-group"><label>Moneda</label><input id="sf-currency" value="${Utils.escapeHtml(s.currency)}"></div>
            <div class="form-group"><label>Términos y Condiciones</label><textarea id="sf-terms" rows="4">${Utils.escapeHtml(s.terms)}</textarea></div>
            <button type="submit" class="btn btn-primary">Guardar Cambios</button>
          </form>
        </div>

        <!-- Users -->
        <div class="glass-card" style="animation:fadeInUp 0.4s ease 0.1s backwards">
          <h3 style="font-size:1rem;margin-bottom:1.25rem;color:var(--primary)">Usuarios del Sistema</h3>
          ${users.map(u => `
            <div style="display:flex;align-items:center;justify-content:space-between;padding:0.75rem;background:rgba(255,255,255,0.02);border-radius:var(--radius-sm);margin-bottom:0.5rem;">
              <div style="display:flex;align-items:center;gap:0.75rem;">
                <div class="user-avatar" style="width:36px;height:36px;font-size:0.75rem">${u.avatar}</div>
                <div>
                  <p style="font-size:0.85rem;font-weight:500">${Utils.escapeHtml(u.name)}</p>
                  <p style="font-size:0.75rem;color:var(--text-muted)">@${u.username} · ${u.role === 'admin' ? 'Administrador' : u.role === 'technician' ? 'Técnico' : 'Recepcionista'}</p>
                </div>
              </div>
            </div>`).join('')}

          <div style="margin-top:1.5rem;padding-top:1rem;border-top:1px solid var(--border-color)">
            <h4 style="font-size:0.9rem;color:var(--warning);margin-bottom:0.75rem">⚠️ Zona de Datos</h4>
            <button class="btn btn-danger btn-sm" onclick="Settings.resetData()">Reiniciar Datos Demo</button>
          </div>
        </div>
      </div>`;
  },

  saveGeneral(e) {
    e.preventDefault();
    DB.saveSettings({
      businessName: document.getElementById('sf-name').value,
      slogan: document.getElementById('sf-slogan').value,
      taxRate: parseFloat(document.getElementById('sf-tax').value) || 0,
      warrantyDays: parseInt(document.getElementById('sf-warranty').value) || 30,
      currency: document.getElementById('sf-currency').value,
      terms: document.getElementById('sf-terms').value
    });
    Toast.show('Configuración guardada', 'success');
  },

  resetData() {
    if (confirm('¿Estás seguro? Se borrarán TODOS los datos y se cargarán los datos demo.')) {
      Object.keys(localStorage).forEach(k => { if (k.startsWith('tfp_')) localStorage.removeItem(k); });
      DB.seedData();
      Toast.show('Datos reiniciados', 'info');
      App.renderApp();
    }
  }
};
