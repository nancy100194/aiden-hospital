// ════════════════════════════════════════════════════
//  Aiden Hospital — Hospital Management System
//  Main Application Script  (API-connected)
// ════════════════════════════════════════════════════

'use strict';

const API_BASE = 'http://localhost:3000/api';

// ── API helpers ───────────────────────────────────────
async function apiGet(path) {
  const res = await fetch(API_BASE + path);
  const json = await res.json();
  return json.data;
}
async function apiPost(path, body) {
  const res = await fetch(API_BASE + path, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body) });
  const json = await res.json();
  if (!json.success) throw new Error(json.msg);
  return json.data;
}
async function apiPut(path, body) {
  const res = await fetch(API_BASE + path, { method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body) });
  const json = await res.json();
  if (!json.success) throw new Error(json.msg);
  return json.data;
}
async function apiDelete(path) {
  const res = await fetch(API_BASE + path, { method:'DELETE' });
  const json = await res.json();
  if (!json.success) throw new Error(json.msg);
  return json.data;
}

// ── In-memory state (loaded from API) ────────────────
const COLORS = ['#2563eb','#16a34a','#d97706','#7c3aed','#dc2626','#0891b2','#db2777','#065f46'];

let patients     = [];
let doctors      = [];
let appointments = [];
let bills        = [];
let medicines    = [];
let staff        = [];

const wards = [
  { name:'General Ward A',    beds: generateBeds(20, [6,7,8,14,16], [1,4], [10])        },
  { name:'Cardiology Ward B', beds: generateBeds(15, [1,2,3,5,9,12], [6], [15])        },
  { name:'ICU',               beds: generateBeds(10, [1,2,3,4,5,6], [7,8], [9])        },
  { name:'Pediatric Ward C',  beds: generateBeds(12, [2,4,6,8], [1,3], [11,12])        },
];

function generateBeds(count, occupied, reserved, maintenance) {
  return Array.from({length: count}, (_, i) => {
    const n = i + 1;
    if (occupied.includes(n))    return { num: n, status: 'occupied' };
    if (reserved.includes(n))    return { num: n, status: 'reserved' };
    if (maintenance.includes(n)) return { num: n, status: 'maintenance' };
    return { num: n, status: 'available' };
  });
}

// ── Navigation ────────────────────────────────────────

const pageTitles = {
  dashboard:    ['Dashboard',           "Welcome back! Here's what's happening today."],
  patients:     ['Patient Management',  'Manage patient records and medical history'],
  doctors:      ['Doctor Management',   'Manage medical staff and schedules'],
  appointments: ['Appointments',        'Schedule and manage patient appointments'],
  wards:        ['Wards & Beds',        'Real-time bed availability and ward management'],
  billing:      ['Billing & Invoicing', 'Manage patient bills and payments'],
  pharmacy:     ['Pharmacy',            'Manage medicines and prescriptions'],
  staff:        ['Staff Management',    'Manage all hospital staff'],
  reports:      ['Reports & Analytics', 'Hospital performance metrics'],
};

function navigate(page) {
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  document.querySelector(`.nav-item[data-page="${page}"]`).classList.add('active');

  document.querySelectorAll('.page-section').forEach(el => el.classList.remove('active'));
  document.getElementById(`page-${page}`).classList.add('active');

  const [title, sub] = pageTitles[page] || [page, ''];
  document.getElementById('page-title').textContent    = title;
  document.getElementById('page-subtitle').textContent = sub;

  if (page === 'reports') renderReportCharts();
}

document.querySelectorAll('.nav-item').forEach(el => {
  el.addEventListener('click', () => navigate(el.dataset.page));
});

// ── Modal Helpers ─────────────────────────────────────

function openModal(id) {
  document.getElementById(id).classList.add('open');
}

function closeModal(id) {
  document.getElementById(id).classList.remove('open');
}

document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', e => {
    if (e.target === overlay) overlay.classList.remove('open');
  });
});

// ── Toast ─────────────────────────────────────────────

function showToast(msg, type = 'info') {
  const icons = { success:'✅', error:'❌', info:'ℹ️' };
  const container = document.getElementById('toast-container');
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.innerHTML = `<span>${icons[type]}</span><span>${msg}</span>`;
  container.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

// ── Utility ───────────────────────────────────────────

function initials(fname, lname) {
  return ((fname[0] || '') + (lname[0] || '')).toUpperCase();
}

function randomColor(seed) {
  let h = 0;
  for (let c of seed) h = (h * 31 + c.charCodeAt(0)) & 0xffffffff;
  return COLORS[Math.abs(h) % COLORS.length];
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month:'short', day:'numeric', year:'numeric' });
}

function formatMoney(n) {
  return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 0 });
}

// ── Render: Patients ──────────────────────────────────

function renderPatients(data = patients) {
  const tbody = document.getElementById('patients-tbody');
  tbody.innerHTML = data.map(p => {
    const age = new Date().getFullYear() - new Date(p.dob).getFullYear();
    const statusClass = { Admitted:'pill-blue', Outpatient:'pill-green', Discharged:'pill-gray' }[p.status] || 'pill-gray';
    const bg = randomColor(p.fname + p.lname);
    return `<tr>
      <td><div class="avatar-cell">
        <div class="table-avatar" style="background:${bg}">${initials(p.fname,p.lname)}</div>
        <div><div style="font-weight:600">${p.fname} ${p.lname}</div><div style="font-size:11.5px;color:#64748b">${p.email}</div></div>
      </div></td>
      <td><span style="font-weight:600;color:#2563eb">${p.id}</span></td>
      <td>${age}y / ${p.gender}</td>
      <td><span class="pill pill-red" style="font-size:11px">${p.blood}</span></td>
      <td>${p.dept}</td>
      <td><span class="pill ${statusClass}">${p.status}</span></td>
      <td>${formatDate(p.admit)}</td>
      <td style="display:flex;gap:6px;flex-wrap:wrap">
        <button class="btn btn-outline btn-sm" onclick="showToast('Viewing ${p.fname} ${p.lname}…','info')">View</button>
        <button class="btn btn-warning btn-sm" onclick="showToast('Edit coming soon','info')">Edit</button>
        <button class="btn btn-danger btn-sm" onclick="deletePatient('${p.id}')">Del</button>
      </td>
    </tr>`;
  }).join('');
}

