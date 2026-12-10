/* ===== PUBLIC STATUS MODULE ===== */
const PublicStatus = {
  render(orderIdFromUrl = '') {
    const s = DB.getSettings();
    document.getElementById('app').innerHTML = `
      <div class="public-page">
        <div class="public-header">
          <div class="logo-container" style="align-items:center;margin-bottom:1.5rem">
            <img class="brand-logo brand-logo-public" src="assets/logo-ronaltech.png" alt="RonalTech — Servicio Técnico Especializado">
          </div>
        </div>

        <div class="public-search-card">
          <h2>Consultar Estado de Reparación</h2>
          <div class="search-group">
            <input type="text" id="public-order-id" placeholder="ID de Orden (Ej: ORD-2026-00001)" value="${orderIdFromUrl}">
            <button class="btn btn-primary" onclick="PublicStatus.search()">${Icons.search} Buscar</button>
          </div>
          <p style="font-size:0.75rem;color:var(--text-muted);margin-top:1rem">Introduce el número de orden que aparece en tu ticket</p>
        </div>

        <div id="public-result-container"></div>

        <div class="public-footer">
          <p>&copy; ${new Date().getFullYear()} ${s.businessName} — Todos los derechos reservados</p>
          <div style="margin-top:0.5rem;display:flex;justify-content:center;gap:1rem">
            <a href="#" onclick="App.renderLogin()">Acceso Staff</a>
          </div>
        </div>
      </div>
    `;

    if (orderIdFromUrl) this.search();
    if (typeof Particles !== 'undefined') Particles.init(document.querySelector('.public-page'));
  },

  search() {
    const id = document.getElementById('public-order-id').value.trim().toUpperCase();
    const container = document.getElementById('public-result-container');
    if (!id) { Toast.show('Ingresa un ID de orden', 'warning'); return; }

    const o = DB.getOrderById(id);
    if (!o) {
      container.innerHTML = `
        <div class="public-result-card" style="text-align:center;border-color:var(--danger)">
          <div style="color:var(--danger);margin-bottom:1rem">${Icons.alertTriangle.replace('16','48')}</div>
          <h3>Orden no encontrada</h3>
          <p>Verifica que el ID sea correcto e inténtalo de nuevo.</p>
        </div>`;
      return;
    }

    const statuses = ['received','diagnosis','repairing','ready','delivered'];
    const currentIdx = o.status === 'cancelled' ? -1 : statuses.indexOf(o.status);

    container.innerHTML = `
      <div class="public-result-card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:1.5rem">
          <div>
            <h3>Orden ${o.id}</h3>
            <p style="font-size:0.85rem;color:var(--text-secondary)">${o.brand} ${o.model}</p>
          </div>
          ${Utils.statusBadge(o.status)}
        </div>

        <div class="stepper">
          ${statuses.map((s, i) => `
            <div class="step ${i < currentIdx ? 'completed' : i === currentIdx ? 'active' : ''}">
              <div class="step-circle">${i < currentIdx ? '✓' : i + 1}</div>
              <div class="step-label">${Utils.statusLabel(s)}</div>
              ${i < statuses.length - 1 ? '<div class="step-line"></div>' : ''}
            </div>`).join('')}
        </div>

        <div class="public-info-grid">
          <div class="public-info-item">
            <label>Cliente</label>
            <p>${Utils.escapeHtml(o.clientName)}</p>
          </div>
          <div class="public-info-item">
            <label>Fecha de Ingreso</label>
            <p>${Utils.formatDate(o.createdAt)}</p>
          </div>
          <div class="public-info-item">
            <label>Problema</label>
            <p>${Utils.escapeHtml(o.problem)}</p>
          </div>
          <div class="public-info-item">
            <label>Entrega Estimada</label>
            <p>${o.estimatedDelivery ? Utils.formatDate(o.estimatedDelivery) : 'Pendiente'}</p>
          </div>
        </div>

        ${o.status === 'ready' ? `
          <div style="margin-top:2rem;padding:1rem;background:rgba(0,230,118,0.1);border-radius:var(--radius-md);text-align:center;border:1px solid var(--success)">
            <p style="color:var(--success);font-weight:600">✨ ¡Tu equipo está listo!</p>
            <p style="font-size:0.82rem;margin-top:0.25rem">Ya puedes pasar a recogerlo en nuestro local.</p>
          </div>
        ` : ''}

        ${o.status === 'cancelled' ? `
          <div style="margin-top:2rem;padding:1rem;background:rgba(255,82,82,0.1);border-radius:var(--radius-md);text-align:center;border:1px solid var(--danger)">
            <p style="color:var(--danger);font-weight:600">Orden Cancelada</p>
            <p style="font-size:0.82rem;margin-top:0.25rem">Por favor, contáctanos para más información.</p>
          </div>
        ` : ''}
      </div>
    `;
  }
};
