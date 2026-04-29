// ════════════════════════════════════════════════════
//  Aiden Hospital HMS — Express Backend (MySQL)
//  Run:  node server.js
//  URL:  http://localhost:3000
// ════════════════════════════════════════════════════

const express  = require('express');
const cors     = require('cors');
const mysql    = require('mysql2/promise');
const path     = require('path');
const bcrypt   = require('bcryptjs');
const jwt      = require('jsonwebtoken');

const JWT_SECRET = 'aiden_hospital_secret_2026';

const app  = express();
const PORT = 3000;

app.use(cors({
  origin: '*',
  methods: ['GET','POST','PUT','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
}));
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// ── MySQL Connection Pool ─────────────────────────
const db = mysql.createPool({
  host:     'localhost',
  port:     3306,
  user:     'root',
  password: 'God@100194',
  database: 'aiden_hospital',
  waitForConnections: true,
  connectionLimit:    10,
});

// ── Response helpers ──────────────────────────────
const ok  = (res, data, msg = 'Success') => res.json({ success: true, msg, data });
const err = (res, msg, status = 400)     => res.status(status).json({ success: false, msg });

// ── ID generator ──────────────────────────────────
async function nextId(prefix, table) {
  const col = table === 'appointments' ? 'id' : 'id';
  const [rows] = await db.query(`SELECT id FROM ${table} ORDER BY id DESC LIMIT 1`);
  if (!rows.length) return `${prefix}-001`;
  const last = parseInt(rows[0].id.replace(prefix + '-', '')) || 0;
  return `${prefix}-${String(last + 1).padStart(3, '0')}`;
}

// ════════════════════════════════════════════════════
//  AUTH
// ════════════════════════════════════════════════════

app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, password, role, fname, lname, email } = req.body;
    if (!username || !password) return err(res, 'Username and password required');
    const hashed = await bcrypt.hash(password, 10);
    await db.query('INSERT INTO users (username, password, role, fname, lname, email) VALUES (?,?,?,?,?,?)',
      [username, hashed, role || 'staff', fname || '', lname || '', email || '']);
    ok(res, { username, role }, 'User registered');
  } catch(e) {
    if (e.code === 'ER_DUP_ENTRY') return err(res, 'Username already exists');
    err(res, e.message, 500);
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return err(res, 'Username and password required');
    const [rows] = await db.query('SELECT * FROM users WHERE username = ?', [username]);
    if (!rows.length) return err(res, 'Invalid username or password', 401);
    const user  = rows[0];
    const match = await bcrypt.compare(password, user.password);
    if (!match) return err(res, 'Invalid username or password', 401);
    const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '8h' });
    ok(res, { token, user: { username: user.username, role: user.role, fname: user.fname, lname: user.lname } }, 'Login successful');
  } catch(e) { err(res, e.message, 500); }
});

function authMiddleware(req, res, next) {
  const token = req.headers['authorization']?.split(' ')[1];
  if (!token) return err(res, 'No token provided', 401);
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch(e) { err(res, 'Invalid or expired token', 401); }
}

app.get('/api/auth/me', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT id, username, role, fname, lname, email, status FROM users WHERE id = ?', [req.user.id]);
    if (!rows.length) return err(res, 'User not found', 404);
    ok(res, rows[0]);
  } catch(e) { err(res, e.message, 500); }
});

// ════════════════════════════════════════════════════
//  PATIENTS
// ════════════════════════════════════════════════════
app.get('/api/patients', async (req, res) => {
  try {
    let sql = 'SELECT * FROM patients WHERE 1=1';
    const params = [];
    if (req.query.search) { sql += ' AND CONCAT(fname," ",lname," ",id," ",dept) LIKE ?'; params.push(`%${req.query.search}%`); }
    if (req.query.status) { sql += ' AND status = ?'; params.push(req.query.status); }
    if (req.query.dept)   { sql += ' AND dept = ?';   params.push(req.query.dept); }
    const [rows] = await db.query(sql, params);
    ok(res, rows);
  } catch(e) { err(res, e.message, 500); }
});

app.get('/api/patients/:id', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM patients WHERE id = ?', [req.params.id]);
    if (!rows.length) return err(res, 'Patient not found', 404);
    ok(res, rows[0]);
  } catch(e) { err(res, e.message, 500); }
});

