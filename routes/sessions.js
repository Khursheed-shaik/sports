const express = require('express');
const router = express.Router();
const pool = require('../db');

router.get('/', async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM sessions_table ORDER BY id DESC');
  res.render('sessions', { sessions: rows });
});

module.exports = router;
