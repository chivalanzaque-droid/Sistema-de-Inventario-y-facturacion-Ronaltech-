/* ===== MAIN APPLICATION - RonalTech ===== */
const App = {
  currentUser: null,
  activeModule: 'dashboard',
  isSidebarCollapsed: false,

  init() {
    // Check for direct order lookup in URL
    const urlParams = new URLSearchParams(window.location.search);
    const orderId = urlParams.get('order');
    if (orderId) {
      PublicStatus.render(orderId);
      return;
    }

    // Check session
    const session = DB.getSession();
    if (session) {
      this.currentUser = session;
      this.renderApp();
    } else {
      this.renderLogin();
    }

    // Notifications refresh
    setInterval(() => this.updateNotificationsCount(), 30000);
  },

  renderLogin() {
    this.currentUser = null;
    DB.clearSession();
    document.getElementById('app').innerHTML = `
      <div class="login-page">
        <div class="login-bg"></div>
        <div class="login-particles" id="login-particles"></div>
        <div class="login-card">
          <div class="logo-section">
            <div class="logo-container" style="align-items:center;margin-bottom:1.5rem">
              <img class="brand-logo brand-logo-login" src="assets/logo-ronaltech.png" alt="RonalTech — Servicio Técnico Especializado">
            </div>
          </div>
          <form class="login-form" id="login-form" onsubmit="App.handleLogin(event)">
            <div class="form-group">
              <label>Usuario</label>
              <input type="text" id="login-username" placeholder="Ingresa tu usuario" required autofocus>
            </div>
            <div class="form-group">
              <label>Contraseña</label>
              <input type="password" id="login-password" placeholder="••••••••" required>
            </div>
            <button type="submit" class="btn-login">Iniciar Sesión</button>
          </form>
          <div class="login-demo-info">
            <p>Datos de acceso Demo:</p>
            <div class="demo-credentials">
              <span class="demo-cred" onclick="App.fillLogin('admin','admin123')">Admin</span>
              <span class="demo-cred" onclick="App.fillLogin('carlos','tech123')">Técnico</span>
              <span class="demo-cred" onclick="App.fillLogin('maria','rec123')">Recepción</span>
            </div>
          </div>
          <div style="text-align:center;margin-top:1.5rem">
            <a href="#" onclick="PublicStatus.render()" style="font-size:0.75rem;color:var(--text-muted);text-decoration:underline">Consultar estado de equipo</a>
          </div>
        </div>
      </div>
    `;
    Particles.init(document.getElementById('login-particles'));
    this.applyTheme(DB.getTheme());
  },

  fillLogin(u, p) {
    document.getElementById('login-username').value = u;
    document.getElementById('login-password').value = p;
  },

  handleLogin(e) {
    e.preventDefault();
    const u = document.getElementById('login-username').value;
    const p = document.getElementById('login-password').value;
    const user = DB.getUserByUsername(u);

    if (user && user.password === p) {
      if (!user.active) { Toast.show('Tu cuenta está desactivada', 'error'); return; }
      this.currentUser = user;
      DB.saveSession(user);
      Toast.show(`¡Bienvenido, ${user.name}!`, 'success');
      Particles.destroy();
      this.renderApp();
    } else {
      Toast.show('Usuario o contraseña incorrectos', 'error');
    }
  },

  renderApp() {
    const s = DB.getSettings();
    document.getElementById('app').innerHTML = `
      <aside class="sidebar" id="sidebar">
        <div class="sidebar-header">
          <div class="logo-container">
            <img class="brand-logo brand-logo-sidebar" src="assets/logo-ronaltech.png" alt="RonalTech">
          </div>
        </div>
        <nav class="sidebar-nav">
          <div class="nav-section-title">Principal</div>
          <div class="nav-item" id="nav-dashboard" onclick="App.navigate('dashboard')">${Icons.dashboard}<span>Dashboard</span></div>
          <div class="nav-item" id="nav-orders" onclick="App.navigate('orders')">${Icons.orders}<span>Órdenes</span></div>
          <div class="nav-item" id="nav-clients" onclick="App.navigate('clients')">${Icons.clients}<span>Clientes</span></div>
          
          <div class="nav-section-title">Operaciones</div>
          <div class="nav-item" id="nav-inventory" onclick="App.navigate('inventory')">${Icons.inventory}<span>Inventario</span></div>
          <div class="nav-item" id="nav-billing" onclick="App.navigate('billing')">${Icons.billing}<span>Facturación</span></div>
          <div class="nav-item" id="nav-warranty" onclick="App.navigate('warranty')">${Icons.warranty}<span>Garantías</span></div>
          
          <div class="nav-section-title">Sistema</div>
          <div class="nav-item" id="nav-reports" onclick="App.navigate('reports')">${Icons.reports}<span>Reportes</span></div>
          <div class="nav-item" id="nav-settings" onclick="App.navigate('settings')">${Icons.settings}<span>Configuración</span></div>
        </nav>
        <div class="sidebar-footer">
          <div class="nav-item" onclick="App.handleLogout()">${Icons.logout}<span>Cerrar Sesión</span></div>
        </div>
      </aside>

      <div class="main-wrapper" id="main-wrapper">
        <header class="header">
          <div class="header-left">
            <button class="btn-collapse" onclick="App.toggleSidebar()">${Icons.menu}</button>
            <h2 class="page-title" id="page-title">Dashboard</h2>
          </div>
          <div class="header-right">
            <button class="header-icon-btn theme-toggle" onclick="App.toggleTheme()" title="Cambiar Tema">${Icons.moon}</button>
            <div style="position:relative">
              <button class="header-icon-btn" onclick="App.toggleNotifPanel()">${Icons.bell}<span class="notif-count" id="notif-badge" style="display:none">0</span></button>
              <div class="notif-panel" id="notif-panel" style="display:none"></div>
            </div>
            <div class="user-menu">
              <div class="user-avatar">${this.currentUser.avatar}</div>
              <div class="user-info">
                <span class="user-name">${this.currentUser.name}</span>
                <span class="user-role">${Utils.roleLabel(this.currentUser.role)}</span>
              </div>
            </div>
          </div>
        </header>
        <main class="main-content" id="main-content"></main>
      </div>
      <div class="sidebar-overlay" id="sidebar-overlay" onclick="App.toggleSidebar()"></div>
    `;

    this.applyTheme(DB.getTheme());
    this.navigate(this.activeModule);
    this.updateNotificationsCount();
  },

  navigate(module) {
    this.activeModule = module;
    const content = document.getElementById('main-content');
    content.style.opacity = '0';
    content.style.transform = 'translateY(10px)';

    // Update Sidebar
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    document.getElementById(`nav-${module}`)?.classList.add('active');
    
    const titles = { dashboard: 'Dashboard', orders: 'Órdenes de Reparación', clients: 'Base de Datos de Clientes', inventory: 'Inventario y Refacciones', billing: 'Gestión de Facturación', reports: 'Reportes y Analítica', settings: 'Configuración del Sistema', warranty: 'Control de Garantías' };
    document.getElementById('page-title').textContent = titles[module] || module;

    setTimeout(() => {
      try {
        switch(module) {
          case 'dashboard': Dashboard.render(); break;
          case 'orders': Orders.render(); break;
          case 'clients': Clients.render(); break;
          case 'inventory': Inventory.render(); break;
          case 'billing': Billing.render(); break;
          case 'reports': Reports.render(); break;
          case 'warranty': Warranty.render(); break;
          case 'settings': Settings.render(); break;
        }
      } catch (err) {
        console.error(`Error rendering module ${module}:`, err);
        content.innerHTML = `
          <div class="empty-state" style="padding:4rem;text-align:center">
            <div style="font-size:3rem;margin-bottom:1rem">⚠️</div>
            <h3>Error al cargar el módulo</h3>
            <p style="color:var(--text-muted);margin:1rem 0">Ocurrió un error inesperado al intentar mostrar esta sección.</p>
            <button class="btn btn-primary" onclick="location.reload()">Recargar Aplicación</button>
            <div style="margin-top:2rem;padding:1rem;background:rgba(255,0,0,0.1);border-radius:8px;font-family:monospace;font-size:0.8rem;text-align:left;overflow:auto;max-width:600px;margin-left:auto;margin-right:auto">
              ${err.message}
            </div>
          </div>
        `;
      }
      content.style.opacity = '1';
      content.style.transform = 'translateY(0)';
      
      // Close mobile sidebar if open
      if (window.innerWidth <= 768) {
        document.getElementById('sidebar').classList.remove('mobile-open');
        document.getElementById('sidebar-overlay').classList.remove('active');
      }
    }, 200);
  },

  toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const wrapper = document.getElementById('main-wrapper');
    const overlay = document.getElementById('sidebar-overlay');

    if (window.innerWidth <= 768) {
      sidebar.classList.toggle('mobile-open');
      overlay.classList.toggle('active');
    } else {
      this.isSidebarCollapsed = !this.isSidebarCollapsed;
      sidebar.classList.toggle('collapsed');
      wrapper.classList.toggle('collapsed');
    }
  },

  toggleTheme() {
    const current = DB.getTheme();
    const next = current === 'dark' ? 'light' : 'dark';
    DB.saveTheme(next);
    this.applyTheme(next);
  },

  applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const btn = document.querySelector('.theme-toggle');
    if (btn) btn.innerHTML = theme === 'dark' ? Icons.sun : Icons.moon;
  },

  updateNotificationsCount() {
    const count = DB.getUnreadCount();
    const badge = document.getElementById('notif-badge');
    if (badge) {
      badge.textContent = count;
      badge.style.display = count > 0 ? 'flex' : 'none';
    }
  },

  toggleNotifPanel() {
    const panel = document.getElementById('notif-panel');
    if (panel.style.display === 'none') {
      const notifs = DB.getNotifications();
      panel.innerHTML = `
        <div class="notif-panel-header">
          <h4>Notificaciones</h4>
          <button class="btn btn-secondary btn-sm" onclick="App.markAllRead()">Marcar todo como leído</button>
        </div>
        ${notifs.length === 0 ? '<div style="padding:2rem;text-align:center;color:var(--text-muted);font-size:0.85rem">No hay notificaciones</div>' : 
          notifs.map(n => `
            <div class="notif-item ${n.read ? '' : 'unread'}" onclick="App.handleNotifClick('${n.id}','${n.orderId}')">
              <p class="notif-message">${n.message}</p>
              <p class="notif-time">${Utils.formatDateTime(n.date)}</p>
            </div>
          `).join('')}
      `;
      panel.style.display = 'block';
    } else {
      panel.style.display = 'none';
    }
  },

  markAllRead() {
    DB.markAllNotificationsRead();
    this.updateNotificationsCount();
    this.toggleNotifPanel();
  },

  handleNotifClick(id, orderId) {
    DB.markNotificationRead(id);
    this.updateNotificationsCount();
    document.getElementById('notif-panel').style.display = 'none';
    if (orderId) {
      this.navigate('orders');
      setTimeout(() => Orders.viewOrder(orderId), 300);
    }
  },

  handleLogout() {
    if (confirm('¿Cerrar sesión?')) {
      this.renderLogin();
    }
  }
};

// Start the app
window.onload = async () => {
  await DB.syncFromServer();
  App.init();
  DB.startAutoSync();
};
