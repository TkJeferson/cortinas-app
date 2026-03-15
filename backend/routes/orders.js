const express = require('express');
const { getDb } = require('../db/schema');
const { authMiddleware, adminOnly } = require('../middleware/auth');

const router = express.Router();

// ── helpers ─────────────────────────────────────────────────────────────────

const FABRIC_ROLL_WIDTH = 3; // largura padrão do rolo de tecido em metros

/**
 * Calcula metros de tecido necessários para um item.
 *
 * Lógica: o rolo tem FABRIC_ROLL_WIDTH metros de largura. Esses metros ficam
 * como altura da cortina (o rolo é virado 90°). Para cobrir a largura do varão
 * com as pregas/dobras, calculamos quantas tiras são necessárias e cobramos
 * pelos metros costurados em pé (altura × nº tiras).
 *
 *   tiras        = ⌈largura × multiplicador ÷ FABRIC_ROLL_WIDTH⌉
 *   fabric_meters = tiras × altura × quantidade
 */
function calcFabricMeters(item) {
  const width      = parseFloat(item.width);
  const height     = parseFloat(item.height);
  const multiplier = parseFloat(item.fabric_multiplier);
  const qty        = parseInt(item.quantity);
  const tiras      = Math.ceil((width * multiplier) / FABRIC_ROLL_WIDTH);
  return tiras * height * qty;
}

function calcOrderTotal(enrichedItems, extras) {
  const itemsTotal = enrichedItems.reduce(
    (s, it) => s + it.fabric_meters * it.price_per_fabric_meter, 0
  );
  const extrasTotal = extras.reduce((s, e) => s + parseFloat(e.price || 0), 0);
  return itemsTotal + extrasTotal;
}

// ── GET /api/orders ──────────────────────────────────────────────────────────
router.get('/', authMiddleware, (req, res) => {
  const db = getDb();
  const orders = req.user.role === 'admin'
    ? db.prepare(`
        SELECT o.*, u.name AS client_name, u.phone AS client_phone
        FROM orders o JOIN users u ON u.id = o.client_id
        ORDER BY o.created_at DESC
      `).all()
    : db.prepare(`
        SELECT o.* FROM orders o WHERE o.client_id = ?
        ORDER BY o.created_at DESC
      `).all(req.user.id);
  res.json(orders);
});

// ── GET /api/orders/:id ──────────────────────────────────────────────────────
router.get('/:id', authMiddleware, (req, res) => {
  const db = getDb();
  const order = db.prepare(`
    SELECT o.*, u.name AS client_name, u.email AS client_email, u.phone AS client_phone
    FROM orders o JOIN users u ON u.id = o.client_id WHERE o.id = ?
  `).get(req.params.id);

  if (!order) return res.status(404).json({ error: 'Pedido não encontrado' });
  if (req.user.role === 'client' && String(order.client_id) !== String(req.user.id)) {
    return res.status(403).json({ error: 'Acesso negado' });
  }

  const items       = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(req.params.id);
  const extras      = db.prepare('SELECT * FROM order_extras WHERE order_id = ?').all(req.params.id);
  const assignments = db.prepare(`
    SELECT oa.*, u.name AS employee_name, e.role_type
    FROM order_assignments oa
    JOIN employees e ON e.id = oa.employee_id
    JOIN users u ON u.id = e.user_id
    WHERE oa.order_id = ?
  `).all(req.params.id);

  res.json({ ...order, items, extras, assignments });
});

