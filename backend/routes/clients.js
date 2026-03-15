const express = require('express');
const bcrypt = require('bcryptjs');
const { getDb } = require('../db/schema');
const { authMiddleware, adminOnly } = require('../middleware/auth');

const router = express.Router();

// GET /api/clients – lista todos os clientes (admin only)
router.get('/', authMiddleware, adminOnly, (req, res) => {
  const db = getDb();
  const clients = db.prepare(`
    SELECT u.id, u.name, u.email, u.phone, u.active, u.created_at,
           COUNT(o.id) AS total_orders
    FROM users u
    LEFT JOIN orders o ON o.client_id = u.id
    WHERE u.role = 'client'
    GROUP BY u.id
    ORDER BY u.name
  `).all();
  res.json(clients);
});

// GET /api/clients/:id (admin only)
router.get('/:id', authMiddleware, adminOnly, (req, res) => {
  const db = getDb();
  const client = db.prepare(`
    SELECT id, name, email, phone, active, created_at
    FROM users WHERE id = ? AND role = 'client'
  `).get(req.params.id);
  if (!client) return res.status(404).json({ error: 'Cliente não encontrado' });

  const orders = db.prepare(`
    SELECT id, status, deadline, total_price, payment_status, created_at
    FROM orders WHERE client_id = ? ORDER BY created_at DESC
  `).all(req.params.id);

  res.json({ ...client, orders });
});

// POST /api/clients – admin cria um cliente manualmente
router.post('/', authMiddleware, adminOnly, (req, res) => {
  const { name, email, password, phone } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Nome, email e senha são obrigatórios' });
  }
  const db = getDb();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase().trim());
  if (existing) return res.status(409).json({ error: 'Email já cadastrado' });

  const hash = bcrypt.hashSync(password, 10);
  const result = db.prepare(
    'INSERT INTO users (name, email, password, phone, role) VALUES (?, ?, ?, ?, ?)'
  ).run(name, email.toLowerCase().trim(), hash, phone || '', 'client');

  res.status(201).json({ id: result.lastInsertRowid, name, email, phone, role: 'client' });
});

// PUT /api/clients/:id
router.put('/:id', authMiddleware, adminOnly, (req, res) => {
  const { name, email, phone, active } = req.body;
  const db = getDb();
  db.prepare(`
    UPDATE users SET name = ?, email = ?, phone = ?, active = ?
    WHERE id = ? AND role = 'client'
  `).run(name, email?.toLowerCase().trim(), phone, active !== undefined ? active : 1, req.params.id);
  res.json({ success: true });
});

module.exports = router;
