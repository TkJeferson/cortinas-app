const express = require('express');
const bcrypt = require('bcryptjs');
const { getDb } = require('../db/schema');
const { authMiddleware, adminOnly } = require('../middleware/auth');

const router = express.Router();

// GET /api/employees
router.get('/', authMiddleware, adminOnly, (req, res) => {
  const db = getDb();
  const employees = db.prepare(`
    SELECT e.id, e.user_id, e.role_type, e.rate_per_meter, e.active,
           u.name, u.email, u.phone,
           COUNT(DISTINCT oa.order_id) AS orders_worked,
           COALESCE(SUM(oa.amount_earned), 0) AS total_earned
    FROM employees e
    JOIN users u ON u.id = e.user_id
    LEFT JOIN order_assignments oa ON oa.employee_id = e.id
    GROUP BY e.id
    ORDER BY u.name
  `).all();
  res.json(employees);
});

// GET /api/employees/:id
router.get('/:id', authMiddleware, adminOnly, (req, res) => {
  const db = getDb();
  const emp = db.prepare(`
    SELECT e.id, e.user_id, e.role_type, e.rate_per_meter, e.active,
           u.name, u.email, u.phone
    FROM employees e JOIN users u ON u.id = e.user_id
    WHERE e.id = ?
  `).get(req.params.id);
  if (!emp) return res.status(404).json({ error: 'Funcionária não encontrada' });

  const assignments = db.prepare(`
    SELECT oa.id, oa.order_id, oa.meters_worked, oa.amount_earned, oa.created_at,
           o.status
    FROM order_assignments oa JOIN orders o ON o.id = oa.order_id
    WHERE oa.employee_id = ?
    ORDER BY oa.created_at DESC
  `).all(req.params.id);

  res.json({ ...emp, assignments });
});

// POST /api/employees – cria usuário + funcionária
router.post('/', authMiddleware, adminOnly, (req, res) => {
  const { name, email, password, phone, role_type, rate_per_meter } = req.body;
  if (!name || !email || !password || !role_type || rate_per_meter === undefined) {
    return res.status(400).json({ error: 'Todos os campos são obrigatórios' });
  }

  const db = getDb();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase().trim());
  if (existing) return res.status(409).json({ error: 'Email já cadastrado' });

  const hash = bcrypt.hashSync(password, 10);
  const normalizedEmail = email.toLowerCase().trim();

  db.prepare(
    'INSERT INTO users (name, email, password, phone, role) VALUES (?, ?, ?, ?, ?)'
  ).run(name, normalizedEmail, hash, phone || '', 'employee');

  // Query by email to get the real ID (sql.js lastInsertRowid is unreliable)
  const newUser = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (!newUser) return res.status(500).json({ error: 'Erro ao criar usuário' });

  let empId;
  try {
    db.prepare(
      'INSERT INTO employees (user_id, role_type, rate_per_meter) VALUES (?, ?, ?)'
    ).run(newUser.id, role_type, parseFloat(rate_per_meter));

    // Query by user_id to get the real employee ID
    const newEmp = db.prepare('SELECT id FROM employees WHERE user_id = ?').get(newUser.id);
    empId = newEmp?.id;
  } catch (empErr) {
    // Cleanup orphaned user if employee insert failed
    db.prepare('DELETE FROM users WHERE id = ?').run(newUser.id);
    throw empErr;
  }

  res.status(201).json({ id: empId, user_id: newUser.id, name, email: normalizedEmail, role_type, rate_per_meter });
});

// PUT /api/employees/:id
router.put('/:id', authMiddleware, adminOnly, (req, res) => {
  const { name, phone, role_type, rate_per_meter, active } = req.body;
  const db = getDb();

  const emp = db.prepare('SELECT * FROM employees WHERE id = ?').get(req.params.id);
  if (!emp) return res.status(404).json({ error: 'Funcionária não encontrada' });

  if (name || phone) {
    db.prepare('UPDATE users SET name = COALESCE(?, name), phone = COALESCE(?, phone) WHERE id = ?')
      .run(name || null, phone || null, emp.user_id);
  }
  db.prepare(`
    UPDATE employees SET role_type = COALESCE(?, role_type),
      rate_per_meter = COALESCE(?, rate_per_meter),
      active = COALESCE(?, active)
    WHERE id = ?
  `).run(role_type || null, rate_per_meter !== undefined ? parseFloat(rate_per_meter) : null,
         active !== undefined ? active : null, req.params.id);

  res.json({ success: true });
});

module.exports = router;
