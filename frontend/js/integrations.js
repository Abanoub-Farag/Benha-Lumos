/* Page adapters for the existing non-donation Lumos screens. */
(() => {
  const path = decodeURIComponent(location.pathname).toLowerCase();
  const page = path.split('/').pop().replace(/\.html$/, '');
  const publicPages = ['lumos-home', 'lumos-login', 'lumos-signup', 'lumos-reset-password'];
  const adminPage = /admin-dashboard|admin-profile|admin_dashboard|admin-manage|manage-users|manage-volunteer|manage-help-requests/.test(page);
  if (!publicPages.includes(page) && !window.auth?.requireAuth()) return;
  if (adminPage && !window.auth?.requireRole('admin')) return;

  const api = window.apiFetch;
  const user = window.auth?.getUser();
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const data = result => result?.data ?? result;
  const arr = result => Array.isArray(data(result)) ? data(result) : [];
  const notice = (host, message, isError = false) => {
    if (!host) return;
    let el = host.querySelector('[data-api-notice]');
    if (!el) { el = document.createElement('p'); el.dataset.apiNotice = 'true'; host.prepend(el); }
    el.className = isError ? 'text-danger small' : 'text-success small'; el.textContent = message;
  };

  document.querySelectorAll('.section-heading h2').forEach(el => { if (user) el.textContent = `Welcome, ${user.name || user.email}`; }); if (page === 'dashboard' || page === 'admin-dashboard') {
    document.querySelectorAll('.section-heading h2').forEach(el => {
      if (user) {
        el.textContent = `Welcome, ${user.name || user.email}`;
      }
    });
  } document.querySelectorAll('[data-lumos-user]').forEach(el => { if (user) el.textContent = user.name || user.email; });
  document.querySelectorAll('.btn-logout, [data-lumos-logout]').forEach(el => el.addEventListener('click', e => { e.preventDefault(); window.auth.logout(); }));

  if (page.includes('dashboard')) initDashboard();
  if (page === 'profile') initProfile();
  if (page === 'notifications') initNotifications();
  if (page.includes('volunteer')) initVolunteer();
  if (page === 'manage-users') initUsers();
  if (page === 'manage-help-requests') initAdminRequests();
  if (page === 'users-manage') initMyRequests();


  async function initDashboard() {
    const admin = adminPage;
    const main = document.querySelector('main');

    // Find a panel by its visible heading.
    const findPanel = (title) =>
      [...document.querySelectorAll('.panel-title')]
        .find(el => el.textContent.trim().toLowerCase() === title.toLowerCase())
        ?.closest('.panel-card');

    // Format dates safely.
    const formatDate = (value) => {
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return '—';

      return date.toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
    };

    const formatTimeAgo = (value) => {
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return '';

      const seconds = Math.round((date.getTime() - Date.now()) / 1000);
      const abs = Math.abs(seconds);

      if (abs < 60) return 'Just now';

      const units = [
        ['day', 86400],
        ['hour', 3600],
        ['minute', 60]
      ];

      const [unit, divisor] = units.find(([, size]) => abs >= size);
      const amount = Math.round(seconds / divisor);

      if (Math.abs(amount) >= 7 && unit === 'day') {
        return formatDate(value);
      }

      return new Intl.RelativeTimeFormat(undefined, {
        numeric: 'auto'
      }).format(amount, unit);
    };

    const renderActivities = (panel, activities) => {
      if (!panel) return;

      // Remove only the existing activity items.
      [...panel.children]
        .filter(el => el.classList.contains('panel-item'))
        .forEach(el => el.remove());

      const link = panel.querySelector('.stat-link');

      if (!activities.length) {
        const empty = document.createElement('p');
        empty.className = 'text-muted small';
        empty.textContent = 'No recent activities.';
        link
          ? panel.insertBefore(empty, link)
          : panel.appendChild(empty);
        return;
      }

      const icons = {
        donation: ['fa-gift', 'green'],
        help_request: ['fa-shield-halved', 'yellow'],
        volunteer: ['fa-user-check', 'blue']
      };

      const html = activities.map(item => {
        const [icon, color] = icons[item.type] || ['fa-clock', 'blue'];

        return `
        <div class="panel-item">
          <div class="icon-box small ${color}">
            <i class="fa-solid ${icon}"></i>
          </div>
          <div>
            <p class="item-title">${esc(item.title || 'Activity')}</p>
            <p class="item-time">
              ${esc(item.status ? item.status.replace(/_/g, ' ') : '')}
              ${item.date ? ` · ${esc(formatTimeAgo(item.date))}` : ''}
            </p>
          </div>
        </div>
      `;
      }).join('');

      link
        ? link.insertAdjacentHTML('beforebegin', html)
        : panel.insertAdjacentHTML('beforeend', html);
    };

    try {
      const response = await api(`/dashboard/${admin ? 'admin' : 'user'}`);
      const result = data(response) || {};
      const stats = result.stats || result;

      // 1. Statistics cards.
      const cards = [...document.querySelectorAll('.stat-card')];

      const values = admin
        ? [
          stats.pendingRequests ?? 0,
          stats.totalUsers ?? 0,
          `${Number(stats.totalDonations || 0).toLocaleString()} EGP`,
          stats.activeCampaigns ?? 0
        ]
        : [
          stats.donations?.total ?? 0,
          stats.helpRequests?.total ?? 0,
          stats.volunteerApplications ?? 0,
          stats.ongoingCampaigns ?? 0
        ];

      cards.forEach((card, index) => {
        const value = card.querySelector('.stat-number');
        if (value && values[index] !== undefined) {
          value.textContent = values[index];
        }
      });

      // 2. Recent activities.
      const activities = admin
        ? (Array.isArray(result.recentActivity) ? result.recentActivity : [])
        : (Array.isArray(result.recentActivities) ? result.recentActivities : []);

      renderActivities(
        findPanel(admin ? 'Recent Activity' : 'Recent Activities'),
        activities
      );

      // 3. Admin pending requests.
      if (admin) {
        const tbody = document.querySelector('.admin-table tbody');

        if (tbody) {
          const requests = Array.isArray(result.pendingRequestsList)
            ? result.pendingRequestsList
            : [];

          const statusClasses = [
            'pending',
            'approved',
            'in-progress',
            'completed',
            'rejected',
            'cancelled'
          ];

          tbody.innerHTML = requests.length
            ? requests.map(request => {
              const status = String(request.status || 'pending')
                .toLowerCase()
                .replace(/_/g, '-');

              const safeStatus = statusClasses.includes(status)
                ? status
                : 'pending';

              return `
                <tr>
                  <td><strong>${esc(request.title)}</strong></td>
                  <td>
                    <span class="category-tag">
                      ${esc(request.category)}
                    </span>
                  </td>
                  <td>${esc(request.region)}</td>
                  <td>${esc(formatDate(request.createdAt))}</td>
                  <td>
                    <span class="status-badge ${safeStatus}">
                      <i class="fa-regular fa-clock"></i>
                      ${esc(status.replace(/-/g, ' '))}
                    </span>
                  </td>
                  <td class="text-end">—</td>
                </tr>
              `;
            }).join('')
            : `
              <tr>
                <td colspan="6" class="text-center text-muted">
                  No pending requests.
                </td>
              </tr>
            `;
        }

        // 4. Campaign progress.
        const campaignPanel = findPanel('Campaign Progress');

        if (campaignPanel) {
          [...campaignPanel.children]
            .filter(el => el.classList.contains('progress-item'))
            .forEach(el => el.remove());

          const campaigns = Array.isArray(result.campaignProgress)
            ? result.campaignProgress
            : [];

          if (!campaigns.length) {
            const empty = document.createElement('p');
            empty.className = 'text-muted small';
            empty.textContent = 'No active campaigns.';
            campaignPanel.appendChild(empty);
          } else {
            const html = campaigns.map(campaign => {
              const rawPercentage = Number(campaign.percentage);
              const percentage = Number.isFinite(rawPercentage)
                ? Math.max(0, rawPercentage)
                : 0;
              const barWidth = Math.min(percentage, 100);

              return `
              <div class="progress-item">
                <div class="progress-top">
                  <span>${esc(campaign.title)}</span>
                  <strong>${Math.round(percentage)}%</strong>
                </div>
                <div class="progress goal-progress">
                  <div
                    class="progress-bar"
                    style="width: ${barWidth}%"
                  ></div>
                </div>
              </div>
            `;
            }).join('');

            campaignPanel.insertAdjacentHTML('beforeend', html);
          }
        }
      }
    } catch (error) {
      notice(
        main,
        `Dashboard could not be loaded: ${error.message}`,
        true
      );
    }
  }


  async function initProfile() {
    const main = document.querySelector('#about');
    if (!main) return;
    try {
      const profile = data(await api('/profile/me'));
      const preferences = profile.preferences || {};
      if (preferences.emailNotifications !== undefined) document.querySelector('#switchEmail').checked = preferences.emailNotifications;
      if (preferences.campaignReminders !== undefined) document.querySelector('#switchReminders').checked = preferences.campaignReminders;
      if (preferences.isPublic !== undefined) document.querySelector('#switchPublic').checked = preferences.isPublic;
      const rows = [...main.querySelectorAll('.info-row')];
      [profile.name, profile.email, profile.phone || '—', profile.region || '—'].forEach((value, i) => { const dd = rows[i]?.querySelector('dd'); if (dd) dd.textContent = value; });
      const profileCard = main.querySelector('.profile-card');
      if (profileCard && !profileCard.querySelector('[data-profile-edit]')) {
        const form = document.createElement('form'); form.dataset.profileEdit = 'true'; form.hidden = true; form.className = 'mt-3';
        form.innerHTML = `<label class="form-label">Full name<input class="form-control" name="name" required minlength="2" value="${esc(profile.name)}"></label><label class="form-label mt-2">Phone<input class="form-control" name="phone" value="${esc(profile.phone || '')}"></label><label class="form-label mt-2">Region<input class="form-control" name="region" value="${esc(profile.region || '')}"></label><button class="btn btn-primary mt-3" type="submit">Save profile</button>`;
        profileCard.append(form);
        const edit = profileCard.querySelector('a[data-bs-target="#settings"]');
        edit?.addEventListener('click', event => { event.preventDefault(); form.hidden = !form.hidden; });
        form.addEventListener('submit', async event => {
          event.preventDefault(); const body = Object.fromEntries(new FormData(form));
          try { const updated = data(await api('/profile/me', { method: 'PUT', body })); profile.name = updated.name; profile.phone = updated.phone; profile.region = updated.region;[profile.name, profile.email, profile.phone || '—', profile.region || '—'].forEach((value, i) => { const dd = rows[i]?.querySelector('dd'); if (dd) dd.textContent = value; }); if (user) { user.name = updated.name; localStorage.setItem('user', JSON.stringify(user)); } notice(form, 'Profile saved.'); }
          catch (error) { notice(form, error.message, true); }
        });
      }
      
      const stats = profile.stats || {};
      [...main.querySelectorAll('.impact-box strong')].forEach((el, i) => { const values = [stats.campaignsSupported, stats.requestsSupported, stats.volunteerActivities]; if (values[i] !== undefined) el.textContent = values[i]; });
      const activity = document.querySelector('#activity');
      if (activity && profile.recentActivity) {
        const items = [...activity.querySelectorAll('tbody tr')];
        profile.recentActivity.forEach((item, i) => { if (items[i]) { const cells = items[i].querySelectorAll('td'); if (cells[0]) cells[0].textContent = item.title; if (cells[1]) cells[1].textContent = item.status; } });
      }
      const save = document.querySelector('#settings button');
      save?.addEventListener('click', async () => {
        const body = { emailNotifications: document.querySelector('#switchEmail')?.checked, campaignReminders: document.querySelector('#switchReminders')?.checked, isPublic: document.querySelector('#switchPublic')?.checked };
        try { await api('/profile/me/preferences', { method: 'PUT', body }); notice(document.querySelector('#settings'), 'Settings saved.'); }
        catch (error) { notice(document.querySelector('#settings'), error.message, true); }
      });
    } catch (error) { notice(main, `Profile could not be loaded: ${error.message}`, true); }
  }

  async function initNotifications() {
    const host = document.querySelector('#tab-all');
    if (!host) return;
    host.innerHTML = '<p class="text-muted">Loading notifications…</p>';
    try {
      let notifications = arr(await api('/notifications'));
      const search = document.querySelector('input[aria-label="Search notifications"]');
      const render = () => {
        const q = (search?.value || '').toLowerCase();
        const filtered = notifications.filter(n => `${n.title} ${n.message}`.toLowerCase().includes(q));
        host.innerHTML = filtered.length ? filtered.map(n => `<article class="notification-card ${n.isRead ? 'read' : 'unread'}" data-notification="${esc(n.id)}"><div><strong>${esc(n.title || 'Notification')}</strong><p>${esc(n.message || '')}</p><small>${n.isRead ? 'Read' : 'Unread'} · ${esc(new Date(n.createdAt).toLocaleString())}</small></div><button class="btn btn-sm btn-outline-primary" data-read="${esc(n.id)}" ${n.isRead ? 'disabled' : ''}>Mark read</button><button class="btn btn-sm btn-outline-danger" data-delete="${esc(n.id)}">Delete</button></article>`).join('') : '<p class="text-muted">No notifications to show.</p>';
        const unread = notifications.filter(n => !n.isRead);
        const unreadHost = document.querySelector('#tab-unread');
        if (unreadHost) unreadHost.innerHTML = unread.map(n => `<p>${esc(n.title)} — ${esc(n.message)}</p>`).join('') || '<p class="text-muted">You are all caught up.</p>';
      };
      render(); search?.addEventListener('input', render);
      host.addEventListener('click', async e => {
        const id = e.target.dataset.read || e.target.dataset.delete;
        if (!id) return;
        try {
          if (e.target.dataset.read) { await api(`/notifications/${id}/read`, { method: 'PATCH' }); notifications = notifications.map(n => n.id == id ? { ...n, isRead: true } : n); }
          else { await api(`/notifications/${id}`, { method: 'DELETE' }); notifications = notifications.filter(n => n.id != id); }
          render();
        } catch (error) { notice(host, error.message, true); }
      });
      document.querySelector('#markAllReadModal [data-bs-dismiss="modal"]')?.addEventListener('click', async () => {
        try { await Promise.all(notifications.filter(n => !n.isRead).map(n => api(`/notifications/${n.id}/read`, { method: 'PATCH' }))); notifications = notifications.map(n => ({ ...n, isRead: true })); render(); }
        catch (error) { notice(host, error.message, true); }
      });
    } catch (error) { host.innerHTML = `<p class="text-danger">${esc(error.message)}</p>`; }
  }

  async function initVolunteer() {
    // The manage-volunteer page has its own controller (volunteer-management.js).
    if (page.includes('manage-volunteer')) return;

    const list = document.querySelector('.opps-list');
    if (list && page.includes('opportunities') && !page.includes('applications') && !page.includes('manage')) {
      const form = document.querySelector('#opportunityFilters');
      const draw = async () => {
        list.innerHTML = '<p class="text-muted">Loading opportunities…</p>';
        try {
          const q = new URLSearchParams({ q: document.querySelector('#filterSearch')?.value || '', category: document.querySelector('#filterCategory')?.value || '', location: document.querySelector('#filterLocation')?.value || '' });
          const rows = arr(await api(`/volunteers/opportunities?${q}`));
          document.querySelector('.results-count')?.replaceChildren(document.createTextNode(`${rows.length} opportunities`));
          list.innerHTML = rows.length ? rows.map(o => `<article class="opp-card"><div class="opp-thumb thumb-community" aria-hidden="true"><i class="fa-solid fa-hands-helping"></i></div><div class="opp-body"><h3 class="opp-title"><a href="volunteer-details.html?id=${encodeURIComponent(o.id)}">${esc(o.title)}</a></h3><span class="opp-badge badge-community">${esc(o.category)}</span><ul class="opp-meta"><li>${esc(o.location || o.opportunityType)}</li><li>${esc(o.spotsLeft)} spots left</li></ul></div><a class="btn-apply" href="volunteer-details.html?id=${encodeURIComponent(o.id)}">View / Apply</a></article>`).join('') : '<p class="text-muted">No opportunities match these filters.</p>';
        } catch (error) { list.innerHTML = `<p class="text-danger">${esc(error.message)}</p>`; }
      };
      form?.addEventListener('input', draw); form?.addEventListener('change', draw); form?.addEventListener('reset', () => setTimeout(draw));
      draw();
    }
    const detailForm = document.querySelector('#application-form form');
    if (detailForm) {
      const opportunityId = new URLSearchParams(location.search).get('id');
      if (user) { document.querySelector('#app-name').value = user.name || ''; document.querySelector('#app-email').value = user.email || ''; }
      if (opportunityId) {
        try {
          const opportunity = data(await api(`/volunteers/opportunities/${encodeURIComponent(opportunityId)}`));
          const setText = (selector, text) => { const el = document.querySelector(selector); if (el && text !== undefined && text !== null && text !== '') el.textContent = text; };
          setText('#oppTitle', opportunity.title);
          setText('#oppCode', `VOL-2026-${String(opportunity.id).padStart(3, '0')}`);
          const meta = document.querySelector('#oppMeta');
          if (meta) meta.innerHTML = `<i class="fa-solid fa-location-dot"></i> ${esc(opportunity.location || 'Egypt')} · ${esc(opportunity.opportunityType || 'on-site')}`;
          setText('#oppSchedule', [opportunity.startDate, opportunity.endDate].filter(Boolean).join(' – '));
          setText('#oppCapacity', `${opportunity.spotsLeft} of ${opportunity.spotsTotal} places left`);
          const timeRow = document.querySelector('#oppTimeRow'); if (timeRow) timeRow.hidden = true;
          const deadlineRow = document.querySelector('#oppDeadlineRow'); if (deadlineRow) deadlineRow.hidden = true;
          document.querySelector('.page-header h1, .details-main h1')?.replaceChildren(document.createTextNode(opportunity.title));
          const about = document.querySelector('.details-section p'); if (about) about.textContent = opportunity.description;
          const staticNote = detailForm.parentElement.querySelector('.static-note'); if (staticNote) staticNote.textContent = `${opportunity.spotsLeft} places available · ${opportunity.status}`;
        } catch (error) { notice(detailForm.parentElement, error.message, true); }
      }
      detailForm.addEventListener('submit', async e => {
        e.preventDefault(); const button = detailForm.querySelector('[type="submit"]'); button.disabled = true;
        try { if (!opportunityId) throw new Error('This opportunity link is missing its ID.'); await api(`/volunteers/opportunities/${encodeURIComponent(opportunityId)}/apply`, { method: 'POST', body: { phone: user?.phone || null, notes: document.querySelector('#app-message').value } }); notice(detailForm.parentElement, 'Your application was submitted.'); }
        catch (error) { notice(detailForm.parentElement, error.message, true); }
        finally { button.disabled = false; }
      });
    }
    const manageForm = document.querySelector('#create-opportunity form') || document.querySelector('#create-opportunity');
    if (manageForm) manageForm.addEventListener('submit', async e => {
      e.preventDefault(); const v = id => document.getElementById(id)?.value || '';
      try {
        await api('/volunteers/opportunities', { method: 'POST', body: { title: v('opp-title'), category: v('opp-category'), description: v('opp-description'), location: v('opp-location'), opportunityType: v('opp-type'), startDate: v('opp-start'), endDate: v('opp-end') || null, spotsTotal: Number(v('opp-capacity') || 10) } });
        notice(manageForm, 'Opportunity created.'); manageForm.reset();
      } catch (error) { notice(manageForm, error.message, true); }
    });
    if (page.includes('manage-volunteer')) {
      const tables = [...document.querySelectorAll('table tbody')];
      try {
        const [opportunities, applications] = await Promise.all([
          api('/volunteers/opportunities?status=all'), api('/volunteers/applications?status=all')
        ]);
        const oppRows = arr(opportunities), appRows = arr(applications);
        if (tables[0]) {
          tables[0].innerHTML = oppRows.map(o => `<tr><td><div class="opportunity-cell"><div><strong>${esc(o.title)}</strong><small>${esc(o.category)} · ${esc(o.opportunityType)}</small></div></div></td><td>${o.applicationsCount || 0} applicants</td><td>${esc(o.endDate || '—')}</td><td><span class="status-pill">${esc(o.status)}</span></td><td><div class="table-actions"><a href="volunteer-details.html?id=${encodeURIComponent(o.id)}" aria-label="View opportunity">View</a><button type="button" data-opportunity-status="${esc(o.id)}" data-next-status="${o.status === 'open' ? 'closed' : 'open'}">${o.status === 'open' ? 'Close' : 'Publish'}</button></div></td></tr>`).join('') || '<tr><td colspan="5">No volunteer opportunities yet.</td></tr>';
          tables[0].addEventListener('click', async e => {
            const button = e.target.closest('[data-opportunity-status]'); if (!button) return;
            try { await api(`/volunteers/opportunities/${button.dataset.opportunityStatus}/status`, { method: 'PATCH', body: { status: button.dataset.nextStatus } }); button.closest('tr').querySelector('.status-pill').textContent = button.dataset.nextStatus; button.dataset.nextStatus = button.dataset.nextStatus === 'open' ? 'closed' : 'open'; button.textContent = button.dataset.nextStatus === 'closed' ? 'Close' : 'Publish'; }
            catch (error) { notice(tables[0].parentElement, error.message, true); }
          });
        }
        if (tables[1]) {
          tables[1].innerHTML = appRows.map(a => `<tr><td><div class="opportunity-cell"><div><strong>${esc(a.applicant?.name || 'Applicant')}</strong><small>${esc(a.applicant?.email || '')}</small></div></div></td><td>${esc(a.opportunity?.title)}</td><td>${esc(new Date(a.appliedAt).toLocaleDateString())}</td><td><span class="status-pill">${esc(a.status)}</span></td><td><div class="applicant-actions"><button type="button" data-application-status="${esc(a.id)}" data-status="accepted" ${a.status === 'accepted' ? 'disabled' : ''}>Approve</button><button type="button" data-application-status="${esc(a.id)}" data-status="rejected" ${a.status === 'rejected' ? 'disabled' : ''}>Reject</button></div></td></tr>`).join('') || '<tr><td colspan="5">No volunteer applications yet.</td></tr>';
          tables[1].addEventListener('click', async e => {
            const button = e.target.closest('[data-application-status]'); if (!button) return;
            try { const changed = data(await api(`/volunteers/applications/${button.dataset.applicationStatus}/status`, { method: 'PATCH', body: { status: button.dataset.status } })); const row = button.closest('tr'); row.querySelector('.status-pill').textContent = changed.status; row.querySelectorAll('button').forEach(b => b.disabled = b.dataset.status === changed.status); }
            catch (error) { notice(tables[1].parentElement, error.message, true); }
          });
        }
      } catch (error) { notice(document.querySelector('#applicants') || document.querySelector('main'), error.message, true); }
    }
    if (page.includes('applications')) {
      const tbody = document.querySelector('tbody'); if (!tbody) return;
      try {
        const result = data(await api('/volunteers/applications/my'));
        const rows = result.applications || [];
        const setCount = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value; };
        setCount('appsTotal', rows.length);
        setCount('appsPending', rows.filter(a => a.status === 'pending').length);
        setCount('appsAccepted', rows.filter(a => a.status === 'accepted').length);
        setCount('appsCountBadge', `${rows.length} application${rows.length === 1 ? '' : 's'}`);
        tbody.innerHTML = rows.map(a => `<tr><td><strong>${esc(a.opportunity?.title)}</strong><br><small>${esc(a.opportunity?.category)}</small></td><td>${esc(new Date(a.appliedAt).toLocaleDateString())}</td><td>${esc(a.opportunity?.startDate || '')}</td><td><span class="status-pill">${esc(a.status)}</span></td><td><a class="text-action" href="volunteer-details.html?id=${encodeURIComponent(a.opportunityId)}">View details</a></td></tr>`).join('') || '<tr><td colspan="5" class="text-center text-muted">You have not applied to any opportunities yet.</td></tr>';
      } catch (error) { tbody.innerHTML = `<tr><td colspan="5" class="text-danger">${esc(error.message)}</td></tr>`; }
    }
  }

  async function initUsers() {
    if (document.querySelector('#rows')) return initAdminUsers();
    const table = document.querySelector('tbody'); if (!table) return;
    try {
      const rows = arr(await api('/users'));
      table.innerHTML = rows.map(u => `<tr><td>${esc(u.id)}</td><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${esc(u.role)}</td><td>${u.isActive ? 'Active' : 'Inactive'}</td><td><select data-role="${esc(u.id)}"><option value="user" ${u.role === 'user' ? 'selected' : ''}>User</option><option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Admin</option></select> <button class="btn btn-sm btn-outline-primary" data-save-role="${esc(u.id)}">Save role</button> <button class="btn btn-sm btn-outline-secondary" data-toggle-user="${esc(u.id)}" data-active="${u.isActive}">${u.isActive ? 'Deactivate' : 'Activate'}</button></td></tr>`).join('') || '<tr><td colspan="6">No users found.</td></tr>';
      table.addEventListener('click', async e => {
        const id = e.target.dataset.saveRole || e.target.dataset.toggleUser; if (!id) return;
        try {
          if (e.target.dataset.saveRole) await api(`/users/${id}/role`, { method: 'PATCH', body: { role: table.querySelector(`[data-role="${id}"]`).value } });
          else { const active = e.target.dataset.active !== 'true'; await api(`/users/${id}/status`, { method: 'PATCH', body: { isActive: active } }); e.target.dataset.active = String(active); e.target.textContent = active ? 'Deactivate' : 'Activate'; }
          notice(table.parentElement, 'User updated.');
        } catch (error) { notice(table.parentElement, error.message, true); }
      });
    } catch (error) { table.innerHTML = `<tr><td colspan="6" class="text-danger">${esc(error.message)}</td></tr>`; }
  }

  async function initAdminUsers() {
    const rowsHost = document.querySelector('#rows');
    const q = document.querySelector('#q'), roleFilter = document.querySelector('#f-role'), statusFilter = document.querySelector('#f-status');
    const adminName = document.querySelector('#admin-name'); if (adminName && user) adminName.textContent = user.name || user.email;
    const all = [];
    let selected = null;
    const maskEmail = email => { const [name, domain = ''] = String(email || '').split('@'); return `${name.slice(0, 1)}***@${domain}`; };
    const maskPhone = phone => phone ? `${'•'.repeat(Math.max(0, phone.length - 3))}${phone.slice(-3)}` : '—';
    const render = () => {
      const query = (q.value || '').trim().toLowerCase();
      const filtered = all.filter(u => (!roleFilter.value || (roleFilter.value === 'Administrator' ? u.role === 'admin' : u.role === 'user')) && (!statusFilter.value || (statusFilter.value === 'active' ? u.isActive : !u.isActive)) && (!query || `${u.name} ${u.id} ${u.email}`.toLowerCase().includes(query)));
      rowsHost.innerHTML = filtered.length ? filtered.map(u => `<tr><td><strong>${esc(u.name)}</strong></td><td>${esc(u.id)}</td><td>${esc(maskEmail(u.email))}</td><td>${u.role === 'admin' ? 'Administrator' : 'User'}</td><td>${u.isActive ? 'Active' : 'Inactive'}</td><td><button class="btn btn-outline btn-sm" data-action="view" data-id="${u.id}">View</button> <button class="btn btn-outline btn-sm" data-action="role" data-id="${u.id}">Role</button> <button class="btn btn-outline btn-sm" data-action="status" data-id="${u.id}">${u.isActive ? 'Deactivate' : 'Activate'}</button></td></tr>`).join('') : '<tr><td colspan="6">No users match your search.</td></tr>';
    };
    try {
      all.push(...arr(await api('/users'))); render();
      [q, roleFilter, statusFilter].forEach(el => el?.addEventListener('input', render));
      rowsHost.addEventListener('click', async e => {
        const button = e.target.closest('[data-action]'); if (!button) return;
        const target = all.find(u => u.id === Number(button.dataset.id)); if (!target) return;
        selected = target;
        if (button.dataset.action === 'view') {
          document.querySelector('#view-body').innerHTML = `<dt>Name</dt><dd>${esc(target.name)}</dd><dt>User ID</dt><dd>${target.id}</dd><dt>Email</dt><dd data-contact-email>${esc(maskEmail(target.email))}</dd><dt>Phone</dt><dd data-contact-phone>${esc(maskPhone(target.phone))}</dd><dt>Role</dt><dd>${target.role === 'admin' ? 'Administrator' : 'User'}</dd><dt>Status</dt><dd>${target.isActive ? 'Active' : 'Inactive'}</dd>`;
          const reveal = document.querySelector('#reveal'); reveal.hidden = false; reveal.dataset.revealed = 'false';
          document.querySelector('#dlg-view').showModal(); return;
        }
        if (button.dataset.action === 'role') {
          const select = document.querySelector('#new-role'); select.value = target.role;
          document.querySelector('#role-who').textContent = `${target.name} (${target.id})`;
          document.querySelector('#role-reason').value = ''; document.querySelector('#role-err').hidden = true;
          document.querySelector('#dlg-role').showModal();
        } else {
          document.querySelector('#new-status').value = target.isActive ? 'active' : 'inactive';
          document.querySelector('#status-who').textContent = `${target.name} (${target.id})`;
          document.querySelector('#status-reason').value = ''; document.querySelector('#status-err').hidden = true;
          document.querySelector('#dlg-status').showModal();
        }
      });
      document.querySelector('#reveal')?.addEventListener('click', e => {
        if (!selected || e.currentTarget.dataset.revealed === 'true') return;
        document.querySelector('[data-contact-email]').textContent = selected.email;
        document.querySelector('[data-contact-phone]').textContent = selected.phone || '—';
        e.currentTarget.dataset.revealed = 'true'; e.currentTarget.hidden = true;
      });
      document.querySelector('#form-role')?.addEventListener('submit', async e => {
        e.preventDefault(); if (!selected) return;
        const err = document.querySelector('#role-err');
        try { const updated = data(await api(`/users/${selected.id}/role`, { method: 'PATCH', body: { role: document.querySelector('#new-role').value } })); Object.assign(selected, updated); document.querySelector('#dlg-role').close(); render(); }
        catch (error) { err.textContent = error.message; err.hidden = false; }
      });
      document.querySelector('#form-status')?.addEventListener('submit', async e => {
        e.preventDefault(); if (!selected) return;
        const err = document.querySelector('#status-err');
        try { const updated = data(await api(`/users/${selected.id}/status`, { method: 'PATCH', body: { isActive: document.querySelector('#new-status').value === 'active' } })); Object.assign(selected, updated); document.querySelector('#dlg-status').close(); render(); }
        catch (error) { err.textContent = error.message; err.hidden = false; }
      });
      document.querySelectorAll('[data-close], #dlg-view [value="close"]').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
    } catch (error) { rowsHost.innerHTML = `<tr><td colspan="6" class="text-danger">${esc(error.message)}</td></tr>`; }
  }

  async function initAdminRequests() {
    const host = document.querySelector('main .manage-grid'); if (!host) return;
    host.innerHTML = '<p class="text-muted">Loading requests…</p>';
    try {
      const result = data(await api('/requests?status=pending&limit=50'));
      const rows = result.items || [];
      host.innerHTML = rows.length ? rows.map(r => `<article class="manage-card" data-request="${r.id}"><div class="manage-card-header"><h3 class="manage-card-title"><a href="Request-Details.html?id=${encodeURIComponent(r.id)}">${esc(r.title)}</a></h3><p class="manage-card-meta">${esc(r.category)} · ${esc(r.region)}</p></div><div class="status-row"><span class="status-badge pending">${esc(r.status)}</span></div><p>${esc(r.description)}</p><div class="card-actions"><button type="button" class="action-pill" data-request-status="approved">Approve</button><button type="button" class="action-pill" data-request-status="rejected">Reject</button></div></article>`).join('') : '<p class="text-muted">No requests are waiting for review.</p>';
      host.addEventListener('click', async e => {
        const button = e.target.closest('[data-request-status]'); if (!button) return;
        const card = button.closest('[data-request]');
        try { await api(`/requests/${card.dataset.request}/status`, { method: 'PATCH', body: { status: button.dataset.requestStatus } }); card.remove(); if (!host.querySelector('[data-request]')) host.innerHTML = '<p class="text-muted">No requests are waiting for review.</p>'; }
        catch (error) { notice(host, error.message, true); }
      });
    } catch (error) { host.innerHTML = `<p class="text-danger">${esc(error.message)}</p>`; }
  }

  async function initMyRequests() {
    const host = document.querySelector('main .manage-grid'); if (!host) return;
    host.innerHTML = '<p class="text-muted">Loading your requests…</p>';
    try {
      const result = data(await api('/requests/mine?limit=50'));
      const rows = result.items || [];
      const stats = document.querySelectorAll('.donation-stat-card .stat-value');
      if (stats[0]) stats[0].textContent = rows.length;
      if (stats[1]) stats[1].textContent = rows.filter(r => r.status === 'approved').length;
      if (stats[2]) stats[2].textContent = rows.filter(r => r.status === 'pending').length;
      host.innerHTML = rows.length ? rows.map(r => `<article class="manage-card"><div class="manage-card-header"><h3 class="manage-card-title"><a href="Request-Details.html?id=${encodeURIComponent(r.id)}">${esc(r.title)}</a></h3><p class="manage-card-meta">${esc(r.category)} · ${esc(r.region)}</p></div><div class="status-row"><span class="status-badge ${esc(r.status)}">${esc(r.status.replace('_', ' '))}</span></div><p>${esc(r.description)}</p>${r.status === 'pending' ? `<button type="button" class="action-pill" data-cancel-request="${r.id}">Cancel request</button>` : ''}</article>`).join('') : '<p class="text-muted">You have not submitted any requests yet.</p>';
      host.addEventListener('click', async e => {
        const button = e.target.closest('[data-cancel-request]'); if (!button) return;
        try { await api(`/requests/${button.dataset.cancelRequest}`, { method: 'DELETE' }); button.closest('.manage-card').remove(); }
        catch (error) { notice(host, error.message, true); }
      });
    } catch (error) { host.innerHTML = `<p class="text-danger">${esc(error.message)}</p>`; }
  }
})();
