/* ===== BILLING MODULE ===== */
const Billing = {
  render() {
    const orders = DB.getOrders();
    const paidOrders = orders.filter(o => o.paymentStatus === 'paid');
    const pendingOrders = orders.filter(o => o.paymentStatus === 'pending' && !['cancelled'].includes(o.status));
    const advanceOrders = orders.filter(o => o.paymentStatus === 'advance');
    const totalIncome = paidOrders.reduce((s, o) => s + (o.finalCost || o.estimatedCost || 0), 0);
    const totalPending = pendingOrders.reduce((s, o) => s + (o.estimatedCost || 0), 0);

    document.getElementById('main-content').innerHTML = `
      <div class="stats-grid">
        <div class="stat-card"><div class="stat-icon green">${Icons.dollar}</div><div class="stat-info"><h3 id="b-income">$0</h3><p>Ingresos Cobrados</p></div></div>
        <div class="stat-card"><div class="stat-icon orange">${Icons.clock}</div><div class="stat-info"><h3 id="b-pending">$0</h3><p>Por Cobrar</p></div></div>
        <div class="stat-card"><div class="stat-icon purple">${Icons.orders}</div><div class="stat-info"><h3 id="b-count">0</h3><p>Órdenes Pagadas</p></div></div>
        <div class="stat-card"><div class="stat-icon cyan">${Icons.billing}</div><div class="stat-info"><h3 id="b-adv">0</h3><p>Con Anticipo</p></div></div>
      </div>

      <div class="table-container" style="animation:fadeInUp 0.4s ease 0.2s backwards">
        <div class="table-header">
          <h3>Registro de Cobros</h3>
          <button class="btn btn-secondary btn-sm" onclick="Billing.exportPayments()">${Icons.excel} Exportar</button>
        </div>
        <div style="overflow-x:auto">
        <table class="data-table">
          <thead><tr><th>Orden</th><th>Cliente</th><th>Dispositivo</th><th>Monto</th><th>Estado</th><th>Método</th><th>Acción</th></tr></thead>
          <tbody>
            ${orders.filter(o => o.status !== 'cancelled').reverse().map(o => `<tr>
              <td style="color:var(--primary);font-weight:600">${o.id}</td>
              <td>${Utils.escapeHtml(o.clientName)}</td>
              <td>${o.brand} ${o.model}</td>
              <td style="font-weight:700">${Utils.formatCurrency(o.finalCost || o.estimatedCost)}</td>
              <td>${Utils.paymentBadge(o.paymentStatus)}</td>
              <td style="color:var(--text-secondary)">${Utils.methodLabel(o.paymentMethod)}</td>
              <td>
                ${o.paymentStatus !== 'paid' ?
                  `<button class="btn btn-success btn-sm" onclick="Billing.markPaid('${o.id}')">${Icons.check} Cobrar</button>` :
                  `<button class="btn btn-secondary btn-sm" onclick="PDFGen.generateInvoice('${o.id}')">${Icons.pdf} Recibo</button>`}
              </td>
            </tr>`).join('')}
          </tbody>
        </table>
        </div>
      </div>`;

    setTimeout(() => {
      Utils.animateCurrency(document.getElementById('b-income'), totalIncome);
      Utils.animateCurrency(document.getElementById('b-pending'), totalPending);
      Utils.animateCounter(document.getElementById('b-count'), paidOrders.length);
      Utils.animateCounter(document.getElementById('b-adv'), advanceOrders.length);
    }, 100);
  },

  markPaid(id) {
    document.body.insertAdjacentHTML('beforeend', `
    <div class="modal-overlay active" id="pay-modal" onclick="if(event.target===this)this.remove()">
      <div class="modal" style="max-width:420px">
        <div class="modal-header"><h3>💰 Registrar Pago</h3><button class="modal-close" onclick="document.getElementById('pay-modal').remove()">${Icons.x}</button></div>
        <div class="modal-body">
          <div class="form-group"><label>Método de Pago</label>
            <select id="pay-method">
              <option value="cash">Efectivo</option>
              <option value="card">Tarjeta</option>
              <option value="transfer">Transferencia</option>
            </select>
          </div>
          <div class="form-group"><label>Nota</label><input id="pay-note" placeholder="Detalles del pago..."></div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="document.getElementById('pay-modal').remove()">Cancelar</button>
          <button class="btn btn-primary" onclick="Billing.confirmPay('${id}')">${Icons.check} Confirmar</button>
        </div>
      </div>
    </div>`);
  },

  confirmPay(id) {
    const method = document.getElementById('pay-method').value;
    const note = document.getElementById('pay-note').value;
    const order = DB.getOrderById(id);
    
    // Update order status
    DB.updateOrder(id, { paymentStatus: 'paid', paymentMethod: method, _user: App?.currentUser?.name });
    
    // Register payment
    DB.addPayment({ orderId: id, amount: order.finalCost || order.estimatedCost, method, note: note || 'Pago completo' });
    
    // AUTOMATIC INVENTORY REDUCTION
    if (order.partsUsed && order.partsUsed.length > 0) {
      order.partsUsed.forEach(pId => {
        const item = DB.getInventory().find(i => i.id === pId);
        if (item) {
          DB.addInventoryMovement(pId, 'salida', 1, `Venta en Orden ${order.id}`);
        }
      });
      Toast.show('Inventario actualizado automáticamente', 'info');
    }

    DB.addNotification({ message: `Pago recibido: ${Utils.formatCurrency(order.finalCost || order.estimatedCost)} — ${order.clientName}`, type: 'payment' });
    Toast.show('Pago registrado correctamente', 'success');
    document.getElementById('pay-modal')?.remove();
    this.render();
  },

  exportPayments() {
    if (typeof XLSX === 'undefined') { Toast.show('Librería de Excel no disponible', 'error'); return; }
    const orders = DB.getOrders().filter(o => o.paymentStatus === 'paid');
    const data = orders.map(o => ({
      'Orden': o.id, 'Cliente': o.clientName, 'Dispositivo': `${o.brand} ${o.model}`,
      'Monto': o.finalCost || o.estimatedCost, 'Método': Utils.methodLabel(o.paymentMethod), 'Fecha': Utils.formatDate(o.createdAt)
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Pagos');
    XLSX.writeFile(wb, `RonalTech_Pagos_${new Date().toISOString().slice(0,10)}.xlsx`);
    Toast.show('Archivo Excel exportado', 'success');
  }
};
