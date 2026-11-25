/* Shared authenticated application layer for the Lumos static pages. */
(async () => {
  const path = decodeURIComponent(location.pathname).toLowerCase();
  const file = path.split('/').pop();
  const page = file.replace(/\.html$/, '');
  const publicFiles = ['lumos-home', 'lumos-login', 'lumos-signup', 'lumos-reset-password'];
  // Static servers may remove .html or normalize spaces in URLs. The basename is
  // the reliable identifier, and these four pages are the only public pages.
  const isPublic = publicFiles.includes(page);
  if (!isPublic && !window.auth?.requireAuth()) return;
  const adminPage = page.includes('admin-dashboard') || page.includes('admin_dashboard') || page.includes('admin-manage') || page.includes('manage-users') || page.includes('manage-donations') || page.includes('manage-campaigns') || page.includes('manage-volunteer') || (page === 'manage-help-requests');
  if (adminPage && !window.auth?.requireRole('admin')) return;

  const user = window.auth?.getUser();
  if (user) {
    document.querySelectorAll('.header-welcome h2').forEach(el => el.textContent = `Welcome, ${user.name || user.email}`);
    document.querySelectorAll('[data-lumos-user]').forEach(el => el.textContent = user.name || user.email);
  }

  const api = window.apiFetch;
  const safe = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const list = data => Array.isArray(data) ? data : (data?.data && Array.isArray(data.data) ? data.data : (data?.data?.data && Array.isArray(data.data.data) ? data.data.data : []));
  const host = document.querySelector('main') || document.querySelector('.page-content') || document.body;
  const panel = document.createElement('section');
  panel.className = 'lumos-api-panel';
  panel.innerHTML = `<style>.lumos-api-panel{margin:24px auto;max-width:1100px;padding:22px;background:#fff;border:1px solid #e4ece9;border-radius:16px;color:#18332d}.lumos-api-panel h2{margin:0 0 14px;font-size:22px}.lumos-api-panel form{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0}.lumos-api-panel input,.lumos-api-panel select,.lumos-api-panel textarea{padding:10px;border:1px solid #d7e2de;border-radius:8px;min-width:150px;flex:1}.lumos-api-panel button{border:0;border-radius:8px;padding:10px 15px;background:#147b69;color:white;cursor:pointer}.lumos-api-panel article{padding:14px 0;border-top:1px solid #edf1ef}.lumos-api-panel small{color:#65756f}.lumos-api-panel .notice{padding:10px;background:#f0f8f5;border-radius:8px}</style><h2>Connected Lumos services</h2><div class="lumos-api-content"><p class="notice">Loading live information…</p></div>`;
  if (!isPublic) host.append(panel);
  const content = panel.querySelector('.lumos-api-content');
  const show = html => content.innerHTML = html;
  const cards = (rows, fields) => rows.length ? rows.map(row => `<article><strong>${safe(row.title || row.name || row.itemDescription || row.type || 'Record')}</strong><p>${safe(row.description || row.message || row.region || row.location || row.amount || '')}</p><small>${safe(row.status || row.category || row.email || '')}</small></article>`).join('') : '<p class="notice">No records to show yet.</p>';
  const form = (title, fields, submitText, onSubmit) => {
    show(`<h2>${title}</h2><form>${fields.map(f => f.type === 'textarea' ? `<textarea name="${f.name}" placeholder="${f.label}" ${f.required ? 'required' : ''}></textarea>` : `<input name="${f.name}" type="${f.type || 'text'}" placeholder="${f.label}" ${f.required ? 'required' : ''}>`).join('')}<button>${submitText}</button></form><div class="lumos-results"></div>`);
    const target = content.querySelector('.lumos-results');
    content.querySelector('form').addEventListener('submit', async e => { e.preventDefault(); const payload = Object.fromEntries(new FormData(e.currentTarget)); try { await onSubmit(payload); e.currentTarget.reset(); target.innerHTML = '<p class="notice">Saved successfully.</p>'; } catch (err) { target.innerHTML = `<p role="alert">${safe(err.message)}</p>`; } });
  };
  const load = async (title, endpoint) => { try { const result = await api(endpoint); show(`<h2>${title}</h2>${cards(list(result))}`); } catch (err) { show(`<h2>${title}</h2><p role="alert">${safe(err.message)}</p>`); } };

  if (file.includes('dashboard')) load(user?.role === 'admin' ? 'Admin overview' : 'Your overview', `/dashboard/${user?.role === 'admin' ? 'admin' : 'user'}`);
  else if (file.includes('browse-requests') || file.includes('manage-help-requests')) load('Help requests', '/requests');
  else if (file.includes('create-request')) form('Create a help request', [{name:'title',label:'Title',required:true},{name:'category',label:'Category',required:true},{name:'region',label:'Region',required:true},{name:'urgency',label:'Urgency (low, medium, high, critical)'},{name:'contactPhone',label:'Contact phone'},{name:'description',label:'Description',type:'textarea',required:true}], 'Publish request', data => api('/requests',{method:'POST',body:data}));
  else if (file.includes('campaign')) {
    if (file.includes('campaign-details')) {
      const id = new URLSearchParams(location.search).get('id');
      if (!id) load('Campaigns', '/campaigns');
      else { try { const result = await api(`/campaigns/${encodeURIComponent(id)}`); const campaign = result.data || result; show(`<h2>${safe(campaign.title)}</h2><p>${safe(campaign.description)}</p><p class="notice">${safe(campaign.region)} · EGP ${safe(campaign.raisedAmount)} of ${safe(campaign.goalAmount)} · ${safe(campaign.displayStatus || campaign.status)}</p>`); } catch (error) { show(`<h2>Campaign</h2><p role="alert">${safe(error.message)}</p>`); } }
    } else if (file.includes('create-campaign')) {
      form('Create campaign', [
        {name:'title',label:'Title',required:true}, {name:'region',label:'Region',required:true},
        {name:'goalAmount',label:'Goal amount (EGP)',type:'number',required:true},
        {name:'startDate',label:'Start date',type:'date',required:true}, {name:'endDate',label:'End date',type:'date',required:true},
        {name:'description',label:'Description',type:'textarea',required:true}
      ], 'Create campaign', data => api('/campaigns', { method:'POST', body:{...data, goalAmount:Number(data.goalAmount), currency:'EGP'} }));
    } else if (file.includes('manage-campaigns')) {
      try {
        const rows = list(await api('/campaigns?status=all'));
        show(`<h2>Manage campaigns</h2>${rows.map(campaign => `<article><strong>${safe(campaign.title)}</strong><p>${safe(campaign.region)} · EGP ${safe(campaign.raisedAmount)} of ${safe(campaign.goalAmount)}</p><small>${safe(campaign.displayStatus || campaign.status)}</small><form data-id="${safe(campaign.id)}"><select name="action"><option value="submit">Submit for review</option><option value="approve">Approve</option><option value="reject">Reject</option><option value="publish">Publish</option><option value="unpublish">Unpublish</option><option value="archive">Archive</option></select><button>Apply</button></form></article>`).join('') || '<p>No campaigns yet.</p>'}`);
        content.querySelectorAll('form').forEach(formElement => formElement.addEventListener('submit', async event => {
          event.preventDefault();
          try {
            await api(`/campaigns/${encodeURIComponent(formElement.dataset.id)}/status`, { method: 'PATCH', body: { action: new FormData(formElement).get('action') } });
            formElement.closest('article').querySelector('small').textContent = 'Campaign updated';
          } catch (error) { alert(error.message); }
        }));
      } catch (error) { show(`<h2>Manage campaigns</h2><p role="alert">${safe(error.message)}</p>`); }
    }
    else load('Campaigns', '/campaigns');
  }
  else if (file.includes('donation')) {
    if (file.includes('my-donations')) load('Your donations', `/donations?userId=${encodeURIComponent(user.id)}`);
    else if (file.includes('manage-donations')) {
      try { const rows=list(await api('/donations')); show(`<h2>Manage donations</h2>${rows.map(row=>`<article><strong>${safe(row.user?.name || row.donationType || 'Donation')}</strong><p>${safe(row.itemCategory || row.amount || '')}</p><small>${safe(row.status || 'pending')}</small><form data-id="${safe(row.id)}"><select name="status"><option>pending</option><option>approved</option><option>collected</option><option>completed</option><option>rejected</option></select><button>Update status</button></form></article>`).join('') || '<p>No donations yet.</p>'}`); content.querySelectorAll('form').forEach(f=>f.addEventListener('submit',async e=>{e.preventDefault();try{await api(`/donations/${encodeURIComponent(f.dataset.id)}/status`,{method:'PATCH',body:{status:new FormData(f).get('status')}});f.closest('article').querySelector('small').textContent='Status updated'}catch(err){alert(err.message)}})); } catch(e) { show(`<h2>Manage donations</h2><p>${safe(e.message)}</p>`); }
    }
    else if (file.includes('money-donation')) form('Make a money donation',[{name:'amount',label:'Amount (EGP)',type:'number',required:true},{name:'paymentMethod',label:'Payment method'},{name:'campaignId',label:'Campaign ID (optional)',type:'number'},{name:'notes',label:'Note',type:'textarea'}],'Submit donation',data=>api('/donations',{method:'POST',body:{...data,donationType:'money',amount:Number(data.amount),campaignId:data.campaignId?Number(data.campaignId):undefined}}));
    else if (file.includes('clothes-donation')) form('Donate clothes',[{name:'itemCategory',label:'Clothing category',required:true},{name:'quantity',label:'Quantity',type:'number',required:true},{name:'pickupAddress',label:'Pickup address',required:true},{name:'notes',label:'Note',type:'textarea'}],'Submit donation',data=>api('/donations',{method:'POST',body:{...data,donationType:'clothes',quantity:Number(data.quantity)}}));
    else if (file.includes('review-donation')) {
      const id = new URLSearchParams(location.search).get('id');
      if (!id) load('Your donations', '/donations');
      else { try { const result = await api(`/donations/${encodeURIComponent(id)}`); const donation = result.data || result; show(`<h2>Donation #${safe(donation.id)}</h2><p>${safe(donation.donationType)} donation</p><p class="notice">Status: ${safe(donation.status)}${donation.amount ? ` · EGP ${safe(donation.amount)}` : ''}</p>`); } catch (error) { show(`<h2>Donation</h2><p role="alert">${safe(error.message)}</p>`); } }
    }
    else load('Donations', '/donations');
  }
  else if (file.includes('volunteer')) {
    if (file.includes('applications')) load('Your volunteer applications','/volunteers/applications/my');
    else if (file.includes('manage-volunteer')) {
      form('Create volunteer opportunity', [
        {name:'title',label:'Title',required:true}, {name:'category',label:'Category',required:true},
        {name:'opportunityType',label:'Type: remote, on_site, or hybrid',required:true}, {name:'location',label:'Location'},
        {name:'startDate',label:'Start date',type:'date',required:true}, {name:'endDate',label:'End date',type:'date'},
        {name:'spotsTotal',label:'Available places',type:'number'}, {name:'description',label:'Description',type:'textarea',required:true}
      ], 'Create opportunity', data => api('/volunteers/opportunities', { method:'POST', body:{...data, spotsTotal:data.spotsTotal ? Number(data.spotsTotal) : undefined} }));
    } else if (file.includes('details')) {
      const id=new URLSearchParams(location.search).get('id');
      if (!id) load('Volunteer opportunities','/volunteers/opportunities');
      else { try { const result=await api(`/volunteers/opportunities/${encodeURIComponent(id)}`); const item=result.data||result; show(`<h2>${safe(item.title)}</h2><p>${safe(item.description)}</p><p>${safe(item.location)}</p><form><input name="phone" placeholder="Phone number"><textarea name="notes" placeholder="Why would you like to volunteer?"></textarea><button>Apply</button></form><div class="lumos-results"></div>`); content.querySelector('form').addEventListener('submit',async e=>{e.preventDefault();try{await api(`/volunteers/opportunities/${encodeURIComponent(id)}/apply`,{method:'POST',body:Object.fromEntries(new FormData(e.currentTarget))});content.querySelector('.lumos-results').textContent='Application submitted.'}catch(err){content.querySelector('.lumos-results').textContent=err.message}}); } catch(e) { show(`<h2>Opportunity</h2><p>${safe(e.message)}</p>`); } }
    } else load('Volunteer opportunities','/volunteers/opportunities');
  }
  else if (file.includes('notification')) {
    try { const rows=list(await api('/notifications')); show(`<h2>Notifications</h2>${rows.map(row=>`<article><strong>${safe(row.title || 'Notification')}</strong><p>${safe(row.message)}</p><small>${safe(row.isRead?'Read':'Unread')}</small><button data-read="${safe(row.id)}">Mark read</button><button data-delete="${safe(row.id)}">Delete</button></article>`).join('') || '<p>No notifications.</p>'}`); content.querySelectorAll('[data-read]').forEach(b=>b.onclick=async()=>{try{await api(`/notifications/${encodeURIComponent(b.dataset.read)}/read`,{method:'PATCH'});b.previousElementSibling.textContent='Read'}catch(e){alert(e.message)}}); content.querySelectorAll('[data-delete]').forEach(b=>b.onclick=async()=>{try{await api(`/notifications/${encodeURIComponent(b.dataset.delete)}`,{method:'DELETE'});b.closest('article').remove()}catch(e){alert(e.message)}}); } catch(e) { show(`<h2>Notifications</h2><p>${safe(e.message)}</p>`); }
  }
  else if (file.includes('profile')) {
    try { const p = await api('/profile/me'); const d=p.data||p; show(`<h2>Your profile</h2><p class="notice">${safe(d.name)} · ${safe(d.email)}</p><form><input name="name" placeholder="Name" value="${safe(d.name)}"><input name="phone" placeholder="Phone" value="${safe(d.phone)}"><input name="region" placeholder="Region" value="${safe(d.region)}"><button>Save profile</button></form><div class="lumos-results"></div>`); content.querySelector('form').addEventListener('submit',async e=>{e.preventDefault();const body=Object.fromEntries([...new FormData(e.currentTarget)].filter(([,v])=>v));try{await api('/profile/me',{method:'PUT',body});content.querySelector('.lumos-results').textContent='Profile saved.'}catch(err){content.querySelector('.lumos-results').textContent=err.message}}); } catch(e) { show(`<h2>Your profile</h2><p>${safe(e.message)}</p>`); }
  }
  else if (file.includes('users') || file.includes('manage-users')) {
    try { const rows=list(await api('/users')); show(`<h2>Community members</h2>${rows.map(row=>`<article><strong>${safe(row.name || row.email)}</strong><p>${safe(row.email)}</p><small>${safe(row.role)} · ${safe(row.isActive===false?'inactive':'active')}</small><form data-id="${safe(row.id)}"><select name="role"><option value="user" ${row.role==='user'?'selected':''}>User</option><option value="admin" ${row.role==='admin'?'selected':''}>Admin</option></select><button data-role-save>Set role</button><button type="button" data-status>${row.isActive===false?'Activate':'Deactivate'}</button></form></article>`).join('') || '<p>No members found.</p>'}`); content.querySelectorAll('form').forEach(f=>{f.addEventListener('submit',async e=>{e.preventDefault();try{await api(`/users/${encodeURIComponent(f.dataset.id)}/role`,{method:'PATCH',body:{role:new FormData(f).get('role')}})}catch(err){alert(err.message)}});f.querySelector('[data-status]').onclick=async()=>{try{const active=f.querySelector('[data-status]').textContent==='Activate';await api(`/users/${encodeURIComponent(f.dataset.id)}/status`,{method:'PATCH',body:{isActive:active}});f.querySelector('[data-status]').textContent=active?'Deactivate':'Activate'}catch(err){alert(err.message)}}}); } catch(e) { show(`<h2>Community members</h2><p>${safe(e.message)}</p>`); }
  }

  const logout = !isPublic && document.querySelector('[data-lumos-logout]');
  logout?.addEventListener('click', e => { e.preventDefault(); window.auth.logout(); });
})();
