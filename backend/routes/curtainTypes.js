const express = require('express');
const { getDb } = require('../db/schema');
const { authMiddleware, adminOnly } = require('../middleware/auth');

const router = express.Router();

// GET /api/curtain-types
router.get('/', authMiddleware, (req, res) => {
  const db = getDb();
  res.json(db.prepare('SELECT * FROM curtain_types WHERE active = 1 ORDER BY name').all());
});

// POST /api/curtain-types
router.post('/', authMiddleware, adminOnly, (req, res) => {
  const { name, price_per_sqm, fabric_multiplier, description } = req.body;
  if (!name || price_per_sqm === undefined) {
    return res.status(400).json({ error: 'Nome e preço por metro de tecido são obrigatórios' });
  }
  const db = getDb();
  const result = db.prepare(
    'INSERT INTO curtain_types (name, price_per_sqm, fabric_multiplier, description) VALUES (?, ?, ?, ?)'
  ).run(name, parseFloat(price_per_sqm), parseFloat(fabric_multiplier ?? 2.5), description || '');
  res.status(201).json({ id: result.lastInsertRowid, name, price_per_sqm, fabric_multiplier, description });
});

// PUT /api/curtain-types/:id
router.put('/:id', authMiddleware, adminOnly, (req, res) => {
  const { name, price_per_sqm, fabric_multiplier, description, active } = req.body;
  const db = getDb();
  const cur = db.prepare('SELECT * FROM curtain_types WHERE id = ?').get(req.params.id);
  if (!cur) return res.status(404).json({ error: 'Tipo não encontrado' });

  db.prepare(`
    UPDATE curtain_types
    SET name = ?, price_per_sqm = ?, fabric_multiplier = ?, description = ?, active = ?
    WHERE id = ?
  `).run(
    name              != null ? name              : cur.name,
    price_per_sqm     != null ? parseFloat(price_per_sqm)    : cur.price_per_sqm,
    fabric_multiplier != null ? parseFloat(fabric_multiplier): cur.fabric_multiplier,
    description       != null ? description       : cur.description,
    active            != null ? active             : cur.active,
    req.params.id
  );
  res.json({ success: true });
});

// DELETE (soft)
router.delete('/:id', authMiddleware, adminOnly, (req, res) => {
  getDb().prepare('UPDATE curtain_types SET active = 0 WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
