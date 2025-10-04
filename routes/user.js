const express = require('express');
const router = express.Router();
const pool = require('../db');

// User dashboard
router.get('/dashboard', async (req, res) => {
  if (!req.user) return res.redirect('/auth/login');

  try {
    // Sessions the user has joined
    const joined = await pool.query(
      `SELECT s.id,
              sp.name AS sport_name,
              s.from_time,
              s.to_time
         FROM session_participants p
         JOIN sessions s ON p.session_id = s.id
         JOIN sports sp ON s.sport_id = sp.id
        WHERE p.user_id = $1
        ORDER BY s.from_time`,
      [req.user.id]
    );

    // All available sessions
    const sessions = await pool.query(
      `SELECT s.id,
              sp.name AS sport_name,
              s.from_time,
              s.to_time,
              s.capacity
         FROM sessions s
         JOIN sports sp ON s.sport_id = sp.id
        ORDER BY s.from_time`
    );

    res.render('user_dashboard', {
      user: req.user,
      sessions: sessions.rows,
      joinedSessions: joined.rows
    });
  } catch (err) {
    console.error('Dashboard load error:', err);
    res.status(500).send('Error loading dashboard');
  }
});

// Join a session
router.post('/join/:sessionId', async (req, res) => {
  if (!req.user) return res.redirect('/auth/login');

  try {
    await pool.query(
      `INSERT INTO session_participants (session_id, user_id)
       VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [req.params.sessionId, req.user.id]
    );
    res.redirect('/user/dashboard');
  } catch (err) {
    console.error('Join session error:', err);
    res.status(500).send('Error joining session');
  }
});

// Leave (drop) a joined session
router.post('/leave/:sessionId', async (req, res) => {
  if (!req.user) return res.redirect('/auth/login');

  try {
    await pool.query(
      'DELETE FROM session_participants WHERE session_id=$1 AND user_id=$2',
      [req.params.sessionId, req.user.id]
    );
    res.redirect('/user/dashboard');
  } catch (err) {
    console.error('Leave session error:', err);
    res.status(500).send('Error leaving session');
  }
});

module.exports = router;
