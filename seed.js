// ════════════════════════════════════════════════════
//  Aiden Hospital — Database Seed Script
//  Run once: node seed.js
// ════════════════════════════════════════════════════

const mysql  = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function seed() {
  const db = await mysql.createConnection({
    host:     'localhost',
    port:     3306,
    user:     'root',
    password: 'God@100194',
    database: 'aiden_hospital',
  });

  console.log('Connected to MySQL...');

  // ── Patients ──────────────────────────────────────
  await db.query(`INSERT IGNORE INTO patients VALUES
    ('PT-001','Emily','Johnson','1985-03-12','Female','A+','555-1001','emily@email.com','Cardiology','Admitted','2026-04-10','John Johnson 555-2001','12 Oak Ave'),
    ('PT-002','Michael','Brown','1972-07-28','Male','O+','555-1002','mbrown@email.com','Neurology','Outpatient','2026-04-12','Lisa Brown 555-2002','34 Pine St'),
    ('PT-003','Sarah','Davis','1990-11-05','Female','B-','555-1003','sarah@email.com','Orthopedics','Admitted','2026-04-08','Mark Davis 555-2003','56 Elm Rd'),
    ('PT-004','Robert','Martinez','1965-02-19','Male','AB+','555-1004','rmart@email.com','Cardiology','Discharged','2026-04-01','Anna Martinez 555-2004','78 Maple Dr'),
    ('PT-005','Jessica','Wilson','2002-09-30','Female','O-','555-1005','jwilson@email.com','Pediatrics','Admitted','2026-04-13','Tom Wilson 555-2005','90 Cedar Ln'),
    ('PT-006','David','Taylor','1958-06-14','Male','A-','555-1006','dtaylor@email.com','Oncology','Admitted','2026-04-05','Mary Taylor 555-2006','11 Birch Blvd'),
    ('PT-007','Amanda','Anderson','1995-12-22','Female','B+','555-1007','amanda@email.com','General Surgery','Outpatient','2026-04-14','Chris Anderson 555-2007','22 Walnut Way'),
    ('PT-008','James','Thomas','1980-04-08','Male','AB-','555-1008','jthomas@email.com','Emergency','Admitted','2026-04-14','Sue Thomas 555-2008','33 Spruce St')`);
  console.log('✅ Patients inserted');

  // ── Doctors ───────────────────────────────────────
  await db.query(`INSERT IGNORE INTO doctors VALUES
    ('DR-001','James','Wilson','male','Cardiologist','Cardiology','555-3001','jwilson@hospital.com',15,'Mon-Fri',342,4.9),
    ('DR-002','Derlyn','Aiden','female','Gynecologist','Gynecology','555-3002','daiden@hospital.com',10,'Mon-Wed',289,4.8),
    ('DR-003','Robert','Chen','male','Neurologist','Neurology','555-3003','rchen@hospital.com',12,'Tue-Sat',198,4.7),
    ('DR-004','Maria','Garcia','female','Pediatrician','Pediatrics','555-3004','mgarcia@hospital.com',8,'Mon-Fri',156,4.8),
    ('DR-005','William','Thompson','male','Orthopedic Surgeon','Orthopedics','555-3005','wthompson@hospital.com',20,'Wed-Sun',421,4.9),
    ('DR-006','Jennifer','Lee','female','Oncologist','Oncology','555-3006','jlee@hospital.com',14,'Mon-Thu',267,4.7)`);
  console.log('✅ Doctors inserted');

  // ── Appointments ──────────────────────────────────
  await db.query(`INSERT IGNORE INTO appointments VALUES
    ('APT-001','Emily Johnson','Dr. James Wilson','Cardiology','2026-04-15','09:00','Consultation','Scheduled',''),
    ('APT-002','Michael Brown','Dr. Robert Chen','Neurology','2026-04-15','10:30','Follow-Up','Scheduled',''),
    ('APT-003','Sarah Davis','Dr. William Thompson','Orthopedics','2026-04-14','14:00','Routine Checkup','Completed',''),
    ('APT-004','Robert Martinez','Dr. James Wilson','Cardiology','2026-04-16','11:00','Follow-Up','Scheduled',''),
    ('APT-005','Jessica Wilson','Dr. Maria Garcia','Pediatrics','2026-04-15','15:30','Consultation','Scheduled','')`);
  console.log('✅ Appointments inserted');

  // ── Bills ─────────────────────────────────────────
  await db.query(`INSERT IGNORE INTO bills VALUES
    ('INV-001','Emily Johnson','Cardiology',1250.00,'2026-04-10','Paid'),
    ('INV-002','Michael Brown','Neurology',980.00,'2026-04-12','Pending'),
    ('INV-003','Sarah Davis','Orthopedics',3200.00,'2026-04-08','Paid'),
    ('INV-004','Robert Martinez','Cardiology',750.00,'2026-04-01','Overdue'),
    ('INV-005','Jessica Wilson','Pediatrics',450.00,'2026-04-13','Pending'),
    ('INV-006','David Taylor','Oncology',5800.00,'2026-04-05','Pending'),
    ('INV-007','Amanda Anderson','General Surgery',2100.00,'2026-04-14','Paid'),
    ('INV-008','James Thomas','Emergency',870.00,'2026-04-14','Pending')`);
  console.log('✅ Bills inserted');

  // ── Medicines ─────────────────────────────────────
  await db.query(`INSERT IGNORE INTO medicines VALUES
    ('MED-001','Amoxicillin 500mg','Antibiotic',850,1.20,'2027-06-30','In Stock'),
    ('MED-002','Ibuprofen 400mg','Analgesic',1200,0.45,'2027-12-31','In Stock'),
    ('MED-003','Lisinopril 10mg','Antihypertensive',40,2.80,'2026-09-15','Low Stock'),
    ('MED-004','Metformin 500mg','Antidiabetic',620,0.90,'2027-03-20','In Stock'),
    ('MED-005','Vitamin D3 1000IU','Vitamin',0,0.30,'2027-01-10','Out of Stock'),
    ('MED-006','Atorvastatin 20mg','Antihypertensive',300,3.50,'2026-11-28','In Stock'),
    ('MED-007','Paracetamol 500mg','Analgesic',2000,0.15,'2028-05-15','In Stock'),
    ('MED-008','Azithromycin 250mg','Antibiotic',15,4.20,'2026-07-22','Low Stock')`);
  console.log('✅ Medicines inserted');

  // ── Staff ─────────────────────────────────────────
  await db.query(`INSERT IGNORE INTO staff VALUES
    ('ST-001','Nancy','Adams','Nurse','Cardiology','555-4001','nadams@hospital.com','Morning (6am-2pm)','2023-01-15','Active'),
    ('ST-002','Carlos','Rivera','Technician','Neurology','555-4002','crivera@hospital.com','Afternoon (2pm-10pm)','2022-06-20','Active'),
    ('ST-003','Patricia','White','Receptionist','Reception','555-4003','pwhite@hospital.com','Morning (6am-2pm)','2024-03-10','Active'),
    ('ST-004','Kevin','Harris','Pharmacist','Pharmacy','555-4004','kharris@hospital.com','Afternoon (2pm-10pm)','2021-09-05','Active'),
    ('ST-005','Betty','Lee','Nurse','Pediatrics','555-4005','blee@hospital.com','Night (10pm-6am)','2020-12-01','On Leave'),
    ('ST-006','George','Clark','Admin','Administration','555-4006','gclark@hospital.com','Morning (6am-2pm)','2019-07-18','Active')`);
  console.log('✅ Staff inserted');

  // ── Default Admin User ────────────────────────────
  const hashed = await bcrypt.hash('Admin@1234', 10);
  await db.query(`INSERT IGNORE INTO users (username, password, role, fname, lname, email) VALUES (?,?,?,?,?,?)`,
    ['admin', hashed, 'admin', 'Admin', 'User', 'admin@aidenhospital.com']);
  console.log('✅ Default admin user created');
  console.log('   Username: admin');
  console.log('   Password: Admin@1234');

  console.log('');
  console.log('🎉 All data seeded successfully!');
  await db.end();
}

seed().catch(console.error);
