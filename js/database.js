/* ===== DATABASE MODULE - LocalStorage Persistence ===== */
const DB = {
  _prefix: 'rt_',
  _syncTimer: null,
  _syncing: false,

  _get(key) {
    try {
      const raw = localStorage.getItem(this._prefix + key);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  },

  _set(key, val) {
    localStorage.setItem(this._prefix + key, JSON.stringify(val));
    this._scheduleSync();
  },

  _scheduleSync() {
    if (this._syncing || !window.fetch || !location.protocol.startsWith('http')) return;
    clearTimeout(this._syncTimer);
    this._syncTimer = setTimeout(() => this._pushState(), 350);
  },

  _exportCentralData() {
    const data = this.exportAllData();
    delete data.session;
    delete data.theme;
    return data;
  },

  async _pushState() {
    try {
      await fetch('/api/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: this._exportCentralData() })
      });
    } catch (error) {
      console.warn('No se pudo sincronizar con el servidor central:', error);
    }
  },

  async syncFromServer() {
    if (!window.fetch || !location.protocol.startsWith('http')) return;
    try {
      const response = await fetch('/api/state', { cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = await response.json();
      const serverData = payload?.data || {};
      const localData = this._exportCentralData();
      this._syncing = true;

      if (Object.keys(serverData).length > 0) {
        Object.keys(localData).forEach(key => localStorage.removeItem(this._prefix + key));
        Object.entries(serverData).forEach(([key, value]) => {
          if (key === 'session' || key === 'theme') return;
          localStorage.setItem(this._prefix + key, JSON.stringify(value));
        });
      } else if (Object.keys(localData).length > 0) {
        await this._pushState();
      }
      this._syncing = false;
      window.dispatchEvent(new CustomEvent('rt:sync-complete'));
    } catch (error) {
      this._syncing = false;
      console.warn('Servidor central no disponible; se conserva la copia local:', error);
    }
  },

  startAutoSync() {
    if (!window.fetch || !location.protocol.startsWith('http')) return;
    setInterval(() => this.syncFromServer(), 15000);
  },

  // ===== USERS =====
  getUsers() { return this._get('users') || []; },
  saveUsers(users) { this._set('users', users); },
  getUserByUsername(u) { return this.getUsers().find(x => x.username === u); },
  getUserById(id) { return this.getUsers().find(x => x.id === id); },
  addUser(user) {
    const users = this.getUsers();
    user.id = 'USR-' + Date.now();
    user.active = true;
    users.push(user);
    this.saveUsers(users);
    return user;
  },
  updateUser(id, data) {
    const users = this.getUsers();
    const idx = users.findIndex(u => u.id === id);
    if (idx !== -1) { users[idx] = { ...users[idx], ...data }; this.saveUsers(users); }
  },

  // ===== ORDERS =====
  getOrders() { 
    const orders = this._get('orders');
    return Array.isArray(orders) ? orders : []; 
  },
  saveOrders(orders) { this._set('orders', Array.isArray(orders) ? orders : []); },
  getOrderById(id) { return this.getOrders().find(o => o.id === id); },
  addOrder(order) {
    const orders = this.getOrders();
    order.id = this.generateOrderId();
    order.createdAt = new Date().toISOString();
    order.history = [{ status: order.status || 'received', date: order.createdAt, user: order._user || 'Sistema' }];
    delete order._user;
    orders.push(order);
    this.saveOrders(orders);
    return order;
  },
  updateOrder(id, data) {
    const orders = this.getOrders();
    const idx = orders.findIndex(o => o.id === id);
    if (idx !== -1) {
      if (data.status && data.status !== orders[idx].status) {
        orders[idx].history = orders[idx].history || [];
        orders[idx].history.push({ status: data.status, date: new Date().toISOString(), user: data._user || 'Sistema' });
      }
      delete data._user;
      orders[idx] = { ...orders[idx], ...data, updatedAt: new Date().toISOString() };
      this.saveOrders(orders);
    }
    return orders[idx];
  },
  deleteOrder(id) { this.saveOrders(this.getOrders().filter(o => o.id !== id)); },
  generateOrderId() {
    const count = (this._get('orderCounter') || 0) + 1;
    this._set('orderCounter', count);
    const year = new Date().getFullYear();
    return `ORD-${year}-${String(count).padStart(5, '0')}`;
  },

  // ===== CLIENTS =====
  getClients() { 
    const clients = this._get('clients');
    return Array.isArray(clients) ? clients : []; 
  },
  saveClients(clients) { this._set('clients', Array.isArray(clients) ? clients : []); },
  getClientById(id) { return this.getClients().find(c => c.id === id); },
  addClient(client) {
    const clients = this.getClients();
    client.id = 'CLI-' + Date.now();
    client.createdAt = new Date().toISOString();
    clients.push(client);
    this.saveClients(clients);
    return client;
  },
  updateClient(id, data) {
    const clients = this.getClients();
    const idx = clients.findIndex(c => c.id === id);
    if (idx !== -1) { clients[idx] = { ...clients[idx], ...data }; this.saveClients(clients); }
  },
  deleteClient(id) { this.saveClients(this.getClients().filter(c => c.id !== id)); },

  // ===== INVENTORY =====
  getInventory() { 
    const inv = this._get('inventory');
    return Array.isArray(inv) ? inv : []; 
  },
  saveInventory(items) { this._set('inventory', Array.isArray(items) ? items : []); },
  addInventoryItem(item) {
    const inv = this.getInventory();
    item.id = 'INV-' + Date.now();
    item.createdAt = new Date().toISOString();
    item.movements = [{ type: 'entrada', qty: Number(item.quantity) || 0, date: item.createdAt, note: 'Stock inicial' }];
    item.quantity = Number(item.quantity) || 0;
    inv.push(item);
    this.saveInventory(inv);
    return item;
  },
  updateInventoryItem(id, data) {
    const inv = this.getInventory();
    const idx = inv.findIndex(i => i.id === id);
    if (idx !== -1) { 
      inv[idx] = { ...inv[idx], ...data }; 
      inv[idx].quantity = Number(inv[idx].quantity) || 0;
      this.saveInventory(inv); 
    }
  },
  deleteInventoryItem(id) { this.saveInventory(this.getInventory().filter(i => i.id !== id)); },
  getLowStockItems() { 
    return this.getInventory().filter(i => (Number(i.quantity) || 0) <= (Number(i.minStock) || 5)); 
  },
  addInventoryMovement(id, type, qty, note) {
    const inv = this.getInventory();
    const item = inv.find(i => i.id === id);
    if (item) {
      qty = Number(qty) || 0;
      item.movements = item.movements || [];
      item.movements.push({ type, qty, date: new Date().toISOString(), note });
      item.quantity = type === 'entrada' ? (Number(item.quantity) || 0) + qty : Math.max(0, (Number(item.quantity) || 0) - qty);
      this.saveInventory(inv);
    }
  },

  // ===== PAYMENTS =====
  getPayments() { return this._get('payments') || []; },
  addPayment(payment) {
    const payments = this.getPayments();
    payment.id = 'PAY-' + Date.now();
    payment.date = new Date().toISOString();
    payments.push(payment);
    this._set('payments', payments);
    return payment;
  },

  // ===== NOTIFICATIONS =====
  getNotifications() { return this._get('notifications') || []; },
  addNotification(notif) {
    const notifs = this.getNotifications();
    notif.id = 'NOT-' + Date.now() + Math.random().toString(36).substr(2, 4);
    notif.date = new Date().toISOString();
    notif.read = false;
    notifs.unshift(notif);
    if (notifs.length > 100) notifs.length = 100;
    this._set('notifications', notifs);
    return notif;
  },
  markNotificationRead(id) {
    const notifs = this.getNotifications();
    const n = notifs.find(x => x.id === id);
    if (n) { n.read = true; this._set('notifications', notifs); }
  },
  markAllNotificationsRead() {
    const notifs = this.getNotifications();
    notifs.forEach(n => n.read = true);
    this._set('notifications', notifs);
  },
  getUnreadCount() { return this.getNotifications().filter(n => !n.read).length; },

  // ===== SETTINGS =====
  getSettings() {
    return this._get('settings') || {
      businessName: 'RonalTech',
      slogan: 'Servicio Técnico Especializado',
      taxRate: 16,
      currency: 'MXN',
      warrantyDays: 30,
      terms: 'El equipo será almacenado por un máximo de 30 días después de completada la reparación. No nos hacemos responsables por equipos no recogidos después de este período. La garantía cubre únicamente la reparación realizada y no daños adicionales.',
      phone: '',
      email: '',
      address: ''
    };
  },
  saveSettings(s) { this._set('settings', s); },

  // ===== THEME =====
  getTheme() { return this._get('theme') || 'dark'; },
  saveTheme(t) { this._set('theme', t); },

  // ===== SESSION =====
  getSession() { return this._get('session'); },
  saveSession(user) { this._set('session', user); },
  clearSession() { localStorage.removeItem(this._prefix + 'session'); },

  // ===== SEED DATA =====
  seedData() {
    if (this._get('seeded_v2')) return;

    this.saveUsers([
      { id: 'U1', name: 'Admin RonalTech', username: 'admin', password: 'admin123', role: 'admin', avatar: 'AR', active: true },
      { id: 'U2', name: 'Carlos Técnico', username: 'carlos', password: 'tech123', role: 'technician', avatar: 'CT', active: true },
      { id: 'U3', name: 'María Recepción', username: 'maria', password: 'rec123', role: 'receptionist', avatar: 'MR', active: true }
    ]);

    const clients = [
      { id: 'CLI-1', name: 'Juan Pérez', phone: '555-1234', email: 'juan@email.com', address: 'Av. Principal #123', notes: '', createdAt: '2026-04-01T10:00:00Z' },
      { id: 'CLI-2', name: 'Ana García', phone: '555-5678', email: 'ana@email.com', address: 'Calle Norte #456', notes: 'Cliente frecuente', createdAt: '2026-04-05T11:00:00Z' },
      { id: 'CLI-3', name: 'Roberto López', phone: '555-9012', email: 'roberto@email.com', address: 'Col. Centro #789', notes: '', createdAt: '2026-04-10T09:00:00Z' },
      { id: 'CLI-4', name: 'Laura Martínez', phone: '555-3456', email: 'laura@email.com', address: 'Blvd. Sur #321', notes: '', createdAt: '2026-04-15T14:00:00Z' },
      { id: 'CLI-5', name: 'Pedro Sánchez', phone: '555-7890', email: 'pedro@email.com', address: 'Av. Reforma #654', notes: 'Empresario, trae equipos de oficina', createdAt: '2026-04-20T08:00:00Z' },
      { id: 'CLI-6', name: 'Sofía Hernández', phone: '555-2468', email: 'sofia@email.com', address: 'Calle Luna #111', notes: '', createdAt: '2026-05-01T10:00:00Z' },
      { id: 'CLI-7', name: 'Miguel Torres', phone: '555-1357', email: 'miguel@email.com', address: 'Av. Sol #222', notes: 'Prefiere WhatsApp', createdAt: '2026-05-03T12:00:00Z' }
    ];
    this.saveClients(clients);

    const inventory = [
      { id: 'INV-1', name: 'Pantalla iPhone 13', category: 'Pantallas', quantity: 8, cost: 450, price: 900, minStock: 3, supplier: 'MobileParts MX', createdAt: '2026-04-01T10:00:00Z', movements: [] },
      { id: 'INV-2', name: 'Pantalla Samsung S22', category: 'Pantallas', quantity: 5, cost: 520, price: 1050, minStock: 3, supplier: 'MobileParts MX', createdAt: '2026-04-01T10:00:00Z', movements: [] },
      { id: 'INV-3', name: 'Batería iPhone 12', category: 'Baterías', quantity: 15, cost: 180, price: 400, minStock: 5, supplier: 'BatteryWorld', createdAt: '2026-04-01T10:00:00Z', movements: [] },
      { id: 'INV-4', name: 'Batería Samsung A52', category: 'Baterías', quantity: 2, cost: 150, price: 350, minStock: 5, supplier: 'BatteryWorld', createdAt: '2026-04-01T10:00:00Z', movements: [] },
      { id: 'INV-5', name: 'Conector USB-C', category: 'Conectores', quantity: 25, cost: 45, price: 150, minStock: 10, supplier: 'ElectroComp', createdAt: '2026-04-01T10:00:00Z', movements: [] },
      { id: 'INV-6', name: 'Flex de volumen iPhone', category: 'Flexes', quantity: 12, cost: 60, price: 180, minStock: 5, supplier: 'MobileParts MX', createdAt: '2026-04-01T10:00:00Z', movements: [] },
      { id: 'INV-7', name: 'Tapa trasera Huawei P30', category: 'Carcasas', quantity: 4, cost: 80, price: 200, minStock: 3, supplier: 'HuaweiParts', createdAt: '2026-04-01T10:00:00Z', movements: [] },
      { id: 'INV-8', name: 'Pasta térmica', category: 'Insumos', quantity: 20, cost: 35, price: 80, minStock: 5, supplier: 'ElectroComp', createdAt: '2026-04-01T10:00:00Z', movements: [] },
      { id: 'INV-9', name: 'Pantalla Huawei P30 Lite', category: 'Pantallas', quantity: 3, cost: 380, price: 750, minStock: 2, supplier: 'HuaweiParts', createdAt: '2026-04-15T10:00:00Z', movements: [] },
      { id: 'INV-10', name: 'Batería Xiaomi Redmi Note', category: 'Baterías', quantity: 10, cost: 120, price: 280, minStock: 5, supplier: 'XiaomiParts', createdAt: '2026-04-20T10:00:00Z', movements: [] }
    ];
    this.saveInventory(inventory);

    this._set('orderCounter', 7);
    const orders = [
      { id: 'ORD-2026-00001', clientId: 'CLI-1', clientName: 'Juan Pérez', clientPhone: '555-1234', deviceType: 'Celular', brand: 'Apple', model: 'iPhone 13', problem: 'Pantalla rota por caída', diagnosis: 'Display LCD dañado, digitalizador funcional', accessories: ['Funda', 'Cargador'], condition: 'Golpe en esquina inferior derecha', estimatedCost: 900, finalCost: 900, status: 'ready', technician: 'Carlos Técnico', paymentStatus: 'pending', paymentMethod: '', createdAt: '2026-05-08T09:30:00Z', estimatedDelivery: '2026-05-11T18:00:00Z', warranty: 30, notes: '', partsUsed: ['INV-1'], history: [{ status: 'received', date: '2026-05-08T09:30:00Z', user: 'María Recepción' }, { status: 'diagnosis', date: '2026-05-08T11:00:00Z', user: 'Carlos Técnico' }, { status: 'repairing', date: '2026-05-09T08:00:00Z', user: 'Carlos Técnico' }, { status: 'ready', date: '2026-05-10T15:00:00Z', user: 'Carlos Técnico' }] },
      { id: 'ORD-2026-00002', clientId: 'CLI-2', clientName: 'Ana García', clientPhone: '555-5678', deviceType: 'Celular', brand: 'Samsung', model: 'Galaxy S22', problem: 'No carga el teléfono', diagnosis: 'Puerto de carga dañado', accessories: [], condition: 'Buen estado general', estimatedCost: 350, finalCost: 350, status: 'repairing', technician: 'Carlos Técnico', paymentStatus: 'advance', paymentMethod: 'cash', advanceAmount: 200, createdAt: '2026-05-10T10:15:00Z', estimatedDelivery: '2026-05-13T18:00:00Z', warranty: 30, notes: 'Cliente dejó anticipo de $200', partsUsed: ['INV-5'], history: [{ status: 'received', date: '2026-05-10T10:15:00Z', user: 'María Recepción' }, { status: 'diagnosis', date: '2026-05-10T14:00:00Z', user: 'Carlos Técnico' }, { status: 'repairing', date: '2026-05-11T09:00:00Z', user: 'Carlos Técnico' }] },
      { id: 'ORD-2026-00003', clientId: 'CLI-3', clientName: 'Roberto López', clientPhone: '555-9012', deviceType: 'Tableta', brand: 'Apple', model: 'iPad Air 5', problem: 'Batería se agota muy rápido', diagnosis: 'Batería degradada al 62%', accessories: ['Smart Cover', 'Cargador', 'Apple Pencil'], condition: 'Rayones menores trasera', estimatedCost: 600, finalCost: 0, status: 'diagnosis', technician: 'Carlos Técnico', paymentStatus: 'pending', paymentMethod: '', createdAt: '2026-05-12T08:00:00Z', estimatedDelivery: '2026-05-15T18:00:00Z', warranty: 30, notes: '', partsUsed: [], history: [{ status: 'received', date: '2026-05-12T08:00:00Z', user: 'María Recepción' }, { status: 'diagnosis', date: '2026-05-12T10:30:00Z', user: 'Carlos Técnico' }] },
      { id: 'ORD-2026-00004', clientId: 'CLI-4', clientName: 'Laura Martínez', clientPhone: '555-3456', deviceType: 'Laptop', brand: 'HP', model: 'Pavilion 15', problem: 'No enciende, se apagó de repente', diagnosis: '', accessories: ['Cargador'], condition: 'Buen estado', estimatedCost: 0, finalCost: 0, status: 'received', technician: '', paymentStatus: 'pending', paymentMethod: '', createdAt: '2026-05-12T14:00:00Z', estimatedDelivery: '2026-05-16T18:00:00Z', warranty: 30, notes: 'Urgente, lo necesita para trabajo', partsUsed: [], history: [{ status: 'received', date: '2026-05-12T14:00:00Z', user: 'María Recepción' }] },
      { id: 'ORD-2026-00005', clientId: 'CLI-5', clientName: 'Pedro Sánchez', clientPhone: '555-7890', deviceType: 'Celular', brand: 'Xiaomi', model: 'Redmi Note 12', problem: 'Micrófono no funciona en llamadas', diagnosis: 'Micrófono principal dañado', accessories: [], condition: 'Pantalla con protector roto', estimatedCost: 250, finalCost: 250, status: 'delivered', technician: 'Carlos Técnico', paymentStatus: 'paid', paymentMethod: 'transfer', createdAt: '2026-05-05T11:00:00Z', estimatedDelivery: '2026-05-08T18:00:00Z', warranty: 30, notes: '', partsUsed: [], history: [{ status: 'received', date: '2026-05-05T11:00:00Z', user: 'María Recepción' }, { status: 'diagnosis', date: '2026-05-05T15:00:00Z', user: 'Carlos Técnico' }, { status: 'repairing', date: '2026-05-06T08:00:00Z', user: 'Carlos Técnico' }, { status: 'ready', date: '2026-05-07T12:00:00Z', user: 'Carlos Técnico' }, { status: 'delivered', date: '2026-05-08T10:00:00Z', user: 'María Recepción' }] },
      { id: 'ORD-2026-00006', clientId: 'CLI-6', clientName: 'Sofía Hernández', clientPhone: '555-2468', deviceType: 'Celular', brand: 'Samsung', model: 'Galaxy A54', problem: 'Pantalla con líneas verdes', diagnosis: 'Panel AMOLED dañado', accessories: ['Funda'], condition: 'Sin daño físico visible', estimatedCost: 800, finalCost: 800, status: 'delivered', technician: 'Carlos Técnico', paymentStatus: 'paid', paymentMethod: 'card', createdAt: '2026-05-01T09:00:00Z', estimatedDelivery: '2026-05-04T18:00:00Z', warranty: 30, notes: '', partsUsed: ['INV-2'], history: [{ status: 'received', date: '2026-05-01T09:00:00Z', user: 'María Recepción' }, { status: 'diagnosis', date: '2026-05-01T14:00:00Z', user: 'Carlos Técnico' }, { status: 'repairing', date: '2026-05-02T08:00:00Z', user: 'Carlos Técnico' }, { status: 'ready', date: '2026-05-03T16:00:00Z', user: 'Carlos Técnico' }, { status: 'delivered', date: '2026-05-04T11:00:00Z', user: 'María Recepción' }] },
      { id: 'ORD-2026-00007', clientId: 'CLI-7', clientName: 'Miguel Torres', clientPhone: '555-1357', deviceType: 'Consola', brand: 'Nintendo', model: 'Switch OLED', problem: 'Joy-Con drift en ambos controles', diagnosis: 'Joystick analógico desgastado', accessories: ['Dock', 'Cargador'], condition: 'Buen estado general', estimatedCost: 400, finalCost: 400, status: 'delivered', technician: 'Carlos Técnico', paymentStatus: 'paid', paymentMethod: 'cash', createdAt: '2026-04-28T10:00:00Z', estimatedDelivery: '2026-05-01T18:00:00Z', warranty: 30, notes: '', partsUsed: [], history: [{ status: 'received', date: '2026-04-28T10:00:00Z', user: 'María Recepción' }, { status: 'diagnosis', date: '2026-04-28T15:00:00Z', user: 'Carlos Técnico' }, { status: 'repairing', date: '2026-04-29T08:00:00Z', user: 'Carlos Técnico' }, { status: 'ready', date: '2026-04-30T14:00:00Z', user: 'Carlos Técnico' }, { status: 'delivered', date: '2026-05-01T10:00:00Z', user: 'María Recepción' }] }
    ];
    this.saveOrders(orders);

    this.addPayment({ orderId: 'ORD-2026-00005', amount: 250, method: 'transfer', note: 'Pago completo' });
    this.addPayment({ orderId: 'ORD-2026-00006', amount: 800, method: 'card', note: 'Pago completo' });
    this.addPayment({ orderId: 'ORD-2026-00007', amount: 400, method: 'cash', note: 'Pago completo' });
    this.addPayment({ orderId: 'ORD-2026-00002', amount: 200, method: 'cash', note: 'Anticipo' });

    this._set('seeded_v2', true);
  },

  // ===== EXPORT ALL DATA =====
  exportAllData() {
    const data = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key.startsWith(this._prefix)) {
        data[key.replace(this._prefix, '')] = JSON.parse(localStorage.getItem(key));
      }
    }
    return data;
  },

  // ===== RESET =====
  resetAll() {
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key.startsWith(this._prefix)) keys.push(key);
    }
    keys.forEach(k => localStorage.removeItem(k));
  }
};

// Seed on load
DB.seedData();