app.post('/api/patients', async (req, res) => {
  try {
    const { fname, lname } = req.body;
    if (!fname || !lname) return err(res, 'First name and last name are required');
    const id = await nextId('PT', 'patients');
    const data = {
      id, fname, lname,
      dob:       req.body.dob       || null,
      gender:    req.body.gender    || 'Male',
      blood:     req.body.blood     || 'O+',
      phone:     req.body.phone     || '',
      email:     req.body.email     || '',
      dept:      req.body.dept      || 'General',
      status:    req.body.status    || 'Admitted',
      admit:     req.body.admit     || new Date().toISOString().split('T')[0],
      emergency: req.body.emergency || '',
      address:   req.body.address   || '',
    };
    await db.query('INSERT INTO patients SET ?', data);
    ok(res, data, 'Patient registered');
  } catch(e) { err(res, e.message, 500); }
});

app.put('/api/patients/:id', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM patients WHERE id = ?', [req.params.id]);
    if (!rows.length) return err(res, 'Patient not found', 404);
    await db.query('UPDATE patients SET ? WHERE id = ?', [req.body, req.params.id]);
    const [updated] = await db.query('SELECT * FROM patients WHERE id = ?', [req.params.id]);
    ok(res, updated[0], 'Patient updated');
  } catch(e) { err(res, e.message, 500); }
});

app.delete('/api/patients/:id', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM patients WHERE id = ?', [req.params.id]);
    if (!rows.length) return err(res, 'Patient not found', 404);
    await db.query('DELETE FROM patients WHERE id = ?', [req.params.id]);
    ok(res, { id: req.params.id }, 'Patient deleted');
  } catch(e) { err(res, e.message, 500); }
});

// ════════════════════════════════════════════════════
//  DOCTORS
// ════════════════════════════════════════════════════
app.get('/api/doctors', async (req, res) => {
  try {
    let sql = 'SELECT * FROM doctors WHERE 1=1';
    const params = [];
    if (req.query.search) { sql += ' AND CONCAT(fname," ",lname," ",spec," ",dept) LIKE ?'; params.push(`%${req.query.search}%`); }
    if (req.query.dept)   { sql += ' AND dept = ?'; params.push(req.query.dept); }
    if (req.query.spec)   { sql += ' AND spec = ?'; params.push(req.query.spec); }
    const [rows] = await db.query(sql, params);
    ok(res, rows);
  } catch(e) { err(res, e.message, 500); }
});

app.get('/api/doctors/:id', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM doctors WHERE id = ?', [req.params.id]);
    if (!rows.length) return err(res, 'Doctor not found', 404);
    ok(res, rows[0]);
  } catch(e) { err(res, e.message, 500); }
});

app.post('/api/doctors', async (req, res) => {
  try {
    const { fname, lname } = req.body;
    if (!fname || !lname) return err(res, 'First name and last name are required');
    const id = await nextId('DR', 'doctors');
    const data = {
      id, fname, lname,
      gender:   req.body.gender   || 'male',
      spec:     req.body.spec     || 'General Practitioner',
      dept:     req.body.dept     || 'General',
      phone:    req.body.phone    || '',
      email:    req.body.email    || '',
      exp:      parseInt(req.body.exp) || 0,
      avail:    req.body.avail    || 'Mon-Fri',
      rating:   parseFloat(req.body.rating) || 4.5,
      patients: parseInt(req.body.patients) || 0,
    };
    await db.query('INSERT INTO doctors SET ?', data);
    ok(res, data, 'Doctor added');
  } catch(e) { err(res, e.message, 500); }
});

app.put('/api/doctors/:id', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM doctors WHERE id = ?', [req.params.id]);
    if (!rows.length) return err(res, 'Doctor not found', 404);
    await db.query('UPDATE doctors SET ? WHERE id = ?', [req.body, req.params.id]);
    const [updated] = await db.query('SELECT * FROM doctors WHERE id = ?', [req.params.id]);
    ok(res, updated[0], 'Doctor updated');
  } catch(e) { err(res, e.message, 500); }
});

app.delete('/api/doctors/:id', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM doctors WHERE id = ?', [req.params.id]);
    if (!rows.length) return err(res, 'Doctor not found', 404);
    await db.query('DELETE FROM doctors WHERE id = ?', [req.params.id]);
    ok(res, { id: req.params.id }, 'Doctor deleted');
  } catch(e) { err(res, e.message, 500); }
});

