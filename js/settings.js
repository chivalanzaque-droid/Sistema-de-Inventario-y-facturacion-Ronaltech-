/* ===== SETTINGS MODULE ===== */
const Settings = {
  render() {
    const s = DB.getSettings();
    const users = DB.getUsers();

    document.getElementById('main-content').innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.5rem;">
        <div class="glass-card" style="animation:fadeInUp 0.4s ease">
          <h3 style="font-size:1rem;margin-bottom:1.25rem;color:var(--primary);font-weight:600">🏢 Datos del Negocio</h3>
          <form onsubmit="Settings.saveGeneral(event)">
            <div class="form-group"><label>Nombre</label><input id="sf-name" value="${Utils.escapeHtml(s.businessName)}"></div>
            <div class="form-group"><label>Slogan</label><input id="sf-slogan" value="${Utils.escapeHtml(s.slogan)}"></div>
            <div class="form-row">
              <div class="form-group"><label>Teléfono</label><input id="sf-phone" value="${Utils.escapeHtml(s.phone || '')}"></div>
              <div class="form-group"><label>Email</label><input id="sf-email" value="${Utils.escapeHtml(s.email || '')}"></div>
            </div>
            <div class="form-group"><label>Dirección</label><input id="sf-address" value="${Utils.escapeHtml(s.address || '')}"></div>
            <div class="form-row">
              <div class="form-group"><label>IVA (%)</label><input type="number" id="sf-tax" value="${s.taxRate}" step="0.01"></div>
              <div class="form-group"><label>Días Garantía</label><input type="number" id="sf-warranty" value="${s.warrantyDays}"></div>
            </div>
            <div class="form-group"><label>Moneda (ISO: GTQ, MXN, USD)</label><input id="sf-currency" value="${Utils.escapeHtml(s.currency)}" placeholder="Ej: GTQ"></div>
            <div class="form-group"><label>Términos y Condiciones</label><textarea id="sf-terms" rows="4">${Utils.escapeHtml(s.terms)}</textarea></div>
            <button type="submit" class="btn btn-primary">${Icons.check} Guardar Cambios</button>
          </form>
        </div>

        <div>
          <div class="glass-card" style="animation:fadeInUp 0.4s ease 0.1s backwards;margin-bottom:1.25rem">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.25rem">
              <h3 style="font-size:1rem;color:var(--primary);font-weight:600">👥 Usuarios</h3>
              <button class="btn btn-primary btn-sm" onclick="Settings.showUserModal()">
                ${Icons.plus} Agregar
              </button>
            </div>
            ${users.map(u => `
              <div style="display:flex;align-items:center;justify-content:space-between;padding:0.75rem;background:var(--bg-input);border-radius:var(--radius-sm);margin-bottom:0.5rem;">
                <div style="display:flex;align-items:center;gap:0.75rem;">
                  <div class="user-avatar" style="width:38px;height:38px;font-size:0.75rem">${u.avatar}</div>
                  <div>
                    <p style="font-size:0.85rem;font-weight:600">${Utils.escapeHtml(u.name)}</p>
                    <p style="font-size:0.72rem;color:var(--text-muted)">@${u.username} · ${Utils.roleLabel(u.role)} ${u.active === false ? '· <span style="color:var(--danger)">Inactivo</span>' : ''}</p>
                  </div>
                </div>
                <button class="btn btn-secondary btn-icon btn-sm" onclick="Settings.showUserModal('${u.id}')" title="Editar">${Icons.edit}</button>
              </div>`).join('')}
          </div>

          <div class="glass-card" style="animation:fadeInUp 0.4s ease 0.2s backwards">
            <h3 style="font-size:1rem;color:var(--warning);margin-bottom:0.85rem;font-weight:600">⚠️ Zona de Datos</h3>
            <div style="display:flex;gap:0.6rem;flex-wrap:wrap">
              <button class="btn btn-secondary btn-sm" onclick="Settings.backupData()">${Icons.download} Backup</button>
              <button class="btn btn-danger btn-sm" onclick="Settings.resetData()">${Icons.refresh} Reiniciar Demo</button>
            </div>
          </div>
        </div>
      </div>`;
  },

  saveGeneral(e) {
    e.preventDefault();
    DB.saveSettings({
      businessName: document.getElementById('sf-name').value,
      slogan: document.getElementById('sf-slogan').value,
      phone: document.getElementById('sf-phone').value,
      email: document.getElementById('sf-email').value,
      address: document.getElementById('sf-address').value,
      taxRate: parseFloat(document.getElementById('sf-tax').value) || 0,
      warrantyDays: parseInt(document.getElementById('sf-warranty').value) || 30,
      currency: document.getElementById('sf-currency').value,
      terms: document.getElementById('sf-terms').value
    });
    Toast.show('Configuración guardada', 'success');
  },

  showUserModal(id) {
    const u = id ? DB.getUserById(id) : {};
    document.body.insertAdjacentHTML('beforeend', `
    <div class="modal-overlay active" id="user-modal" onclick="if(event.target===this)this.remove()">
      <div class="modal" style="max-width:480px">
        <div class="modal-header"><h3>${id ? 'Editar' : 'Nuevo'} Usuario</h3><button class="modal-close" onclick="document.getElementById('user-modal').remove()">${Icons.x}</button></div>
        <div class="modal-body">
          <form onsubmit="Settings.saveUser(event,'${id || ''}')">
            <div class="form-group"><label>Nombre</label><input id="uf-name" value="${Utils.escapeHtml(u.name || '')}" required></div>
            <div class="form-row">
              <div class="form-group"><label>Usuario</label><input id="uf-username" value="${u.username || ''}" required ${id ? 'readonly' : ''}></div>
              <div class="form-group"><label>${id ? 'Nueva ' : ''}Contraseña</label><input id="uf-password" type="password" ${id ? '' : 'required'} placeholder="${id ? 'Dejar vacío para no cambiar' : ''}"></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Rol</label>
                <select id="uf-role">
                  <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Administrador</option>
                  <option value="technician" ${u.role === 'technician' ? 'selected' : ''}>Técnico</option>
                  <option value="receptionist" ${u.role === 'receptionist' ? 'selected' : ''}>Recepcionista</option>
                </select>
              </div>
              <div class="form-group"><label>Avatar (2 letras)</label><input id="uf-avatar" value="${u.avatar || ''}" maxlength="2" placeholder="AB"></div>
            </div>
            <div class="modal-footer" style="padding:1rem 0 0;border-top:1px solid var(--border-color)">
              <button type="button" class="btn btn-secondary" onclick="document.getElementById('user-modal').remove()">Cancelar</button>
              <button type="submit" class="btn btn-primary">${Icons.check} Guardar</button>
            </div>
          </form>
        </div>
      </div>
    </div>`);
  },

  saveUser(e, id) {
    e.preventDefault();
    const data = {
      name: document.getElementById('uf-name').value,
      username: document.getElementById('uf-username').value,
      role: document.getElementById('uf-role').value,
      avatar: document.getElementById('uf-avatar').value || document.getElementById('uf-name').value.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase()
    };
    const pw = document.getElementById('uf-password').value;
    if (pw) data.password = pw;

    if (id) {
      DB.updateUser(id, data);
      Toast.show('Usuario actualizado', 'success');
    } else {
      if (!pw) { Toast.show('La contraseña es requerida', 'error'); return; }
      data.password = pw;
      DB.addUser(data);
      Toast.show('Usuario creado', 'success');
    }
    document.getElementById('user-modal')?.remove();
    this.render();
  },

  backupData() {
    const data = DB.exportAllData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `RonalTech_Backup_${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    Toast.show('Backup descargado', 'success');
  },

  resetData() {
    if (confirm('¿Reiniciar TODOS los datos? Se cargarán los datos demo.')) {
      DB.resetAll();
      DB.seedData();
      Toast.show('Datos reiniciados', 'info');
      App.renderApp();
    }
  }
};
