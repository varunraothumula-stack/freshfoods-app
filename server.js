/**
 * FRESHFOOD - AgriTech Marketplace Backend Server
 * Upgraded Indian Farm-to-Customer Marketplace (Zero External Dependencies)
 * 
 * Features:
 *  - Strict Fruits & Vegetables catalog enforcement
 *  - REST API for products, orders, farmer profiles, APMC mandi market prices
 *  - Weather integration via Open-Meteo proxy with honest error reporting
 *  - Server-side 5-unit limit enforcement per product per order
 *  - Persistent storage in JSON files (data/)
 *  - Runs on port 3001
 */

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3001;
// Configurable persistent storage directory with path.resolve()
const DATA_DIR = process.env.NATUREFOODS_DATA_DIR
  ? path.resolve(process.env.NATUREFOODS_DATA_DIR)
  : path.resolve(__dirname, 'data');

const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
const FARMER_PROFILE_FILE = path.join(DATA_DIR, 'farmer_profile.json');
const MARKET_PRICES_FILE = path.join(DATA_DIR, 'market_prices.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const SESSIONS_FILE = path.join(DATA_DIR, 'sessions.json');
const PUBLIC_DIR = path.resolve(__dirname, 'public');

// Administrator credentials strictly from environment variables (NO defaults/hardcoding)
const ADMIN_USERNAME = process.env.ADMIN_USERNAME ? process.env.ADMIN_USERNAME.trim() : '';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const ADMIN_ENABLED = Boolean(ADMIN_USERNAME && ADMIN_PASSWORD);
if (!ADMIN_ENABLED) {
  console.warn('[Security Warning] ADMIN_USERNAME or ADMIN_PASSWORD environment variable is not set. Administrator login is DISABLED.');
}

const SESSION_COOKIE_NAME = 'naturefoods_session';
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_LOGIN_ATTEMPTS = 5;
const loginAttempts = new Map();

// MIME types dictionary for static file serving
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Helpers for Reading and Writing JSON Data Safely
function cloneFallback(fallback) {
  if (Array.isArray(fallback)) return JSON.parse(JSON.stringify(fallback));
  if (fallback && typeof fallback === 'object') return JSON.parse(JSON.stringify(fallback));
  return fallback;
}

function readJSON(filePath, fallback = []) {
  try {
    if (!fs.existsSync(filePath)) {
      // Safe creation of missing default JSON file
      try {
        const dir = path.dirname(filePath);
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }
        fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2), 'utf-8');
      } catch (writeErr) {
        console.error(`[Data Safety] Could not initialize missing file ${filePath}:`, writeErr.message);
      }
      return cloneFallback(fallback);
    }
    const content = fs.readFileSync(filePath, 'utf-8');
    if (!content || !content.trim()) {
      return cloneFallback(fallback);
    }
    return JSON.parse(content);
  } catch (err) {
    // CRITICAL DATA SAFETY RULE: Never overwrite an existing file if JSON parsing fails.
    console.error(`[Data Safety Alert] Failed to parse JSON from existing file ${filePath}: ${err.message}. Original file is preserved without modification.`);
    return cloneFallback(fallback);
  }
}

function writeJSON(filePath, data) {
  const dir = path.dirname(filePath);
  const tempPath = path.join(dir, `.tmp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.json`);
  try {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf-8');
    try {
      fs.renameSync(tempPath, filePath);
    } catch (renameErr) {
      // Windows file-locking fallback
      fs.copyFileSync(tempPath, filePath);
      try { fs.unlinkSync(tempPath); } catch (_) {}
    }
    return true;
  } catch (err) {
    console.error(`[Data Safety Alert] Failed to write ${filePath}:`, err.message);
    if (fs.existsSync(tempPath)) {
      try { fs.unlinkSync(tempPath); } catch (_) {}
    }
    return false;
  }
}

// Helper to send JSON responses
function sendJSON(res, statusCode, payload, extraHeaders = {}) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  res.end(JSON.stringify(payload));
}

// ============================================================================
// AUTHENTICATION, PASSWORD HASHING & SESSION MANAGEMENT
// ============================================================================

function hashPassword(password) {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex');
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) return reject(err);
      resolve(`${salt}:${derivedKey.toString('hex')}`);
    });
  });
}

function verifyPassword(password, storedHash) {
  return new Promise((resolve, reject) => {
    if (!storedHash || typeof storedHash !== 'string' || !storedHash.includes(':')) {
      return resolve(false);
    }
    const [salt, keyHex] = storedHash.split(':');
    if (!salt || !keyHex) return resolve(false);
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) return reject(err);
      const keyBuf = Buffer.from(keyHex, 'hex');
      if (keyBuf.length !== derivedKey.length) return resolve(false);
      resolve(crypto.timingSafeEqual(keyBuf, derivedKey));
    });
  });
}

