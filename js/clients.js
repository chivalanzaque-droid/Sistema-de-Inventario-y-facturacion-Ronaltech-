/* ===== CLIENTS MODULE ===== */
const Clients = {
  searchTerm: '',
  currentPage: 1,
  _shellReady: false,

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
          <h3 id="clients-title">Clientes</h3>
          <div class="table-actions">
            <div class="search-input">
              ${Icons.search}
              <input type="text" id="clients-search" placeholder="Buscar cliente..."
                value="${Utils.escapeHtml(this.searchTerm)}"
                oninput="Clients._onSearch(this.value)">
            </div>
            <button class="btn btn-primary btn-sm" onclick="Clients.showModal()">
              ${Icons.plus} Nuevo Cliente
            </button>
          </div>
        </div>
        <table class="data-table">
          <thead><tr><th>Nombre</th><th>Teléfono</th><th>Email</th><th>Visitas</th><th>Total Gastado</th><th>Acciones</th></tr></thead>
          <tbody id="clients-tbody"></tbody>
        </table>
        <div id="clients-pagination"></div>
      </div>`;
  },

  _onSearch(value) {
    this.searchTerm = value;
    this.currentPage = 1;
    this._renderRows();
  },

  _renderRows() {
    let clients = DB.getClients();
    if (this.searchTerm) {
      const q = this.searchTerm.toLowerCase();
      clients = clients.filter(c =>
        c.name.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        (c.email || '').toLowerCase().includes(q)
      );
    }
    const orders = DB.getOrders();
    const { data, page, totalPages, total } = Utils.paginate(clients, this.currentPage, 12);
    this.currentPage = page;

    // Actualizar solo el título
    const titleEl = document.getElementById('clients-title');
    if (titleEl) titleEl.textContent = `Clientes (${total})`;

    // Actualizar solo el tbody
    const tbody = document.getElementById('clients-tbody');
    if (tbody) {
      if (data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty-state"><p>No se encontraron clientes</p></td></tr>';
      } else {
        tbody.innerHTML = data.map(c => {
          const cOrders = orders.filter(o => o.clientId === c.id);
          const totalSpent = cOrders.filter(o => o.paymentStatus === 'paid').reduce((s, o) => s + (o.finalCost || o.estimatedCost || 0), 0);
          return `<tr>
            <td style="font-weight:600;cursor:pointer" onclick="Clients.viewProfile('${c.id}')">${Utils.escapeHtml(c.name)}</td>
            <td>${c.phone}</td>
            <td style="color:var(--text-secondary)">${Utils.escapeHtml(c.email || '—')}</td>
            <td><span class="badge badge-received">${cOrders.length}</span></td>
            <td style="color:var(--success);font-weight:600">${Utils.formatCurrency(totalSpent)}</td>
            <td>
              <div class="btn-group">
                <button class="btn btn-secondary btn-icon btn-sm" onclick="Clients.viewProfile('${c.id}')" title="Perfil">${Icons.eye}</button>
                <button class="btn btn-secondary btn-icon btn-sm" onclick="Clients.showModal('${c.id}')" title="Editar">${Icons.edit}</button>
                <button class="btn btn-danger btn-icon btn-sm" onclick="Clients.deleteClient('${c.id}')" title="Eliminar">${Icons.trash}</button>
              </div>
            </td>
          </tr>`;
        }).join('');
      }
    }

    // Actualizar solo la paginación
    const paginationEl = document.getElementById('clients-pagination');
    if (paginationEl) {
      paginationEl.innerHTML = totalPages > 1 ? `
        <div class="pagination">
          <span class="pagination-info">${(page-1)*12+1}-${Math.min(page*12, total)} de ${total}</span>
          <div class="pagination-btns">${Utils.renderPagination(page, totalPages, 'Clients.goToPage')}</div>
        </div>` : '';
    }
  },

  goToPage(p) { this.currentPage = p; this._renderRows(); },



  viewProfile(id) {
    const c = DB.getClientById(id);
    if (!c) return;
    const orders = DB.getOrders().filter(o => o.clientId === id);
    const totalSpent = orders.filter(o => o.paymentStatus === 'paid').reduce((s, o) => s + (o.finalCost || o.estimatedCost || 0), 0);

    document.body.insertAdjacentHTML('beforeend', `
    <div class="modal-overlay active" id="profile-modal" onclick="if(event.target===this)this.remove()">
      <div class="modal" style="max-width:680px">
        <div class="modal-header">
          <h3>👤 Perfil del Cliente</h3>
          <button class="modal-close" onclick="document.getElementById('profile-modal').remove()">${Icons.x}</button>
        </div>
        <div class="modal-body">
          <div style="display:flex;align-items:center;gap:1.25rem;margin-bottom:1.5rem">
            <div class="user-avatar" style="width:56px;height:56px;font-size:1.1rem;border-radius:var(--radius-md)">${c.name.split(' ').map(w=>w[0]).join('').slice(0,2)}</div>
            <div>
              <h3 style="font-size:1.15rem;font-weight:700">${Utils.escapeHtml(c.name)}</h3>
              <p style="font-size:0.82rem;color:var(--text-secondary)">📞 ${c.phone} ${c.email ? `· ✉ ${Utils.escapeHtml(c.email)}` : ''}</p>
              ${c.address ? `<p style="font-size:0.78rem;color:var(--text-muted)">📍 ${Utils.escapeHtml(c.address)}</p>` : ''}
            </div>
          </div>

          <div class="stats-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:1.25rem">
            <div class="stat-card" style="padding:1rem">
              <div class="stat-info"><h3>${orders.length}</h3><p>Visitas</p></div>
            </div>
            <div class="stat-card" style="padding:1rem">
              <div class="stat-info"><h3>${Utils.formatCurrency(totalSpent)}</h3><p>Total Gastado</p></div>
            </div>
            <div class="stat-card" style="padding:1rem">
              <div class="stat-info"><h3>${Utils.formatDate(c.createdAt)}</h3><p>Cliente Desde</p></div>
            </div>
          </div>

          ${c.notes ? `<div style="padding:0.85rem;background:var(--bg-input);border-radius:var(--radius-sm);margin-bottom:1.25rem;font-size:0.82rem"><strong>Notas:</strong> ${Utils.escapeHtml(c.notes)}</div>` : ''}

          <h4 style="font-size:0.85rem;color:var(--primary);margin-bottom:0.75rem;font-weight:600">HISTORIAL DE REPARACIONES</h4>
          ${orders.length === 0 ? '<p style="color:var(--text-muted);font-size:0.82rem">Sin reparaciones</p>' :
          `<table class="data-table"><thead><tr><th>Orden</th><th>Dispositivo</th><th>Problema</th><th>Estado</th><th>Costo</th></tr></thead><tbody>
            ${orders.map(o => `<tr>
              <td style="color:var(--primary);font-weight:600;cursor:pointer" onclick="document.getElementById('profile-modal').remove();Orders.viewOrder('${o.id}')">${o.id}</td>
              <td>${o.brand} ${o.model}</td>
              <td style="max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${Utils.escapeHtml(o.problem)}</td>
              <td>${Utils.statusBadge(o.status)}</td>
              <td>${Utils.formatCurrency(o.finalCost || o.estimatedCost)}</td>
            </tr>`).join('')}
          </tbody></table>`}
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="Clients.showModal('${c.id}');document.getElementById('profile-modal').remove();">${Icons.edit} Editar</button>
          <button class="btn btn-primary" onclick="document.getElementById('profile-modal').remove()">Cerrar</button>
        </div>
      </div>
    </div>`);
  },

  showModal(id) {
    const c = id ? DB.getClientById(id) : {};
    document.body.insertAdjacentHTML('beforeend', `
    <div class="modal-overlay active" id="client-modal" onclick="if(event.target===this)this.remove()">
      <div class="modal">
        <div class="modal-header">
          <h3>${id ? 'Editar' : 'Nuevo'} Cliente</h3>
          <button class="modal-close" onclick="document.getElementById('client-modal').remove()">${Icons.x}</button>
        </div>
        <div class="modal-body">
          <form onsubmit="Clients.save(event,'${id || ''}')">
            <div class="form-row">
              <div class="form-group"><label>Nombre Completo *</label><input id="cf-name" value="${Utils.escapeHtml(c.name || '')}" required></div>
              <div class="form-group"><label>Teléfono *</label><input id="cf-phone" value="${c.phone || ''}" required></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Email</label><input type="email" id="cf-email" value="${Utils.escapeHtml(c.email || '')}"></div>
              <div class="form-group"><label>Dirección</label><input id="cf-address" value="${Utils.escapeHtml(c.address || '')}"></div>
            </div>
            <div class="form-group"><label>Notas Internas</label><textarea id="cf-notes">${Utils.escapeHtml(c.notes || '')}</textarea></div>
            <div class="modal-footer" style="padding:1rem 0 0;border-top:1px solid var(--border-color)">
              <button type="button" class="btn btn-secondary" onclick="document.getElementById('client-modal').remove()">Cancelar</button>
              <button type="submit" class="btn btn-primary">${Icons.check} Guardar</button>
            </div>
          </form>
        </div>
      </div>
    </div>`);
  },

  save(e, id) {
    e.preventDefault();
    const data = {
      name: document.getElementById('cf-name').value,
      phone: document.getElementById('cf-phone').value,
      email: document.getElementById('cf-email').value,
      address: document.getElementById('cf-address').value,
      notes: document.getElementById('cf-notes').value
    };
    if (id) { DB.updateClient(id, data); Toast.show('Cliente actualizado', 'success'); }
    else { DB.addClient(data); Toast.show('Cliente agregado', 'success'); }
    document.getElementById('client-modal')?.remove();
    this.render();
  },

  deleteClient(id) {
    if (confirm('¿Eliminar este cliente?')) {
      DB.deleteClient(id);
      Toast.show('Cliente eliminado', 'warning');
      this.render();
    }
  }
};