// ── POST /api/orders ─────────────────────────────────────────────────────────
router.post('/', authMiddleware, (req, res) => {
  try {
    const { items, extras = [], deadline, notes } = req.body;
    if (!items || !items.length) {
      return res.status(400).json({ error: 'Pelo menos um item de cortina é obrigatório' });
    }

    const db        = getDb();
    const client_id = req.user.role === 'admin' && req.body.client_id
      ? req.body.client_id : req.user.id;

    // Enriquecer itens com dados do tipo de cortina
    const enrichedItems = items.map(item => {
      const type = db.prepare('SELECT * FROM curtain_types WHERE id = ?').get(String(item.curtain_type_id));
      if (!type) throw new Error(`Tipo de cortina ID ${item.curtain_type_id} não encontrado`);

      const fabric_multiplier      = type.fabric_multiplier ?? 1;
      const price_per_fabric_meter = type.price_per_sqm; // coluna reaproveitada
      const fabric_meters          = calcFabricMeters({
        width: item.width, height: item.height,
        fabric_multiplier, quantity: item.quantity
      });
      const subtotal               = fabric_meters * price_per_fabric_meter;

      return {
        ...item,
        curtain_type_name:    type.name,
        fabric_multiplier,
        price_per_fabric_meter,
        fabric_meters,
        subtotal,
      };
    });

    const total = calcOrderTotal(enrichedItems, extras);

    const orderResult = db.prepare(
      'INSERT INTO orders (client_id, deadline, total_price, notes) VALUES (?, ?, ?, ?)'
    ).run(client_id, deadline || null, total, notes || '');

    const orderId    = orderResult.lastInsertRowid;
    const insertItem = db.prepare(`
      INSERT INTO order_items
        (order_id, curtain_type_id, curtain_type_name, quantity, height, width,
         fabric_multiplier, fabric_meters, price_per_fabric_meter, subtotal)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const it of enrichedItems) {
      insertItem.run(
        orderId, it.curtain_type_id, it.curtain_type_name,
        parseInt(it.quantity), parseFloat(it.height), parseFloat(it.width),
        it.fabric_multiplier, it.fabric_meters, it.price_per_fabric_meter, it.subtotal
      );
    }

    const insertExtra = db.prepare(
      'INSERT INTO order_extras (order_id, type, name, price, description) VALUES (?, ?, ?, ?, ?)'
    );
    for (const e of extras.filter(x => x.name && x.price)) {
      insertExtra.run(orderId, e.type, e.name, parseFloat(e.price || 0), e.description || '');
    }

    res.status(201).json({ id: orderId, total_price: total });
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message });
  }
});

// ── PUT /api/orders/:id ──────────────────────────────────────────────────────
router.put('/:id', authMiddleware, adminOnly, (req, res) => {
  const { status, deadline, payment_status, payment_amount, notes } = req.body;
  const db = getDb();
  const cur = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
  if (!cur) return res.status(404).json({ error: 'Pedido não encontrado' });

  db.prepare(`
    UPDATE orders
    SET status = ?, deadline = ?, payment_status = ?,
        payment_amount = ?, notes = ?,
        updated_at = datetime('now','localtime')
    WHERE id = ?
  `).run(
    status         ?? cur.status,
    deadline       !== undefined ? (deadline || null) : cur.deadline,
    payment_status ?? cur.payment_status,
    payment_amount !== undefined ? parseFloat(payment_amount) : cur.payment_amount,
    notes          !== undefined ? notes : cur.notes,
    req.params.id
  );
  res.json({ success: true });
});

// ── POST /api/orders/:id/assign ──────────────────────────────────────────────
router.post('/:id/assign', authMiddleware, adminOnly, (req, res) => {
  const { employee_id, meters_worked } = req.body;
  if (!employee_id || meters_worked === undefined) {
    return res.status(400).json({ error: 'Funcionária e metros trabalhados são obrigatórios' });
  }
  const db  = getDb();
  const emp = db.prepare('SELECT * FROM employees WHERE id = ?').get(String(employee_id));
  if (!emp) return res.status(404).json({ error: 'Funcionária não encontrada' });

  const amount   = parseFloat(meters_worked) * emp.rate_per_meter;
  const existing = db.prepare(
    'SELECT id FROM order_assignments WHERE order_id = ? AND employee_id = ?'
  ).get(req.params.id, String(employee_id));

  if (existing) {
    db.prepare('UPDATE order_assignments SET meters_worked = ?, amount_earned = ? WHERE id = ?')
      .run(parseFloat(meters_worked), amount, String(existing.id));
  } else {
    db.prepare(
      'INSERT INTO order_assignments (order_id, employee_id, meters_worked, amount_earned) VALUES (?, ?, ?, ?)'
    ).run(req.params.id, String(employee_id), parseFloat(meters_worked), amount);
  }
  res.json({ success: true, amount_earned: amount });
});

// ── DELETE /api/orders/:id ───────────────────────────────────────────────────
router.delete('/:id', authMiddleware, adminOnly, (req, res) => {
  const db = getDb();
  const order = db.prepare('SELECT id FROM orders WHERE id = ?').get(req.params.id);
  if (!order) return res.status(404).json({ error: 'Pedido não encontrado' });

  // Apaga em cascata: atribuições → extras → itens → pedido
  db.prepare('DELETE FROM order_assignments WHERE order_id = ?').run(req.params.id);
  db.prepare('DELETE FROM order_extras WHERE order_id = ?').run(req.params.id);
  db.prepare('DELETE FROM order_items WHERE order_id = ?').run(req.params.id);
  db.prepare('DELETE FROM orders WHERE id = ?').run(req.params.id);

  res.json({ success: true });
});

// ── DELETE /api/orders/:id/assign/:empId ────────────────────────────────────
router.delete('/:id/assign/:empId', authMiddleware, adminOnly, (req, res) => {
  getDb().prepare('DELETE FROM order_assignments WHERE order_id = ? AND employee_id = ?')
    .run(req.params.id, req.params.empId);
  res.json({ success: true });
});

module.exports = router;
