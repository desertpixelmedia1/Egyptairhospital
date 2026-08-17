function showToast(message, type = 'info') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  const icons = { success: 'fas fa-check-circle', error: 'fas fa-times-circle', warning: 'fas fa-exclamation-triangle', info: 'fas fa-info-circle' };
  toast.innerHTML = `<i class="${icons[type] || icons.info}"></i><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateX(50px)'; setTimeout(() => toast.remove(), 300); }, 3500);
}

function showLoading(containerId) {
  const el = document.getElementById(containerId);
  if (el) el.innerHTML = '<div class="loading-spinner"><div class="spinner"></div></div>';
}

function hideLoading(containerId) {
  const el = document.getElementById(containerId);
  if (el) el.innerHTML = '';
}

function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatTime(timeStr) {
  if (!timeStr) return '';
  const [h, m] = timeStr.split(':');
  const hr = parseInt(h);
  const ampm = hr >= 12 ? 'PM' : 'AM';
  const hr12 = hr % 12 || 12;
  return `${hr12}:${m} ${ampm}`;
}

function confirmAction(message) {
  return new Promise(resolve => {
    let overlay = document.getElementById('confirmOverlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'confirmOverlay';
      overlay.className = 'modal-overlay confirm-dialog';
      overlay.innerHTML = `
        <div class="modal">
          <div class="modal-body" style="padding:32px 24px;">
            <div class="confirm-icon"><i class="fas fa-exclamation-triangle"></i></div>
            <h3 style="margin-bottom:8px;color:var(--text-dark);">Are you sure?</h3>
            <p id="confirmMessage" style="color:var(--text-muted);font-size:14px;"></p>
          </div>
          <div class="modal-footer" style="justify-content:center;">
            <button class="btn btn-outline" id="confirmCancel">Cancel</button>
            <button class="btn btn-danger" id="confirmOk">Delete</button>
          </div>
        </div>`;
      document.body.appendChild(overlay);
    }
    document.getElementById('confirmMessage').textContent = message;
    overlay.classList.add('active');
    const cleanup = () => { overlay.classList.remove('active'); };
    document.getElementById('confirmCancel').onclick = () => { cleanup(); resolve(false); };
    document.getElementById('confirmOk').onclick = () => { cleanup(); resolve(true); };
    overlay.onclick = (e) => { if (e.target === overlay) { cleanup(); resolve(false); } };
  });
}

function checkAuth() {
  return new Promise((resolve) => {
    if (sessionStorage.getItem('loggedIn')) {
      resolve({ uid: 'biomed', email: 'biomed', role: 'admin', name: 'biomed' });
    } else {
      window.location.href = 'index.html';
      resolve(null);
    }
  });
}

function isAdmin(user) {
  return user && user.role === 'admin';
}

function initSidebar() {
  const toggle = document.querySelector('.menu-toggle');
  const sidebar = document.querySelector('.sidebar');
  const overlay = document.querySelector('.sidebar-overlay');
  if (toggle && sidebar) {
    toggle.addEventListener('click', () => { sidebar.classList.toggle('open'); overlay && overlay.classList.toggle('active'); });
  }
  if (overlay) {
    overlay.addEventListener('click', () => { sidebar.classList.remove('open'); overlay.classList.remove('active'); });
  }
  const currentPage = window.location.pathname.split('/').pop();
  document.querySelectorAll('.sidebar-nav a').forEach(a => {
    const href = a.getAttribute('href');
    if (href === currentPage || (currentPage === '' && href === 'dashboard.html')) {
      a.classList.add('active');
    }
  });
}

function setUserInfo(user) {
  const nameEl = document.getElementById('userName');
  const roleEl = document.getElementById('userRole');
  const avatarEl = document.getElementById('userAvatar');
  if (nameEl) nameEl.textContent = user.name;
  if (roleEl) roleEl.textContent = user.role === 'admin' ? 'Administrator' : 'Medical Representative';
  if (avatarEl) avatarEl.textContent = user.name.charAt(0).toUpperCase();

  document.querySelectorAll('.admin-only').forEach(el => {
    el.style.display = user.role === 'admin' ? '' : 'none';
  });
  document.querySelectorAll('.rep-only').forEach(el => {
    el.style.display = user.role === 'representative' ? '' : 'none';
  });
}

function handleLogout() {
  sessionStorage.removeItem('loggedIn');
  window.location.href = 'index.html';
}
