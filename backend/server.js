import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';
import { initDB, query, run } from './database.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'foodbridge_default_jwt_secret';

// -----------------------------------------
// Global Middleware
// -----------------------------------------
app.use(cors());
app.use(express.json());

// Request logger middleware
app.use((req, _res, next) => {
  const ts = new Date().toISOString();
  console.log(`[${ts}] ${req.method} ${req.url}`);
  next();
});

// Initialize Database schema & run migrations
initDB();

// -----------------------------------------
// Email Helper (Nodemailer Setup)
// -----------------------------------------
let mailTransporter = null;

const getTransporter = async () => {
  if (mailTransporter) return mailTransporter;

  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (user && pass) {
    mailTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: false,
      auth: { user, pass }
    });
  } else {
    console.log('No SMTP credentials found in .env. Creating a test account...');
    try {
      const testAccount = await nodemailer.createTestAccount();
      mailTransporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: { user: testAccount.user, pass: testAccount.pass }
      });
      console.log('Test email account generated:', testAccount.user);
    } catch (err) {
      console.error('Failed to create test email account, using mock logger:', err.message);
      mailTransporter = {
        sendMail: async (mailOptions) => {
          console.log('\n--- MOCK EMAIL SENT ---');
          console.log(`To: ${mailOptions.to}`);
          console.log(`Subject: ${mailOptions.subject}`);
          console.log(`Body:\n${mailOptions.text}`);
          console.log('------------------------\n');
          return { messageId: 'mock-id-' + Date.now() };
        }
      };
    }
  }
  return mailTransporter;
};

// -----------------------------------------
// Distance Helper (Haversine Formula)
// -----------------------------------------
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

// -----------------------------------------
// Input Sanitization Helper
// -----------------------------------------
const sanitizeString = (str) =>
  typeof str === 'string' ? str.trim().replace(/\s+/g, ' ') : str;

// -----------------------------------------
// Authentication Middleware
// -----------------------------------------
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ message: 'Authentication required. Please log in.' });
  }
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ message: 'Token is invalid or expired. Please log in again.' });
    }
    req.user = user;
    next();
  });
};

// Role guard factory (use after authenticateToken)
const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({
      message: `Access denied. Required role: ${roles.join(' or ')}.`
    });
  }
  next();
};

// ===========================================
// AUTHENTICATION API
// ===========================================