// ════════════════════════════════════════════════════
//  APPOINTMENTS
// ════════════════════════════════════════════════════
app.get('/api/appointments', async (req, res) => {
  try {
    let sql = 'SELECT * FROM appointments WHERE 1=1';
    const params = [];
    if (req.query.search) { sql += ' AND CONCAT(patient," ",doctor," ",dept) LIKE ?'; params.push(`%${req.query.search}%`); }
    if (req.query.status) { sql += ' AND status = ?'; params.push(req.query.status); }
    if (req.query.doctor) { sql += ' AND doctor = ?'; params.push(req.query.doctor); }
    if (req.query.date)   { sql += ' AND date = ?';   params.push(req.query.date); }
    sql += ' ORDER BY date DESC, time DESC';
    const [rows] = await db.query(sql, params);
    ok(res, rows);
  } catch(e) { err(res, e.message, 500); }
});

app.get('/api/appointments/:id', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM appointments WHERE id = ?', [req.params.id]);
    if (!rows.length) return err(res, 'Appointment not found', 404);
    ok(res, rows[0]);
  } catch(e) { err(res, e.message, 500); }
});

app.post('/api/appointments', async (req, res) => {
  try {
    const { patient } = req.body;
    if (!patient) return err(res, 'Patient name is required');
    const id = await nextId('APT', 'appointments');
    const data = {
      id, patient,
      doctor: req.body.doctor || '',
      dept:   req.body.dept   || '',
      date:   req.body.date   || new Date().toISOString().split('T')[0],
      time:   req.body.time   || '09:00',
      type:   req.body.type   || 'Consultation',
      status: 'Scheduled',
      notes:  req.body.notes  || '',
    };
    await db.query('INSERT INTO appointments SET ?', data);
    ok(res, data, 'Appointment booked');
  } catch(e) { err(res, e.message, 500); }
});

app.put('/api/appointments/:id', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM appointments WHERE id = ?', [req.params.id]);
    if (!rows.length) return err(res, 'Appointment not found', 404);
    await db.query('UPDATE appointments SET ? WHERE id = ?', [req.body, req.params.id]);
    const [updated] = await db.query('SELECT * FROM appointments WHERE id = ?', [req.params.id]);
    ok(res, updated[0], 'Appointment updated');
  } catch(e) { err(res, e.message, 500); }
});

app.delete('/api/appointments/:id', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM appointments WHERE id = ?', [req.params.id]);
    if (!rows.length) return err(res, 'Appointment not found', 404);
    await db.query('DELETE FROM appointments WHERE id = ?', [req.params.id]);
    ok(res, { id: req.params.id }, 'Appointment deleted');
  } catch(e) { err(res, e.message, 500); }
});

// ════════════════════════════════════════════════════
//  BILLS
// ════════════════════════════════════════════════════
app.get('/api/bills', async (req, res) => {
  try {
    let sql = 'SELECT * FROM bills WHERE 1=1';
    const params = [];
    if (req.query.search) { sql += ' AND CONCAT(patient," ",id," ",dept) LIKE ?'; params.push(`%${req.query.search}%`); }
    if (req.query.status) { sql += ' AND status = ?'; params.push(req.query.status); }
    sql += ' ORDER BY date DESC';
    const [rows] = await db.query(sql, params);
    ok(res, rows);
  } catch(e) { err(res, e.message, 500); }
});

app.post('/api/bills', async (req, res) => {
  try {
    const { patient } = req.body;
    if (!patient) return err(res, 'Patient name is required');
    const id = await nextId('INV', 'bills');
    const total = (parseFloat(req.body.consult)  || 0) +
                  (parseFloat(req.body.medicine) || 0) +
                  (parseFloat(req.body.lab)      || 0) +
                  (parseFloat(req.body.room)     || 0) +
                  (parseFloat(req.body.amount)   || 0);
    const data = {
      id, patient,
      dept:   req.body.dept   || 'General',
      amount: total,
      date:   req.body.date   || new Date().toISOString().split('T')[0],
      status: req.body.status || 'Pending',
    };
    await db.query('INSERT INTO bills SET ?', data);
    ok(res, data, 'Invoice generated');
  } catch(e) { err(res, e.message, 500); }
});

