const express = require('express');
const { getDb } = require('../db/schema');
const { authMiddleware, adminOnly } = require('../middleware/auth');

const router = express.Router();

// GET /api/reports/monthly?year=2024&month=3
router.get('/monthly', authMiddleware, adminOnly, (req, res) => {
  const db = getDb();
  const year = parseInt(req.query.year) || new Date().getFullYear();
  const month = parseInt(req.query.month) || (new Date().getMonth() + 1);

  const pad = String(month).padStart(2, '0');
  const prefix = `${year}-${pad}`;

  // Summary
  const summary = db.prepare(`
    SELECT
      COUNT(*) AS total_orders,
      SUM(total_price) AS total_revenue,
      SUM(CASE WHEN status = 'entregue' THEN 1 ELSE 0 END) AS delivered,
      SUM(CASE WHEN status = 'pendente' THEN 1 ELSE 0 END) AS pending,
      SUM(CASE WHEN status = 'em_producao' THEN 1 ELSE 0 END) AS in_production,
      SUM(payment_amount) AS total_received,
      SUM(CASE WHEN payment_status = 'nao_pago' THEN total_price ELSE 0 END) AS total_pending_payment
    FROM orders
    WHERE strftime('%Y-%m', created_at) = ?
  `).get(prefix);

  // Orders list
  const orders = db.prepare(`
    SELECT o.id, o.status, o.total_price, o.payment_status, o.payment_amount,
           o.deadline, o.created_at, u.name AS client_name
    FROM orders o JOIN users u ON u.id = o.client_id
    WHERE strftime('%Y-%m', o.created_at) = ?
    ORDER BY o.created_at DESC
  `).all(prefix);

  // Employee earnings this month
  const employeeEarnings = db.prepare(`
    SELECT u.name, e.role_type, e.rate_per_meter,
           SUM(oa.meters_worked) AS total_meters,
           SUM(oa.amount_earned) AS total_earned
    FROM order_assignments oa
    JOIN employees e ON e.id = oa.employee_id
    JOIN users u ON u.id = e.user_id
    JOIN orders o ON o.id = oa.order_id
    WHERE strftime('%Y-%m', o.created_at) = ?
    GROUP BY e.id
    ORDER BY u.name
  `).all(prefix);

  // Curtain types breakdown
  const curtainBreakdown = db.prepare(`
    SELECT oi.curtain_type_name,
           SUM(oi.quantity) AS qty,
           SUM(oi.subtotal) AS revenue
    FROM order_items oi
    JOIN orders o ON o.id = oi.order_id
    WHERE strftime('%Y-%m', o.created_at) = ?
    GROUP BY oi.curtain_type_name
    ORDER BY revenue DESC
  `).all(prefix);

  // Upcoming deadlines (next 7 days)
  const upcoming = db.prepare(`
    SELECT o.id, o.deadline, o.status, o.total_price, u.name AS client_name
    FROM orders o JOIN users u ON u.id = o.client_id
    WHERE o.deadline IS NOT NULL
      AND o.deadline BETWEEN date('now') AND date('now', '+7 days')
      AND o.status NOT IN ('entregue','cancelado')
    ORDER BY o.deadline ASC
  `).all();

  res.json({ year, month, summary, orders, employeeEarnings, curtainBreakdown, upcoming });
});

// GET /api/reports/dashboard
router.get('/dashboard', authMiddleware, adminOnly, (req, res) => {
  const db = getDb();

  const stats = db.prepare(`
    SELECT
      (SELECT COUNT(*) FROM orders WHERE status NOT IN ('entregue','cancelado')) AS active_orders,
      (SELECT COUNT(*) FROM orders WHERE status = 'pendente') AS pending_orders,
      (SELECT COUNT(*) FROM orders WHERE status = 'em_producao') AS in_production,
      (SELECT COUNT(*) FROM orders WHERE deadline < date('now') AND status NOT IN ('entregue','cancelado')) AS overdue,
      (SELECT COUNT(*) FROM users WHERE role = 'client') AS total_clients,
      (SELECT COUNT(*) FROM employees WHERE active = 1) AS active_employees,
      (SELECT COALESCE(SUM(total_price),0) FROM orders WHERE strftime('%Y-%m', created_at) = strftime('%Y-%m', 'now')) AS revenue_this_month,
      (SELECT COALESCE(SUM(total_price),0) FROM orders WHERE strftime('%Y-%m', created_at) = strftime('%Y-%m', date('now','-1 month'))) AS revenue_last_month
  `).get();

  const recentOrders = db.prepare(`
    SELECT o.id, o.status, o.total_price, o.payment_status, o.deadline, o.created_at,
           u.name AS client_name
    FROM orders o JOIN users u ON u.id = o.client_id
    ORDER BY o.created_at DESC LIMIT 8
  `).all();

  const upcomingDeadlines = db.prepare(`
    SELECT o.id, o.deadline, o.status, u.name AS client_name
    FROM orders o JOIN users u ON u.id = o.client_id
    WHERE o.deadline IS NOT NULL
      AND o.deadline >= date('now')
      AND o.status NOT IN ('entregue','cancelado')
    ORDER BY o.deadline ASC LIMIT 5
  `).all();

  res.json({ stats, recentOrders, upcomingDeadlines });
});

module.exports = router;
