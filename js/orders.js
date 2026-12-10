/* ===== ORDERS MODULE ===== */
const Orders = {
  searchTerm: '',
  filterStatus: '',
  currentPage: 1,
  perPage: 10,
  _shellReady: false,

  // Catálogo completo de marcas y modelos por tipo de dispositivo
  catalog: {
    'Celular': {
      'Apple': ['iPhone 15 Pro Max', 'iPhone 15 Pro', 'iPhone 15', 'iPhone 15 Plus', 'iPhone 14 Pro Max', 'iPhone 14 Pro', 'iPhone 14', 'iPhone 13 Pro Max', 'iPhone 13', 'iPhone 12', 'iPhone 11', 'iPhone XR', 'iPhone X', 'iPhone 8'],
      'Samsung': ['Galaxy S24 Ultra', 'Galaxy S24+', 'Galaxy S24', 'Galaxy S23 Ultra', 'Galaxy S23', 'Galaxy S22', 'Galaxy A54 5G', 'Galaxy A53', 'Galaxy A34', 'Galaxy A14', 'Galaxy A04s', 'Galaxy Z Flip5', 'Galaxy Z Fold5'],
      'Xiaomi': ['Redmi Note 13 Pro', 'Redmi Note 13', 'Redmi Note 12 Pro', 'Redmi Note 12', 'Redmi Note 11', 'Redmi 12C', 'Poco X5 Pro', 'Poco F5', 'Xiaomi 13 Pro'],
      'Motorola': ['Moto G84 5G', 'Moto G54 5G', 'Moto G32', 'Moto Edge 40', 'Moto Edge 30', 'Moto G60', 'Moto E13', 'Moto G20'],
      'Huawei': ['P60 Pro', 'P50 Pro', 'P40 Lite', 'P30 Lite', 'P30 Pro', 'Y9 Prime', 'Nova 9', 'Nova 10'],
      'OPPO': ['Reno10 Pro', 'Reno8 T', 'A78 5G', 'A58', 'A38', 'A17'],
      'ZTE': ['Blade V40 Vita', 'Blade V40 Smart', 'Blade A52', 'Axon 40 Ultra'],
      'Honor': ['Honor 90', 'Honor Magic5 Lite', 'Honor X8a', 'Honor X7a']
    },
    'Tableta': {
      'Apple': ['iPad Pro 12.9"', 'iPad Pro 11"', 'iPad Air 5', 'iPad Air 4', 'iPad 10a Gen', 'iPad 9a Gen', 'iPad Mini 6'],
      'Samsung': ['Galaxy Tab S9 Ultra', 'Galaxy Tab S9', 'Galaxy Tab S8', 'Galaxy Tab A9+', 'Galaxy Tab A8 10.5'],
      'Lenovo': ['Tab M10 Plus', 'Tab P11 Pro', 'Tab M8'],
      'Huawei': ['MatePad 11', 'MatePad SE', 'MatePad Pro'],
      'Xiaomi': ['Pad 6', 'Redmi Pad SE']
    },
    'Laptop': {
      'HP': ['Pavilion 15', 'HP 240 G8', 'Victus 16', 'Omen 16', 'Envy 13', 'ProBook 450', 'EliteBook 840'],
      'Dell': ['Inspiron 15', 'Vostro 3510', 'Latitude 5420', 'XPS 13', 'G15 Gaming'],
      'Lenovo': ['IdeaPad 3', 'ThinkPad E14', 'Legion 5', 'Yoga Slim 7', 'V15 G2'],
      'Asus': ['VivoBook 15', 'TUF Gaming F15', 'ROG Strix G15', 'ZenBook 14'],
      'Acer': ['Aspire 5', 'Nitro 5', 'Swift 3', 'Predator Helios 300'],
      'Apple': ['MacBook Air M2', 'MacBook Air M1', 'MacBook Pro 16"', 'MacBook Pro 14"', 'MacBook Pro 13"']
    },
    'Consola': {
      'Nintendo': ['Switch OLED', 'Switch Standard', 'Switch Lite', '3DS XL'],
      'Sony': ['PlayStation 5', 'PlayStation 4 Pro', 'PlayStation 4 Slim', 'PlayStation 4'],
      'Microsoft': ['Xbox Series X', 'Xbox Series S', 'Xbox One X', 'Xbox One S', 'Xbox One']
    },
    'Otro': {
      'Generico': ['Equipo General']
    }
  },

  render() {
    this._shellReady = false;
    this._renderShell();
    this._renderRows();
  },

  _renderShell() {
    if (this._shellReady) return;
    this._shellReady = true;

    document.getElementById('main-content').innerHTML = `
      <div class="table-container" style="animation:fadeInUp 0.4s ease">
        <div class="table-header">
          <h3 id="orders-title">Órdenes de Reparación</h3>
          <div class="table-actions">
            <div class="search-input">
              ${Icons.search}
              <input type="text" id="orders-search" placeholder="Buscar orden, cliente..."
                value="${Utils.escapeHtml(this.searchTerm)}"
                oninput="Orders._onSearch(this.value)">
            </div>
            <select id="orders-filter-status" class="filter-select" onchange="Orders._onFilter(this.value)">
              <option value="">Todos</option>
              <option value="received" ${this.filterStatus === 'received' ? 'selected' : ''}>Recibido</option>
              <option value="diagnosis" ${this.filterStatus === 'diagnosis' ? 'selected' : ''}>Diagnóstico</option>
              <option value="repairing" ${this.filterStatus === 'repairing' ? 'selected' : ''}>Reparación</option>
              <option value="ready" ${this.filterStatus === 'ready' ? 'selected' : ''}>Listo</option>
              <option value="delivered" ${this.filterStatus === 'delivered' ? 'selected' : ''}>Entregado</option>
              <option value="cancelled" ${this.filterStatus === 'cancelled' ? 'selected' : ''}>Cancelado</option>
            </select>
            <button class="btn btn-primary btn-sm" onclick="Orders.showCreateModal()">
              ${Icons.plus} Nueva Orden
            </button>
          </div>
        </div>
        <div style="overflow-x:auto">
          <table class="data-table">
            <thead><tr>
              <th>Orden</th><th>Cliente</th><th>Dispositivo</th><th>Problema</th><th>Técnico</th><th>Estado</th><th>Pago</th><th>Acciones</th>
            </tr></thead>
            <tbody id="orders-tbody"></tbody>
          </table>
        </div>
        <div id="orders-pagination"></div>
      </div>`;
  },

  _onSearch(value) {
    this.searchTerm = value;
    this.currentPage = 1;
    this._renderRows();
  },

  _onFilter(value) {
    this.filterStatus = value;
    this.currentPage = 1;
    this._renderRows();
  },

  _renderRows() {
    let orders = DB.getOrders();
    if (this.searchTerm) {
      const q = this.searchTerm.toLowerCase();
      orders = orders.filter(o =>
        (o.id || '').toLowerCase().includes(q) ||
        (o.clientName || '').toLowerCase().includes(q) ||
        (o.clientPhone || '').includes(q) ||
        (o.brand || '').toLowerCase().includes(q) ||
        (o.model || '').toLowerCase().includes(q)
      );
    }
    if (this.filterStatus) orders = orders.filter(o => o.status === this.filterStatus);
    orders = orders.slice().reverse();
    const { data, page, totalPages, total } = Utils.paginate(orders, this.currentPage, this.perPage);
    this.currentPage = page;

    // Actualizar solo el título
    const titleEl = document.getElementById('orders-title');
    if (titleEl) titleEl.textContent = `Órdenes de Reparación (${total})`;

    // Actualizar solo el tbody
    const tbody = document.getElementById('orders-tbody');
    if (tbody) {
      tbody.innerHTML = data.length === 0
        ? '<tr><td colspan="8" class="empty-state"><p>No se encontraron órdenes</p></td></tr>'
        : data.map(o => `<tr>
            <td style="color:var(--primary);font-weight:700;cursor:pointer" onclick="Orders.viewOrder('${o.id}')">${o.id}</td>
            <td>${Utils.escapeHtml(o.clientName)}<br><span style="font-size:0.72rem;color:var(--text-muted)">${o.clientPhone}</span></td>
            <td>${Utils.escapeHtml(o.brand)} ${Utils.escapeHtml(o.model)}<br><span style="font-size:0.72rem;color:var(--text-muted)">${o.deviceType}</span></td>
            <td style="max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${Utils.escapeHtml(o.problem)}">${Utils.escapeHtml(o.problem)}</td>
            <td>${Utils.escapeHtml(o.technician) || '<span style="color:var(--text-muted)">—</span>'}</td>
            <td>${Utils.statusBadge(o.status)}</td>
            <td>${Utils.paymentBadge(o.paymentStatus)}</td>
            <td>
              <div class="btn-group">
                <button class="btn btn-secondary btn-icon btn-sm" onclick="Orders.viewOrder('${o.id}')" title="Ver">${Icons.eye}</button>
                <button class="btn btn-secondary btn-icon btn-sm" onclick="Orders.showEditModal('${o.id}')" title="Editar">${Icons.edit}</button>
                <button class="btn btn-secondary btn-icon btn-sm" onclick="PDFGen.generateTicket('${o.id}')" title="PDF">${Icons.pdf}</button>
                <button class="btn btn-danger btn-icon btn-sm" onclick="Orders.confirmDelete('${o.id}')" title="Eliminar">${Icons.trash}</button>
              </div>
            </td>
          </tr>`).join('');
    }

    // Actualizar solo la paginación
    const paginationEl = document.getElementById('orders-pagination');
    if (paginationEl) {
      paginationEl.innerHTML = totalPages > 1 ? `
        <div class="pagination">
          <span class="pagination-info">Mostrando ${(page-1)*this.perPage+1}-${Math.min(page*this.perPage, total)} de ${total}</span>
          <div class="pagination-btns">${Utils.renderPagination(page, totalPages, 'Orders.goToPage')}</div>
        </div>` : '';
    }
  },

  goToPage(p) { this.currentPage = p; this._renderRows(); },

  showCreateModal() {
    const clients = DB.getClients();
    const users = DB.getUsers().filter(u => u.role === 'technician' && u.active);
    this._showModal('Nueva Orden de Reparación', null, clients, users);
  },

  showEditModal(id) {
    const order = DB.getOrderById(id);
    if (!order) return;
    this._showModal('Editar Orden', order, DB.getClients(), DB.getUsers().filter(u => u.role === 'technician' && u.active));
  },

  _showModal(title, order, clients, techs) {
    const o = order || {};
    const accessories = ['Cargador', 'Funda', 'SIM', 'Tarjeta SD', 'Audifonos', 'Cable USB', 'Stylus'];
    const selAcc = o.accessories || [];

    document.body.insertAdjacentHTML('beforeend', `
    <div class="modal-overlay active" id="order-modal" onclick="if(event.target===this)this.remove()">
      <div class="modal" style="max-width:760px">
        <div class="modal-header">
          <h3>${title}</h3>
          <button class="modal-close" onclick="document.getElementById('order-modal').remove()">${Icons.x}</button>
        </div>
        <div class="modal-body">
          <form id="order-form" onsubmit="Orders.saveOrder(event,'${o.id || ''}')">
            <div class="form-row">
              <div class="form-group"><label>Cliente *</label>
                <div style="display:flex;gap:0.5rem">
                  <select id="of-client" required style="flex:1">
                    <option value="">Seleccionar cliente</option>
                    ${clients.map(c => `<option value="${c.id}" ${o.clientId === c.id ? 'selected' : ''}>${Utils.escapeHtml(c.name)} — ${c.phone}</option>`).join('')}
                  </select>
                  <button type="button" class="btn btn-secondary btn-icon" onclick="Orders.quickAddClient()" title="Nuevo Cliente">${Icons.plus}</button>
                </div>
              </div>
              <div class="form-group"><label>Tipo Dispositivo *</label>
                <select id="of-deviceType" required onchange="Orders.onDeviceTypeChange()">
                  ${['Celular','Tableta','Laptop','Consola','Otro'].map(t => `<option ${o.deviceType === t ? 'selected' : ''}>${t}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Marca *</label>
                <select id="of-brand" required onchange="Orders.onBrandChange()"></select>
                <input id="of-brand-custom" placeholder="Escribe la marca..." style="display:none;margin-top:0.35rem">
              </div>
              <div class="form-group"><label>Modelo *</label>
                <select id="of-model" required onchange="Orders.onModelChange()"></select>
                <input id="of-model-custom" placeholder="Escribe el modelo..." style="display:none;margin-top:0.35rem">
              </div>
            </div>
            <div class="form-group"><label>Problema Reportado *</label><textarea id="of-problem" required placeholder="Descripción del problema...">${Utils.escapeHtml(o.problem || '')}</textarea></div>
            <div class="form-group"><label>Diagnóstico del Técnico</label><textarea id="of-diagnosis" placeholder="Resultado del diagnóstico...">${Utils.escapeHtml(o.diagnosis || '')}</textarea></div>
            <div class="form-group"><label>Accesorios Entregados</label>
              <div class="checkbox-group" id="acc-group">
                ${accessories.map(a => `<label class="checkbox-item ${selAcc.includes(a) ? 'checked' : ''}" onclick="this.classList.toggle('checked')"><input type="checkbox" value="${a}" ${selAcc.includes(a) ? 'checked' : ''} style="display:none">${a}</label>`).join('')}
              </div>
            </div>
            <div class="form-group"><label>Condición del Equipo</label><input id="of-condition" value="${Utils.escapeHtml(o.condition || '')}" placeholder="Rayones, golpes, etc."></div>
            <div class="form-row">
              <div class="form-group"><label>Costo Estimado</label><input type="number" id="of-estimatedCost" value="${o.estimatedCost || ''}" step="0.01" placeholder="0.00"></div>
              <div class="form-group"><label>Costo Final</label><input type="number" id="of-finalCost" value="${o.finalCost || ''}" step="0.01" placeholder="0.00"></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Técnico Asignado</label>
                <select id="of-technician"><option value="">Sin asignar</option>
                  ${techs.map(t => `<option value="${Utils.escapeHtml(t.name)}" ${o.technician === t.name ? 'selected' : ''}>${Utils.escapeHtml(t.name)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group"><label>Estado</label>
                <select id="of-status">
                  ${['received','diagnosis','repairing','ready','delivered','cancelled'].map(s => `<option value="${s}" ${(o.status || 'received') === s ? 'selected' : ''}>${Utils.statusLabel(s)}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Fecha Entrega Estimada</label><input type="date" id="of-delivery" value="${o.estimatedDelivery ? o.estimatedDelivery.slice(0,10) : ''}"></div>
              <div class="form-group"><label>Estado de Pago</label>
                <select id="of-paymentStatus">
                  <option value="pending" ${o.paymentStatus === 'pending' ? 'selected' : ''}>Pendiente</option>
                  <option value="advance" ${o.paymentStatus === 'advance' ? 'selected' : ''}>Anticipo</option>
                  <option value="paid" ${o.paymentStatus === 'paid' ? 'selected' : ''}>Pagado</option>
                </select>
              </div>
            </div>
            <div class="form-group"><label>Refacciones Usadas</label>
              <div id="of-parts-container" style="display:flex;flex-wrap:wrap;gap:0.5rem;margin-bottom:0.5rem">
                ${(o.partsUsed || []).map(pId => {
                  const item = DB.getInventory().find(i => i.id === pId);
                  return item ? `<span class="badge badge-diagnosis" data-id="${item.id}" title="${Utils.escapeHtml(item.name)} — ${Utils.formatCurrency(item.price)}">${Utils.escapeHtml(item.name)} <span style="font-size:0.7rem;opacity:0.75;margin-left:2px">${Utils.formatCurrency(item.price)}</span> <span style="cursor:pointer;margin-left:4px;font-size:0.9rem" onclick="Orders._removePart(this.parentElement)">×</span></span>` : '';
                }).join('')}
              </div>
              <div style="display:flex;gap:0.5rem">
                <select id="of-add-part" style="flex:1">
                  <option value="">Seleccionar refacción...</option>
                  ${DB.getInventory().filter(i => i.quantity > 0 && !(o.partsUsed||[]).includes(i.id)).map(i => `<option value="${i.id}">${Utils.escapeHtml(i.name)} (${i.quantity} disp.) — ${Utils.formatCurrency(i.price)}</option>`).join('')}
                </select>
                <button type="button" class="btn btn-secondary btn-sm" onclick="Orders.addPartToOrder()">Agregar</button>
              </div>
              <p id="of-parts-warning" style="display:none;font-size:0.75rem;color:var(--danger);margin-top:0.35rem"></p>
            </div>
            <div class="form-group"><label>Notas</label><textarea id="of-notes" placeholder="Observaciones...">${Utils.escapeHtml(o.notes || '')}</textarea></div>
            <div class="modal-footer" style="padding:1rem 0 0;border-top:1px solid var(--border-color);margin-top:0.5rem">
              <button type="button" class="btn btn-secondary" onclick="document.getElementById('order-modal').remove()">Cancelar</button>
              <button type="submit" class="btn btn-primary">${Icons.check} Guardar Orden</button>
            </div>
          </form>
        </div>
      </div>
    </div>`);

    // Inicializar cascada de desplegables para Marca y Modelo
    this.onDeviceTypeChange(o.brand || '', o.model || '');
  },

  onDeviceTypeChange(preselectBrand, preselectModel) {
    const type = document.getElementById('of-deviceType')?.value || 'Celular';
    const brandSelect = document.getElementById('of-brand');
    if (!brandSelect) return;

    const currentBrand = preselectBrand !== undefined ? preselectBrand : this.getBrandValue();
    const currentModel = preselectModel !== undefined ? preselectModel : this.getModelValue();

    const brandMap = this.catalog[type] || {};
    const brands = Object.keys(brandMap);

    let html = '<option value="">Seleccionar marca...</option>';
    brands.forEach(b => {
      html += `<option value="${Utils.escapeHtml(b)}">${Utils.escapeHtml(b)}</option>`;
    });
    html += '<option value="__custom__">➕ Otra marca (Escribir)...</option>';

    brandSelect.innerHTML = html;

    if (currentBrand) {
      if (brands.includes(currentBrand)) {
        brandSelect.value = currentBrand;
      } else {
        brandSelect.value = '__custom__';
        const customInp = document.getElementById('of-brand-custom');
        if (customInp) customInp.value = currentBrand;
      }
    }

    this.onBrandChange(currentModel);
  },

  onBrandChange(preselectModel) {
    const type = document.getElementById('of-deviceType')?.value || 'Celular';
    const brandSelect = document.getElementById('of-brand');
    const brandCustomInput = document.getElementById('of-brand-custom');
    const modelSelect = document.getElementById('of-model');
    if (!brandSelect || !modelSelect) return;

    const isCustomBrand = brandSelect.value === '__custom__';
    if (brandCustomInput) {
      brandCustomInput.style.display = isCustomBrand ? 'block' : 'none';
      brandCustomInput.required = isCustomBrand;
    }

    const selectedBrand = isCustomBrand ? (brandCustomInput?.value || '') : brandSelect.value;
    const currentModel = preselectModel !== undefined ? preselectModel : this.getModelValue();

    const models = (this.catalog[type] && this.catalog[type][selectedBrand]) || [];

    let html = '<option value="">Seleccionar modelo...</option>';
    models.forEach(m => {
      html += `<option value="${Utils.escapeHtml(m)}">${Utils.escapeHtml(m)}</option>`;
    });
    html += '<option value="__custom__">➕ Otro modelo (Escribir)...</option>';

    modelSelect.innerHTML = html;

    if (currentModel) {
      if (models.includes(currentModel)) {
        modelSelect.value = currentModel;
      } else {
        modelSelect.value = '__custom__';
        const customInp = document.getElementById('of-model-custom');
        if (customInp) customInp.value = currentModel;
      }
    }

    this.onModelChange();
  },

  onModelChange() {
    const modelSelect = document.getElementById('of-model');
    const modelCustomInput = document.getElementById('of-model-custom');
    if (!modelSelect || !modelCustomInput) return;

    const isCustomModel = modelSelect.value === '__custom__';
    modelCustomInput.style.display = isCustomModel ? 'block' : 'none';
    modelCustomInput.required = isCustomModel;
  },

  getBrandValue() {
    const brandSelect = document.getElementById('of-brand');
    const brandCustomInput = document.getElementById('of-brand-custom');
    if (!brandSelect) return '';
    if (brandSelect.value === '__custom__') {
      return brandCustomInput?.value.trim() || '';
    }
    return brandSelect.value || '';
  },

  getModelValue() {
    const modelSelect = document.getElementById('of-model');
    const modelCustomInput = document.getElementById('of-model-custom');
    if (!modelSelect) return '';
    if (modelSelect.value === '__custom__') {
      return modelCustomInput?.value.trim() || '';
    }
    return modelSelect.value || '';
  },

  saveOrder(e, id) {
    e.preventDefault();
    const client = DB.getClientById(document.getElementById('of-client').value);
    if (!client) { Toast.show('Selecciona un cliente', 'error'); return; }
    const brand = Orders.getBrandValue();
    const model = Orders.getModelValue();
    if (!brand) { Toast.show('Selecciona o ingresa la marca', 'error'); return; }
    if (!model) { Toast.show('Selecciona o ingresa el modelo', 'error'); return; }

    const checkedAcc = [...document.querySelectorAll('#acc-group .checkbox-item.checked')].map(el => el.textContent.trim());
    const partsUsed = [...document.querySelectorAll('#of-parts-container .badge')].map(el => el.dataset.id).filter(Boolean);

    // ── Validar stock suficiente para cada refacción ──
    const inventory = DB.getInventory();
    // Piezas anteriores de la orden (si es edición) — se devolverán, así que el stock neto = actual + devuelto
    const prevParts = id ? (DB.getOrderById(id)?.partsUsed || []) : [];
    const stockErrors = [];
    partsUsed.forEach(pId => {
      const item = inventory.find(i => i.id === pId);
      if (!item) return;
      // Cuántas ya teníamos en la orden anterior (se devolverán al stock virtual)
      const returning = prevParts.filter(p => p === pId).length;
      const available = (Number(item.quantity) || 0) + returning;
      if (available < 1) stockErrors.push(item.name);
    });
    if (stockErrors.length > 0) {
      Toast.show(`Sin stock: ${stockErrors.join(', ')}`, 'error');
      const warn = document.getElementById('of-parts-warning');
      if (warn) { warn.textContent = `⚠ Sin stock suficiente: ${stockErrors.join(', ')}`; warn.style.display = 'block'; }
      return;
    }

    const data = {
      clientId: client.id, clientName: client.name, clientPhone: client.phone,
      deviceType: document.getElementById('of-deviceType').value,
      brand: brand,
      model: model,
      problem: document.getElementById('of-problem').value,
      diagnosis: document.getElementById('of-diagnosis').value,
      accessories: checkedAcc,
      condition: document.getElementById('of-condition').value,
      estimatedCost: parseFloat(document.getElementById('of-estimatedCost').value) || 0,
      finalCost: parseFloat(document.getElementById('of-finalCost').value) || 0,
      technician: document.getElementById('of-technician').value,
      status: document.getElementById('of-status').value,
      paymentStatus: document.getElementById('of-paymentStatus').value,
      estimatedDelivery: document.getElementById('of-delivery').value ? new Date(document.getElementById('of-delivery').value).toISOString() : '',
      notes: document.getElementById('of-notes').value,
      partsUsed,
      warranty: DB.getSettings().warrantyDays || 30,
      _user: App?.currentUser?.name || 'Sistema'
    };

    if (id) {
      // ── Edición: devolver piezas anteriores y descontar las nuevas ──
      const added   = partsUsed.filter(p => !prevParts.includes(p));
      const removed = prevParts.filter(p => !partsUsed.includes(p));
      removed.forEach(pId => DB.addInventoryMovement(pId, 'entrada', 1, `Devuelto por edición de orden ${id}`));
      added.forEach(pId   => DB.addInventoryMovement(pId, 'salida',  1, `Usado en orden ${id}`));
      DB.updateOrder(id, data);
      Toast.show('Orden actualizada correctamente', 'success');
    } else {
      // ── Orden nueva: descontar cada refacción del inventario ──
      const order = DB.addOrder(data);
      partsUsed.forEach(pId => DB.addInventoryMovement(pId, 'salida', 1, `Usado en orden ${order.id}`));
      DB.addNotification({ message: `Nueva orden ${order.id} creada para ${data.clientName}`, type: 'new_order', orderId: order.id });
      Toast.show(`Orden ${order.id} creada exitosamente`, 'success');
    }
    document.getElementById('order-modal')?.remove();
    this.render();
  },

  viewOrder(id) {
    const o = DB.getOrderById(id);
    if (!o) return;
    const statuses = ['received','diagnosis','repairing','ready','delivered'];
    const currentIdx = o.status === 'cancelled' ? -1 : statuses.indexOf(o.status);

    document.body.insertAdjacentHTML('beforeend', `
    <div class="modal-overlay active" id="view-modal" onclick="if(event.target===this)this.remove()">
      <div class="modal" style="max-width:740px">
        <div class="modal-header">
          <h3>📋 Orden ${o.id}</h3>
          <button class="modal-close" onclick="document.getElementById('view-modal').remove()">${Icons.x}</button>
        </div>
        <div class="modal-body">
          <div class="stepper">
            ${statuses.map((s, i) => `
              <div class="step ${i < currentIdx ? 'completed' : i === currentIdx ? 'active' : ''}">
                <div class="step-circle">${i < currentIdx ? '✓' : i + 1}</div>
                <div class="step-label">${Utils.statusLabel(s)}</div>
                ${i < statuses.length - 1 ? '<div class="step-line"></div>' : ''}
              </div>`).join('')}
          </div>

          <div class="detail-grid" style="margin-top:1.5rem">
            <div class="detail-section">
              <h4>Cliente</h4>
              <p style="font-size:0.9rem;font-weight:600">${Utils.escapeHtml(o.clientName)}</p>
              <p style="font-size:0.82rem;color:var(--text-secondary)">📞 ${o.clientPhone}</p>
            </div>
            <div class="detail-section">
              <h4>Dispositivo</h4>
              <p style="font-size:0.9rem">${o.deviceType}: ${Utils.escapeHtml(o.brand)} ${Utils.escapeHtml(o.model)}</p>
              <p style="font-size:0.82rem;color:var(--text-secondary)">Condición: ${Utils.escapeHtml(o.condition) || '—'}</p>
            </div>
          </div>

          <div style="margin-top:1.25rem;padding:1.15rem;background:var(--bg-input);border-radius:var(--radius-md)">
            <h4 style="font-size:0.82rem;color:var(--primary);margin-bottom:0.5rem;font-weight:600">PROBLEMA REPORTADO</h4>
            <p style="font-size:0.85rem">${Utils.escapeHtml(o.problem)}</p>
            ${o.diagnosis ? `<h4 style="font-size:0.82rem;color:var(--primary);margin:0.85rem 0 0.5rem;font-weight:600">DIAGNÓSTICO</h4><p style="font-size:0.85rem">${Utils.escapeHtml(o.diagnosis)}</p>` : ''}
          </div>

          ${o.accessories?.length ? `<div style="margin-top:1rem"><h4 style="font-size:0.82rem;color:var(--primary);margin-bottom:0.5rem;font-weight:600">ACCESORIOS</h4><div style="display:flex;flex-wrap:wrap;gap:0.4rem">${o.accessories.map(a => `<span class="badge badge-diagnosis">${a}</span>`).join('')}</div></div>` : ''}
          
          ${o.partsUsed?.length ? `<div style="margin-top:1rem"><h4 style="font-size:0.82rem;color:var(--primary);margin-bottom:0.5rem;font-weight:600">REFACCIONES USADAS</h4><div style="display:flex;flex-wrap:wrap;gap:0.4rem">${o.partsUsed.map(pId => {
            const item = DB.getInventory().find(i => i.id === pId);
            return item ? `<span class="badge badge-repairing">${Utils.escapeHtml(item.name)}</span>` : '';
          }).join('')}</div></div>` : ''}

          <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:1rem;margin-top:1.25rem">
            <div style="text-align:center;padding:0.85rem;background:var(--bg-input);border-radius:var(--radius-md)">
              <p style="font-size:0.68rem;color:var(--text-muted);font-weight:600;text-transform:uppercase">Costo Estimado</p>
              <p style="font-size:1.15rem;font-weight:700;color:var(--primary)">${Utils.formatCurrency(o.estimatedCost)}</p>
            </div>
            <div style="text-align:center;padding:0.85rem;background:var(--bg-input);border-radius:var(--radius-md)">
              <p style="font-size:0.68rem;color:var(--text-muted);font-weight:600;text-transform:uppercase">Costo Final</p>
              <p style="font-size:1.15rem;font-weight:700;color:var(--success)">${Utils.formatCurrency(o.finalCost)}</p>
            </div>
            <div style="text-align:center;padding:0.85rem;background:var(--bg-input);border-radius:var(--radius-md)">
              <p style="font-size:0.68rem;color:var(--text-muted);font-weight:600;text-transform:uppercase">Pago</p>
              <p style="margin-top:0.25rem">${Utils.paymentBadge(o.paymentStatus)}</p>
            </div>
          </div>

          <h4 style="font-size:0.82rem;color:var(--primary);margin:1.35rem 0 0.6rem;font-weight:600">HISTORIAL DE ESTADOS</h4>
          <div style="font-size:0.82rem">
            ${(o.history || []).map(h => `
              <div style="display:flex;gap:0.85rem;padding:0.4rem 0;border-bottom:1px solid var(--border-color);align-items:center">
                <span style="color:var(--text-muted);min-width:140px;font-size:0.78rem">${Utils.formatDateTime(h.date)}</span>
                ${Utils.statusBadge(h.status)}
                <span style="color:var(--text-muted);font-size:0.78rem">${Utils.escapeHtml(h.user)}</span>
              </div>`).join('')}
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="PDFGen.generateTicket('${o.id}')">${Icons.pdf} Comprobante</button>
          <button class="btn btn-secondary" onclick="Orders.showEditModal('${o.id}');document.getElementById('view-modal').remove();">${Icons.edit} Editar</button>
          <button class="btn btn-primary" onclick="document.getElementById('view-modal').remove()">Cerrar</button>
        </div>
      </div>
    </div>`);
  },

  confirmDelete(id) {
    document.body.insertAdjacentHTML('beforeend', `
    <div class="modal-overlay active" id="del-modal" onclick="if(event.target===this)this.remove()">
      <div class="modal" style="max-width:400px">
        <div class="modal-body">
          <div class="confirm-dialog">
            <div class="confirm-icon">${Icons.trash}</div>
            <h3>¿Eliminar esta orden?</h3>
            <p>Esta acción no se puede deshacer.</p>
            <div style="display:flex;gap:0.75rem;justify-content:center">
              <button class="btn btn-secondary" onclick="document.getElementById('del-modal').remove()">Cancelar</button>
              <button class="btn btn-danger" onclick="Orders.deleteOrder('${id}')">Eliminar</button>
            </div>
          </div>
        </div>
      </div>
    </div>`);
  },

  deleteOrder(id) {
    DB.deleteOrder(id);
    Toast.show('Orden eliminada', 'warning');
    document.getElementById('del-modal')?.remove();
    this.render();
  },

  quickAddClient() {
    Clients.showModal();
    // Overwrite the save callback to refresh this modal
    const originalSave = Clients.save;
    Clients.save = (e, id) => {
      e.preventDefault();
      const name = document.getElementById('cf-name').value;
      const phone = document.getElementById('cf-phone').value;
      const email = document.getElementById('cf-email').value;
      const address = document.getElementById('cf-address').value;
      const notes = document.getElementById('cf-notes').value;
      
      const newClient = DB.addClient({ name, phone, email, address, notes });
      Toast.show('Cliente agregado correctamente', 'success');
      document.getElementById('client-modal')?.remove();
      
      // Restore original save
      Clients.save = originalSave;
      
      // Refresh order modal with the new client selected
      const currentOrderData = {
        id: document.querySelector('[onsubmit^="Orders.saveOrder"]')?.getAttribute('onsubmit').match(/'(.*?)'/)?.[1] || '',
        deviceType: document.getElementById('of-deviceType').value,
        brand: Orders.getBrandValue(),
        model: Orders.getModelValue(),
        problem: document.getElementById('of-problem').value,
        diagnosis: document.getElementById('of-diagnosis').value,
        condition: document.getElementById('of-condition').value,
        estimatedCost: document.getElementById('of-estimatedCost').value,
        finalCost: document.getElementById('of-finalCost').value,
        technician: document.getElementById('of-technician').value,
        status: document.getElementById('of-status').value,
        delivery: document.getElementById('of-delivery').value,
        paymentStatus: document.getElementById('of-paymentStatus').value,
        notes: document.getElementById('of-notes').value,
        accessories: [...document.querySelectorAll('#acc-group .checkbox-item.checked')].map(el => el.textContent.trim())
      };
      
      document.getElementById('order-modal')?.remove();
      this._showModal(currentOrderData.id ? 'Editar Orden' : 'Nueva Orden', { ...currentOrderData, clientId: newClient.id }, DB.getClients(), DB.getUsers().filter(u => u.role === 'technician' && u.active));
    };
  },

  addPartToOrder() {
    const select = document.getElementById('of-add-part');
    const id = select.value;
    if (!id) return;
    const item = DB.getInventory().find(i => i.id === id);
    if (!item) return;

    // Validar stock en tiempo real
    const container = document.getElementById('of-parts-container');
    if (container.querySelector(`[data-id="${id}"]`)) {
      Toast.show('Esta refacción ya fue añadida', 'warning');
      return;
    }
    if ((Number(item.quantity) || 0) <= 0) {
      Toast.show(`Sin stock disponible para: ${item.name}`, 'error');
      return;
    }

    // Agregar badge con nombre, precio y botón quitar
    const badge = document.createElement('span');
    badge.className = 'badge badge-diagnosis';
    badge.dataset.id = id;
    badge.title = `${item.name} — Stock actual: ${item.quantity}`;
    badge.innerHTML = `${Utils.escapeHtml(item.name)} <span style="font-size:0.7rem;opacity:0.75;margin-left:2px">${Utils.formatCurrency(item.price)}</span> <span style="cursor:pointer;margin-left:4px;font-size:0.9rem" onclick="Orders._removePart(this.parentElement)">×</span>`;
    container.appendChild(badge);

    // Ocultar la opción del select para evitar duplicados
    const opt = select.querySelector(`option[value="${id}"]`);
    if (opt) opt.style.display = 'none';
    select.value = '';

    // Ocultar advertencia si estaba visible
    const warn = document.getElementById('of-parts-warning');
    if (warn) warn.style.display = 'none';
  },

  _removePart(badge) {
    const id = badge?.dataset?.id;
    badge?.remove();
    // Restaurar la opción en el select
    if (id) {
      const opt = document.querySelector(`#of-add-part option[value="${id}"]`);
      if (opt) opt.style.display = '';
    }
  }
};
