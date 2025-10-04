const express = require('express');
const router = express.Router();
const pool = require('../db');

// Middleware to ensure the user is logged in AND is an admin
function ensureAdmin(req, res, next) {
  if (req.isAuthenticated() && req.user.role === 'admin') return next();
  return res.redirect('/auth/login');
}

// Admin dashboard
router.get('/', ensureAdmin, async (req, res) => {
  try {
    const sportsResult = await pool.query('SELECT * FROM sports ORDER BY name');
    const sessionsResult = await pool.query(`
      SELECT s.id,
             sp.name AS sport_name,
             s.title,
             s.from_time,
             s.to_time,
             s.capacity
      FROM sessions s
      JOIN sports sp ON s.sport_id = sp.id
      ORDER BY s.from_time
    `);
    res.render('admin_dashboard', {
      user: req.user,
      sports: sportsResult.rows,
      sessions: sessionsResult.rows
    });
  } catch (err) {
    console.error('Admin dashboard error:', err);
    res.status(500).send('Error loading dashboard');
  }
});

// Add a new sport
router.post('/add-sport', ensureAdmin, async (req, res) => {
  try {
    await pool.query('INSERT INTO sports (name) VALUES ($1)', [req.body.sport_name]);
    res.redirect('/admin');
  } catch (err) {
    console.error('Add sport error:', err);
    res.status(500).send('Error adding sport');
  }
});

// Create a session
router.post('/create-session', ensureAdmin, async (req, res) => {
  try {
    const { sport_id, title, from_time, to_time, capacity } = req.body;
    await pool.query(
      `INSERT INTO sessions (sport_id, title, from_time, to_time, capacity, created_by)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [sport_id, title, from_time, to_time, capacity, req.user.id]
    );
    res.redirect('/admin');
  } catch (err) {
    console.error('Create session error:', err);
    res.status(500).send('Error creating session');
  }
});

module.exports = router;
