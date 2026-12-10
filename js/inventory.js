/* ===== INVENTORY MODULE ===== */
const Inventory = {
  searchTerm: '',
  currentPage: 1,
  _suggTimeout: null,
  _renderTimeout: null,

  // ---- Smart suggestion engine ----
  _modelAliases: {
    'iphone': ['apple', 'ios', 'lightning'],
    'apple': ['iphone', 'ipad', 'macbook'],
    'samsung': ['galaxy', 'android', 'amoled'],
    'galaxy': ['samsung', 'android'],
    'xiaomi': ['redmi', 'miui', 'poco'],
    'redmi': ['xiaomi', 'note'],
    'huawei': ['honor', 'p30', 'p40'],
    'motorola': ['moto', 'android'],
    'lg': ['android'],
    'ipad': ['apple', 'tablet'],
    'macbook': ['apple', 'laptop'],
    'hp': ['laptop', 'pavilion'],
    'dell': ['laptop', 'inspiron'],
    'lenovo': ['laptop', 'thinkpad'],
    'nintendo': ['switch', 'consola'],
    'playstation': ['sony', 'ps4', 'ps5'],
    'xbox': ['microsoft', 'consola']
  },

  /* -------------------------------------------------------
   * SEARCH INPUT HANDLER — called on every keystroke
   * Does NOT trigger a full render; only updates the table.
   * ------------------------------------------------------- */
  onSearch(value) {
    this.searchTerm = value;
    this.currentPage = 1;
    // Update table immediately (no flicker — search bar stays untouched)
    this._updateTable();
    // Debounce suggestions so they don't lag typing
    clearTimeout(this._suggTimeout);
    this._suggTimeout = setTimeout(() => this.showSuggestions(value), 200);
  },

  /* -------------------------------------------------------
   * FULL RENDER — only called when navigating TO the module.
   * Builds the entire shell: low-stock banner + table header
   * (with the search input) + table body placeholder.
   * After this, only _updateTable() is used for live updates.
   * ------------------------------------------------------- */
  render() {
    const lowStockItems = DB.getLowStockItems();

    document.getElementById('main-content').innerHTML = `
      ${lowStockItems.length > 0 ? `
        <div class="glass-card" style="margin-bottom:1rem;border-left:3px solid var(--warning);animation:fadeInUp 0.3s ease">
          <h4 style="font-size:0.9rem;color:var(--warning);margin-bottom:0.5rem">⚠️ Piezas con Stock Bajo</h4>
          <div style="display:flex;flex-wrap:wrap;gap:0.5rem">
            ${lowStockItems.map(i => `<span class="badge badge-repairing">${Utils.escapeHtml(i.name)}: ${i.quantity} uds</span>`).join('')}
          </div>
        </div>` : ''}

      <div class="table-container" style="animation:fadeInUp 0.4s ease">
        <div class="table-header">
          <h3 id="inv-title">Inventario de Refacciones</h3>
          <div class="table-actions">
            <div class="search-input" id="inv-search-wrapper" style="position:relative">
              ${Icons.search}
              <input
                type="text"
                id="inventory-search"
                placeholder="Buscar pieza o modelo..."
                value="${Utils.escapeHtml(this.searchTerm)}"
                autocomplete="off"
                oninput="Inventory.onSearch(this.value)"
                onkeydown="if(event.key==='Escape'){Inventory.closeSuggestions();}"
                onfocus="Inventory.showSuggestions(this.value)"
              >
            </div>
            <button class="btn btn-primary btn-sm" onclick="Inventory.showModal()">
              ${Icons.plus} Nueva Pieza
            </button>
          </div>
        </div>
        <div style="overflow-x:auto">
          <table class="data-table">
            <thead>
              <tr>
                <th>Pieza</th><th>Categoría</th><th>Stock</th>
                <th>Costo</th><th>Precio</th><th>Proveedor</th><th>Acciones</th>
              </tr>
            </thead>
            <tbody id="inv-tbody"></tbody>
          </table>
        </div>
        <div id="inv-pagination"></div>
      </div>`;

    // Populate the table for the first time
    this._updateTable();

    // Register outside-click handler to close suggestions
    document.removeEventListener('mousedown', Inventory._outsideClick);
    Inventory._outsideClick = (e) => {
      const wrapper = document.getElementById('inv-search-wrapper');
      if (wrapper && !wrapper.contains(e.target)) Inventory.closeSuggestions();
    };
    document.addEventListener('mousedown', Inventory._outsideClick);
  },

  /* -------------------------------------------------------
   * PARTIAL UPDATE — replaces only tbody + pagination.
   * The search input is NEVER touched, so no flicker.
   * ------------------------------------------------------- */
  _updateTable() {
    let items = DB.getInventory();
    if (this.searchTerm) {
      const q = this.searchTerm.toLowerCase();
      items = items.filter(i =>
        (i.name     || '').toLowerCase().includes(q) ||
        (i.category || '').toLowerCase().includes(q) ||
        (i.supplier || '').toLowerCase().includes(q)
      );
    }

    const { data, page, totalPages, total } = Utils.paginate(items, this.currentPage, 12);

    // Update title count
    const title = document.getElementById('inv-title');
    if (title) title.textContent = `Inventario de Refacciones (${total})`;

    // Update table body
    const tbody = document.getElementById('inv-tbody');
    if (tbody) {
      if (data.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="empty-state"><p>${
          this.searchTerm
            ? `Sin resultados para "${Utils.escapeHtml(this.searchTerm)}" — prueba una sugerencia 💡`
            : 'No hay piezas en inventario'
        }</p></td></tr>`;
      } else {
        tbody.innerHTML = data.map(i => `<tr>
          <td style="font-weight:600">${Utils.escapeHtml(i.name)}</td>
          <td><span class="badge badge-diagnosis">${Utils.escapeHtml(i.category)}</span></td>
          <td style="font-weight:700;color:${i.quantity <= (i.minStock || 5) ? 'var(--danger)' : 'var(--success)'}">
            ${i.quantity} <span style="font-size:0.7rem;color:var(--text-muted)">/ mín ${i.minStock || 5}</span>
          </td>
          <td>${Utils.formatCurrency(i.cost)}</td>
          <td style="color:var(--primary);font-weight:600">${Utils.formatCurrency(i.price)}</td>
          <td style="color:var(--text-secondary)">${Utils.escapeHtml(i.supplier || '—')}</td>
          <td>
            <div class="btn-group">
              <button class="btn btn-success btn-icon btn-sm" onclick="Inventory.showMovement('${i.id}','entrada')" title="Entrada">+</button>
              <button class="btn btn-warning btn-icon btn-sm" onclick="Inventory.showMovement('${i.id}','salida')" title="Salida">−</button>
              <button class="btn btn-secondary btn-icon btn-sm" onclick="Inventory.showModal('${i.id}')" title="Editar">${Icons.edit}</button>
              <button class="btn btn-danger btn-icon btn-sm" onclick="Inventory.deleteItem('${i.id}')" title="Eliminar">${Icons.trash}</button>
            </div>
          </td>
        </tr>`).join('');
      }
    }

    // Update pagination
    const pag = document.getElementById('inv-pagination');
    if (pag) {
      pag.innerHTML = totalPages > 1 ? `
        <div class="pagination">
          <span class="pagination-info">${(page-1)*12+1}–${Math.min(page*12, total)} de ${total}</span>
          <div class="pagination-btns">${Utils.renderPagination(page, totalPages, 'Inventory.goToPage')}</div>
        </div>` : '';
    }
  },

  goToPage(p) {
    this.currentPage = p;
    this._updateTable();
    // Scroll table into view smoothly
    document.getElementById('inv-tbody')?.closest('.table-container')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  },

  /* -------------------------------------------------------
   * SMART SUGGESTION ENGINE
   * ------------------------------------------------------- */
  getSuggestions(query) {
    if (!query || query.trim().length < 2) return null;
    const q = query.trim().toLowerCase();
    const allItems = DB.getInventory();
    const tokens = q.split(/\s+/);

    const directMatches = new Set();
    allItems.forEach(item => {
      const combined = `${(item.name||'').toLowerCase()} ${(item.category||'').toLowerCase()} ${(item.supplier||'').toLowerCase()}`;
      if (tokens.every(t => combined.includes(t))) directMatches.add(item.id);
    });

    const expandedKeywords = new Set(tokens);
    tokens.forEach(t => {
      (this._modelAliases[t] || []).forEach(a => expandedKeywords.add(a));
      Object.keys(this._modelAliases).forEach(key => {
        if (key.startsWith(t) || t.startsWith(key)) {
          expandedKeywords.add(key);
          (this._modelAliases[key] || []).forEach(a => expandedKeywords.add(a));
        }
      });
    });

    const categoryMap = {
      'pantalla':'Pantallas','display':'Pantallas','lcd':'Pantallas','amoled':'Pantallas',
      'bateria':'Baterías','batería':'Baterías','battery':'Baterías',
      'conector':'Conectores','puerto':'Conectores','usb':'Conectores','lightning':'Conectores',
      'flex':'Flexes','carcasa':'Carcasas','tapa':'Carcasas',
      'herramienta':'Herramientas','insumo':'Insumos'
    };
    tokens.forEach(t => {
      Object.keys(categoryMap).forEach(k => {
        if (k.includes(t) || t.includes(k)) expandedKeywords.add(categoryMap[k].toLowerCase());
      });
    });

    const scored = [];
    allItems.forEach(item => {
      if (directMatches.has(item.id)) return;
      const combined = `${(item.name||'').toLowerCase()} ${(item.category||'').toLowerCase()} ${(item.supplier||'').toLowerCase()}`;
      let score = 0;
      expandedKeywords.forEach(kw => { if (combined.includes(kw)) score += kw.length; });
      if (score > 0) scored.push({ item, score });
    });
    scored.sort((a, b) => b.score - a.score);

    return {
      directList: allItems.filter(i => directMatches.has(i.id)).slice(0, 4),
      suggList:   scored.slice(0, 6).map(s => s.item),
      expandedKeywords: [...expandedKeywords]
    };
  },

  _highlight(text, keywords) {
    let result = Utils.escapeHtml(text);
    [...keywords].sort((a, b) => b.length - a.length).forEach(kw => {
      if (!kw || kw.length < 2) return;
      const esc = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      result = result.replace(new RegExp(`(${esc})`, 'gi'), '<mark class="inv-highlight">$1</mark>');
    });
    return result;
  },

  showSuggestions(query) {
    const wrapper = document.getElementById('inv-search-wrapper');
    if (!wrapper) return;
    let dropdown = document.getElementById('inv-suggestions');

    if (!query || query.trim().length < 2) {
      if (dropdown) dropdown.remove();
      return;
    }

    const result = this.getSuggestions(query);
    if (!result || (result.directList.length === 0 && result.suggList.length === 0)) {
      if (dropdown) dropdown.remove();
      return;
    }

    const { directList, suggList, expandedKeywords } = result;

    const renderItem = (item, isRelated) => {
      const stockColor = item.quantity <= (item.minStock || 5) ? 'var(--danger)' : 'var(--success)';
      return `
        <div class="inv-sugg-item" onmousedown="event.preventDefault();Inventory.selectSuggestion('${Utils.escapeHtml(item.name).replace(/'/g,"\\'")}')">
          <div class="inv-sugg-info">
            <span class="inv-sugg-name">${this._highlight(item.name, [query.trim(), ...expandedKeywords])}</span>
            <span class="inv-sugg-cat">${Utils.escapeHtml(item.category)}</span>
            ${isRelated ? '<span class="inv-sugg-related">Relacionado</span>' : ''}
          </div>
          <div class="inv-sugg-meta">
            <span class="inv-sugg-stock" style="color:${stockColor}">${item.quantity} uds</span>
            <span class="inv-sugg-price">${Utils.formatCurrency(item.price)}</span>
          </div>
        </div>`;
    };

    const html =
      (directList.length > 0 ? `<div class="inv-sugg-section-label">🔍 Coincidencias</div>${directList.map(i => renderItem(i, false)).join('')}` : '') +
      (suggList.length  > 0 ? `<div class="inv-sugg-section-label">💡 También podrían interesarte</div>${suggList.map(i => renderItem(i, true)).join('')}` : '');

    if (!html) { if (dropdown) dropdown.remove(); return; }

    if (!dropdown) {
      dropdown = document.createElement('div');
      dropdown.id = 'inv-suggestions';
      dropdown.className = 'inv-suggestions-dropdown';
      wrapper.appendChild(dropdown);
    }
    dropdown.innerHTML = html;
  },

  selectSuggestion(name) {
    this.searchTerm = name;
    this.currentPage = 1;
    this.closeSuggestions();
    this._updateTable();
    // Sync input value without re-rendering
    const inp = document.getElementById('inventory-search');
    if (inp) inp.value = name;
  },

  closeSuggestions() {
    document.getElementById('inv-suggestions')?.remove();
  },

  /* -------------------------------------------------------
   * MODAL — Nueva / Editar pieza
   * ------------------------------------------------------- */
  showModal(id) {
    const inv = DB.getInventory();
    const i = id ? (inv.find(x => x.id === id) || {}) : {};
    document.body.insertAdjacentHTML('beforeend', `
    <div class="modal-overlay active" id="inv-modal" onclick="if(event.target===this)this.remove()">
      <div class="modal">
        <div class="modal-header">
          <h3>${id ? 'Editar' : 'Nueva'} Pieza</h3>
          <button class="modal-close" onclick="document.getElementById('inv-modal').remove()">${Icons.x}</button>
        </div>
        <div class="modal-body">
          <form onsubmit="Inventory.save(event,'${id || ''}')">
            <div class="form-group"><label>Nombre *</label><input id="if-name" value="${Utils.escapeHtml(i.name || '')}" required></div>
            <div class="form-row">
              <div class="form-group"><label>Categoría</label>
                <select id="if-category" required>
                  ${['Pantallas','Baterías','Conectores','Flexes','Carcasas','Insumos','Herramientas','Otro'].map(c => `<option ${i.category === c ? 'selected' : ''}>${c}</option>`).join('')}
                </select>
              </div>
              <div class="form-group"><label>Proveedor</label><input id="if-supplier" value="${Utils.escapeHtml(i.supplier || '')}"></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Cantidad</label><input type="number" id="if-qty" value="${i.quantity || 0}" min="0" required></div>
              <div class="form-group"><label>Stock Mínimo</label><input type="number" id="if-minStock" value="${i.minStock || 5}" min="0"></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Costo Unitario</label><input type="number" id="if-cost" value="${i.cost || ''}" step="0.01"></div>
              <div class="form-group"><label>Precio Venta</label><input type="number" id="if-price" value="${i.price || ''}" step="0.01"></div>
            </div>
            <div class="modal-footer" style="padding:1rem 0 0;border-top:1px solid var(--border-color)">
              <button type="button" class="btn btn-secondary" onclick="document.getElementById('inv-modal').remove()">Cancelar</button>
              <button type="submit" class="btn btn-primary">${Icons.check} Guardar</button>
            </div>
          </form>
        </div>
      </div>
    </div>`);
  },

  /* -------------------------------------------------------
   * MODAL — Entrada / Salida de stock
   * ------------------------------------------------------- */
  showMovement(id, type) {
    document.body.insertAdjacentHTML('beforeend', `
    <div class="modal-overlay active" id="mov-modal" onclick="if(event.target===this)this.remove()">
      <div class="modal" style="max-width:400px">
        <div class="modal-header">
          <h3>${type === 'entrada' ? '📥 Entrada' : '📤 Salida'} de Inventario</h3>
          <button class="modal-close" onclick="document.getElementById('mov-modal').remove()">${Icons.x}</button>
        </div>
        <div class="modal-body">
          <div class="form-group"><label>Cantidad</label><input type="number" id="mov-qty" min="1" value="1" required></div>
          <div class="form-group"><label>Nota</label><input id="mov-note" placeholder="Motivo..."></div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="document.getElementById('mov-modal').remove()">Cancelar</button>
          <button class="btn btn-primary" onclick="Inventory.saveMovement('${id}','${type}')">Confirmar</button>
        </div>
      </div>
    </div>`);
  },

  saveMovement(id, type) {
    const qty = parseInt(document.getElementById('mov-qty').value) || 0;
    const note = document.getElementById('mov-note').value;
    if (qty <= 0) { Toast.show('Cantidad inválida', 'error'); return; }
    DB.addInventoryMovement(id, type, qty, note);
    Toast.show(`${type === 'entrada' ? 'Entrada' : 'Salida'} registrada`, 'success');
    document.getElementById('mov-modal')?.remove();
    // Only update the table, don't re-render the whole shell
    this._updateTable();
  },

  save(e, id) {
    e.preventDefault();
    const data = {
      name:     document.getElementById('if-name').value,
      category: document.getElementById('if-category').value,
      supplier: document.getElementById('if-supplier').value,
      quantity: parseInt(document.getElementById('if-qty').value) || 0,
      minStock: parseInt(document.getElementById('if-minStock').value) || 5,
      cost:     parseFloat(document.getElementById('if-cost').value) || 0,
      price:    parseFloat(document.getElementById('if-price').value) || 0
    };
    if (id) { DB.updateInventoryItem(id, data); Toast.show('Pieza actualizada', 'success'); }
    else    { DB.addInventoryItem(data);         Toast.show('Pieza agregada',    'success'); }
    document.getElementById('inv-modal')?.remove();
    // Refresh table only — no full render flicker
    this._updateTable();
  },

  deleteItem(id) {
    if (confirm('¿Eliminar esta pieza?')) {
      DB.deleteInventoryItem(id);
      Toast.show('Pieza eliminada', 'warning');
      this._updateTable();
    }
  }
};