app.put('/api/bills/:id', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM bills WHERE id = ?', [req.params.id]);
    if (!rows.length) return err(res, 'Invoice not found', 404);
    await db.query('UPDATE bills SET ? WHERE id = ?', [req.body, req.params.id]);
    const [updated] = await db.query('SELECT * FROM bills WHERE id = ?', [req.params.id]);
    ok(res, updated[0], 'Invoice updated');
  } catch(e) { err(res, e.message, 500); }
});

app.delete('/api/bills/:id', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM bills WHERE id = ?', [req.params.id]);
    if (!rows.length) return err(res, 'Invoice not found', 404);
    await db.query('DELETE FROM bills WHERE id = ?', [req.params.id]);
    ok(res, { id: req.params.id }, 'Invoice deleted');
  } catch(e) { err(res, e.message, 500); }
});

// ════════════════════════════════════════════════════
//  MEDICINES
// ════════════════════════════════════════════════════
app.get('/api/medicines', async (req, res) => {
  try {
    let sql = 'SELECT * FROM medicines WHERE 1=1';
    const params = [];
    if (req.query.search) { sql += ' AND name LIKE ?'; params.push(`%${req.query.search}%`); }
    if (req.query.cat)    { sql += ' AND cat = ?'; params.push(req.query.cat); }
    const [rows] = await db.query(sql, params);
    ok(res, rows);
  } catch(e) { err(res, e.message, 500); }
});

app.post('/api/medicines', async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) return err(res, 'Medicine name is required');
    const id = await nextId('MED', 'medicines');
    const stock = parseInt(req.body.stock) || 0;
    const data = {
      id, name,
      cat:    req.body.cat    || 'General',
      stock,
      price:  parseFloat(req.body.price) || 0,
      expiry: req.body.expiry || null,
      status: stock === 0 ? 'Out of Stock' : stock < 50 ? 'Low Stock' : 'In Stock',
    };
    await db.query('INSERT INTO medicines SET ?', data);
    ok(res, data, 'Medicine added');
  } catch(e) { err(res, e.message, 500); }
});

app.put('/api/medicines/:id', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM medicines WHERE id = ?', [req.params.id]);
    if (!rows.length) return err(res, 'Medicine not found', 404);
    const stock = req.body.stock !== undefined ? parseInt(req.body.stock) : rows[0].stock;
    req.body.status = stock === 0 ? 'Out of Stock' : stock < 50 ? 'Low Stock' : 'In Stock';
    await db.query('UPDATE medicines SET ? WHERE id = ?', [req.body, req.params.id]);
    const [updated] = await db.query('SELECT * FROM medicines WHERE id = ?', [req.params.id]);
    ok(res, updated[0], 'Medicine updated');
  } catch(e) { err(res, e.message, 500); }
});

app.delete('/api/medicines/:id', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM medicines WHERE id = ?', [req.params.id]);
    if (!rows.length) return err(res, 'Medicine not found', 404);
    await db.query('DELETE FROM medicines WHERE id = ?', [req.params.id]);
    ok(res, { id: req.params.id }, 'Medicine deleted');
  } catch(e) { err(res, e.message, 500); }
});

// ════════════════════════════════════════════════════
//  STAFF
// ════════════════════════════════════════════════════
app.get('/api/staff', async (req, res) => {
  try {
    let sql = 'SELECT * FROM staff WHERE 1=1';
    const params = [];
    if (req.query.search) { sql += ' AND CONCAT(fname," ",lname," ",id," ",dept) LIKE ?'; params.push(`%${req.query.search}%`); }
    if (req.query.role)   { sql += ' AND role = ?'; params.push(req.query.role); }
    const [rows] = await db.query(sql, params);
    ok(res, rows);
  } catch(e) { err(res, e.message, 500); }
});

app.post('/api/staff', async (req, res) => {
  try {
    const { fname, lname } = req.body;
    if (!fname || !lname) return err(res, 'First name and last name are required');
    const id = await nextId('ST', 'staff');
    const data = {
      id, fname, lname,
      role:      req.body.role  || 'Staff',
      dept:      req.body.dept  || 'General',
      phone:     req.body.phone || '',
      email:     req.body.email || '',
      shift:     req.body.shift || 'Morning (6am-2pm)',
      join_date: req.body.join  || new Date().toISOString().split('T')[0],
      status:    'Active',
    };
    await db.query('INSERT INTO staff SET ?', data);
    ok(res, { ...data, join: data.join_date }, 'Staff added');
  } catch(e) { err(res, e.message, 500); }
});