// POST /api/auth/register — Register a new donor or NGO
app.post('/api/auth/register', async (req, res) => {
  let { name, email, phone, password, role, ngoDetails } = req.body;

  // Sanitize inputs
  name  = sanitizeString(name);
  email = sanitizeString(email);
  phone = sanitizeString(phone);
  role  = sanitizeString(role);

  // Validate required fields
  if (!name || !email || !phone || !password || !role) {
    return res.status(400).json({ message: 'All fields (name, email, phone, password, role) are required.' });
  }

  // Validate role
  if (!['donor', 'ngo', 'admin'].includes(role)) {
    return res.status(400).json({ message: 'Invalid role. Must be one of: donor, ngo, admin.' });
  }

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ message: 'Invalid email address format.' });
  }

  // Validate password strength (min 6 chars)
  if (password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
  }

  // Validate phone (basic — 7–15 digits)
  const phoneDigits = phone.replace(/\D/g, '');
  if (phoneDigits.length < 7 || phoneDigits.length > 15) {
    return res.status(400).json({ message: 'Phone number must be between 7 and 15 digits.' });
  }

  try {
    const existing = await query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userResult = await run(
      'INSERT INTO users (name, email, phone, password, role) VALUES (?, ?, ?, ?, ?)',
      [name, email, phone, hashedPassword, role]
    );

    let ngoId = null;
    if (role === 'ngo' && ngoDetails) {
      const { ngo_name, address, latitude, longitude, contact, availability } = ngoDetails;
      const ngoResult = await run(
        `INSERT INTO ngos (ngo_name, address, latitude, longitude, contact, availability, user_id)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          sanitizeString(ngo_name) || name,
          sanitizeString(address) || 'Kanpur, India',
          parseFloat(latitude)  || 26.4499,
          parseFloat(longitude) || 80.3319,
          sanitizeString(contact) || phone,
          sanitizeString(availability) || '9 AM - 6 PM',
          userResult.id
        ]
      );
      ngoId = ngoResult.id;
    }

    res.status(201).json({
      message: 'Account registered successfully.',
      userId: userResult.id,
      ngoId
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ message: 'Internal server error. Please try again.' });
  }
});

// POST /api/auth/login — Authenticate and return JWT
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  try {
    const users = await query('SELECT * FROM users WHERE email = ?', [sanitizeString(email)]);
    if (users.length === 0) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const user = users[0];
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    // Resolve NGO ID if the user has the NGO role
    let ngoId = null;
    if (user.role === 'ngo') {
      const ngos = await query('SELECT id FROM ngos WHERE user_id = ?', [user.id]);
      if (ngos.length > 0) ngoId = ngos[0].id;
    }

    const token = jwt.sign(
      { id: user.id, role: user.role, email: user.email },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id:    user.id,
        name:  user.name,
        email: user.email,
        phone: user.phone,
        role:  user.role,
        ngoId
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Internal server error. Please try again.' });
  }
});

// GET /api/auth/me — Return current user info from JWT (requires auth)
app.get('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    const users = await query(
      'SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const user = users[0];
    let ngoId = null;
    if (user.role === 'ngo') {
      const ngos = await query('SELECT id FROM ngos WHERE user_id = ?', [user.id]);
      if (ngos.length > 0) ngoId = ngos[0].id;
    }

    res.json({ ...user, ngoId });
  } catch (error) {
    console.error('GET /api/auth/me error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

// ===========================================
// NGOs API
// ===========================================

// GET /api/ngos — List all NGOs, optionally sorted by proximity
app.get('/api/ngos', async (req, res) => {
  const { lat, lng } = req.query;

  try {
    const ngos = await query('SELECT * FROM ngos');

    if (lat && lng) {
      const userLat = parseFloat(lat);
      const userLng = parseFloat(lng);

      if (isNaN(userLat) || isNaN(userLng)) {
        return res.status(400).json({ message: 'lat and lng must be valid numbers.' });
      }

      const sorted = ngos
        .map((ngo) => ({
          ...ngo,
          distance: Math.round(calculateDistance(userLat, userLng, ngo.latitude, ngo.longitude) * 10) / 10
        }))
        .sort((a, b) => a.distance - b.distance);

      return res.json(sorted);
    }

    res.json(ngos);
  } catch (error) {
    console.error('GET /api/ngos error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

// GET /api/ngos/:id — Get a single NGO by ID
app.get('/api/ngos/:id', async (req, res) => {
  const { id } = req.params;
  if (isNaN(parseInt(id))) {
    return res.status(400).json({ message: 'NGO ID must be a number.' });
  }

  try {
    const ngos = await query('SELECT * FROM ngos WHERE id = ?', [id]);
    if (ngos.length === 0) {
      return res.status(404).json({ message: `NGO with ID ${id} not found.` });
    }
    res.json(ngos[0]);
  } catch (error) {
    console.error('GET /api/ngos/:id error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

// ===========================================
// DONATIONS API
// ===========================================

// POST /api/donations — Submit a new donation (guest or authenticated)
app.post('/api/donations', async (req, res) => {
  let {
    donor_name,
    donor_phone,
    food_type,
    quantity,
    pickup_address,
    latitude,
    longitude,
    date,
    time,
    expiry_date,
    donor_id
  } = req.body;

  // Sanitize string inputs
  donor_name     = sanitizeString(donor_name);
  donor_phone    = sanitizeString(donor_phone);
  food_type      = sanitizeString(food_type);
  pickup_address = sanitizeString(pickup_address);

  // Validate required fields
  if (!donor_name || !donor_phone || !food_type || !quantity || !pickup_address) {
    return res.status(400).json({
      message: 'Missing required fields: donor_name, donor_phone, food_type, quantity, pickup_address.'
    });
  }

  // Validate quantity (must be a positive integer, max 10,000)
  const qty = parseInt(quantity);
  if (isNaN(qty) || qty < 1 || qty > 10000) {
    return res.status(400).json({
      message: 'Quantity must be a whole number between 1 and 10,000.'
    });
  }

  // Validate food_type against known categories
  const validFoodTypes = ['Cooked Meals', 'Bread/Bakery', 'Fruits/Vegetables', 'Canned Goods'];
  if (!validFoodTypes.includes(food_type)) {
    return res.status(400).json({
      message: `Invalid food type. Must be one of: ${validFoodTypes.join(', ')}.`
    });
  }

  // Validate expiry_date format (YYYY-MM-DD) if provided
  if (expiry_date && !/^\d{4}-\d{2}-\d{2}$/.test(expiry_date)) {
    return res.status(400).json({ message: 'expiry_date must be in YYYY-MM-DD format.' });
  }

  try {
    const donationDate = date || new Date().toISOString().split('T')[0];
    const donationTime = time || new Date().toLocaleTimeString('en-US', { hour12: false });

    const result = await run(
      `INSERT INTO donations
         (donor_name, donor_phone, food_type, quantity, pickup_address,
          latitude, longitude, date, time, expiry_date, status, donor_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?)`,
      [
        donor_name,
        donor_phone,
        food_type,
        qty,
        pickup_address,
        latitude  ? parseFloat(latitude)  : null,
        longitude ? parseFloat(longitude) : null,
        donationDate,
        donationTime,
        expiry_date || null,
        donor_id || null
      ]
    );

    // Send email alert (non-blocking — failure does not fail the request)
    const recipientEmail = process.env.ALERT_EMAIL || 'vanshagnihotri520@gmail.com';
    const emailText = `New Food Donation Received

Donor:   ${donor_name} (${donor_phone})
Food:    ${qty} Meals (${food_type})
Location:${pickup_address}
Pickup:  ${donationDate} at ${donationTime}${expiry_date ? `\nExpiry:  ${expiry_date}` : ''}
`;

    getTransporter()
      .then((transporter) =>
        transporter.sendMail({
          from:    '"FoodBridge Notifications" <no-reply@foodbridge.org>',
          to:      recipientEmail,
          subject: 'New Food Donation Received',
          text:    emailText
        })
      )
      .then((info) => {
        console.log(`Email sent. MessageID: ${info.messageId}`);
        if (nodemailer.getTestMessageUrl && info.messageId && !info.messageId.startsWith('mock-')) {
          console.log(`Ethereal preview: ${nodemailer.getTestMessageUrl(info)}`);
        }
      })
      .catch((err) => console.error('Email notification failed:', err.message));

    res.status(201).json({
      message:    'Donation submitted successfully.',
      donationId: result.id
    });
  } catch (error) {
    console.error('POST /api/donations error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

// GET /api/donations — Fetch donations with filters and pagination (requires auth)
app.get('/api/donations', authenticateToken, async (req, res) => {
  const { donor_id, ngo_id, status, limit = 50, offset = 0 } = req.query;

  // Enforce that non-admins can only see their own data
  if (req.user.role === 'donor' && donor_id && parseInt(donor_id) !== req.user.id) {
    return res.status(403).json({ message: 'You can only view your own donations.' });
  }

  // Validate pagination params
  const lim = Math.min(Math.max(parseInt(limit) || 50, 1), 200); // clamp to 1–200
  const off = Math.max(parseInt(offset) || 0, 0);

  // Validate status filter
  const validStatuses = ['Pending', 'Accepted', 'Completed', 'Cancelled'];
  if (status && !validStatuses.includes(status)) {
    return res.status(400).json({
      message: `Invalid status. Must be one of: ${validStatuses.join(', ')}.`
    });
  }

  try {
    let sql    = 'SELECT * FROM donations WHERE 1=1';
    const params = [];

    if (donor_id) { sql += ' AND donor_id = ?';  params.push(donor_id); }
    if (ngo_id)   { sql += ' AND ngo_id = ?';    params.push(ngo_id); }
    if (status)   { sql += ' AND status = ?';    params.push(status); }

    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(lim, off);

    const donations = await query(sql, params);

    // Count total matching rows for pagination metadata
    let countSql    = 'SELECT COUNT(*) as total FROM donations WHERE 1=1';
    const countParams = [];
    if (donor_id) { countSql += ' AND donor_id = ?'; countParams.push(donor_id); }
    if (ngo_id)   { countSql += ' AND ngo_id = ?';   countParams.push(ngo_id); }
    if (status)   { countSql += ' AND status = ?';   countParams.push(status); }

    const countResult = await query(countSql, countParams);
    const total = countResult[0].total;

    res.json({
      data:   donations,
      total,
      limit:  lim,
      offset: off,
      hasMore: off + lim < total
    });
  } catch (error) {
    console.error('GET /api/donations error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

// PATCH /api/donations/:id — Update donation status (requires auth, role-specific rules)
app.patch('/api/donations/:id', authenticateToken, async (req, res) => {
  const { id }              = req.params;
  const { status, ngo_id } = req.body;

  if (isNaN(parseInt(id))) {
    return res.status(400).json({ message: 'Donation ID must be a number.' });
  }

  const validStatuses = ['Accepted', 'Completed', 'Cancelled'];
  if (!status || !validStatuses.includes(status)) {
    return res.status(400).json({
      message: `Status is required and must be one of: ${validStatuses.join(', ')}.`
    });
  }

  try {
    // Fetch the existing donation
    const rows = await query('SELECT * FROM donations WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: `Donation ID ${id} not found.` });
    }
    const donation = rows[0];

    const { role, id: userId } = req.user;

    // Role-based permission checks
    if (role === 'donor') {
      // Donors may only cancel their own donations (not accept/complete)
      if (donation.donor_id !== userId) {
        return res.status(403).json({ message: 'You can only modify your own donations.' });
      }
      if (status !== 'Cancelled') {
        return res.status(403).json({ message: 'Donors can only cancel a donation.' });
      }
      if (!['Pending'].includes(donation.status)) {
        return res.status(400).json({
          message: 'Only pending donations can be cancelled by donors.'
        });
      }
    } else if (role === 'ngo') {
      // NGOs may accept pending donations or complete their accepted donations
      if (status === 'Accepted') {
        if (donation.status !== 'Pending') {
          return res.status(400).json({ message: 'Only pending donations can be accepted.' });
        }
        if (!ngo_id) {
          return res.status(400).json({ message: 'ngo_id is required to accept a donation.' });
        }
      } else if (status === 'Completed') {
        if (donation.status !== 'Accepted') {
          return res.status(400).json({ message: 'Only accepted donations can be marked as completed.' });
        }
        // Ensure the NGO completing is the one that accepted it
        const ngoRows = await query('SELECT id FROM ngos WHERE user_id = ?', [userId]);
        const callerNgoId = ngoRows.length > 0 ? ngoRows[0].id : null;
        if (!callerNgoId || donation.ngo_id !== callerNgoId) {
          return res.status(403).json({
            message: 'You can only complete donations that your NGO has accepted.'
          });
        }
      } else {
        return res.status(403).json({ message: 'NGOs can only accept or complete donations.' });
      }
    }
    // Admins have no additional restrictions (they can set any valid status)

    // Apply the update
    if (status === 'Accepted') {
      await run('UPDATE donations SET status = ?, ngo_id = ? WHERE id = ?', [status, ngo_id, id]);
    } else {
      await run('UPDATE donations SET status = ? WHERE id = ?', [status, id]);
    }

    res.json({ message: `Donation status updated to '${status}' successfully.` });
  } catch (error) {
    console.error('PATCH /api/donations/:id error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

// DELETE /api/donations/:id — Soft-delete (set status = Cancelled), requires auth
app.delete('/api/donations/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;

  if (isNaN(parseInt(id))) {
    return res.status(400).json({ message: 'Donation ID must be a number.' });
  }

  try {
    const rows = await query('SELECT * FROM donations WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: `Donation ID ${id} not found.` });
    }
    const donation = rows[0];

    // Donors may only delete their own; admins can delete any
    if (req.user.role === 'donor' && donation.donor_id !== req.user.id) {
      return res.status(403).json({ message: 'You can only cancel your own donations.' });
    }
    if (req.user.role === 'ngo') {
      return res.status(403).json({ message: 'NGOs cannot delete donations.' });
    }

    // Prevent cancelling already completed donations (admins excepted)
    if (donation.status === 'Completed' && req.user.role !== 'admin') {
      return res.status(400).json({ message: 'Completed donations cannot be cancelled.' });
    }

    // Soft delete — set status to Cancelled to preserve audit trail
    await run('UPDATE donations SET status = ? WHERE id = ?', ['Cancelled', id]);

    res.json({ message: `Donation ID ${id} has been cancelled successfully.` });
  } catch (error) {
    console.error('DELETE /api/donations/:id error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

// ===========================================
// ADMIN API
// ===========================================

// GET /api/admin/reports — Full admin stats (requires auth + admin role)
app.get('/api/admin/reports', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const [totalDonations] = await query('SELECT COUNT(*) AS count FROM donations');
    const [totalUsers]     = await query('SELECT COUNT(*) AS count FROM users');
    const [totalNgos]      = await query('SELECT COUNT(*) AS count FROM ngos');
    const statusSummary    = await query(
      'SELECT status, COUNT(*) AS count FROM donations GROUP BY status'
    );
    const [totalMeals]     = await query(
      "SELECT COALESCE(SUM(quantity), 0) AS total FROM donations WHERE status != 'Cancelled'"
    );
    const recentDonations  = await query(
      'SELECT * FROM donations ORDER BY created_at DESC LIMIT 10'
    );

    res.json({
      donationsCount: totalDonations.count,
      usersCount:     totalUsers.count,
      ngosCount:      totalNgos.count,
      totalMealsDonated: totalMeals.total,
      statusSummary,
      recentDonations
    });
  } catch (error) {
    console.error('GET /api/admin/reports error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

// ===========================================
// PUBLIC STATS API
// ===========================================

// GET /api/stats — Public-facing platform statistics (for homepage hero section)
app.get('/api/stats', async (_req, res) => {
  try {
    const [donations]  = await query(
      "SELECT COUNT(*) AS count FROM donations WHERE status != 'Cancelled'"
    );
    const [meals]      = await query(
      "SELECT COALESCE(SUM(quantity), 0) AS total FROM donations WHERE status != 'Cancelled'"
    );
    const [completed]  = await query(
      "SELECT COUNT(*) AS count FROM donations WHERE status = 'Completed'"
    );
    const [ngos]       = await query('SELECT COUNT(*) AS count FROM ngos');
    const [users]      = await query('SELECT COUNT(*) AS count FROM users');

    res.json({
      totalDonations:  donations.count,
      totalMealsDonated: meals.total,
      completedPickups: completed.count,
      activeNGOs:      ngos.count,
      registeredUsers: users.count
    });
  } catch (error) {
    console.error('GET /api/stats error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

// ===========================================
// 404 Catch-All
// ===========================================
app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.method} ${req.url} not found.` });
});

// ===========================================
// Global Error Handler
// ===========================================
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ message: 'An unexpected error occurred.' });
});

// ===========================================
// Start Server
// ===========================================
app.listen(PORT, () => {
  console.log(`\nFoodBridge backend running on port ${PORT}`);
  console.log(`API Base: http://localhost:${PORT}/api\n`);
});