function timingSafeCompareString(a, b) {
  const hashA = crypto.createHash('sha256').update(String(a || '')).digest();
  const hashB = crypto.createHash('sha256').update(String(b || '')).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function hashSessionToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function parseCookies(req) {
  const header = req.headers.cookie;
  const cookies = {};
  if (!header) return cookies;
  header.split(';').forEach(part => {
    const idx = part.indexOf('=');
    if (idx > -1) {
      const name = part.slice(0, idx).trim();
      const val = decodeURIComponent(part.slice(idx + 1).trim());
      cookies[name] = val;
    }
  });
  return cookies;
}

function buildSessionCookie(token, maxAgeSeconds = Math.floor(SESSION_TTL_MS / 1000)) {
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAgeSeconds}`;
}

function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash, ...safe } = user;
  return safe;
}

function createSession(user) {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashSessionToken(rawToken);
  const now = Date.now();
  const sessions = readJSON(SESSIONS_FILE, []).filter(s => s.expiresAt > now);
  sessions.push({
    tokenHash,
    userId: user.id,
    role: user.role,
    createdAt: new Date(now).toISOString(),
    expiresAt: now + SESSION_TTL_MS
  });
  writeJSON(SESSIONS_FILE, sessions);
  return rawToken;
}

function destroySession(rawToken) {
  if (!rawToken) return;
  const tokenHash = hashSessionToken(rawToken);
  const now = Date.now();
  const sessions = readJSON(SESSIONS_FILE, []).filter(
    s => s.expiresAt > now && s.tokenHash !== tokenHash
  );
  writeJSON(SESSIONS_FILE, sessions);
}

function getAuthenticatedUser(req) {
  const cookies = parseCookies(req);
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken) return null;

  const tokenHash = hashSessionToken(rawToken);
  const sessions = readJSON(SESSIONS_FILE, []);
  const now = Date.now();
  const session = sessions.find(s => s.tokenHash === tokenHash);

  if (!session) return null;
  if (session.expiresAt <= now) {
    // Prune expired session
    writeJSON(SESSIONS_FILE, sessions.filter(s => s.expiresAt > now));
    return null;
  }

  if (session.role === 'Admin') {
    if (!ADMIN_ENABLED) return null;
    return {
      id: 'admin',
      role: 'Admin',
      fullName: 'Platform Administrator',
      username: ADMIN_USERNAME,
      verificationStatus: 'Active'
    };
  }

  const users = readJSON(USERS_FILE, []);
  const user = users.find(u => u.id === session.userId);
  if (!user || user.accountStatus === 'Suspended') {
    return null;
  }
  return sanitizeUser(user);
}

function getClientRateLimitKey(req, identifier = '') {
  const ip = req.socket?.remoteAddress || 'unknown';
  return `${ip}:${String(identifier).toLowerCase().trim()}`;
}

function checkRateLimit(key) {
  const entry = loginAttempts.get(key);
  if (!entry) return { allowed: true };
  const now = Date.now();
  if (now - entry.firstAttemptAt > RATE_LIMIT_WINDOW_MS) {
    loginAttempts.delete(key);
    return { allowed: true };
  }
  if (entry.count >= MAX_LOGIN_ATTEMPTS) {
    const retryAfterSec = Math.ceil((RATE_LIMIT_WINDOW_MS - (now - entry.firstAttemptAt)) / 1000);
    return { allowed: false, retryAfterSec };
  }
  return { allowed: true };
}

function recordFailedLogin(key) {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || now - entry.firstAttemptAt > RATE_LIMIT_WINDOW_MS) {
    loginAttempts.set(key, { count: 1, firstAttemptAt: now });
  } else {
    entry.count += 1;
  }
}

function clearFailedLogin(key) {
  loginAttempts.delete(key);
}

// Helper to parse request body as JSON
function parseRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
      if (body.length > 5 * 1024 * 1024) {
        req.destroy();
        reject(new Error('Payload too large (max 5MB)'));
      }
    });
    req.on('end', () => {
      if (!body.trim()) {
        resolve({});
        return;
      }
      try {
        const parsed = JSON.parse(body);
        resolve(parsed);
      } catch (err) {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

// External HTTPS GET helper for weather
function fetchHTTPS(requestUrl) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(requestUrl);
    const options = {
      hostname: parsed.hostname,
      path: parsed.pathname + parsed.search,
      headers: {
        'User-Agent': 'FRESHFOOD-AgriTech/2.0'
      },
      timeout: 6000
    };

    const req = https.get(options, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try {
            resolve(JSON.parse(data));
          } catch (e) {
            reject(new Error('Failed to parse external weather JSON'));
          }
        } else {
          reject(new Error(`External weather service returned status ${res.statusCode}`));
        }
      });
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Weather service request timed out'));
    });
    req.on('error', reject);
  });
}

// STRICT Product Validation: ONLY Fruits & Vegetables permitted
const ALLOWED_CATEGORIES = ['Fruits', 'Vegetables'];

function validateProductData(data, isUpdate = false) {
  const errors = [];

  if (!isUpdate || data.category !== undefined) {
    if (!data.category || typeof data.category !== 'string') {
      errors.push('Category is required and must be either Fruits or Vegetables.');
    } else {
      const normalizedCat = data.category.trim();
      if (!ALLOWED_CATEGORIES.includes(normalizedCat)) {
        errors.push(`Invalid category '${normalizedCat}'. FRESHFOOD strictly permits only 'Fruits' and 'Vegetables'.`);
      }
    }
  }

  if (!isUpdate || data.name !== undefined) {
    if (!data.name || typeof data.name !== 'string' || data.name.trim().length < 2) {
      errors.push('Product name must be at least 2 characters long.');
    }
  }

  if (!isUpdate || data.price !== undefined) {
    const numPrice = Number(data.price);
    if (isNaN(numPrice) || numPrice <= 0) {
      errors.push('Price must be a valid positive amount in Indian Rupees (₹).');
    }
  }

  if (!isUpdate || data.quantity !== undefined) {
    const numQty = Number(data.quantity);
    if (isNaN(numQty) || numQty < 0) {
      errors.push('Stock quantity must be a non-negative number.');
    }
  }

  if (!isUpdate || data.description !== undefined) {
    if (!data.description || typeof data.description !== 'string' || data.description.trim().length < 5) {
      errors.push('Description must be at least 5 characters long.');
    }
  }

  return errors;
}

// Default images for Fruits & Vegetables
function getDefaultImage(category) {
  if (category === 'Fruits') {
    return 'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?auto=format&fit=crop&w=800&q=80';
  }
  return 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=800&q=80';
}

// WMO Weather code interpreter for Indian agriculture
function interpretWMOCode(code) {
  const map = {
    0: { condition: 'Clear Sky / Sunny', icon: '☀️' },
    1: { condition: 'Mainly Clear', icon: '🌤️' },
    2: { condition: 'Partly Cloudy', icon: '⛅' },
    3: { condition: 'Overcast', icon: '☁️' },
    45: { condition: 'Fog / Mist', icon: '🌫️' },
    48: { condition: 'Depositing Rime Fog', icon: '🌫️' },
    51: { condition: 'Light Drizzle', icon: '🌦️' },
    53: { condition: 'Moderate Drizzle', icon: '🌦️' },
    55: { condition: 'Dense Drizzle', icon: '🌧️' },
    61: { condition: 'Slight Rain', icon: '🌧️' },
    63: { condition: 'Moderate Rain', icon: '🌧️' },
    65: { condition: 'Heavy Rain', icon: '🌧️' },
    71: { condition: 'Light Snowfall', icon: '❄️' },
    80: { condition: 'Rain Showers', icon: '🌦️' },
    81: { condition: 'Moderate Showers', icon: '🌧️' },
    82: { condition: 'Violent Showers', icon: '⛈️' },
    95: { condition: 'Thunderstorm', icon: '⛈️' },
    96: { condition: 'Thunderstorm with Hail', icon: '⛈️' }
  };
  return map[code] || { condition: 'Moderate Weather', icon: '🌤️' };
}

// Create HTTP Server
const server = http.createServer(async (req, res) => {
  // CORS Preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400'
    });
    return res.end();
  }

  const reqUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = reqUrl.pathname;
  const searchParams = reqUrl.searchParams;
  const method = req.method;

  if (pathname.startsWith('/api')) {
    console.log(`[${new Date().toISOString()}] ${method} ${pathname}`);
  }

  // --------------------------------------------------------------------------
  // REST API ROUTES
  // --------------------------------------------------------------------------

  // 0. AUTHENTICATION ROUTES
  // POST /api/auth/register
  if (pathname === '/api/auth/register' && method === 'POST') {
    try {
      const body = await parseRequestBody(req);
      const role = body.role ? String(body.role).trim() : '';

      if (role === 'Admin') {
        return sendJSON(res, 403, {
          success: false,
          error: 'Public administrator registration is strictly prohibited.'
        });
      }
      if (role !== 'Buyer' && role !== 'Farmer') {
        return sendJSON(res, 400, {
          success: false,
          error: "Role must be either 'Buyer' or 'Farmer'."
        });
      }

      const fullName = body.fullName ? String(body.fullName).trim() : '';
      const email = body.email ? String(body.email).trim().toLowerCase() : '';
      const mobile = body.mobile ? String(body.mobile).trim() : '';
      const password = body.password ? String(body.password) : '';

      if (fullName.length < 2) {
        return sendJSON(res, 400, { success: false, error: 'Full name must be at least 2 characters.' });
      }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return sendJSON(res, 400, { success: false, error: 'Please enter a valid email address.' });
      }
      if (!mobile || !/^[0-9+\-\s]{10,15}$/.test(mobile)) {
        return sendJSON(res, 400, { success: false, error: 'Please enter a valid 10-digit mobile number.' });
      }
      if (!password || password.length < 6) {
        return sendJSON(res, 400, { success: false, error: 'Password must be at least 6 characters long.' });
      }

      let farmerFields = {};
      if (role === 'Farmer') {
        const farmName = body.farmName ? String(body.farmName).trim() : '';
        const village = body.village ? String(body.village).trim() : '';
        const city = body.city ? String(body.city).trim() : '';
        const district = body.district ? String(body.district).trim() : '';
        const state = body.state ? String(body.state).trim() : '';
        const pincode = body.pincode ? String(body.pincode).trim() : '';
        const farmDescription = body.farmDescription ? String(body.farmDescription).trim() : '';

        if (!farmName || !village || !city || !district || !state || !/^\d{6}$/.test(pincode) || farmDescription.length < 5) {
          return sendJSON(res, 400, {
            success: false,
            error: 'Farmers must provide farm name, village, city, district, state, 6-digit PIN code, and farm description.'
          });
        }
        farmerFields = {
          farmName,
          village,
          city,
          district,
          state,
          pincode,
          farmDescription,
          farmLocation: `${farmName}, ${village}, ${city}, ${state}`
        };
      }

      const users = readJSON(USERS_FILE, []);
      if (users.some(u => u.email.toLowerCase() === email)) {
        return sendJSON(res, 409, { success: false, error: 'An account with this email is already registered.' });
      }
      if (users.some(u => u.mobile.replace(/\s+/g, '') === mobile.replace(/\s+/g, ''))) {
        return sendJSON(res, 409, { success: false, error: 'An account with this mobile number is already registered.' });
      }

      const passwordHash = await hashPassword(password);
      const newUser = {
        id: (role === 'Farmer' ? 'usr-frm-' : 'usr-buy-') + Date.now().toString(36) + crypto.randomBytes(2).toString('hex'),
        role,
        fullName,
        email,
        mobile,
        passwordHash,
        verificationStatus: role === 'Farmer' ? 'Pending Verification' : 'Active',
        accountStatus: 'Active',
        ...farmerFields,
        createdAt: new Date().toISOString()
      };

      users.push(newUser);
      if (!writeJSON(USERS_FILE, users)) {
        return sendJSON(res, 500, { success: false, error: 'Failed to save user account.' });
      }

      const rawToken = createSession(newUser);
      return sendJSON(
        res,
        201,
        {
          success: true,
          message: role === 'Farmer'
            ? 'Farmer account registered! Your account is Pending Verification by Admin.'
            : 'Buyer account registered successfully!',
          user: sanitizeUser(newUser)
        },
        { 'Set-Cookie': buildSessionCookie(rawToken) }
      );
    } catch (err) {
      return sendJSON(res, 400, { success: false, error: err.message });
    }
  }

  // POST /api/auth/login
  if (pathname === '/api/auth/login' && method === 'POST') {
    try {
      const body = await parseRequestBody(req);
      const role = body.role ? String(body.role).trim() : '';
      const identifier = body.identifier ? String(body.identifier).trim() : '';
      const password = body.password ? String(body.password) : '';

      if (!identifier || !password) {
        return sendJSON(res, 400, { success: false, error: 'Email/username and password are required.' });
      }

      const rateKey = getClientRateLimitKey(req, identifier);
      const rateCheck = checkRateLimit(rateKey);
      if (!rateCheck.allowed) {
        return sendJSON(res, 429, {
          success: false,
          error: `Too many failed login attempts. Please wait ${rateCheck.retryAfterSec} seconds and try again.`
        });
      }

      // Admin Login (Strictly from Environment Variables)
      if (role === 'Admin') {
        if (!ADMIN_ENABLED) {
          return sendJSON(res, 503, {
            success: false,
            error: 'Administrator login is currently disabled because server environment variables (ADMIN_USERNAME / ADMIN_PASSWORD) are not configured.'
          });
        }
        const usernameMatch = timingSafeCompareString(identifier, ADMIN_USERNAME);
        const passwordMatch = timingSafeCompareString(password, ADMIN_PASSWORD);
        if (!usernameMatch || !passwordMatch) {
          recordFailedLogin(rateKey);
          return sendJSON(res, 401, { success: false, error: 'Invalid administrator credentials.' });
        }
        clearFailedLogin(rateKey);
        const adminUser = {
          id: 'admin',
          role: 'Admin',
          fullName: 'Platform Administrator',
          username: ADMIN_USERNAME,
          verificationStatus: 'Active'
        };
        const rawToken = createSession(adminUser);
        return sendJSON(
          res,
          200,
          { success: true, message: 'Administrator logged in successfully.', user: adminUser },
          { 'Set-Cookie': buildSessionCookie(rawToken) }
        );
      }

      // Buyer or Farmer Login
      const users = readJSON(USERS_FILE, []);
      const normalizedId = identifier.toLowerCase();
      const user = users.find(
        u => u.email.toLowerCase() === normalizedId || u.mobile.replace(/\s+/g, '') === identifier.replace(/\s+/g, '')
      );

      if (!user || (role && user.role !== role)) {
        recordFailedLogin(rateKey);
        return sendJSON(res, 401, { success: false, error: 'Invalid credentials or wrong account role selected.' });
      }

      if (user.accountStatus === 'Suspended') {
        return sendJSON(res, 403, { success: false, error: 'This account has been suspended. Please contact administrator.' });
      }

      const passwordValid = await verifyPassword(password, user.passwordHash);
      if (!passwordValid) {
        recordFailedLogin(rateKey);
        return sendJSON(res, 401, { success: false, error: 'Invalid credentials. Please check your password.' });
      }

      clearFailedLogin(rateKey);
      const rawToken = createSession(user);
      return sendJSON(
        res,
        200,
        {
          success: true,
          message: `Welcome back, ${user.fullName}!`,
          user: sanitizeUser(user)
        },
        { 'Set-Cookie': buildSessionCookie(rawToken) }
      );
    } catch (err) {
      return sendJSON(res, 400, { success: false, error: err.message });
    }
  }

  // GET /api/auth/me
  if (pathname === '/api/auth/me' && method === 'GET') {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return sendJSON(res, 401, {
        success: false,
        authenticated: false,
        adminEnabled: ADMIN_ENABLED,
        error: 'Not authenticated.'
      });
    }
    return sendJSON(res, 200, {
      success: true,
      authenticated: true,
      adminEnabled: ADMIN_ENABLED,
      user
    });
  }

  // POST /api/auth/logout
  if (pathname === '/api/auth/logout' && method === 'POST') {
    const cookies = parseCookies(req);
    destroySession(cookies[SESSION_COOKIE_NAME]);
    return sendJSON(
      res,
      200,
      { success: true, message: 'Logged out successfully.' },
      { 'Set-Cookie': buildSessionCookie('', 0) }
    );
  }

  // 1. GET /api/products
  if (pathname === '/api/products' && method === 'GET') {
    const reqUser = getAuthenticatedUser(req);
    const users = readJSON(USERS_FILE, []);
    const approvedFarmerIds = new Set(
      users
        .filter(u => u.role === 'Farmer' && u.verificationStatus === 'Approved' && u.accountStatus !== 'Suspended')
        .map(u => u.id)
    );

    let products = readJSON(PRODUCTS_FILE, []);

    // Visibility rule:
    // - Legacy/sample products (no farmerId) remain visible in the marketplace.
    // - Farmer-owned products (has farmerId) are visible in marketplace ONLY if farmer is Approved,
    //   OR if the authenticated requester is that owning farmer or an Admin.
    const scope = searchParams.get('scope');
    if (scope === 'mine') {
      if (!reqUser) {
        return sendJSON(res, 401, { success: false, error: 'Authentication required to view your farm products.' });
      }
      if (reqUser.role !== 'Farmer') {
        return sendJSON(res, 403, { success: false, error: 'Only farmer accounts can access their own farm inventory.' });
      }
      products = products.filter(p => p.farmerId === reqUser.id);
    } else {
      products = products.filter(p => {
        if (!p.farmerId) return true;
        if (reqUser && (reqUser.role === 'Admin' || reqUser.id === p.farmerId)) return true;
        return approvedFarmerIds.has(p.farmerId);
      });
    }

    const category = searchParams.get('category');
    const search = searchParams.get('search');
    const featured = searchParams.get('featured');
    const sort = searchParams.get('sort');

    // Filter by category (strictly Fruits or Vegetables)
    if (category && category.trim() !== 'All' && category.trim() !== '') {
      products = products.filter(p =>
        p.category && p.category.toLowerCase() === category.trim().toLowerCase()
      );
    }

    // Search
    if (search && search.trim() !== '') {
      const q = search.trim().toLowerCase();
      products = products.filter(p =>
        (p.name && p.name.toLowerCase().includes(q)) ||
        (p.description && p.description.toLowerCase().includes(q)) ||
        (p.farmer && p.farmer.toLowerCase().includes(q)) ||
        (p.farmLocation && p.farmLocation.toLowerCase().includes(q)) ||
        (p.category && p.category.toLowerCase().includes(q))
      );
    }

    if (featured === 'true') {
      products = products.filter(p => p.isFeatured === true);
    }

    // Sort in INR
    if (sort === 'price-low') {
      products.sort((a, b) => a.price - b.price);
    } else if (sort === 'price-high') {
      products.sort((a, b) => b.price - a.price);
    } else if (sort === 'name') {
      products.sort((a, b) => a.name.localeCompare(b.name));
    }

    return sendJSON(res, 200, {
      success: true,
      count: products.length,
      data: products
    });
  }

  // 2. GET /api/products/:id
  const productDetailMatch = pathname.match(/^\/api\/products\/([a-zA-Z0-9_-]+)$/);
  if (productDetailMatch && method === 'GET') {
    const id = productDetailMatch[1];
    const products = readJSON(PRODUCTS_FILE, []);
    const product = products.find(p => p.id === id);

    if (!product) {
      return sendJSON(res, 404, {
        success: false,
        error: `Product with ID '${id}' not found.`
      });
    }

    return sendJSON(res, 200, {
      success: true,
      data: product
    });
  }

  // 3. POST /api/products (Approved Farmer or Admin adds new agricultural produce)
  if (pathname === '/api/products' && method === 'POST') {
    const reqUser = getAuthenticatedUser(req);
    if (!reqUser) {
      return sendJSON(res, 401, { success: false, error: 'Authentication required. Please log in.' });
    }
    if (reqUser.role !== 'Farmer' && reqUser.role !== 'Admin') {
      return sendJSON(res, 403, { success: false, error: 'Only verified farmers or administrators can publish products.' });
    }
    if (reqUser.role === 'Farmer' && reqUser.verificationStatus !== 'Approved') {
      return sendJSON(res, 403, {
        success: false,
        error: `Your farmer account is currently '${reqUser.verificationStatus}'. Only Approved farmers can publish products.`
      });
    }

    try {
      const body = await parseRequestBody(req);
      const errors = validateProductData(body, false);

      if (errors.length > 0) {
        return sendJSON(res, 400, {
          success: false,
          error: errors.join(' ')
        });
      }

      const products = readJSON(PRODUCTS_FILE, []);
      const newId = 'nf-' + Date.now().toString(36) + Math.random().toString(36).substring(2, 5);

      const category = body.category.trim();
      const ownerLocation = reqUser.farmLocation || `${reqUser.farmName || ''}, ${reqUser.city || ''}, ${reqUser.state || ''}`.replace(/^,\s*|,\s*$/g, '');
      const newProduct = {
        id: newId,
        farmerId: reqUser.role === 'Farmer' ? reqUser.id : (body.farmerId || null),
        name: body.name.trim(),
        category: category,
        price: parseFloat(Number(body.price).toFixed(2)),
        unit: body.unit ? body.unit.trim() : 'kg',
        quantity: parseInt(body.quantity, 10) || 0,
        description: body.description.trim(),
        image: (body.image && body.image.trim().startsWith('http'))
          ? body.image.trim()
          : getDefaultImage(category),
        farmer: reqUser.role === 'Farmer' ? reqUser.fullName : ((body.farmer && body.farmer.trim()) ? body.farmer.trim() : 'FRESHFOOD Partner Farm'),
        farmLocation: (body.farmLocation && body.farmLocation.trim()) ? body.farmLocation.trim() : (ownerLocation || 'India'),
        isFeatured: Boolean(body.isFeatured),
        rating: 5.0,
        harvestDate: body.harvestDate ? body.harvestDate.trim() : 'Harvested Fresh Today',
        organicCertified: false,
        createdAt: new Date().toISOString()
      };

      products.unshift(newProduct);
      const saved = writeJSON(PRODUCTS_FILE, products);

      if (!saved) {
        return sendJSON(res, 500, {
          success: false,
          error: 'Failed to write product data to storage.'
        });
      }

      return sendJSON(res, 201, {
        success: true,
        message: 'Farm produce listed successfully on FRESHFOOD!',
        data: newProduct
      });
    } catch (err) {
      return sendJSON(res, 400, {
        success: false,
        error: err.message
      });
    }
  }

  // 4. PUT /api/products/:id (Approved Farmer updates own produce, or Admin)
  if (productDetailMatch && method === 'PUT') {
    const reqUser = getAuthenticatedUser(req);
    if (!reqUser) {
      return sendJSON(res, 401, { success: false, error: 'Authentication required. Please log in.' });
    }
    if (reqUser.role !== 'Farmer' && reqUser.role !== 'Admin') {
      return sendJSON(res, 403, { success: false, error: 'Only farmers or administrators can update products.' });
    }
    if (reqUser.role === 'Farmer' && reqUser.verificationStatus !== 'Approved') {
      return sendJSON(res, 403, {
        success: false,
        error: `Your farmer account is '${reqUser.verificationStatus}'. Only Approved farmers can update products.`
      });
    }

    const id = productDetailMatch[1];
    try {
      const body = await parseRequestBody(req);
      const errors = validateProductData(body, true);

      if (errors.length > 0) {
        return sendJSON(res, 400, {
          success: false,
          error: errors.join(' ')
        });
      }

      const products = readJSON(PRODUCTS_FILE, []);
      const index = products.findIndex(p => p.id === id);

      if (index === -1) {
        return sendJSON(res, 404, {
          success: false,
          error: `Product with ID '${id}' was not found.`
        });
      }

      const existing = products[index];
      // Prevent ordinary farmers from editing unowned legacy products or other farmers' products
      if (reqUser.role === 'Farmer' && (!existing.farmerId || existing.farmerId !== reqUser.id)) {
        return sendJSON(res, 403, {
          success: false,
          error: 'Forbidden: You can only edit products that belong to your own farmer account.'
        });
      }

      const updatedCategory = body.category !== undefined ? body.category.trim() : existing.category;

      const updatedProduct = {
        ...existing,
        name: body.name !== undefined ? body.name.trim() : existing.name,
        category: updatedCategory,
        price: body.price !== undefined ? parseFloat(Number(body.price).toFixed(2)) : existing.price,
        unit: body.unit !== undefined ? body.unit.trim() : existing.unit,
        quantity: body.quantity !== undefined ? parseInt(body.quantity, 10) : existing.quantity,
        description: body.description !== undefined ? body.description.trim() : existing.description,
        image: (body.image && body.image.trim().startsWith('http')) ? body.image.trim() : existing.image,
        farmer: body.farmer !== undefined ? body.farmer.trim() : existing.farmer,
        farmLocation: body.farmLocation !== undefined ? body.farmLocation.trim() : existing.farmLocation,
        isFeatured: body.isFeatured !== undefined ? Boolean(body.isFeatured) : existing.isFeatured,
        harvestDate: body.harvestDate !== undefined ? body.harvestDate.trim() : existing.harvestDate,
        updatedAt: new Date().toISOString()
      };

      products[index] = updatedProduct;
      const saved = writeJSON(PRODUCTS_FILE, products);

      if (!saved) {
        return sendJSON(res, 500, {
          success: false,
          error: 'Failed to update product in persistent storage.'
        });
      }

      return sendJSON(res, 200, {
        success: true,
        message: 'Product updated successfully.',
        data: updatedProduct
      });
    } catch (err) {
      return sendJSON(res, 400, {
        success: false,
        error: err.message
      });
    }
  }

  // 5. DELETE /api/products/:id (Approved Farmer deletes own produce, or Admin)
  if (productDetailMatch && method === 'DELETE') {
    const reqUser = getAuthenticatedUser(req);
    if (!reqUser) {
      return sendJSON(res, 401, { success: false, error: 'Authentication required. Please log in.' });
    }
    if (reqUser.role !== 'Farmer' && reqUser.role !== 'Admin') {
      return sendJSON(res, 403, { success: false, error: 'Only farmers or administrators can delete products.' });
    }
    if (reqUser.role === 'Farmer' && reqUser.verificationStatus !== 'Approved') {
      return sendJSON(res, 403, {
        success: false,
        error: `Your farmer account is '${reqUser.verificationStatus}'. Only Approved farmers can delete products.`
      });
    }

    const id = productDetailMatch[1];
    const products = readJSON(PRODUCTS_FILE, []);
    const index = products.findIndex(p => p.id === id);

    if (index === -1) {
      return sendJSON(res, 404, {
        success: false,
        error: `Product with ID '${id}' not found.`
      });
    }

    if (reqUser.role === 'Farmer' && (!products[index].farmerId || products[index].farmerId !== reqUser.id)) {
      return sendJSON(res, 403, {
        success: false,
        error: 'Forbidden: You can only delete products that belong to your own farmer account.'
      });
    }

    const removedProduct = products.splice(index, 1)[0];
    const saved = writeJSON(PRODUCTS_FILE, products);

    if (!saved) {
      return sendJSON(res, 500, {
        success: false,
        error: 'Failed to persist deletion to storage.'
      });
    }

    return sendJSON(res, 200, {
      success: true,
      message: `Product '${removedProduct.name}' was removed from FRESHFOOD.`,
      data: removedProduct
    });
  }

  // 6. GET /api/stats (Marketplace and farmer stats in INR)
  if (pathname === '/api/stats' && method === 'GET') {
    const products = readJSON(PRODUCTS_FILE, []);
    const orders = readJSON(ORDERS_FILE, []);
    const categories = new Set(products.map(p => p.category));
    const farmers = new Set(products.map(p => p.farmer));
    const totalInventoryUnits = products.reduce((acc, p) => acc + (Number(p.quantity) || 0), 0);
    const avgPrice = products.length > 0
      ? (products.reduce((acc, p) => acc + (Number(p.price) || 0), 0) / products.length).toFixed(2)
      : 0;

    const totalSalesRevenue = orders
      .filter(o => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);

    return sendJSON(res, 200, {
      success: true,
      data: {
        totalProducts: products.length,
        totalCategories: categories.size,
        totalFarmers: farmers.size,
        totalInventoryUnits,
        averagePrice: Number(avgPrice),
        totalOrders: orders.length,
        totalSalesRevenue: Number(totalSalesRevenue.toFixed(2))
      }
    });
  }

  // 7. GET /api/farmer/profile (Authenticated Farmer's own profile)
  if (pathname === '/api/farmer/profile' && method === 'GET') {
    const reqUser = getAuthenticatedUser(req);
    if (!reqUser) {
      return sendJSON(res, 401, { success: false, error: 'Authentication required.' });
    }
    if (reqUser.role !== 'Farmer' && reqUser.role !== 'Admin') {
      return sendJSON(res, 403, { success: false, error: 'Only farmer accounts can access farmer profiles.' });
    }

    if (reqUser.role === 'Admin') {
      const fallbackProfile = readJSON(FARMER_PROFILE_FILE, {});
      return sendJSON(res, 200, { success: true, data: fallbackProfile });
    }

    return sendJSON(res, 200, {
      success: true,
      data: {
        id: reqUser.id,
        name: reqUser.fullName,
        farmName: reqUser.farmName || '',
        village: reqUser.village || '',
        city: reqUser.city || '',
        district: reqUser.district || '',
        state: reqUser.state || '',
        pincode: reqUser.pincode || '',
        contact: reqUser.mobile || '',
        email: reqUser.email || '',
        farmLocation: reqUser.farmLocation || '',
        farmDescription: reqUser.farmDescription || '',
        weatherDistrict: reqUser.weatherDistrict || reqUser.city || 'Pune',
        verificationStatus: reqUser.verificationStatus
      }
    });
  }

  // 8. PUT /api/farmer/profile (Authenticated Farmer updates own profile)
  if (pathname === '/api/farmer/profile' && method === 'PUT') {
    const reqUser = getAuthenticatedUser(req);
    if (!reqUser) {
      return sendJSON(res, 401, { success: false, error: 'Authentication required.' });
    }
    if (reqUser.role !== 'Farmer') {
      return sendJSON(res, 403, { success: false, error: 'Only farmer accounts can update their farm profile.' });
    }

    try {
      const body = await parseRequestBody(req);
      const users = readJSON(USERS_FILE, []);
      const idx = users.findIndex(u => u.id === reqUser.id);
      if (idx === -1) {
        return sendJSON(res, 404, { success: false, error: 'Farmer user account not found.' });
      }

      const existing = users[idx];
      users[idx] = {
        ...existing,
        fullName: body.name ? body.name.trim() : existing.fullName,
        farmName: body.farmName ? body.farmName.trim() : existing.farmName,
        village: body.village ? body.village.trim() : existing.village,
        city: body.city ? body.city.trim() : existing.city,
        district: body.district ? body.district.trim() : existing.district,
        state: body.state ? body.state.trim() : existing.state,
        pincode: body.pincode ? body.pincode.trim() : existing.pincode,
        mobile: body.contact ? body.contact.trim() : existing.mobile,
        farmLocation: body.farmLocation ? body.farmLocation.trim() : existing.farmLocation,
        farmDescription: body.farmDescription ? body.farmDescription.trim() : existing.farmDescription,
        weatherDistrict: body.weatherDistrict ? body.weatherDistrict.trim() : (body.city ? body.city.trim() : existing.weatherDistrict || existing.city || 'Pune'),
        updatedAt: new Date().toISOString()
      };

      if (!writeJSON(USERS_FILE, users)) {
        return sendJSON(res, 500, { success: false, error: 'Failed to save farmer profile.' });
      }

      const u = users[idx];
      return sendJSON(res, 200, {
        success: true,
        message: 'Farmer profile updated successfully.',
        data: {
          id: u.id,
          name: u.fullName,
          farmName: u.farmName,
          village: u.village,
          city: u.city,
          district: u.district,
          state: u.state,
          pincode: u.pincode,
          contact: u.mobile,
          email: u.email,
          farmLocation: u.farmLocation,
          farmDescription: u.farmDescription,
          weatherDistrict: u.weatherDistrict,
          verificationStatus: u.verificationStatus
        }
      });
    } catch (err) {
      return sendJSON(res, 400, { success: false, error: err.message });
    }
  }

  // 9. GET /api/orders (Role-scoped order visibility)
  if (pathname === '/api/orders' && method === 'GET') {
    const reqUser = getAuthenticatedUser(req);
    if (!reqUser) {
      return sendJSON(res, 401, { success: false, error: 'Authentication required to view orders.' });
    }

    const allOrders = readJSON(ORDERS_FILE, []);
    let visibleOrders = [];

    if (reqUser.role === 'Admin') {
      visibleOrders = allOrders;
    } else if (reqUser.role === 'Buyer') {
      visibleOrders = allOrders.filter(o => o.buyerId === reqUser.id);
    } else if (reqUser.role === 'Farmer') {
      visibleOrders = allOrders
        .filter(o => Array.isArray(o.items) && o.items.some(item => item.farmerId === reqUser.id))
        .map(o => {
          const farmerItems = o.items.filter(item => item.farmerId === reqUser.id);
          const farmerSubtotal = farmerItems.reduce((sum, i) => sum + Number(i.itemTotal || (i.price * i.qty) || 0), 0);
          const shipment = Array.isArray(o.shipments)
            ? o.shipments.find(s => s.farmerId === reqUser.id)
            : null;
          return {
            id: o.id,
            shipmentId: shipment ? shipment.shipmentId : null,
            customerName: o.customerName,
            customerPhone: o.customerPhone,
            deliveryAddress: o.deliveryAddress,
            villageCity: o.villageCity,
            state: o.state,
            pincode: o.pincode,
            deliverySlot: o.deliverySlot,
            paymentMethod: o.paymentMethod,
            items: farmerItems,
            subtotal: parseFloat(farmerSubtotal.toFixed(2)),
            totalAmount: parseFloat(farmerSubtotal.toFixed(2)),
            status: shipment ? shipment.status : o.status,
            statusHistory: shipment ? shipment.statusHistory : o.statusHistory,
            createdAt: o.createdAt
          };
        });
    }

    return sendJSON(res, 200, {
      success: true,
      count: visibleOrders.length,
      data: visibleOrders
    });
  }

  // 10. POST /api/orders (Authenticated Buyer checkout with STRICT 5-UNIT LIMIT & stock validation)
  if (pathname === '/api/orders' && method === 'POST') {
    const reqUser = getAuthenticatedUser(req);
    if (!reqUser) {
      return sendJSON(res, 401, { success: false, error: 'Please log in as a Buyer to place an order.' });
    }
    if (reqUser.role !== 'Buyer') {
      return sendJSON(res, 403, { success: false, error: 'Only Buyer accounts can place marketplace orders.' });
    }

    try {
      const body = await parseRequestBody(req);

      if (!body.customerName || !body.customerName.trim()) {
        return sendJSON(res, 400, { success: false, error: 'Customer name is required.' });
      }
      if (!body.customerPhone || !body.customerPhone.trim()) {
        return sendJSON(res, 400, { success: false, error: 'Customer mobile number is required.' });
      }
      if (!body.deliveryAddress || !body.deliveryAddress.trim()) {
        return sendJSON(res, 400, { success: false, error: 'Delivery address is required.' });
      }
      if (!body.villageCity || !body.villageCity.trim()) {
        return sendJSON(res, 400, { success: false, error: 'Village or City is required.' });
      }
      if (!body.state || !body.state.trim()) {
        return sendJSON(res, 400, { success: false, error: 'State is required.' });
      }
      if (!body.pincode || !body.pincode.trim()) {
        return sendJSON(res, 400, { success: false, error: 'PIN Code is required.' });
      }

      if (!body.items || !Array.isArray(body.items) || body.items.length === 0) {
        return sendJSON(res, 400, { success: false, error: 'Cart must contain at least one fruit or vegetable.' });
      }

      const products = readJSON(PRODUCTS_FILE, []);

      // Aggregate quantities by product ID to prevent duplicate-entry bypass of the 5-unit limit
      const aggregatedMap = new Map();
      for (const item of body.items) {
        const qty = parseInt(item.qty, 10);
        if (isNaN(qty) || qty <= 0) {
          return sendJSON(res, 400, { success: false, error: `Invalid quantity for product ${item.name || item.id}.` });
        }
        const key = String(item.id || '');
        if (!key) {
          return sendJSON(res, 400, { success: false, error: 'Each cart item must include a valid product ID.' });
        }
        aggregatedMap.set(key, (aggregatedMap.get(key) || 0) + qty);
      }

      // STRICT 5-UNIT AND STOCK VALIDATION
      for (const [prodId, totalQty] of aggregatedMap.entries()) {
        const prod = products.find(p => p.id === prodId);
        if (!prod) {
          return sendJSON(res, 400, { success: false, error: `Product '${prodId}' is no longer available.` });
        }

        // Backend strict maximum limit: 5 units per product
        if (totalQty > 5) {
          return sendJSON(res, 400, {
            success: false,
            error: `Maximum 5 units allowed per product. You requested ${totalQty} units of '${prod.name}'.`
          });
        }

        // Stock availability check
        if (totalQty > prod.quantity) {
          return sendJSON(res, 400, {
            success: false,
            error: `Only ${prod.quantity} units available for '${prod.name}'. Cannot fulfill ${totalQty} units.`
          });
        }
      }

      // Calculate totals in Indian Rupees (₹) using authoritative backend product prices
      let subtotal = 0;
      const orderItems = [];
      for (const [prodId, totalQty] of aggregatedMap.entries()) {
        const prod = products.find(p => p.id === prodId);
        const itemPrice = Number(prod.price);
        const itemTotal = parseFloat((itemPrice * totalQty).toFixed(2));
        subtotal += itemTotal;
        orderItems.push({
          id: prod.id,
          name: prod.name,
          category: prod.category,
          price: itemPrice,
          unit: prod.unit,
          qty: totalQty,
          farmerId: prod.farmerId || null,
          farmer: prod.farmer,
          farmLocation: prod.farmLocation,
          itemTotal
        });
      }

      // Configurable Indian Delivery Fee: Free delivery on ₹499+, else ₹40
      const deliveryCharge = subtotal >= 499 ? 0 : 40;
      const totalAmount = parseFloat((subtotal + deliveryCharge).toFixed(2));

      // Deduct stock in persistent products file
      for (const [prodId, totalQty] of aggregatedMap.entries()) {
        const prod = products.find(p => p.id === prodId);
        if (prod) {
          prod.quantity = Math.max(0, prod.quantity - totalQty);
        }
      }
      writeJSON(PRODUCTS_FILE, products);

      // Create Order & separate per-farmer shipments
      const orders = readJSON(ORDERS_FILE, []);
      const orderId = 'FF-ORD-' + Math.floor(100000 + Math.random() * 900000);
      const nowIso = new Date().toISOString();

      const shipmentGroups = new Map();
      orderItems.forEach(item => {
        const groupKey = item.farmerId || `legacy:${item.farmer || 'FRESHFOOD'}`;
        if (!shipmentGroups.has(groupKey)) {
          shipmentGroups.set(groupKey, {
            shipmentId: `${orderId}-S${shipmentGroups.size + 1}`,
            farmerId: item.farmerId || null,
            farmerName: item.farmer || 'FRESHFOOD Partner Farm',
            items: [],
            subtotal: 0,
            status: 'Order Placed',
            statusHistory: [{ status: 'Order Placed', time: nowIso }]
          });
        }
        const grp = shipmentGroups.get(groupKey);
        grp.items.push(item);
        grp.subtotal = parseFloat((grp.subtotal + item.itemTotal).toFixed(2));
      });

      const newOrder = {
        id: orderId,
        buyerId: reqUser.id,
        customerName: body.customerName.trim(),
        customerPhone: body.customerPhone.trim(),
        deliveryAddress: body.deliveryAddress.trim(),
        villageCity: body.villageCity.trim(),
        state: body.state.trim(),
        pincode: body.pincode.trim(),
        deliverySlot: body.deliverySlot || 'Morning (7:00 AM - 10:00 AM)',
        paymentMethod: 'Cash on Delivery (Simulated)',
        items: orderItems,
        shipments: Array.from(shipmentGroups.values()),
        subtotal: parseFloat(subtotal.toFixed(2)),
        deliveryCharge,
        totalAmount,
        status: 'Order Placed',
        createdAt: nowIso,
        statusHistory: [
          { status: 'Order Placed', time: nowIso }
        ]
      };

      orders.unshift(newOrder);
      writeJSON(ORDERS_FILE, orders);

      return sendJSON(res, 201, {
        success: true,
        message: 'Order placed directly with farmers! Delivery will be dispatched as scheduled.',
        data: newOrder
      });
    } catch (err) {
      return sendJSON(res, 400, {
        success: false,
        error: err.message
      });
    }
  }

  // 11. PATCH or PUT /api/orders/:id/status (Approved Farmer or Admin updates status)
  const orderStatusMatch = pathname.match(/^\/api\/orders\/([a-zA-Z0-9_-]+)\/status$/);
  if (orderStatusMatch && (method === 'PATCH' || method === 'PUT')) {
    const reqUser = getAuthenticatedUser(req);
    if (!reqUser) {
      return sendJSON(res, 401, { success: false, error: 'Authentication required.' });
    }
    if (reqUser.role !== 'Farmer' && reqUser.role !== 'Admin') {
      return sendJSON(res, 403, { success: false, error: 'Only approved farmers or administrators can update order status.' });
    }
    if (reqUser.role === 'Farmer' && reqUser.verificationStatus !== 'Approved') {
      return sendJSON(res, 403, {
        success: false,
        error: `Your farmer account is '${reqUser.verificationStatus}'. Pending farmers cannot accept or update orders.`
      });
    }

    const id = orderStatusMatch[1];
    try {
      const body = await parseRequestBody(req);
      const allowedStatuses = [
        'Order Placed',
        'Accepted by Farmer',
        'Preparing Your Order',
        'Packed',
        'Shipped',
        'Out for Delivery',
        'Delivered'
      ];
      const legacyAliases = {
        Pending: 'Order Placed',
        Accepted: 'Accepted by Farmer'
      };
      const requestedStatus = body.status ? (legacyAliases[body.status] || body.status) : '';

      if (!requestedStatus || !allowedStatuses.includes(requestedStatus)) {
        return sendJSON(res, 400, {
          success: false,
          error: `Status must be one of: ${allowedStatuses.join(', ')}`
        });
      }

      const orders = readJSON(ORDERS_FILE, []);
      const order = orders.find(o => o.id === id);

      if (!order) {
        return sendJSON(res, 404, {
          success: false,
          error: `Order with ID '${id}' not found.`
        });
      }

      const nowIso = new Date().toISOString();

      if (reqUser.role === 'Farmer') {
        const ownsItem = Array.isArray(order.items) && order.items.some(i => i.farmerId === reqUser.id);
        if (!ownsItem) {
          return sendJSON(res, 403, {
            success: false,
            error: 'Forbidden: You can only update orders containing your own farm produce.'
          });
        }

        if (Array.isArray(order.shipments)) {
          const shipment = order.shipments.find(s => s.farmerId === reqUser.id);
          if (shipment) {
            shipment.status = requestedStatus;
            if (!Array.isArray(shipment.statusHistory)) shipment.statusHistory = [];
            shipment.statusHistory.push({ status: requestedStatus, time: nowIso });
          }
          // Derive parent order status from earliest shipment status
          const minIdx = order.shipments.reduce((min, s) => {
            const idx = allowedStatuses.indexOf(legacyAliases[s.status] || s.status);
            return idx >= 0 && idx < min ? idx : min;
          }, allowedStatuses.length - 1);
          order.status = allowedStatuses[minIdx] || requestedStatus;
        } else {
          order.status = requestedStatus;
        }
      } else {
        order.status = requestedStatus;
        if (Array.isArray(order.shipments)) {
          order.shipments.forEach(s => {
            s.status = requestedStatus;
            if (!Array.isArray(s.statusHistory)) s.statusHistory = [];
            s.statusHistory.push({ status: requestedStatus, time: nowIso });
          });
        }
      }

      if (!order.statusHistory) order.statusHistory = [];
      order.statusHistory.push({
        status: requestedStatus,
        time: nowIso
      });

      writeJSON(ORDERS_FILE, orders);

      return sendJSON(res, 200, {
        success: true,
        message: `Order status updated to '${requestedStatus}'.`,
        data: order
      });
    } catch (err) {
      return sendJSON(res, 400, { success: false, error: err.message });
    }
  }

  // 12. GET /api/market-prices (Mandi Benchmark Reference Prices)
  if (pathname === '/api/market-prices' && method === 'GET') {
    const marketData = readJSON(MARKET_PRICES_FILE, {
      isLiveApi: false,
      disclaimer: 'Indicative Mandi Benchmark Prices',
      items: []
    });
    return sendJSON(res, 200, {
      success: true,
      data: marketData
    });
  }

  // 13. GET /api/weather (Live Open-Meteo Weather Proxy)
  if (pathname === '/api/weather' && method === 'GET') {
    const city = searchParams.get('city') || 'Pune';
    let lat = searchParams.get('lat');
    let lon = searchParams.get('lon');

    try {
      let resolvedLocationName = city;

      // Geocoding step if lat/lon not provided
      if (!lat || !lon) {
        const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
        const geoData = await fetchHTTPS(geoUrl);

        if (!geoData.results || geoData.results.length === 0) {
          return sendJSON(res, 404, {
            success: false,
            error: `Location '${city}' not found by weather geocoding. Please check the spelling or enter a nearby district (e.g. Pune, Nashik, Shimla, Nagpur, Ludhiana).`
          });
        }

        const top = geoData.results[0];
        lat = top.latitude;
        lon = top.longitude;
        resolvedLocationName = `${top.name}, ${top.admin1 || top.country || ''}`;
      }

      // Fetch forecast from Open-Meteo
      const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto`;
      const forecastData = await fetchHTTPS(forecastUrl);

      if (!forecastData.current) {
        return sendJSON(res, 502, {
          success: false,
          error: 'Weather service returned an incomplete response.'
        });
      }

      const current = forecastData.current;
      const weatherInfo = interpretWMOCode(current.weather_code);

      // Build daily forecast array (next 4-5 days)
      const dailyForecast = [];
      if (forecastData.daily && forecastData.daily.time) {
        const times = forecastData.daily.time;
        for (let i = 0; i < Math.min(times.length, 5); i++) {
          const code = forecastData.daily.weather_code[i];
          const interp = interpretWMOCode(code);
          dailyForecast.push({
            date: times[i],
            maxTemp: forecastData.daily.temperature_2m_max[i],
            minTemp: forecastData.daily.temperature_2m_min[i],
            rainfall: forecastData.daily.precipitation_sum ? forecastData.daily.precipitation_sum[i] : 0,
            condition: interp.condition,
            icon: interp.icon
          });
        }
      }

      return sendJSON(res, 200, {
        success: true,
        source: 'Open-Meteo Meteorological Satellite & Station Models',
        data: {
          location: resolvedLocationName,
          coordinates: { lat, lon },
          current: {
            temperature: current.temperature_2m, // Celsius
            humidity: current.relative_humidity_2m, // %
            windSpeed: current.wind_speed_10m, // km/h
            precipitation: current.precipitation, // mm
            condition: weatherInfo.condition,
            icon: weatherInfo.icon,
            time: current.time
          },
          forecast: dailyForecast
        }
      });
    } catch (err) {
      console.error('[Weather Proxy Error]', err.message);
      return sendJSON(res, 502, {
        success: false,
        error: `Weather information cannot be retrieved at this moment (${err.message}). Live weather service is temporarily unavailable.`
      });
    }
  }

  // --------------------------------------------------------------------------
  // STATIC FILE SERVING (public folder)
  // --------------------------------------------------------------------------
  let safePath = path.normalize(pathname).replace(/^(\.\.[\/\\])+/, '');
  if (safePath === '/' || safePath === '\\') {
    safePath = '/index.html';
  }

  const filePath = path.join(PUBLIC_DIR, safePath);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('403 Forbidden');
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      const indexPath = path.join(PUBLIC_DIR, 'index.html');
      if (fs.existsSync(indexPath) && !pathname.startsWith('/api')) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        return fs.createReadStream(indexPath).pipe(res);
      }
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('404 Not Found');
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-cache'
    });
    fs.createReadStream(filePath).pipe(res);
  });
});

server.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`🌱 FRESHFOOD Indian AgriTech Marketplace is LIVE!`);
  console.log(`📡 URL: http://localhost:${PORT}`);
  console.log(`🌾 Fruits & Vegetables Direct Farm-to-Customer Network`);
  console.log(`📁 Persistent Data Store: ${DATA_DIR}`);
  console.log(`=======================================================`);
});