app.put('/api/staff/:id', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM staff WHERE id = ?', [req.params.id]);
    if (!rows.length) return err(res, 'Staff not found', 404);
    await db.query('UPDATE staff SET ? WHERE id = ?', [req.body, req.params.id]);
    const [updated] = await db.query('SELECT * FROM staff WHERE id = ?', [req.params.id]);
    ok(res, updated[0], 'Staff updated');
  } catch(e) { err(res, e.message, 500); }
});

app.delete('/api/staff/:id', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM staff WHERE id = ?', [req.params.id]);
    if (!rows.length) return err(res, 'Staff not found', 404);
    await db.query('DELETE FROM staff WHERE id = ?', [req.params.id]);
    ok(res, { id: req.params.id }, 'Staff deleted');
  } catch(e) { err(res, e.message, 500); }
});

// ════════════════════════════════════════════════════
//  DASHBOARD STATS
// ════════════════════════════════════════════════════
app.get('/api/stats', async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const [[{ patients }]]          = await db.query('SELECT COUNT(*) AS patients FROM patients');
    const [[{ doctors }]]           = await db.query('SELECT COUNT(*) AS doctors FROM doctors');
    const [[{ staff }]]             = await db.query('SELECT COUNT(*) AS staff FROM staff');
    const [[{ todayAppointments }]] = await db.query('SELECT COUNT(*) AS todayAppointments FROM appointments WHERE date = ?', [today]);
    const [[{ scheduledAppts }]]    = await db.query('SELECT COUNT(*) AS scheduledAppts FROM appointments WHERE status = "Scheduled"');
    const [[{ admittedPatients }]]  = await db.query('SELECT COUNT(*) AS admittedPatients FROM patients WHERE status = "Admitted"');
    const [[{ pendingBills }]]      = await db.query('SELECT COUNT(*) AS pendingBills FROM bills WHERE status = "Pending"');
    const [[{ totalRevenue }]]      = await db.query('SELECT COALESCE(SUM(amount),0) AS totalRevenue FROM bills WHERE status = "Paid"');
    const [[{ lowStockMeds }]]      = await db.query('SELECT COUNT(*) AS lowStockMeds FROM medicines WHERE status IN ("Low Stock","Out of Stock")');
    ok(res, { patients, doctors, staff, todayAppointments, scheduledAppts, admittedPatients, pendingBills, totalRevenue, lowStockMeds });
  } catch(e) { err(res, e.message, 500); }
});

// ════════════════════════════════════════════════════
//  GLOBAL SEARCH
// ════════════════════════════════════════════════════
app.get('/api/search', async (req, res) => {
  try {
    const q = `%${req.query.q || ''}%`;
    if (!req.query.q) return ok(res, { patients: [], doctors: [], appointments: [] });
    const [patients]     = await db.query('SELECT * FROM patients WHERE CONCAT(fname," ",lname," ",id) LIKE ? LIMIT 5', [q]);
    const [doctors]      = await db.query('SELECT * FROM doctors WHERE CONCAT(fname," ",lname," ",spec) LIKE ? LIMIT 5', [q]);
    const [appointments] = await db.query('SELECT * FROM appointments WHERE CONCAT(patient," ",doctor) LIKE ? LIMIT 5', [q]);
    ok(res, { patients, doctors, appointments });
  } catch(e) { err(res, e.message, 500); }
});

// ── 404 for unknown API routes ─────────────────────
app.use((req, res, next) => {
  if (req.path.startsWith('/api/')) {
    err(res, `API route ${req.path} not found`, 404);
  } else {
    next();
  }
});

// ── Start server ───────────────────────────────────
app.listen(PORT, async () => {
  try {
    await db.query('SELECT 1');
    console.log('');
    console.log('  ╔══════════════════════════════════════╗');
    console.log('  ║   🏥  Aiden Hospital HMS Backend     ║');
    console.log(`  ║   Server running on port ${PORT}         ║`);
    console.log('  ╠══════════════════════════════════════╣');
    console.log(`  ║   Admin Panel: http://localhost:${PORT}  ║`);
    console.log(`  ║   Front Page:  http://localhost:${PORT}/landing.html ║`);
    console.log('  ║   Database:    MySQL ✅               ║');
    console.log('  ╚══════════════════════════════════════╝');
    console.log('');
  } catch(e) {
    console.log('  ❌ MySQL connection failed:', e.message);
  }
});
