const express = require('express');
const router = express.Router();
const passport = require('passport');
const bcrypt = require('bcrypt');
const pool = require('../db');

/* ---------- Show signup form ---------- */
router.get('/signup', (req, res) => {
  res.render('signup');
});

/* ---------- Handle signup ---------- */
router.post('/signup', async (req, res, next) => {
  const { email, password, role } = req.body;

  try {
    const hashed = await bcrypt.hash(password, 10);
    const insert = await pool.query(
      'INSERT INTO users (email, password, role) VALUES ($1, $2, $3) RETURNING *',
      [email, hashed, role]
    );
    const newUser = insert.rows[0];

    // Automatically log the user in after signup
    req.login(newUser, err => {
      if (err) return next(err);

      // ✅ Redirect based on role
      if (newUser.role === 'admin') {
        // Our admin dashboard route is just "/admin"
        return res.redirect('/admin');
      } else {
        return res.redirect('/user/dashboard');
      }
    });
  } catch (err) {
    // Handle duplicate-email error nicely
    if (err.code === '23505') {
      return res
        .status(400)
        .send('Email already registered. Please log in instead.');
    }
    console.error('Signup error:', err);
    next(err);
  }
});

/* ---------- Show login form ---------- */
router.get('/login', (req, res) => {
  res.render('login');
});

/* ---------- Handle login ---------- */
router.post(
  '/login',
  passport.authenticate('local', { failureRedirect: '/auth/login' }),
  (req, res) => {
    // ✅ Redirect based on role after successful login
    if (req.user.role === 'admin') {
      return res.redirect('/admin');          // must match your admin route
    } else {
      return res.redirect('/user/dashboard'); // must match your user route
    }
  }
);

/* ---------- Logout ---------- */
router.get('/logout', (req, res, next) => {
  req.logout(err => {
    if (err) return next(err);
    res.redirect('/');
  });
});

module.exports = router;