function filterPatients() {
  const q      = document.getElementById('patient-search').value.toLowerCase();
  const status = document.getElementById('patient-filter-status').value;
  renderPatients(patients.filter(p =>
    (`${p.fname} ${p.lname} ${p.id} ${p.dept}`).toLowerCase().includes(q) &&
    (!status || p.status === status)
  ));
}

async function addPatient() {
  const fname = document.getElementById('p-fname').value.trim();
  const lname = document.getElementById('p-lname').value.trim();
  if (!fname || !lname) { showToast('Please enter first and last name','error'); return; }
  try {
    const p = await apiPost('/patients', {
      fname, lname,
      dob:       document.getElementById('p-dob').value,
      gender:    document.getElementById('p-gender').value,
      blood:     document.getElementById('p-blood').value,
      phone:     document.getElementById('p-phone').value,
      email:     document.getElementById('p-email').value,
      dept:      document.getElementById('p-dept').value,
      status:    document.getElementById('p-status').value,
      emergency: document.getElementById('p-emergency').value,
      address:   document.getElementById('p-address').value,
    });
    patients.unshift(p);
    renderPatients();
    updateDashboardStats();
    closeModal('add-patient-modal');
    showToast(`Patient ${fname} ${lname} registered!`, 'success');
    ['p-fname','p-lname','p-dob','p-phone','p-email','p-emergency','p-address'].forEach(id => { document.getElementById(id).value = ''; });
  } catch(e) { showToast(e.message, 'error'); }
}

async function deletePatient(id) {
  const idx = patients.findIndex(p => p.id === id);
  if (idx === -1) return;
  const name = `${patients[idx].fname} ${patients[idx].lname}`;
  try {
    await apiDelete('/patients/' + id);
    patients.splice(idx, 1);
    renderPatients();
    updateDashboardStats();
    showToast(`Patient ${name} removed.`, 'error');
  } catch(e) { showToast(e.message, 'error'); }
}

// ── Render: Doctors ───────────────────────────────────

function renderDoctors(data = doctors) {
  const grid = document.getElementById('doctors-grid');
  grid.innerHTML = data.map(d => {
    const bg = d.avatarBg || randomColor(d.fname + d.lname);
    const stars = '★'.repeat(Math.floor(d.rating)) + (d.rating % 1 >= 0.5 ? '½' : '');
    const avatarEmoji = d.gender === 'female' ? '👩‍⚕️' : '👨‍⚕️';
    return `<div class="card" style="padding:0;overflow:hidden">
      <div style="background:${bg};padding:28px 22px;text-align:center;color:#fff">
        <div style="width:72px;height:72px;border-radius:50%;background:rgba(255,255,255,0.25);display:flex;align-items:center;justify-content:center;font-size:36px;margin:0 auto 10px">${avatarEmoji}</div>
        <div style="font-weight:700;font-size:15px">Dr. ${d.fname} ${d.lname}</div>
        <div style="font-size:12px;opacity:0.85;margin-top:3px">${d.spec}</div>
      </div>
      <div style="padding:16px 18px">
        <div style="display:flex;justify-content:space-between;margin-bottom:10px;font-size:12.5px">
          <span style="color:#64748b">Department</span><span style="font-weight:600">${d.dept}</span>
        </div>
        <div style="display:flex;justify-content:space-between;margin-bottom:10px;font-size:12.5px">
          <span style="color:#64748b">Experience</span><span style="font-weight:600">${d.exp} years</span>
        </div>
        <div style="display:flex;justify-content:space-between;margin-bottom:10px;font-size:12.5px">
          <span style="color:#64748b">Patients</span><span style="font-weight:600">${d.patients}</span>
        </div>
        <div style="display:flex;justify-content:space-between;margin-bottom:14px;font-size:12.5px">
          <span style="color:#64748b">Rating</span><span style="color:#d97706;font-weight:700">${stars} ${d.rating}</span>
        </div>
        <div style="display:flex;gap:8px">
          <span class="pill pill-green" style="font-size:11px">${d.avail}</span>
          <span class="pill pill-blue"  style="font-size:11px">${d.id}</span>
        </div>
        <div style="display:flex;gap:8px;margin-top:12px">
          <a href="javascript:void(0)" onclick="openDoctorProfile('${d.id}', 'book')" style="flex:1;font-size:13px;font-weight:600;color:#2563eb;text-decoration:none;display:inline-flex;align-items:center;gap:4px;" onmouseover="this.style.textDecoration='underline'" onmouseout="this.style.textDecoration='none'">Read More →</a>
          <button class="btn btn-danger  btn-sm btn-icon" onclick="deleteDoctor('${d.id}')">🗑</button>
        </div>
      </div>
    </div>,;
  }).join('');
}

/-o/function addDoctor() {
  const fname = document.getElementById('d-fname').value.trim();
  const lname = document.getElementById('d-lname').value.trim();
  if (!fname || !lname) { showToast('Please enter first and last name','error'); return; }
  doctors.unshift({
    id:    'DR-' + String(doctors.length + 1).padStart(3,'0'),
    fname, lname,
    spec:  document.getElementById('d-spec').value,
    dept:  document.getElementById('d-dept').value,


    email: document.getElementById('d-email').value,
    exp:   parseInt(document.getElementById('d-exp').value) || 0,
    avail: document.getElementById('d-avail').value,
    rating: 4.5, patients: 0,
  });
  renderDoctors();
  updateDashboardStats();
  closeModal('add-doctor-modal');
  showToast(`Dr. ${fname} ${lname} added!`, 'success');
  ['d-fname','d-lname','d-phone','d-email','d-exp'].forEach(id => { document.getElementById(id).value = ''; });
}

function deleteDoctor(id) {
  const idx = doctors.findIndex(d => d.id === id);
  if (idx === -1) return;
  const name = `Dr. ${doctors[idx].fname} ${doctors[idx].lname}`;
  doctors.splice(idx, 1);
  renderDoctors();
  updateDashboardStats();
  showToast(`${name} removed.`, 'error');
}

// ── Doctor Page Tabs ──────────────────────────────────

function switchDoctorTab(tab, btn) {
  document.getElementById('dr-tab-doctors').style.display      = tab === 'doctors'      ? 'block' : 'none';
  document.getElementById('dr-tab-appointments').style.display = tab === 'appointments' ? 'block' : 'none';

  document.querySelectorAll('#page-doctors .tab-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');

  document.getElementById('dr-add-doc-btn').style.display  = tab === 'doctors'      ? 'inline-flex' : 'none';
  document.getElementById('dr-add-appt-btn').style.display = tab === 'appointments' ? 'inline-flex' : 'none';

  if (tab === 'appointments') {
    populateDrDoctorFilter();
    renderDrApptStats();
    renderDrAppointments();
  }
}

function populateDrDoctorFilter() {
  const sel = document.getElementById('dr-appt-filter-doctor');
  const current = sel.value;
  sel.innerHTML = '<option value="">All Doctors</option>' +
    doctors.map(d => `<option value="Dr. ${d.fname} ${d.lname}">Dr. ${d.fname} ${d.lname}</option>`).join('');
  sel.value = current;
}

function renderDrApptStats() {
  const total     = appointments.length;
  const scheduled = appointments.filter(a => a.status === 'Scheduled').length;
  const completed = appointments.filter(a => a.status === 'Completed').length;
  const cancelled = appointments.filter(a => a.status === 'Cancelled').length;
  document.getElementById('dr-appt-stats').innerHTML = `
    <div class="stat-card"><div class="stat-icon blue">📋</div><div><div class="stat-value">${total}</div><div class="stat-label">Total Appointments</div></div></div>
    <div class="stat-card"><div class="stat-icon orange">⏳</div><div><div class="stat-value">${scheduled}</div><div class="stat-label">Scheduled</div></div></div>
    <div class="stat-card"><div class="stat-icon green">✅</div><div><div class="stat-value">${completed}</div><div class="stat-label">Completed</div></div></div>
    <div class="stat-card"><div class="stat-icon red">❌</div><div><div class="stat-value">${cancelled}</div><div class="stat-label">Cancelled</div></div></div>
  `;
}

function renderDrAppointments() {
  const q      = (document.getElementById('dr-appt-search')?.value || '').toLowerCase();
  const status = document.getElementById('dr-appt-filter-status').value;
  const doctor = document.getElementById('dr-appt-filter-doctor').value;

  const data = appointments.filter(a =>
    (`${a.patient} ${a.doctor} ${a.dept}`).toLowerCase().includes(q) &&
    (!status || a.status === status) &&
    (!doctor || a.doctor === doctor)
  );

  const typeClass = { Consultation:'pill-blue','Follow-Up':'pill-orange',Emergency:'pill-red','Routine Checkup':'pill-green',Surgery:'pill-purple' };
  const statClass = { Scheduled:'pill-blue', Completed:'pill-green', Cancelled:'pill-gray' };

  const tbody = document.getElementById('dr-appointments-tbody');
  tbody.innerHTML = data.length ? data.map(a => {
    const doc = doctors.find(d => `Dr. ${d.fname} ${d.lname}` === a.doctor);
    const bg  = doc ? (doc.avatarBg || randomColor(doc.fname + doc.lname)) : '#64748b';
    const emoji = doc ? (doc.gender === 'female' ? '👩‍⚕️' : '👨‍⚕️') : '👤';
    return `<tr>
      <td><span style="font-weight:600">${a.patient}</span></td>
      <td>
        <div class="avatar-cell">
          <div style="width:30px;height:30px;border-radius:50%;background:${bg}22;border:2px solid ${bg};display:flex;align-items:center;justify-content:center;font-size:15px;flex-shrink:0">${emoji}</div>
          <div style="font-weight:600">${a.doctor}</div>
        </div>
      </td>
      <td>${a.dept}</td>
      <td><span style="font-weight:600">${formatDate(a.date)}</span><br><span style="font-size:11.5px;color:#64748b">${a.time}</span></td>
      <td><span class="pill ${typeClass[a.type]||'pill-gray'}">${a.type}</span></td>
      <td><span class="pill ${statClass[a.status]||'pill-gray'}">${a.status}</span></td>
      <td style="display:flex;gap:6px">
        ${a.status === 'Scheduled'
          ? `<button class="btn btn-success btn-sm" onclick="drCompleteAppt('${a.id}')">Complete</button>
             <button class="btn btn-danger  btn-sm" onclick="drCancelAppt('${a.id}')">Cancel</button>`
          : `<button class="btn btn-outline btn-sm" onclick="showToast('Viewing ${a.id}…','info')">View</button>`}
      </td>
    </tr>`;
  }).join('')
  : '<tr><td colspan="7" style="text-align:center;padding:28px;color:#94a3b8">No appointments found</td></tr>';
}

function drCompleteAppt(id) {
  const a = appointments.find(x => x.id === id);
  if (a) { a.status = 'Completed'; renderDrAppointments(); renderDrApptStats(); showToast('Appointment marked complete', 'success'); }
}

function drCancelAppt(id) {
  const a = appointments.find(x => x.id === id);
  if (a) { a.status = 'Cancelled'; renderDrAppointments(); renderDrApptStats(); showToast('Appointment cancelled', 'error'); }
}

// ── Doctor Profile ────────────────────────────────────

function openDoctorProfile(id, defaultTab = 'overview') {
  const d = doctors.find(x => x.id === id);
  if (!d) return;

  const bg          = d.avatarBg || randomColor(d.fname + d.lname);
  const avatarEmoji = d.gender === 'female' ? '👩‍⚕️' : '👨‍⚕️';
  const stars       = '★'.repeat(Math.floor(d.rating)) + (d.rating % 1 >= 0.5 ? '½' : '');

  // Header
  const avatarEl = document.getElementById('dp-avatar');
  avatarEl.textContent  = avatarEmoji;
  avatarEl.style.background = bg + '22';
  avatarEl.style.border = `4px solid ${bg}`;

  document.getElementById('dp-name').textContent = `Dr. ${d.fname} ${d.lname}`;
  document.getElementById('dp-spec').textContent = `${d.spec} · ${d.dept}`;
  document.getElementById('dp-badges').innerHTML =
    `<span class="pill pill-green" style="font-size:11px">${d.avail}</span>
     <span class="pill pill-blue"  style="font-size:11px">${d.id}</span>
     <span class="pill ${d.gender === 'female' ? 'pill-purple' : 'pill-cyan'}" style="font-size:11px">${d.gender === 'female' ? 'Female' : 'Male'}</span>`;

  // Stats
  document.getElementById('dp-patients').textContent = d.patients;
  document.getElementById('dp-exp').textContent      = d.exp + ' yrs';
  document.getElementById('dp-rating').textContent   = stars + ' ' + d.rating;

  // Details
  document.getElementById('dp-details').innerHTML = `
    <div><span style="color:#64748b">Department</span><div style="font-weight:600;margin-top:2px">${d.dept}</div></div>
    <div><span style="color:#64748b">Specialization</span><div style="font-weight:600;margin-top:2px">${d.spec}</div></div>
    <div><span style="color:#64748b">Availability</span><div style="font-weight:600;margin-top:2px">${d.avail}</div></div>
    <div><span style="color:#64748b">Doctor ID</span><div style="font-weight:600;margin-top:2px;color:#2563eb">${d.id}</div></div>
  `;

  // Contact tab
  document.getElementById('dp-contact-info').innerHTML = `
    <div style="display:flex;align-items:center;gap:14px;background:#f8fafc;border-radius:10px;padding:14px">
      <span style="font-size:20px">📞</span>
      <div><div style="font-size:11px;color:#64748b;font-weight:600">PHONE</div><div style="font-weight:700;margin-top:2px">${d.phone}</div></div>
    </div>
    <div style="display:flex;align-items:center;gap:14px;background:#f8fafc;border-radius:10px;padding:14px">
      <span style="font-size:20px">✉️</span>
      <div><div style="font-size:11px;color:#64748b;font-weight:600">EMAIL</div><div style="font-weight:700;margin-top:2px">${d.email}</div></div>
    </div>
    <div style="display:flex;align-items:center;gap:14px;background:#f8fafc;border-radius:10px;padding:14px">
      <span style="font-size:20px">🏥</span>
      <div><div style="font-size:11px;color:#64748b;font-weight:600">DEPARTMENT</div><div style="font-weight:700;margin-top:2px">${d.dept}</div></div>
    </div>
  `;

  // Schedule tab — show appointments for this doctor
  const drName = `Dr. ${d.fname} ${d.lname}`;
  const drAppts = appointments.filter(a => a.doctor === drName);
  const typeClass = { Consultation:'pill-blue','Follow-Up':'pill-orange',Emergency:'pill-red','Routine Checkup':'pill-green',Surgery:'pill-purple' };
  const statClass = { Scheduled:'pill-blue', Completed:'pill-green', Cancelled:'pill-gray' };
  document.getElementById('dp-schedule-list').innerHTML = drAppts.length
    ? drAppts.map(a => `
        <div style="display:flex;align-items:center;gap:14px;padding:12px 14px;background:#f8fafc;border-radius:8px;margin-bottom:10px;border-left:4px solid #2563eb">
          <div style="min-width:54px;text-align:center">
            <div style="font-size:11px;color:#64748b">${formatDate(a.date)}</div>
            <div style="font-weight:700;font-size:13px;color:#2563eb">${a.time}</div>
          </div>
          <div style="flex:1">
            <div style="font-weight:600;font-size:13.5px">${a.patient}</div>
            <div style="font-size:12px;color:#64748b">${a.dept}</div>
          </div>
          <span class="pill ${typeClass[a.type] || 'pill-gray'}" style="font-size:11px">${a.type}</span>
          <span class="pill ${statClass[a.status] || 'pill-gray'}" style="font-size:11px">${a.status}</span>
        </div>`)
      .join('')
    : '<p style="color:#94a3b8;text-align:center;padding:24px">No appointments found for this doctor</p>';

  // Book tab info
  document.getElementById('dp-book-drname').textContent = `Dr. ${d.fname} ${d.lname}`;
  document.getElementById('dp-book-spec').textContent   = d.spec;
  document.getElementById('dp-book-avail').textContent  = d.avail;

  // Pre-fill date to today
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('dp-book-date').value = today;
  document.getElementById('dp-book-time').value = '09:00';
  document.getElementById('dp-book-patient').value = '';
  document.getElementById('dp-book-notes').value   = '';

  // Reset to overview tab
  const tabBtn = [...document.querySelectorAll('#doctor-profile-modal .tab-btn')]
    .find(b => b.getAttribute('onclick').includes(`'${defaultTab}'`));
  switchDpTab(defaultTab, tabBtn || document.querySelector('#doctor-profile-modal .tab-btn'));
  openModal('doctor-profile-modal');
}

function switchDpTab(tab, btn) {
  ['overview','contact','schedule','book'].forEach(t => {
    document.getElementById(`dp-tab-${t}`).style.display = t === tab ? 'block' : 'none';
  });
  document.querySelectorAll('#doctor-profile-modal .tab-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  // Show Confirm Booking button only on book tab
  document.getElementById('dp-book-btn').style.display = tab === 'book' ? 'inline-flex' : 'none';
  document.getElementById('dp-edit-btn').style.display = tab !== 'book' ? 'inline-flex' : 'none';
}

function bookFromProfile() {
  const patient = document.getElementById('dp-book-patient').value.trim();
  if (!patient) { showToast('Please enter patient name', 'error'); return; }

  const drName = document.getElementById('dp-book-drname').textContent;
  const spec   = document.getElementById('dp-book-spec').textContent;

  // Resolve department from the currently open doctor
  const d = doctors.find(x => `Dr. ${x.fname} ${x.lname}` === drName);

  appointments.unshift({
    id:      'APT-' + String(appointments.length + 1).padStart(3,'0'),
    patient,
    doctor:  drName,
    dept:    d ? d.dept : spec,
    date:    document.getElementById('dp-book-date').value || new Date().toISOString().split('T')[0],
    time:    document.getElementById('dp-book-time').value || '09:00',
    type:    document.getElementById('dp-book-type').value,
    status: 'Scheduled',
  });

  renderAppointments();
  renderDashboardSchedule();
  updateDashboardStats();
  closeModal('doctor-profile-modal');
  showToast(`Appointment booked with ${drName} for ${patient}!`, 'success');

  // Navigate to Doctors → Appointments tab to show the new booking
  navigate('doctors');
  const apptTabBtn = [...document.querySelectorAll('#page-doctors .tab-btn')]
    .find(b => b.getAttribute('onclick').includes("'appointments'"));
  if (apptTabBtn) switchDoctorTab('appointments', apptTabBtn);
}

// ── Render: Appointments ──────────────────────────────

let apptFilter = 'All';

function renderAppointments(data) {
  if (!data) {
    data = appointments.filter(a => apptFilter === 'All' || a.status === apptFilter);
  }
  const q = (document.getElementById('appt-search')?.value || '').toLowerCase();
  if (q) data = data.filter(a => (`${a.patient} ${a.doctor} ${a.dept}`).toLowerCase().includes(q));

  const tbody = document.getElementById('appointments-tbody');
  const typeClass = { Consultation:'pill-blue', 'Follow-Up':'pill-orange', Emergency:'pill-red', 'Routine Checkup':'pill-green', Surgery:'pill-purple' };
  const statClass = { Scheduled:'pill-blue', Completed:'pill-green', Cancelled:'pill-gray' };
  tbody.innerHTML = data.map(a => `<tr>
    <td><span style="font-weight:600">${a.patient}</span></td>
    <td>${a.doctor}</td>
    <td>${a.dept}</td>
    <td><span style="font-weight:600">${formatDate(a.date)}</span><br><span style="font-size:11.5px;color:#64748b">${a.time}</span></td>
    <td><span class="pill ${typeClass[a.type] || 'pill-gray'}">${a.type}</span></td>
    <td><span class="pill ${statClass[a.status] || 'pill-gray'}">${a.status}</span></td>
    <td style="display:flex;gap:6px">
      ${a.status==='Scheduled' ? `<button class="btn btn-success btn-sm" onclick="completeAppt('${a.id}')">Complete</button>
      <button class="btn btn-danger btn-sm" onclick="cancelAppt('${a.id}')">Cancel</button>` :
      `<button class="btn btn-outline btn-sm" onclick="showToast('Viewing ${a.id}…','info')">View</button>`}
    </td>
  </tr>`).join('');
}

function filterAppointments(status, btn) {
  apptFilter = status;
  document.querySelectorAll('#page-appointments .tab-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderAppointments();
}

function filterAppointmentsSearch() { renderAppointments(); }

function addAppointment() {
  const patient = document.getElementById('a-patient').value.trim();
  if (!patient) { showToast('Please enter patient name','error'); return; }
  appointments.unshift({
    id:      'APT-' + String(appointments.length + 1).padStart(3,'0'),
    patient,
    doctor:  document.getElementById('a-doctor').value,
    dept:    document.getElementById('a-dept').value,
    date:    document.getElementById('a-date').value || new Date().toISOString().split('T')[0],
    time:    document.getElementById('a-time').value || '09:00',
    type:    document.getElementById('a-type').value,
    status: 'Scheduled',
  });
  renderAppointments();
  renderDashboardSchedule();
  updateDashboardStats();
  closeModal('add-appointment-modal');
  showToast(`Appointment booked for ${patient}!`, 'success');
  ['a-patient','a-date','a-time','a-notes'].forEach(id => { document.getElementById(id).value = ''; });

  // Navigate to Appointments page and reset filter to All
  navigate('appointments');
  apptFilter = 'All';
  const allBtn = document.querySelector('#page-appointments .tab-btn');
  if (allBtn) {
    document.querySelectorAll('#page-appointments .tab-btn').forEach(b => b.classList.remove('active'));
    allBtn.classList.add('active');
  }
  renderAppointments();
}

function completeAppt(id) {
  const a = appointments.find(x => x.id === id);
  if (a) { a.status = 'Completed'; renderAppointments(); showToast('Appointment marked complete','success'); }
}

function cancelAppt(id) {
  const a = appointments.find(x => x.id === id);
  if (a) { a.status = 'Cancelled'; renderAppointments(); showToast('Appointment cancelled','error'); }
}

// ── Render: Wards ─────────────────────────────────────

function renderWards() {
  const container = document.getElementById('wards-container');
  container.innerHTML = wards.map(w => {
    const beds = w.beds.map(b => {
      const label = { occupied:'Occupied', available:'Available', reserved:'Reserved', maintenance:'Maint.' }[b.status];
      return `<div class="bed-item ${b.status}">
        <div class="bed-num">B${String(b.num).padStart(2,'0')}</div>
        <div class="bed-status">${label}</div>
      </div>`;
    }).join('');
    const occ  = w.beds.filter(b => b.status === 'occupied').length;
    const avail= w.beds.filter(b => b.status === 'available').length;
    return `<div class="card" style="margin-bottom:20px">
      <div class="card-header">
        <span class="card-title">${w.name}</span>
        <div style="display:flex;gap:8px">
          <span class="pill pill-red">Occupied: ${occ}</span>
          <span class="pill pill-green">Free: ${avail}</span>
        </div>
      </div>
      <div class="card-body"><div class="bed-grid">${beds}</div></div>
    </div>`;
  }).join('');
}

// ── Render: Billing ───────────────────────────────────

function renderBills(data = bills) {
  const tbody = document.getElementById('billing-tbody');
  const statClass = { Paid:'pill-green', Pending:'pill-orange', Overdue:'pill-red' };
  tbody.innerHTML = data.map(b => `<tr>
    <td><span style="font-weight:700;color:#2563eb">${b.id}</span></td>
    <td><span style="font-weight:600">${b.patient}</span></td>
    <td>${b.dept}</td>
    <td style="font-weight:700">${formatMoney(b.amount)}</td>
    <td>${formatDate(b.date)}</td>
    <td><span class="pill ${statClass[b.status] || 'pill-gray'}">${b.status}</span></td>
    <td style="display:flex;gap:6px">
      ${b.status === 'Pending' || b.status === 'Overdue' ? `<button class="btn btn-success btn-sm" onclick="payBill('${b.id}')">Mark Paid</button>` : ''}
      <button class="btn btn-outline btn-sm" onclick="showToast('Printing ${b.id}…','info')">Print</button>
    </td>
  </tr>`).join('');
}

function filterBills() {
  const q      = document.getElementById('bill-search').value.toLowerCase();
  const status = document.getElementById('bill-filter-status').value;
  renderBills(bills.filter(b =>
    (`${b.patient} ${b.id} ${b.dept}`).toLowerCase().includes(q) &&
    (!status || b.status === status)
  ));
}

function addBill() {
  const patient = document.getElementById('b-patient').value.trim();
  if (!patient) { showToast('Please enter patient name','error'); return; }
  const consult  = parseFloat(document.getElementById('b-consult').value)  || 0;
  const medicine = parseFloat(document.getElementById('b-medicine').value) || 0;
  const lab      = parseFloat(document.getElementById('b-lab').value)      || 0;
  const room     = parseFloat(document.getElementById('b-room').value)     || 0;
  const total = consult + medicine + lab + room;
  bills.unshift({
    id:     'INV-' + String(bills.length + 1).padStart(3,'0'),
    patient,
    dept:   document.getElementById('b-dept').value,
    amount: total,
    date:   document.getElementById('b-date').value || new Date().toISOString().split('T')[0],
    status: document.getElementById('b-status').value,
  });
  renderBills();
  closeModal('add-bill-modal');
  showToast(`Invoice generated for ${patient} — ${formatMoney(total)}!`, 'success');
  ['b-patient','b-consult','b-medicine','b-lab','b-room','b-date'].forEach(id => { document.getElementById(id).value = ''; });
}

function payBill(id) {
  const b = bills.find(x => x.id === id);
  if (b) { b.status = 'Paid'; renderBills(); showToast(`${id} marked as Paid!`, 'success'); }
}

// ── Render: Pharmacy ──────────────────────────────────

function renderMedicines(data = medicines) {
  const tbody = document.getElementById('pharmacy-tbody');
  const statClass = { 'In Stock':'pill-green', 'Low Stock':'pill-orange', 'Out of Stock':'pill-red' };
  tbody.innerHTML = data.map(m => `<tr>
    <td><div style="font-weight:600">${m.name}</div><div style="font-size:11.5px;color:#64748b">${m.id}</div></td>
    <td><span class="pill pill-blue">${m.cat}</span></td>
    <td>
      <div style="font-weight:700;${m.stock < 50 ? 'color:#dc2626' : ''}">${m.stock} units</div>
      ${m.stock < 50 && m.stock > 0 ? '<div style="font-size:11px;color:#d97706">Reorder needed</div>' : ''}
    </td>
    <td style="font-weight:600">${formatMoney(m.price)}</td>
    <td>${formatDate(m.expiry)}</td>
    <td><span class="pill ${statClass[m.status] || 'pill-gray'}">${m.status}</span></td>
    <td style="display:flex;gap:6px">
      <button class="btn btn-primary btn-sm" onclick="showToast('Restocking ${m.name}…','info')">Restock</button>
      <button class="btn btn-danger btn-sm" onclick="deleteMedicine('${m.id}')">Del</button>
    </td>
  </tr>`).join('');
}

function filterMedicines() {
  const q   = document.getElementById('pharma-search').value.toLowerCase();
  const cat = document.getElementById('pharma-filter').value;
  renderMedicines(medicines.filter(m =>
    m.name.toLowerCase().includes(q) && (!cat || m.cat === cat)
  ));
}

function addMedicine() {
  const name = document.getElementById('m-name').value.trim();
  if (!name) { showToast('Please enter medicine name','error'); return; }
  const stock = parseInt(document.getElementById('m-stock').value) || 0;
  medicines.unshift({
    id:     'MED-' + String(medicines.length + 1).padStart(3,'0'),
    name,
    cat:    document.getElementById('m-cat').value,
    stock,
    price:  parseFloat(document.getElementById('m-price').value) || 0,
    expiry: document.getElementById('m-expiry').value,
    mfr:    document.getElementById('m-mfr').value,
    status: stock === 0 ? 'Out of Stock' : stock < 50 ? 'Low Stock' : 'In Stock',
  });
  renderMedicines();
  closeModal('add-medicine-modal');
  showToast(`${name} added to pharmacy!`, 'success');
  ['m-name','m-stock','m-price','m-expiry','m-mfr'].forEach(id => { document.getElementById(id).value = ''; });
}

function deleteMedicine(id) {
  const idx = medicines.findIndex(m => m.id === id);
  if (idx === -1) return;
  const name = medicines[idx].name;
  medicines.splice(idx, 1);
  renderMedicines();
  showToast(`${name} removed.`, 'error');
}

// ── Render: Staff ─────────────────────────────────────

function renderStaff(data = staff) {
  const tbody = document.getElementById('staff-tbody');
  const statClass = { Active:'pill-green', 'On Leave':'pill-orange', Inactive:'pill-gray' };
  tbody.innerHTML = data.map(s => {
    const bg = randomColor(s.fname + s.lname);
    return `<tr>
      <td><div class="avatar-cell">
        <div class="table-avatar" style="background:${bg}">${initials(s.fname,s.lname)}</div>
        <div><div style="font-weight:600">${s.fname} ${s.lname}</div><div style="font-size:11.5px;color:#64748b">${s.email}</div></div>
      </div></td>
      <td><span style="font-weight:600;color:#2563eb">${s.id}</span></td>
      <td><span class="pill pill-purple">${s.role}</span></td>
      <td>${s.dept}</td>
      <td style="font-size:12.5px">${s.shift}</td>
      <td><span class="pill ${statClass[s.status] || 'pill-gray'}">${s.status}</span></td>
      <td style="display:flex;gap:6px">
        <button class="btn btn-outline btn-sm" onclick="showToast('Viewing ${s.fname} ${s.lname}…','info')">View</button>
        <button class="btn btn-danger btn-sm" onclick="deleteStaff('${s.id}')">Del</button>
      </td>
    </tr>`;
  }).join('');
}

function filterStaff() {
  const q    = document.getElementById('staff-search').value.toLowerCase();
  const role = document.getElementById('staff-filter').value;
  renderStaff(staff.filter(s =>
    (`${s.fname} ${s.lname} ${s.id} ${s.dept}`).toLowerCase().includes(q) &&
    (!role || s.role === role)
  ));
}

function addStaff() {
  const fname = document.getElementById('s-fname').value.trim();
  const lname = document.getElementById('s-lname').value.trim();
  if (!fname || !lname) { showToast('Please enter first and last name','error'); return; }
  staff.unshift({
    id:    'ST-' + String(staff.length + 1).padStart(3,'0'),
    fname, lname,
    role:  document.getElementById('s-role').value,
    dept:  document.getElementById('s-dept').value,
    phone: document.getElementById('s-phone').value,
    email: document.getElementById('s-email').value,
    shift: document.getElementById('s-shift').value,
    join:  document.getElementById('s-join').value || new Date().toISOString().split('T')[0],
    status:'Active',
  });
  renderStaff();
  closeModal('add-staff-modal');
  showToast(`${fname} ${lname} added to staff!`, 'success');
  ['s-fname','s-lname','s-phone','s-email','s-join'].forEach(id => { document.getElementById(id).value = ''; });
}

function deleteStaff(id) {
  const idx = staff.findIndex(s => s.id === id);
  if (idx === -1) return;
  const name = `${staff[idx].fname} ${staff[idx].lname}`;
  staff.splice(idx, 1);
  renderStaff();
  showToast(`${name} removed.`, 'error');
}

// ── Dashboard ─────────────────────────────────────────

function updateDashboardStats() {
  document.getElementById('stat-patients').textContent    = patients.length;
  document.getElementById('stat-doctors').textContent     = doctors.length;
  const todayAppts = appointments.filter(a => a.date === new Date().toISOString().split('T')[0]);
  document.getElementById('stat-appointments').textContent = todayAppts.length || appointments.filter(a => a.status === 'Scheduled').length;
}

function renderDashboardSchedule() {
  const today = new Date().toISOString().split('T')[0];
  const todayAppts = appointments
    .filter(a => a.date === today || a.status === 'Scheduled')
    .slice(0, 6);
  const el = document.getElementById('dashboard-schedule');
  const typeClass = { Emergency:'urgent', 'Follow-Up':'follow-up', Completed:'completed' };
  el.innerHTML = todayAppts.map(a => `
    <div class="appt-item ${typeClass[a.type] || ''} ${a.status === 'Completed' ? 'completed' : ''}">
      <div class="appt-time">${a.time}</div>
      <div class="appt-info">
        <div class="appt-patient">${a.patient}</div>
        <div class="appt-doctor">${a.doctor} · ${a.type}</div>
      </div>
      <span class="pill ${a.status === 'Completed' ? 'pill-green' : a.status === 'Cancelled' ? 'pill-gray' : 'pill-blue'}" style="font-size:11px">${a.status}</span>
    </div>
  `).join('') || '<p style="color:#94a3b8;text-align:center;padding:20px">No appointments today</p>';
}

function renderDeptStats() {
  const depts = ['Cardiology','Neurology','Orthopedics','Pediatrics','Oncology','Emergency'];
  const maxPts = patients.length;
  const el = document.getElementById('dept-stats');
  el.innerHTML = depts.map((dept, i) => {
    const count = patients.filter(p => p.dept === dept).length;
    const pct   = maxPts ? Math.round((count / maxPts) * 100) : 0;
    const fill  = COLORS[i % COLORS.length];
    return `<div class="progress-row">
      <div class="progress-label"><span>${dept}</span><span>${count} patients</span></div>
      <div class="progress-bar"><div class="progress-fill" style="width:${pct}%;background:${fill}"></div></div>
    </div>`;
  }).join('');
}

// ── Charts ────────────────────────────────────────────

let admissionsChart, revenueChart, monthlyChart, deptRevenueChart;

function renderDashboardCharts() {
  const admCtx = document.getElementById('admissionsChart').getContext('2d');
  admissionsChart = new Chart(admCtx, {
    type: 'bar',
    data: {
      labels: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
      datasets: [{
        label: 'Admissions',
        data: [5, 8, 3, 12, 7, 9, 4],
        backgroundColor: '#3b82f620',
        borderColor: '#2563eb',
        borderWidth: 2,
        borderRadius: 6,
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, grid: { color: '#f1f5f9' }, ticks: { color: '#94a3b8', font: { size: 11 } } },
        x: { grid: { display: false }, ticks: { color: '#94a3b8', font: { size: 11 } } },
      },
    },
  });

  const revCtx = document.getElementById('revenueChart').getContext('2d');
  revenueChart = new Chart(revCtx, {
    type: 'line',
    data: {
      labels: ['Week 1','Week 2','Week 3','Week 4'],
      datasets: [{
        label: 'Revenue ($)',
        data: [10200, 14800, 11600, 16430],
        borderColor: '#16a34a',
        backgroundColor: '#dcfce780',
        fill: true,
        tension: 0.4,
        pointBackgroundColor: '#16a34a',
        pointRadius: 5,
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: false, grid: { color: '#f1f5f9' }, ticks: { color: '#94a3b8', font: { size: 11 }, callback: v => '$' + (v/1000).toFixed(0) + 'k' } },
        x: { grid: { display: false }, ticks: { color: '#94a3b8', font: { size: 11 } } },
      },
    },
  });
}

function renderReportCharts() {
  if (monthlyChart) return; // already rendered
  const mCtx = document.getElementById('monthlyChart').getContext('2d');
  monthlyChart = new Chart(mCtx, {
    type: 'line',
    data: {
      labels: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
      datasets: [{
        label: 'Patients',
        data: [82, 95, 88, 110, 103, 120, 115, 130, 98, 117, 122, 104],
        borderColor: '#2563eb',
        backgroundColor: '#dbeafe80',
        fill: true, tension: 0.4,
        pointBackgroundColor: '#2563eb',
        pointRadius: 4,
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, grid: { color: '#f1f5f9' }, ticks: { color: '#94a3b8', font: { size: 11 } } },
        x: { grid: { display: false }, ticks: { color: '#94a3b8', font: { size: 11 } } },
      },
    },
  });

  const drCtx = document.getElementById('deptRevenueChart').getContext('2d');
  deptRevenueChart = new Chart(drCtx, {
    type: 'doughnut',
    data: {
      labels: ['Cardiology','Neurology','Orthopedics','Pediatrics','Oncology','Surgery'],
      datasets: [{
        data: [128000, 95000, 142000, 78000, 187000, 113000],
        backgroundColor: COLORS.slice(0, 6),
        borderWidth: 2,
        borderColor: '#fff',
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom', labels: { font: { size: 11 }, color: '#64748b', boxWidth: 12 } },
      },
      cutout: '65%',
    },
  });
}

// ── Init ──────────────────────────────────────────────

function init() {
  // Set today's date as default for date inputs
  const today = new Date().toISOString().split('T')[0];
  document.querySelectorAll('input[type="date"]').forEach(el => {
    if (!el.value) el.value = today;
  });

  renderPatients();
  renderDoctors();
  renderAppointments();
  renderWards();
  renderBills();
  renderMedicines();
  renderStaff();
  renderDashboardSchedule();
  renderDeptStats();
  renderDashboardCharts();
  updateDashboardStats();
}

document.addEventListener('DOMContentLoaded', init);
