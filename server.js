require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const multer = require('multer');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const { body, param, validationResult } = require('express-validator');
const validator = require('validator');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const csrf = require('csurf');
// file-type v19 is ESM-only, will use dynamic import when needed
const QRCode = require('qrcode');
const bcrypt = require('bcrypt');
const nodemailer = require('nodemailer');
const util = require('util');
const nodeCrypto = require('crypto');
const net = require('net');
const dnsPromises = require('dns').promises;
const { execSync } = require('child_process');
const sharp = require('sharp');
const Tesseract = require('tesseract.js');
const { normalizeMatrixUrl } = require('./matrix-url');
const { SHORT_CODE_LENGTH, generateShortCode } = require('./short-code');
const { isValidEmail } = require('./email-validation');

const app = express();
const PORT = process.env.PORT || 3000;

// Logging configuration
const MAX_LOG_LINES = 1000;

// Simple logging system
const logFile = path.join(__dirname, 'server.log');
const maxLogLines = MAX_LOG_LINES; // Keep last MAX_LOG_LINES lines
let logLines = [];

// Helper function to log with timestamp
function log(message, data = null) {
  const timestamp = new Date().toISOString();
  const logEntry = `[${timestamp}] ${message}${data ? ' ' + JSON.stringify(data, null, 2) : ''}`;
  // Only log to console in development
  if (NODE_ENV === 'development') {
    console.log(logEntry);
  }
  logLines.push(logEntry);
  // Keep only last maxLogLines
  if (logLines.length > maxLogLines) {
    logLines = logLines.slice(-maxLogLines);
  }
  // Async file write (fire-and-forget)
  fs.promises.appendFile(logFile, logEntry + '\n', 'utf8').catch(err => {
    // Silently fail - don't break app if log file write fails
    console.error('Failed to write to log file:', err.message);
  });
}

// Trust proxy for rate limiting behind reverse proxy/load balancer.
// TRUST_PROXY takes Express's trust proxy values: a hop count (e.g. "1", "2"), "true", "false",
// or a comma-separated list of trusted proxy IPs/subnets. Defaults to 1 hop.
// Behind a CDN such as Cloudflare, set the hop count to the number of proxies between the
// client and this server, so rate limits key on the visitor rather than the CDN edge.
function parseTrustProxy(value) {
  const raw = (value ?? '').trim();
  if (raw === '') return 1;
  if (/^\d+$/.test(raw)) return Number(raw);
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  return raw.split(',').map(entry => entry.trim()).filter(Boolean);
}
app.set('trust proxy', parseTrustProxy(process.env.TRUST_PROXY));

// Validate required environment variables
const requiredEnvVars = ['JWT_SECRET'];
const missingEnvVars = requiredEnvVars.filter(envVar => !process.env[envVar]);
if (missingEnvVars.length > 0) {
  console.error(`ERROR: Missing required environment variables: ${missingEnvVars.join(', ')}`);
  console.error('Please set these in your .env file or environment.');
  process.exit(1);
}

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';
const ALLOWED_ORIGINS = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean)
  : ['http://localhost:3000', 'http://localhost:8095'];
const NODE_ENV = process.env.NODE_ENV || 'development';

// Email configuration
const SMTP_HOST = process.env.SMTP_HOST;
const SMTP_PORT = process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT) : 587;
const SMTP_SECURE = process.env.SMTP_SECURE === 'true';
const SMTP_USER = process.env.SMTP_USER;
const SMTP_PASSWORD = process.env.SMTP_PASSWORD;
const SMTP_FROM = process.env.SMTP_FROM || 'noreply@localhost';
const APP_URL = process.env.APP_URL || (() => {
  if (NODE_ENV === 'production') {
    console.error('ERROR: APP_URL must be set in production environment');
    console.error('Please set APP_URL in your .env file with your actual domain (e.g., https://yourdomain.com)');
    process.exit(1);
  }
  return 'http://localhost:3000';
})();

const RESERVED_CUSTOM_DOMAINS = new Set(['kardly.site', 'www.kardly.site', 'localhost', '127.0.0.1']);

function getRequestHost(req) {
  const raw = req.headers['x-forwarded-host'] || req.headers.host || req.hostname || '';
  return raw.toString().split(',')[0].trim().toLowerCase().split(':')[0];
}

function getRequestOrigin(req) {
  const rawHost = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
  const proto = (req.headers['x-forwarded-proto'] || req.protocol || 'https').toString().split(',')[0].trim();
  if (rawHost) return `${proto}://${rawHost}`;
  return APP_URL;
}

// AES-256-GCM encryption for sensitive platform secrets at rest
function getSecretEncryptionKey() {
  const rawKey = process.env.DATA_ENCRYPTION_KEY || JWT_SECRET;
  return nodeCrypto.createHash('sha256').update(String(rawKey)).digest();
}

function encryptSecret(plaintext) {
  const str = String(plaintext ?? '');
  if (!str) return '';
  if (str.startsWith('enc:v1:')) return str;
  const iv = nodeCrypto.randomBytes(12);
  const cipher = nodeCrypto.createCipheriv('aes-256-gcm', getSecretEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(str, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc:v1:${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decryptSecret(stored) {
  const str = String(stored ?? '').trim();
  if (!str) return '';
  if (!str.startsWith('enc:v1:')) return str; // Backward-compatible legacy plaintext fallback
  const parts = str.split(':');
  if (parts.length !== 5) return '';
  try {
    const iv = Buffer.from(parts[2], 'hex');
    const tag = Buffer.from(parts[3], 'hex');
    const data = Buffer.from(parts[4], 'hex');
    const decipher = nodeCrypto.createDecipheriv('aes-256-gcm', getSecretEncryptionKey(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
  } catch (err) {
    console.error('[SECURITY] Failed to decrypt stored platform secret:', err.message);
    return '';
  }
}

// SSRF protection for outgoing webhook URLs (blocks loopback, private, link-local & cloud metadata IPs)
function isPrivateOrReservedIp(ipRaw) {
  if (!ipRaw || typeof ipRaw !== 'string') return true;
  let ip = ipRaw.trim().toLowerCase();
  if (ip.startsWith('::ffff:')) ip = ip.slice(7);
  const version = net.isIP(ip);
  if (!version) return true;
  if (version === 4) {
    const octets = ip.split('.').map(Number);
    if (octets.length !== 4 || octets.some((o) => Number.isNaN(o))) return true;
    const [a, b] = octets;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true; // link-local / cloud metadata 169.254.169.254
    if (a === 172 && b >= 16 && b <= 31) return true; // private 172.16.0.0/12
    if (a === 192 && b === 168) return true; // private 192.168.0.0/16
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
    if (a >= 224) return true; // multicast/reserved
    return false;
  }
  // IPv6 loopback, unspecified, ULA (fc00::/7 -> fc/fd), link-local (fe80::/10)
  if (ip === '::' || ip === '::1') return true;
  if (ip.startsWith('fc') || ip.startsWith('fd')) return true;
  if (/^fe[89ab]/i.test(ip)) return true;
  return false;
}

async function validatePublicWebhookUrl(rawUrl) {
  const input = String(rawUrl || '').trim();
  if (!input) return { ok: false, error: 'Webhook URL boş olamaz.' };
  let parsed;
  try {
    parsed = new URL(input);
  } catch {
    return { ok: false, error: 'Geçersiz webhook URL formatı.' };
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    return { ok: false, error: 'Yalnızca http veya https protokolleri desteklenir.' };
  }
  const host = (parsed.hostname || '').toLowerCase().replace(/^\[|\]$/g, '');
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal'
  ) {
    return { ok: false, error: 'Yerel veya dahili ağ adreslerine webhook gönderilemez (SSRF koruması).' };
  }
  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) {
      return { ok: false, error: 'Özel/yerel IP adreslerine webhook gönderilemez (SSRF koruması).' };
    }
    return { ok: true, url: parsed.toString() };
  }
  try {
    const resolved = await dnsPromises.lookup(host, { all: true });
    if (!Array.isArray(resolved) || resolved.length === 0) {
      return { ok: false, error: 'Webhook alan adı DNS üzerinden çözümlenemedi.' };
    }
    if (resolved.some((r) => isPrivateOrReservedIp(r.address))) {
      return { ok: false, error: 'Webhook alan adı dahili/özel IP adresine yönleniyor (SSRF koruması).' };
    }
    return { ok: true, url: parsed.toString() };
  } catch {
    return { ok: false, error: 'Webhook alan adı doğrulanamadı.' };
  }
}

function redactLogLine(line) {
  return String(line || '')
    .replace(/(Bearer\s+)[A-Za-z0-9._-]+/gi, '$1[REDACTED]')
    .replace(/(password|secret|merchant_key|merchant_salt|api[-_]?key|token)\s*[:=]\s*["']?[^\s"',}]+["']?/gi, '$1=[REDACTED]')
    .replace(/\b(xkeysib-[a-z0-9-]+|GOCSPX-[a-z0-9_-]+|re_[a-z0-9_-]+)\b/gi, '[REDACTED_SECRET]');
}

async function resolveOrgByHost(req, explicitHost = null) {
  const host = (explicitHost || getRequestHost(req) || '').toString().trim().toLowerCase().replace(/:\d+$/, '');
  if (!host || RESERVED_CUSTOM_DOMAINS.has(host)) return null;
  try {
    const row = await dbGet(
      `SELECT o.id, o.slug, o.name, os.value AS custom_domain
       FROM organisation_settings os
       JOIN organisations o ON os.organisation_id = o.id
       WHERE os.key = 'custom_domain' AND os.value != '' AND LOWER(os.value) = ?
       LIMIT 1`,
      [host]
    );
    return row || null;
  } catch (e) {
    return null;
  }
}

// Demo Mode configuration
const IS_DEMO_MODE = process.env.DEMO_MODE === 'true';
let DEMO_USER_ID = null; // Will be set after seeding

// Warn if demo mode is enabled
if (IS_DEMO_MODE) {
  console.log('');
  console.log('════════════════════════════════════════════════════════════════');
  console.log('🚀 [DEMO MODE ENABLED] 🚀');
  console.log('════════════════════════════════════════════════════════════════');
  console.log('Company: Demon Straight - Making Things Straight Since 1994');
  console.log('Admin Account: alex@demonstraight.com / demo123');
  console.log('Reset Interval: Every 60 minutes');
  console.log('────────────────────────────────────────────────────────────────');
  console.log('⚠️  DEMO MODE SHOULD ONLY BE ENABLED FOR TESTING/DEMO INSTANCES');
  console.log('⚠️  DO NOT USE IN PRODUCTION - ALL DATA RESETS HOURLY');
  console.log('════════════════════════════════════════════════════════════════');
  console.log('');
}

// Create email transporter (only if SMTP is configured)
let emailTransporter = null;
if (SMTP_HOST && SMTP_USER && SMTP_PASSWORD) {
  emailTransporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_SECURE,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASSWORD
    }
  });
} else if (NODE_ENV === 'development') {
  // In development, log emails to console instead
  emailTransporter = {
    sendMail: async (options) => {
      console.log('=== EMAIL (Development Mode) ===');
      console.log('To:', options.to);
      console.log('Subject:', options.subject);
      console.log('Text:', options.text);
      console.log('HTML:', options.html);
      console.log('===============================');
      return { messageId: 'dev-' + Date.now() };
    }
  };
} else if (NODE_ENV === 'production') {
  // Warn in production if SMTP is not configured
  console.warn('WARNING: SMTP not configured. Email features (invitations, password resets) will not work.');
  console.warn('Configure SMTP_HOST, SMTP_USER, and SMTP_PASSWORD in your .env file to enable email features.');
}

// --- 1. SETUP DIRECTORIES ---
const DATA_DIR = path.join(__dirname, 'data');
const UPLOADS_DIR = path.join(__dirname, 'uploads');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Path validation helper to prevent path traversal attacks
function validateFilePath(filePath) {
  if (!filePath) {
    throw new Error('File path is required');
  }
  // Resolve to absolute path
  const resolvedPath = path.resolve(filePath);
  const resolvedUploadsDir = path.resolve(UPLOADS_DIR);
  
  // Ensure the file is within uploads directory
  if (!resolvedPath.startsWith(resolvedUploadsDir)) {
    throw new Error('Invalid file path: path traversal detected');
  }
  
  return resolvedPath;
}

// --- 1.5 PREVIEW IMAGE CACHE SETUP ---
const PREVIEW_CACHE_DIR = path.join(__dirname, 'cache', 'previews');
const PREVIEW_CACHE_MAX_AGE = 24 * 60 * 60 * 1000; // 24 hours
const PREVIEW_CACHE_MAX_SIZE_MB = 100;

// Ensure cache directory exists
if (!fs.existsSync(PREVIEW_CACHE_DIR)) {
  fs.mkdirSync(PREVIEW_CACHE_DIR, { recursive: true });
  log('[Cache] Created preview cache directory');
}

// Clean up old cache files on startup (files older than 24 hours)
async function cleanOldCacheFiles() {
  try {
    const files = await fs.promises.readdir(PREVIEW_CACHE_DIR);
    let cleaned = 0;
    for (const file of files) {
      const filePath = path.join(PREVIEW_CACHE_DIR, file);
      const stat = await fs.promises.stat(filePath);
      if (Date.now() - stat.mtimeMs > PREVIEW_CACHE_MAX_AGE) {
        await fs.promises.unlink(filePath);
        cleaned++;
      }
    }
    if (cleaned > 0) {
      log(`[Cache] Cleaned ${cleaned} expired cache files`);
    }
  } catch (err) {
    log('[Cache] Error cleaning old cache files:', err.message);
  }
}

// Run cleanup on startup
cleanOldCacheFiles();

/**
 * Enforce cache size limit by removing oldest files when exceeding limit
 * Runs periodically to prevent unbounded cache growth
 */
async function enforceCacheSizeLimit() {
  try {
    const files = await fs.promises.readdir(PREVIEW_CACHE_DIR);
    let totalSize = 0;
    const fileStats = [];

    for (const file of files) {
      const filePath = path.join(PREVIEW_CACHE_DIR, file);
      const stat = await fs.promises.stat(filePath);
      totalSize += stat.size;
      fileStats.push({ file, filePath, mtime: stat.mtimeMs, size: stat.size });
    }

    const maxSizeBytes = PREVIEW_CACHE_MAX_SIZE_MB * 1024 * 1024;

    if (totalSize > maxSizeBytes) {
      fileStats.sort((a, b) => a.mtime - b.mtime);
      for (const f of fileStats) {
        await fs.promises.unlink(f.filePath);
        totalSize -= f.size;
        if (totalSize <= maxSizeBytes * 0.9) break; // Stop at 90% of limit
      }
      log(`[Cache] Enforced size limit, removed files. Current size: ${(totalSize / (1024 * 1024)).toFixed(2)} MB`);
    }
  } catch (err) {
    log('[Cache] Error enforcing size limit:', err.message);
  }
}

// Run size enforcement every hour
setInterval(enforceCacheSizeLimit, 60 * 60 * 1000);

/**
 * Atomic write to cache to prevent race conditions (write-then-rename pattern)
 */
async function writeToCacheAtomic(filename, buffer) {
  const tempPath = path.join(PREVIEW_CACHE_DIR, `${filename}.${Date.now()}.tmp`);
  const finalPath = path.join(PREVIEW_CACHE_DIR, filename);

  try {
    await fs.promises.writeFile(tempPath, buffer);
    await fs.promises.rename(tempPath, finalPath);
    console.log('[Cache] Written atomically:', filename);
  } catch (err) {
    // Try to clean up temp file
    try { await fs.promises.unlink(tempPath); } catch (e) {}
    console.error('[Cache] Atomic write failed:', err.message);
  }
}

/**
 * Validate and resolve cache path (Path Traversal Protection)
 */
function resolveCachePath(identifier) {
  // Allow alphanumeric and hyphens only
  if (!identifier || !/^[a-zA-Z0-9-]+$/.test(identifier)) return null;

  const filename = `preview_${identifier}.png`;
  const resolvedPath = path.resolve(PREVIEW_CACHE_DIR, filename);
  const resolvedCacheDir = path.resolve(PREVIEW_CACHE_DIR);

  if (!resolvedPath.startsWith(resolvedCacheDir)) return null;

  return resolvedPath;
}

/**
 * Invalidate preview cache for a card (by slug and short_code)
 */
async function invalidatePreviewCache(slug, shortCode) {
  const toDelete = [];

  // Add slug to cache invalidation
  if (slug) {
    const slugPath = resolveCachePath(slug);
    if (slugPath) toDelete.push(slugPath);
  }

  // Add short_code to cache invalidation
  if (shortCode) {
    const shortCodePath = resolveCachePath(shortCode);
    if (shortCodePath) toDelete.push(shortCodePath);
  }

  // Delete cache files in parallel
  for (const filePath of toDelete) {
    try {
      await fs.promises.unlink(filePath);
      console.log('[Cache] Invalidated:', path.basename(filePath));
    } catch (err) {
      if (err.code !== 'ENOENT') {
        console.error('[Cache] Invalidation error:', err.message);
      }
    }
  }
}

// --- 2. SETUP DATABASE (SQLite) ---
// Use separate database files for demo vs normal mode
const DB_FILENAME = IS_DEMO_MODE ? 'cards-demo.db' : 'cards.db';
const db = new sqlite3.Database(path.join(DATA_DIR, DB_FILENAME));

// CRITICAL: Enable foreign key constraints (required for CASCADE to work)
db.run("PRAGMA foreign_keys = ON", (err) => {
  if (err) {
    console.error('CRITICAL: Failed to enable foreign keys:', err);
    process.exit(1);
  }
  console.log('[DB] Foreign key constraints enabled');
});

if (IS_DEMO_MODE) {
  console.log(`[DB] Using demo database: ${DB_FILENAME}`);
} else {
  console.log(`[DB] Using normal database: ${DB_FILENAME}`);
}

// Promisified database methods for async/await error handling
const dbRun = util.promisify(db.run.bind(db));
const dbGet = util.promisify(db.get.bind(db));
const dbAll = util.promisify(db.all.bind(db));

async function ensureEnterpriseSchema() {
  await dbRun(`
    CREATE TABLE IF NOT EXISTS leads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      organisation_id INTEGER NOT NULL,
      card_slug TEXT NOT NULL,
      card_user_id TEXT NOT NULL,
      card_owner_name TEXT,
      visitor_name TEXT NOT NULL,
      visitor_company TEXT,
      visitor_title TEXT,
      visitor_phone TEXT,
      visitor_email TEXT,
      notes TEXT,
      source TEXT DEFAULT 'card_form',
      status TEXT DEFAULT 'new',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await dbRun("CREATE INDEX IF NOT EXISTS idx_leads_org_created ON leads (organisation_id, created_at DESC)");

  await dbRun(`
    CREATE TABLE IF NOT EXISTS card_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      organisation_id INTEGER NOT NULL,
      card_slug TEXT NOT NULL,
      card_user_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      meta TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await dbRun("CREATE INDEX IF NOT EXISTS idx_events_org_created ON card_events (organisation_id, created_at DESC)");
  await dbRun("CREATE INDEX IF NOT EXISTS idx_events_org_slug ON card_events (organisation_id, card_slug)");

  await dbRun(`
    CREATE TABLE IF NOT EXISTS organisation_branches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      organisation_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      address TEXT,
      google_maps_url TEXT,
      lat TEXT,
      lng TEXT,
      phone TEXT,
      marketplace_json TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await dbRun("CREATE INDEX IF NOT EXISTS idx_branches_org ON organisation_branches (organisation_id)");

  // Ensure users.is_super_admin and users.token_version exist for SaaS security
  const userCols = await dbAll("PRAGMA table_info(users)");
  if (!userCols.some((c) => c.name === 'is_super_admin')) {
    await dbRun("ALTER TABLE users ADD COLUMN is_super_admin INTEGER DEFAULT 0");
  }
  if (!userCols.some((c) => c.name === 'token_version')) {
    await dbRun("ALTER TABLE users ADD COLUMN token_version INTEGER DEFAULT 0");
  }

  // Subscription plans catalog table (manageable by Super Admin)
  await dbRun(`
    CREATE TABLE IF NOT EXISTS subscription_plans (
      plan_key TEXT PRIMARY KEY,
      name_tr TEXT NOT NULL,
      name_en TEXT NOT NULL,
      name_de TEXT NOT NULL,
      badge_tr TEXT,
      badge_en TEXT,
      badge_de TEXT,
      description_tr TEXT,
      description_en TEXT,
      description_de TEXT,
      price_monthly INTEGER NOT NULL DEFAULT 0,
      price_yearly INTEGER NOT NULL DEFAULT 0,
      max_cards INTEGER NOT NULL DEFAULT 3,
      max_branches INTEGER NOT NULL DEFAULT 1,
      features_json TEXT,
      is_popular INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      sort_order INTEGER DEFAULT 0,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const defaultPlans = [
    {
      plan_key: 'team',
      name_tr: 'Ekip',
      name_en: 'Team',
      name_de: 'Team',
      badge_tr: 'Tamamen Ücretsiz',
      badge_en: 'Completely Free',
      badge_de: 'Komplett Kostenlos',
      description_tr: 'Bireyler, saha ekipleri ve şirketler için tüm dijital kartvizit, QR, PWA ve Mini-CRM özellikleri ücretsiz.',
      description_en: 'Full digital business card, QR, PWA and Mini-CRM features free for individuals and teams.',
      description_de: 'Alle digitalen Visitenkarten-, QR-, PWA- und Mini-CRM-Funktionen kostenlos für Teams.',
      price_monthly: 0,
      price_yearly: 0,
      max_cards: 50,
      max_branches: 10,
      features_json: JSON.stringify({
        tr: [
          '50 çalışan kartviziti & 10 şube tanımı ücretsiz',
          'Kurumsal mini-site & ekip dizini (/{firma}/kurum)',
          'Lead havuzu, CRM webhook & kağıt kartvizit OCR tarama',
          'Offline vCard QR, PWA/APK kurulumu & e-posta imzası',
          '6 kurumsal kart şablonu & 1920x1080 toplantı arka planı',
        ],
        en: [
          'Up to 50 employee cards & 10 branches free',
          'Corporate mini-site & team directory (/{org}/kurum)',
          'Lead pool, CRM webhook & paper card OCR scanner',
          'Offline vCard QR, PWA install & HTML email signature',
          '6 corporate card templates & 1920x1080 meeting backgrounds',
        ],
        de: [
          'Bis zu 50 Karten & 10 Standorte kostenlos',
          'Corporate Mini-Site & Team-Verzeichnis (/{org}/kurum)',
          'Lead-Pool, CRM-Webhook & Visitenkarten-OCR-Scanner',
          'Offline-vCard-QR, PWA-Installation & E-Mail-Signatur',
          '6 Corporate-Designs & 1920x1080 Meeting-Hintergründe',
        ],
      }),
      is_popular: 1,
      sort_order: 1,
    },
    {
      plan_key: 'enterprise',
      name_tr: 'Kurumsal',
      name_en: 'Enterprise',
      name_de: 'Enterprise',
      badge_tr: 'Yıllık Sabit Fiyat',
      badge_en: 'Annual Plan',
      badge_de: 'Jahrespaket',
      description_tr: 'Büyük şirketler için sınırsız ekip/şube kotası, özel kurumsal alan adı ve öncelikli destek.',
      description_en: 'Unlimited team/branch quotas, custom corporate domain and priority support for enterprises.',
      description_de: 'Unbegrenzte Kontingente, eigene Domain und Prioritäts-Support für Unternehmen.',
      price_monthly: 5000,
      price_yearly: 5000,
      max_cards: 9999,
      max_branches: 999,
      features_json: JSON.stringify({
        tr: [
          'Sınırsız çalışan kartviziti & sınırsız şube yönetimi',
          'Özel kurumsal alan adı (CNAME) desteği',
          'CSV ile toplu ekip ekleme & otomatik davet',
          'İşten ayrılan personel kart devri (Offboarding)',
          'Merkezi marka kilidi & öncelikli kurumsal destek',
        ],
        en: [
          'Unlimited employee cards & unlimited branches',
          'Custom corporate domain (CNAME) support',
          'CSV bulk team import & automated invites',
          'Employee offboarding & card handover redirect',
          'Central brand lock & priority enterprise SLA',
        ],
        de: [
          'Unbegrenzte Mitarbeiterkarten & Standorte',
          'Eigene Unternehmensdomain (CNAME)',
          'CSV-Massenimport & automatische Einladungen',
          'Offboarding-Weiterleitung bei Personalwechsel',
          'Zentraler Markenschutz & Prioritäts-Support',
        ],
      }),
      is_popular: 0,
      sort_order: 2,
    },
  ];

  for (const p of defaultPlans) {
    await dbRun(
      `INSERT OR IGNORE INTO subscription_plans (
        plan_key, name_tr, name_en, name_de, badge_tr, badge_en, badge_de,
        description_tr, description_en, description_de,
        price_monthly, price_yearly, max_cards, max_branches, features_json,
        is_popular, is_active, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [
        p.plan_key, p.name_tr, p.name_en, p.name_de, p.badge_tr, p.badge_en, p.badge_de,
        p.description_tr, p.description_en, p.description_de,
        p.price_monthly, p.price_yearly, p.max_cards, p.max_branches, p.features_json,
        p.is_popular, p.sort_order,
      ]
    );
  }

  // Ensure platform_settings exists early for one-time 2-tier pricing migration
  await dbRun(`
    CREATE TABLE IF NOT EXISTS platform_settings (
      key TEXT PRIMARY KEY,
      value TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  const migrated2Tier = await dbGet("SELECT value FROM platform_settings WHERE key = 'pricing_model_v2_2tier'");
  if (migrated2Tier?.value !== '1') {
    await dbRun("UPDATE subscription_plans SET is_active = 0 WHERE plan_key = 'starter'");
    for (const p of defaultPlans) {
      await dbRun(
        `UPDATE subscription_plans SET
          name_tr = ?, name_en = ?, name_de = ?,
          badge_tr = ?, badge_en = ?, badge_de = ?,
          description_tr = ?, description_en = ?, description_de = ?,
          price_monthly = ?, price_yearly = ?,
          max_cards = ?, max_branches = ?, features_json = ?,
          is_popular = ?, is_active = 1, sort_order = ?, updated_at = CURRENT_TIMESTAMP
         WHERE plan_key = ?`,
        [
          p.name_tr, p.name_en, p.name_de, p.badge_tr, p.badge_en, p.badge_de,
          p.description_tr, p.description_en, p.description_de,
          p.price_monthly, p.price_yearly, p.max_cards, p.max_branches, p.features_json,
          p.is_popular, p.sort_order, p.plan_key,
        ]
      );
    }
    await dbRun("UPDATE organisation_settings SET value = 'team', updated_at = CURRENT_TIMESTAMP WHERE key = 'plan' AND value = 'starter'");
    await dbRun("UPDATE organisations SET subscription_tier = 'team', updated_at = CURRENT_TIMESTAMP WHERE subscription_tier = 'starter'");
    await dbRun("INSERT OR REPLACE INTO platform_settings (key, value, updated_at) VALUES ('pricing_model_v2_2tier', '1', CURRENT_TIMESTAMP)");
  }

  await dbRun(`
    CREATE TABLE IF NOT EXISTS subscription_orders (
      id TEXT PRIMARY KEY,
      organisation_id TEXT NOT NULL,
      user_id TEXT,
      plan_key TEXT NOT NULL,
      billing_cycle TEXT DEFAULT 'monthly',
      amount INTEGER NOT NULL DEFAULT 0,
      currency TEXT DEFAULT 'TRY',
      payment_method TEXT DEFAULT 'card',
      status TEXT DEFAULT 'paid',
      payment_ref TEXT,
      card_last4 TEXT,
      notes TEXT,
      expires_at DATETIME,
      approved_by TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await dbRun("CREATE INDEX IF NOT EXISTS idx_sub_orders_org ON subscription_orders (organisation_id, created_at DESC)");
  await dbRun("CREATE INDEX IF NOT EXISTS idx_sub_orders_status ON subscription_orders (status, created_at DESC)");

  await dbRun(`
    CREATE TABLE IF NOT EXISTS platform_settings (
      key TEXT PRIMARY KEY,
      value TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await dbRun("INSERT OR IGNORE INTO platform_settings (key, value) VALUES ('bank_recipient', 'Kardly Teknoloji A.Ş.')");
  await dbRun("INSERT OR IGNORE INTO platform_settings (key, value) VALUES ('bank_iban', 'TR12 0006 2000 0001 2345 6789 01')");
  await dbRun("INSERT OR IGNORE INTO platform_settings (key, value) VALUES ('paytr_test_mode', '1')");

  // Extend leads table with KVKK consent audit & Mini-CRM sales follow-up columns
  const leadCols = await dbAll("PRAGMA table_info(leads)");
  const addLeadCol = async (colName, defSql) => {
    if (!leadCols.some((c) => c.name === colName)) {
      await dbRun(`ALTER TABLE leads ADD COLUMN ${colName} ${defSql}`);
    }
  };
  await addLeadCol('kvkk_accepted', 'INTEGER DEFAULT 0');
  await addLeadCol('kvkk_accepted_at', 'DATETIME');
  await addLeadCol('kvkk_ip', 'TEXT');
  await addLeadCol('kvkk_text_snapshot', 'TEXT');
  await addLeadCol('sales_notes', 'TEXT');
  await addLeadCol('follow_up_at', 'TEXT');
  await addLeadCol('last_contacted_at', 'DATETIME');

  // Seed a dedicated SaaS Super Admin user if none exists yet
  const existingSA = await dbGet("SELECT id FROM users WHERE is_super_admin = 1 LIMIT 1");
  if (!existingSA) {
    const saEmail = (process.env.SUPER_ADMIN_EMAIL || 'superadmin@kardly.site').toLowerCase().trim();
    const existingEmailUser = await dbGet("SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1", [saEmail]);
    if (existingEmailUser) {
      await dbRun("UPDATE users SET is_super_admin = 1 WHERE id = ?", [existingEmailUser.id]);
    } else {
      const saPass = process.env.SUPER_ADMIN_PASSWORD || 'KardlyAdmin2026!';
      const saHash = await bcrypt.hash(saPass, 10);
      await dbRun(
        `INSERT INTO users (id, email, password_hash, organisation_id, role, email_verified, is_super_admin)
         VALUES (?, ?, ?, NULL, 'super_admin', 1, 1)`,
        [nodeCrypto.randomUUID(), saEmail, saHash]
      );
      console.log(`[SAAS] Seeded SaaS Super Admin (${saEmail})`);
    }
  }
}

async function setOrgSettingValue(organisationId, key, value) {
  await dbRun(
    "INSERT INTO organisation_settings (organisation_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP) ON CONFLICT(organisation_id, key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP",
    [organisationId, key, String(value ?? '')]
  );
}

async function getOrgPlanAndUsage(organisationId) {
  const planRows = await dbAll(
    "SELECT key, value FROM organisation_settings WHERE organisation_id = ? AND key IN ('plan', 'plan_status', 'plan_billing_cycle', 'plan_expires_at', 'pending_plan')",
    [organisationId]
  );
  const map = {};
  (planRows || []).forEach((r) => { map[r.key] = r.value; });
  const activePlanKey = map.plan === 'enterprise' ? 'enterprise' : 'team';
  const planRow = await dbGet("SELECT * FROM subscription_plans WHERE plan_key = ?", [activePlanKey]) || {
    plan_key: 'team',
    name_tr: 'Ekip',
    price_monthly: 0,
    price_yearly: 0,
    max_cards: 50,
    max_branches: 10,
  };
  const cardCnt = await dbGet(
    "SELECT COUNT(*) as cnt FROM cards c JOIN users u ON c.user_id = u.id WHERE u.organisation_id = ?",
    [organisationId]
  );
  const branchCnt = await dbGet(
    "SELECT COUNT(*) as cnt FROM organisation_branches WHERE organisation_id = ?",
    [organisationId]
  );
  return {
    planKey: activePlanKey,
    planStatus: map.plan_status || 'active',
    billingCycle: map.plan_billing_cycle || (activePlanKey === 'enterprise' ? 'yearly' : 'monthly'),
    expiresAt: map.plan_expires_at || '',
    pendingPlan: map.pending_plan || '',
    planRow,
    cardCount: cardCnt?.cnt || 0,
    branchCount: branchCnt?.cnt || 0,
    limits: {
      cards: Number(planRow.max_cards || 50),
      branches: Number(planRow.max_branches || 10),
    },
  };
}

// Helper function to log audit events
async function logAudit(eventType, entityType, entityId, entityData, performedBy, organisationId) {
  const auditId = require('crypto').randomUUID();
  return new Promise((resolve, reject) => {
    db.run(
      "INSERT INTO audit_log (id, event_type, entity_type, entity_id, entity_data, performed_by, organisation_id) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [auditId, eventType, entityType, entityId, JSON.stringify(entityData), performedBy, organisationId],
      (err) => {
        if (err) {
          console.error('[AUDIT] Failed to log event:', err);
          reject(err);
        } else {
          resolve(auditId);
        }
      }
    );
  });
}

// Helper function to map theme color name to hex (for SVG icon theming)
const getThemeColorHex = (colorName) => {
  if (!colorName || typeof colorName !== 'string') {
    return '#4f46e5'; // default to indigo
  }

  const normalizedColorName = colorName.toLowerCase().trim();
  const colorMap = {
    indigo: '#4f46e5',
    blue: '#2563eb',
    rose: '#e11d48',
    emerald: '#059669',
    slate: '#475569',
    purple: '#7c3aed',
    cyan: '#0891b2',
    teal: '#0d9488',
    orange: '#ea580c',
    pink: '#db2777',
    violet: '#7c3aed',
    fuchsia: '#c026d3',
    amber: '#d97706',
    lime: '#65a30d',
    green: '#16a34a',
    yellow: '#ca8a04',
    red: '#dc2626'
  };

  return colorMap[normalizedColorName] || '#4f46e5';
};

// Helper function to get default theme colours (hex-only format)
const getDefaultThemeColors = () => [
  { 
    name: "indigo", 
    colorType: "standard", 
    baseColor: "indigo", 
    hexBase: "#4f46e5", 
    hexSecondary: "#7c3aed",
    gradientStyle: "linear-gradient(135deg, #4f46e5, #7c3aed)",
    buttonStyle: "#4f46e5",
    linkStyle: "#4f46e5",
    textStyle: "#4f46e5"
  },
  { 
    name: "blue", 
    colorType: "standard", 
    baseColor: "blue", 
    hexBase: "#2563eb", 
    hexSecondary: "#0891b2",
    gradientStyle: "linear-gradient(135deg, #2563eb, #0891b2)",
    buttonStyle: "#2563eb",
    linkStyle: "#2563eb",
    textStyle: "#2563eb"
  },
  { 
    name: "rose", 
    colorType: "standard", 
    baseColor: "rose", 
    hexBase: "#e11d48", 
    hexSecondary: "#ea580c",
    gradientStyle: "linear-gradient(135deg, #e11d48, #ea580c)",
    buttonStyle: "#e11d48",
    linkStyle: "#e11d48",
    textStyle: "#e11d48"
  },
  { 
    name: "emerald", 
    colorType: "standard", 
    baseColor: "emerald", 
    hexBase: "#059669", 
    hexSecondary: "#0d9488",
    gradientStyle: "linear-gradient(135deg, #059669, #0d9488)",
    buttonStyle: "#059669",
    linkStyle: "#059669",
    textStyle: "#059669"
  },
  { 
    name: "slate", 
    colorType: "standard", 
    baseColor: "slate", 
    hexBase: "#475569", 
    hexSecondary: "#475569",
    gradientStyle: "linear-gradient(135deg, #475569, #475569)",
    buttonStyle: "#475569",
    linkStyle: "#475569",
    textStyle: "#475569"
  }
];

// Database migrations are handled by db-migrate (see migrations/ directory)
// Run migrations before starting the server (see startup code below)

// Data migration: Backfill short codes for existing cards that don't have them
function backfillShortCodes() {
  db.all("SELECT slug, user_id FROM cards WHERE short_code IS NULL OR short_code = ''", [], (err, rows) => {
    if (err) {
      console.error('Error checking for cards without short codes:', err);
      return;
    }
    if (rows && rows.length > 0) {
      log(`Found ${rows.length} cards without short codes, generating...`);
      let processed = 0;
      rows.forEach(row => {
        ensureUniqueShortCode(db, (err, shortCode) => {
          if (err) {
            console.error('Error generating short code:', err);
            return;
          }
          db.run("UPDATE cards SET short_code = ? WHERE slug = ? AND user_id = ?", 
            [shortCode, row.slug, row.user_id], 
            (err) => {
              if (err) {
                console.error('Error updating card with short code:', err);
              } else {
                processed++;
                if (processed === rows.length) {
                  log(`Successfully backfilled ${processed} cards with short codes`);
                }
              }
            }
          );
        });
      });
    }
  });
}

// --- 3. SETUP UPLOADS (Multer) ---
const { randomUUID } = require('crypto');
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
const MAX_FILE_SIZE = parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024; // 5MB default
const LINK_ICON_MAX_DIMENSION = 256;

function sanitizeUploadUrl(value) {
  if (!value || typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed.startsWith('/uploads/')) return '';
  const filename = trimmed.slice('/uploads/'.length);
  if (!filename || filename.includes('/') || filename.includes('\\') || filename.includes('..')) return '';
  const ext = path.extname(filename).toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(ext)) return '';
  return `/uploads/${filename}`.slice(0, 500);
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, UPLOADS_DIR);
  },
  filename: function (req, file, cb) {
    // Use UUID for filename to prevent path traversal and collisions
    const ext = path.extname(file.originalname).toLowerCase();
    // Sanitize extension - only allow whitelisted extensions
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      return cb(new Error('Invalid file type'));
    }
    cb(null, randomUUID() + ext);
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (req, file, cb) => {
    // Basic MIME type check (will be validated again after upload)
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      return cb(new Error('Invalid file extension'));
    }
    cb(null, true);
  }
});

// --- MIDDLEWARE ---

// Generate nonce middleware (must be BEFORE helmet for CSP)
app.use((req, res, next) => {
  // Generate cryptographically random nonce for each request
  const nonce = require('crypto').randomBytes(16).toString('base64');
  res.locals.nonce = nonce;
  next();
});

// Security headers - configure CSP with connect-src for GitHub API
const cspDirectives = {
  defaultSrc: ["'self'"],
  imgSrc: ["'self'", "data:", "https:"],
  frameSrc: ["'self'", "https://www.paytr.com"],
  styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
  fontSrc: ["'self'", "data:", "https://fonts.gstatic.com"],
  // Allow debug logging endpoint in development only (for development debugging)
  // Also allow GitHub API for version checking
  connectSrc: NODE_ENV === 'development' 
    ? ["'self'", "http://127.0.0.1:7243", "http://localhost:7243", "https://api.github.com"]
    : ["'self'", "https://api.github.com"]
};

app.use((req, res, next) => {
  // Set scriptSrc with nonce for this request
  const scriptSrc = [
    "'self'",
    `'nonce-${res.locals.nonce}'`
  ];
  
  helmet({
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        ...cspDirectives,
        scriptSrc: scriptSrc
      }
    },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    xFrameOptions: { action: 'sameorigin' },
    crossOriginEmbedderPolicy: false
  })(req, res, () => {
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()');
    next();
  });
});

// CORS configuration (automatically permits same-origin requests including APP_URL & custom domains)
let appUrlOrigin = '';
try {
  if (APP_URL) appUrlOrigin = new URL(APP_URL).origin;
} catch (e) {}

app.use(cors((req, callback) => {
  const origin = req.headers.origin;
  if (!origin) {
    return callback(null, {
      origin: NODE_ENV === 'development',
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token']
    });
  }

  let isSameHost = false;
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const reqHost = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim().toLowerCase();
    if (reqHost && originHost === reqHost) {
      isSameHost = true;
    }
  } catch (e) {}

  if (isSameHost || ALLOWED_ORIGINS.includes(origin) || (appUrlOrigin && origin === appUrlOrigin)) {
    return callback(null, {
      origin: true,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token']
    });
  }
  return callback(new Error('Not allowed by CORS'));
}));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// Rate limiting
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 failed attempts per window
  // Only failed sign-ins count, so users sharing an IP (office, Wi-Fi, CGNAT) don't lock each other out
  skipSuccessfulRequests: true,
  message: 'Too many login attempts, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: NODE_ENV === 'development' ? 2000 : 600,
  standardHeaders: true,
  legacyHeaders: false,
});

const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // 10 uploads per hour
  message: 'Too many upload attempts, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

// Additional rate limiters for different endpoint types
const publicReadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // More lenient for public read operations
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

const authSensitiveLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: NODE_ENV === 'development' ? 200 : 15,
  message: 'Çok fazla deneme yapıldı. Lütfen 15 dakika sonra tekrar deneyin.',
  standardHeaders: true,
  legacyHeaders: false,
});

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: NODE_ENV === 'development' ? 200 : 25,
  message: 'Çok fazla kayıt denemesi yapıldı. Lütfen daha sonra tekrar deneyin.',
  standardHeaders: true,
  legacyHeaders: false,
});

const cardReadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200, // Moderate limit for card reads
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

// CSRF protection (skip for GET requests and public endpoints)
const csrfProtection = csrf({ 
  cookie: {
    httpOnly: true,
    secure: NODE_ENV === 'production',
    sameSite: 'strict'
  }
});

// HTTPS enforcement (if not behind reverse proxy)
if (NODE_ENV === 'production') {
  app.use((req, res, next) => {
    // Check if request is already secure (via reverse proxy)
    if (req.headers['x-forwarded-proto'] === 'https' || req.secure) {
      return next();
    }
    // Only redirect if explicitly configured
    if (process.env.FORCE_HTTPS === 'true') {
      return res.redirect(301, `https://${req.headers.host}${req.url}`);
    }
    next();
  });
}

// Serve the React App Build
app.use(express.static(path.join(__dirname, 'build'), {
  maxAge: '1d', // Cache static assets for 1 day
  etag: true,
  lastModified: true,
  index: false // Don't automatically serve index.html - let SPA fallback handle it
}));
// Serve Uploaded Images publicly
app.use('/uploads', express.static(UPLOADS_DIR));

// --- AUTHENTICATION MIDDLEWARE ---

// JWT Authentication middleware
const requireAuth = (req, res, next) => {
  // Demo mode: auto-authenticate as demo owner user
  if (IS_DEMO_MODE && DEMO_USER_ID) {
    // Get demo user from database (using callback API since sqlite3 is async)
    db.get(
      'SELECT id, role, organisation_id FROM users WHERE id = ?',
      [DEMO_USER_ID],
      (err, row) => {
        if (err || !row) {
          return res.status(401).json({ error: 'Demo user not found' });
        }
        req.user = {
          id: row.id,
          organisationId: row.organisation_id,
          role: row.role
        };
        next();
      }
    );
    return;
  }

  // Normal authentication flow
  const token = req.cookies.authToken || (req.headers.authorization && req.headers.authorization.replace('Bearer ', ''));

  if (!token) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (!decoded || !decoded.user_id) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    db.get(
      'SELECT id, email, organisation_id, role, is_super_admin, COALESCE(token_version, 0) AS token_version FROM users WHERE id = ?',
      [decoded.user_id],
      (err, row) => {
        if (err) return next(err);
        if (!row) {
          return res.status(401).json({ error: 'Unauthorized' });
        }
        if (decoded.tv !== undefined && Number(decoded.tv) !== Number(row.token_version)) {
          return res.status(401).json({ error: 'Session expired. Please sign in again.' });
        }
        req.user = {
          id: row.id,
          email: row.email,
          organisationId: row.organisation_id || null,
          role: row.role || 'member',
          isSuperAdmin: row.is_super_admin === 1,
          tokenVersion: Number(row.token_version || 0),
        };
        next();
      }
    );
  } catch (err) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
};

// Role-based access control middleware
const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden: Insufficient permissions' });
    }
    
    next();
  };
};

// SaaS Super Admin middleware (verified directly against DB flag)
const requireSuperAdmin = (req, res, next) => {
  if (!req.user || !req.user.id) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  db.get("SELECT is_super_admin FROM users WHERE id = ?", [req.user.id], (err, row) => {
    if (err) return next(err);
    if (!row || row.is_super_admin !== 1) {
      return res.status(403).json({ error: 'Forbidden: SaaS Super Admin access required' });
    }
    req.user.isSuperAdmin = true;
    next();
  });
};

// Error handling middleware
const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);
  
  // Don't leak error details in production
  if (NODE_ENV === 'production') {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: 'Invalid input' });
    }
    if (err.name === 'UnauthorizedError' || err.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    return res.status(500).json({ error: 'Internal server error' });
  }
  
  // In development, show more details
  res.status(err.status || 500).json({ 
    error: err.message || 'Internal server error',
    stack: err.stack 
  });
};

// Validation error handler
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    // Return the first error message in a user-friendly format
    const firstError = errors.array()[0];
    let errorMessage = firstError.msg;
    
    // Make error messages more specific
    if (firstError.path === 'password' && firstError.msg.includes('length')) {
      errorMessage = 'Password must be at least 8 characters long';
    } else if (firstError.path === 'email') {
      errorMessage = 'Please enter a valid email address';
    } else if (firstError.path === 'role') {
      errorMessage = 'Role must be either "owner" or "member"';
    }
    
    return res.status(400).json({ 
      error: errorMessage,
      details: NODE_ENV === 'development' ? errors.array() : undefined
    });
  }
  next();
};

// --- PHASE 2: SECURE IMAGE GENERATION MODULE ---

/**
 * PROPER XML ESCAPING (Fixes V2 Vulnerability)
 * Escapes special characters for safe use in SVG/XML contexts
 */
const escapeXml = (str) => {
  if (!str) return '';
  return str.toString()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
};

/**
 * Secure Avatar Fetching with Path Validation
 * Prevents path traversal attacks by validating all paths
 */
async function fetchAvatarImage(avatarUrl) {
  try {
    if (!avatarUrl) {
      console.log('[Preview] No avatar URL provided');
      return null;
    }

    // 1. Local Uploads with Path Validation
    if (avatarUrl.startsWith('/uploads/')) {
      const filename = path.basename(avatarUrl);
      const safePath = path.resolve(UPLOADS_DIR, filename);
      const resolvedUploads = path.resolve(UPLOADS_DIR);

      console.log('[Preview] Attempting to load upload:', { avatarUrl, filename, safePath });

      if (!safePath.startsWith(resolvedUploads)) {
        console.warn('[Preview] Invalid upload path attempted:', avatarUrl);
        return null;
      }
      const buffer = await fs.promises.readFile(safePath);
      console.log('[Preview] Avatar loaded successfully:', filename, 'size:', buffer.length, 'bytes');
      return buffer;
    }

    // 2. Demo Images with Path Validation (Fixes V2 Vulnerability)
    if (avatarUrl.startsWith('/demo/')) {
      const filename = path.basename(avatarUrl);
      const safePath = path.resolve(__dirname, 'public', 'demo', filename);
      const resolvedDemo = path.resolve(__dirname, 'public', 'demo');

      console.log('[Preview] Attempting to load demo:', { avatarUrl, filename, safePath });

      if (!safePath.startsWith(resolvedDemo)) {
        console.warn('[Preview] Invalid demo path attempted:', avatarUrl);
        return null;
      }
      const buffer = await fs.promises.readFile(safePath);
      console.log('[Preview] Demo avatar loaded successfully:', filename, 'size:', buffer.length, 'bytes');
      return buffer;
    }

    // 3. External URLs (Whitelisted) - with timeout
    if (avatarUrl.startsWith('http')) {
      // For now, we don't support external URLs in preview generation
      // This could be added with proper whitelist and timeout handling
      console.warn('[Preview] External URLs not supported in preview generation:', avatarUrl);
      return null;
    }

    console.warn('[Preview] Avatar URL format not recognized:', avatarUrl);
    return null;
  } catch (err) {
    console.error('[Preview] Error fetching avatar:', err.message, 'for URL:', avatarUrl);
    return null;
  }
}

/**
 * Generate a generic "Protected" preview image (for privacy-protected cards)
 */
async function generateGenericPreviewImage() {
  const width = 1200;
  const height = 630;

  try {
    const svg = `
      <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <rect width="${width}" height="${height}" fill="#f3f4f6"/>
        <rect width="${width}" height="${height}" fill="url(#grad)" opacity="0.1"/>
        <defs>
          <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:#4f46e5;stop-opacity:1" />
            <stop offset="100%" style="stop-color:#7c3aed;stop-opacity:1" />
          </linearGradient>
        </defs>
        <text x="600" y="315" font-family="Arial, sans-serif" font-size="48" font-weight="bold" text-anchor="middle" fill="#6b7280">
          Card Preview
        </text>
        <text x="600" y="370" font-family="Arial, sans-serif" font-size="24" text-anchor="middle" fill="#9ca3af">
          This card is private
        </text>
      </svg>
    `;

    return await sharp(Buffer.from(svg))
      .png()
      .toBuffer();
  } catch (err) {
    console.error('[Preview] Error generating generic preview:', err.message);
    return null;
  }
}

/**
 * Generate social media preview image (1200x630 PNG)
 * Includes card name, title, avatar, and theme color
 * Uses image compositing instead of SVG embedding for better avatar rendering
 */
async function generatePreviewImage(cardData, themeColor) {
  try {
    const firstName = cardData.personal?.firstName || '';
    const lastName = cardData.personal?.lastName || '';
    const title = cardData.personal?.title || '';
    const avatarUrl = cardData.images?.avatar || '';

    // Escape content for safe XML inclusion
    const escapedName = escapeXml(`${firstName} ${lastName}`.trim());
    const escapedTitle = escapeXml(title);
    const escapedCompany = escapeXml(cardData.personal?.company || '');
    const colorHex = getThemeColorHex(themeColor);

    const width = 1200;
    const height = 630;

    // Create base SVG without avatar (avatar will be composited separately)
    const svg = `
      <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:${colorHex};stop-opacity:1" />
            <stop offset="100%" style="stop-color:${colorHex};stop-opacity:0.7" />
          </linearGradient>
        </defs>

        <!-- Background -->
        <rect width="${width}" height="${height}" fill="#ffffff"/>

        <!-- Gradient overlay on left side -->
        <rect x="0" y="0" width="400" height="${height}" fill="url(#grad)"/>

        <!-- Name -->
        <text x="500" y="260" font-family="Atkinson Hyperlegible" font-size="56" font-weight="bold" fill="#3d3d3d">
          ${escapedName}
        </text>

        <!-- Title -->
        <text x="500" y="330" font-family="Atkinson Hyperlegible" font-size="28" fill="#6b7280">
          ${escapedTitle}
        </text>

        <!-- Accent line (same x positioning as text) -->
        <rect x="500" y="358" width="100" height="6" fill="${colorHex}"/>

        <!-- Company name -->
        <text x="500" y="408" font-family="Atkinson Hyperlegible" font-size="28" fill="#6b7280">
          ${escapedCompany}
        </text>
      </svg>
    `;

    // Start with base image
    let image = await sharp(Buffer.from(svg)).png().toBuffer();
    let imageSharp = sharp(image);

    // Add avatar if available
    if (avatarUrl) {
      try {
        const avatarBuffer = await fetchAvatarImage(avatarUrl);
        if (avatarBuffer) {
          console.log('[Preview] Processing avatar image...');

          // 25% bigger: 180 * 1.25 = 225
          const avatarSize = 250;

          // Calculate position to center avatar in left half (400px wide)
          const avatarLeft = Math.round((400 - avatarSize) / 2);
          const avatarTop = Math.round((height - avatarSize) / 2);

          // Resize and create circular avatar using SVG mask
          // Create a circle SVG that will be used as a mask (white circle on black background = visible circle)
          const circleMaskSvg = `
            <svg width="${avatarSize}" height="${avatarSize}" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <mask id="circleMask">
                  <rect width="${avatarSize}" height="${avatarSize}" fill="black"/>
                  <circle cx="${avatarSize/2}" cy="${avatarSize/2}" r="${avatarSize/2}" fill="white"/>
                </mask>
              </defs>
              <rect width="${avatarSize}" height="${avatarSize}" mask="url(#circleMask)" fill="white"/>
            </svg>
          `;

          // Resize avatar and apply circular crop
          const resizedAvatar = await sharp(avatarBuffer)
            .resize(avatarSize, avatarSize, { fit: 'cover' })
            .composite([
              {
                input: Buffer.from(circleMaskSvg),
                blend: 'dest-in'
              }
            ])
            .png()
            .toBuffer();

          console.log(`[Preview] Compositing circular avatar at position (${avatarLeft}, ${avatarTop})...`);

          // Composite avatar onto main image (no border)
          imageSharp = imageSharp.composite([
            { input: resizedAvatar, left: avatarLeft, top: avatarTop }
          ]);

          console.log('[Preview] Avatar composited successfully');
        }
      } catch (err) {
        console.warn('[Preview] Could not composite avatar:', err.message, err.stack);
      }
    }

    return await imageSharp.png().toBuffer();
  } catch (err) {
    console.error('[Preview] Error generating preview image:', err.message);
    return null;
  }
}

// --- API ROUTES ---

// CSRF token endpoint (public, before auth)
app.get('/api/csrf-token', csrfProtection, (req, res) => {
  res.json({ csrfToken: req.csrfToken() });
});

// Setup endpoints (public, only work if no users exist)
app.get('/api/setup/status', apiLimiter, (req, res, next) => {
  // In demo mode, setup is always considered complete
  if (IS_DEMO_MODE) {
    return res.json({
      setupComplete: true,
      userCount: 6, // 6 demo users
      demoMode: true
    });
  }

  db.get("SELECT COUNT(*) as count FROM users WHERE COALESCE(role, '') != 'super_admin'", [], (err, row) => {
    if (err) return next(err);
    res.json({
      setupComplete: row.count > 0,
      userCount: row.count,
      demoMode: false
    });
  });
});

// Demo mode status endpoint (public)
app.get('/api/demo/status', apiLimiter, (req, res) => {
  res.json({
    demoMode: IS_DEMO_MODE,
    resetInterval: 60, // minutes
    company: IS_DEMO_MODE ? 'Demon Straight' : null,
    credentials: IS_DEMO_MODE ? { email: 'alex@demonstraight.com', password: 'demo123' } : null
  });
});

app.post('/api/setup/initialize', apiLimiter, csrfProtection, [
  body('organisationName').trim().isLength({ min: 1, max: 200 }).withMessage('Organisation name is required and must be less than 200 characters'),
  body('adminEmail').custom((value) => {
    if (isValidEmail(value)) return true;
    throw new Error('Valid email required');
  }),
  body('adminPassword').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
], handleValidationErrors, async (req, res, next) => {
  // Only allow setup if no non-superadmin users exist
  db.get("SELECT COUNT(*) as count FROM users WHERE COALESCE(role, '') != 'super_admin'", [], async (err, row) => {
    if (err) return next(err);
    if (row.count > 0) {
      return res.status(403).json({ error: 'Setup already completed' });
    }
    
    const { organisationName, adminEmail, adminPassword } = req.body;
    
    // Generate organisation slug from name
    // Fix ReDoS: use separate replace calls instead of alternation in single regex
    const orgSlug = organisationName.toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+/, '')  // Remove leading dashes (no alternation)
      .replace(/-+$/, '')  // Remove trailing dashes (no alternation)
      || 'organisation';
    
    // Find available slug (shouldn't be needed on fresh install, but be safe)
    const findAvailableSlug = (slug, counter = 0) => {
      const finalSlug = counter === 0 ? slug : `${orgSlug}-${counter}`;
      db.get("SELECT id FROM organisations WHERE slug = ?", [finalSlug], (err, existingOrg) => {
        if (err) return next(err);
        if (existingOrg) {
          findAvailableSlug(slug, counter + 1);
        } else {
          createOrgAndUser(finalSlug);
        }
      });
    };
    
    findAvailableSlug(orgSlug);
    
    async function createOrgAndUser(slug) {
      const orgId = require('crypto').randomUUID();
      const userId = require('crypto').randomUUID();
      
      try {
        const passwordHash = await bcrypt.hash(adminPassword, 10);
        
        // Create organisation
        db.run(`
          INSERT INTO organisations (id, name, slug, subscription_tier)
          VALUES (?, ?, ?, ?)
        `, [orgId, organisationName, slug, 'individual'], (err) => {
          if (err) return next(err);
          
          // Create admin user
          db.run(`
            INSERT INTO users (id, email, password_hash, organisation_id, role, email_verified)
            VALUES (?, ?, ?, ?, ?, ?)
          `, [userId, adminEmail.toLowerCase(), passwordHash, orgId, 'owner', 0], async (err) => {
            if (err) return next(err);
            
            // Initialize default organisation settings
            const defaultColors = getDefaultThemeColors();
            try {
              await dbRun("INSERT INTO organisation_settings (organisation_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)", [orgId, 'default_organisation', organisationName]);
              await dbRun("INSERT INTO organisation_settings (organisation_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)", [orgId, 'theme_colors', JSON.stringify(defaultColors)]);
              await dbRun("INSERT INTO organisation_settings (organisation_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)", [orgId, 'allow_theme_customisation', 'true']);
              await dbRun("INSERT INTO organisation_settings (organisation_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)", [orgId, 'allow_image_customisation', 'true']);
              await dbRun("INSERT INTO organisation_settings (organisation_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)", [orgId, 'allow_links_customisation', 'true']);
              await dbRun("INSERT INTO organisation_settings (organisation_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)", [orgId, 'allow_privacy_customisation', 'true']);
              await dbRun("INSERT INTO organisation_settings (organisation_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)", [orgId, 'allow_send_details_customisation', 'true']);
            } catch (err) {
              return next(err);
            }
            
            // Generate JWT token
            const token = jwt.sign(
              {
                user_id: userId,
                organisation_id: orgId,
                role: 'owner',
                tv: 0
              },
              JWT_SECRET,
              { expiresIn: JWT_EXPIRES_IN }
            );
            
            // Set httpOnly cookie
            res.cookie('authToken', token, {
              httpOnly: true,
              secure: NODE_ENV === 'production',
              sameSite: 'strict',
              maxAge: 24 * 60 * 60 * 1000 // 24 hours
            });
            
            res.json({ success: true, userId, email: adminEmail.toLowerCase(), role: 'owner' });
          });
        });
      } catch (err) {
        return next(err);
      }
    }
  });
});

// Public Registration (multi-tenant self-signup)
app.post('/api/register', registerLimiter, csrfProtection, [
  body('organisationName').trim().isLength({ min: 1, max: 200 }).withMessage('Kurum veya profil adı zorunludur (en fazla 200 karakter)'),
  body('email').custom((value) => {
    if (isValidEmail(value)) return true;
    throw new Error('Geçerli bir e-posta adresi girin');
  }),
  body('password').isLength({ min: 8 }).withMessage('Şifre en az 8 karakter olmalıdır')
], handleValidationErrors, async (req, res, next) => {
  const { organisationName, email, password } = req.body;
  const emailLower = email.toLowerCase().trim();

  db.get("SELECT id FROM users WHERE email = ?", [emailLower], async (err, existingUser) => {
    if (err) return next(err);
    if (existingUser) {
      return res.status(409).json({ error: 'Bu e-posta adresi ile kayıtlı bir hesap zaten var.' });
    }

    const orgSlug = organisationName.toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+/, '')
      .replace(/-+$/, '')
      || 'kardly';

    const findAvailableSlug = (baseSlug, counter = 0) => {
      const finalSlug = counter === 0 ? baseSlug : `${baseSlug}-${counter}`;
      db.get("SELECT id FROM organisations WHERE slug = ?", [finalSlug], (slugErr, existingOrg) => {
        if (slugErr) return next(slugErr);
        if (existingOrg) {
          findAvailableSlug(baseSlug, counter + 1);
        } else {
          createAccount(finalSlug);
        }
      });
    };

    findAvailableSlug(orgSlug);

    async function createAccount(slug) {
      const orgId = require('crypto').randomUUID();
      const userId = require('crypto').randomUUID();

      try {
        const passwordHash = await bcrypt.hash(password, 10);

        db.run(
          `INSERT INTO organisations (id, name, slug, subscription_tier) VALUES (?, ?, ?, ?)`,
          [orgId, organisationName, slug, 'team'],
          (orgErr) => {
            if (orgErr) return next(orgErr);

            db.run(
              `INSERT INTO users (id, email, password_hash, organisation_id, role, email_verified) VALUES (?, ?, ?, ?, ?, ?)`,
              [userId, emailLower, passwordHash, orgId, 'owner', 0],
              async (userErr) => {
                if (userErr) return next(userErr);

                const defaultColors = getDefaultThemeColors();
                try {
                  await dbRun("INSERT INTO organisation_settings (organisation_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)", [orgId, 'default_organisation', organisationName]);
                  await dbRun("INSERT INTO organisation_settings (organisation_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)", [orgId, 'theme_variant', 'kardly']);
                  await dbRun("INSERT INTO organisation_settings (organisation_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)", [orgId, 'theme_colors', JSON.stringify(defaultColors)]);
                  await dbRun("INSERT INTO organisation_settings (organisation_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)", [orgId, 'allow_theme_customisation', 'true']);
                  await dbRun("INSERT INTO organisation_settings (organisation_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)", [orgId, 'allow_image_customisation', 'true']);
                  await dbRun("INSERT INTO organisation_settings (organisation_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)", [orgId, 'allow_links_customisation', 'true']);
                  await dbRun("INSERT INTO organisation_settings (organisation_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)", [orgId, 'allow_privacy_customisation', 'true']);
                  await dbRun("INSERT INTO organisation_settings (organisation_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)", [orgId, 'allow_send_details_customisation', 'true']);
                  await dbRun("INSERT INTO organisation_settings (organisation_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)", [orgId, 'plan', 'team']);
                  await dbRun("INSERT INTO organisation_settings (organisation_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)", [orgId, 'plan_status', 'active']);
                  if (req.body.selectedPlan === 'enterprise') {
                    await dbRun("INSERT INTO organisation_settings (organisation_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)", [orgId, 'pending_plan', 'enterprise']);
                  }
                } catch (settingsErr) {
                  return next(settingsErr);
                }

                const token = jwt.sign(
                  { user_id: userId, organisation_id: orgId, role: 'owner', tv: 0 },
                  JWT_SECRET,
                  { expiresIn: JWT_EXPIRES_IN }
                );

                res.cookie('authToken', token, {
                  httpOnly: true,
                  secure: NODE_ENV === 'production',
                  sameSite: 'strict',
                  maxAge: 24 * 60 * 60 * 1000
                });

                res.json({ success: true, userId, email: emailLower, role: 'owner' });
              }
            );
          }
        );
      } catch (hashErr) {
        return next(hashErr);
      }
    }
  });
});

// Login
app.post('/api/login', loginLimiter, [
  body('email').custom((value) => {
    if (isValidEmail(value)) return true;
    throw new Error('Valid email required');
  }),
  body('password').notEmpty().withMessage('Password is required')
], handleValidationErrors, async (req, res, next) => {
  try {
    const { email, password } = req.body;
    
    // Look up user by email
    db.get("SELECT id, email, password_hash, organisation_id, role, is_super_admin, COALESCE(token_version, 0) AS token_version FROM users WHERE email = ?", [email.toLowerCase()], async (err, user) => {
      if (err) {
        return next(err);
      }
      
      // If no user found, return error
      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      // Verify password
      const passwordMatch = await bcrypt.compare(password, user.password_hash);
      if (!passwordMatch) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }
      
      // Generate JWT token
      const token = jwt.sign(
        {
          user_id: user.id,
          organisation_id: user.organisation_id,
          role: user.role,
          is_super_admin: user.is_super_admin === 1,
          tv: Number(user.token_version || 0)
        },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES_IN }
      );
      
      // Set httpOnly cookie
      res.cookie('authToken', token, {
        httpOnly: true,
        secure: NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
      });
      
      res.json({ success: true });
    });
  } catch (err) {
    next(err);
  }
});

// Logout
app.post('/api/logout', (req, res) => {
  res.clearCookie('authToken');
  res.json({ success: true });
});

// Public: Auth providers & email readiness
app.get('/api/auth/providers', publicReadLimiter, async (req, res, next) => {
  try {
    const [googleCfg, smtpCfg] = await Promise.all([getGoogleOAuthConfig(), getSmtpConfig()]);
    res.json({
      googleEnabled: googleCfg.configured,
      smtpConfigured: smtpCfg.configured,
    });
  } catch (err) {
    next(err);
  }
});

// Public: Initiate Google OAuth 2.0 Sign-In / Sign-Up
app.get('/api/auth/google', apiLimiter, async (req, res) => {
  try {
    const cfg = await getGoogleOAuthConfig();
    if (!cfg.configured) {
      return res.redirect('/login?oauth_error=google_not_configured');
    }
    const plan = ['team', 'enterprise'].includes(req.query.plan) ? req.query.plan : '';
    const cycle = plan === 'enterprise' ? 'yearly' : (req.query.cycle === 'yearly' ? 'yearly' : 'monthly');
    const stateToken = jwt.sign(
      { nonce: nodeCrypto.randomUUID(), plan, cycle },
      JWT_SECRET,
      { expiresIn: '10m' }
    );
    res.cookie('oauth_state', stateToken, {
      httpOnly: true,
      secure: NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 10 * 60 * 1000,
    });
    const baseOrigin = APP_URL || `${req.protocol}://${req.get('host')}`;
    const redirectUri = `${baseOrigin}/api/auth/google/callback`;
    const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    authUrl.searchParams.set('client_id', cfg.clientId);
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('scope', 'openid email profile');
    authUrl.searchParams.set('prompt', 'select_account');
    authUrl.searchParams.set('state', stateToken);
    return res.redirect(authUrl.toString());
  } catch (err) {
    console.error('[GOOGLE OAUTH] Init error:', err);
    return res.redirect('/login?oauth_error=google_init_failed');
  }
});

// Public: Google OAuth 2.0 Callback
app.get('/api/auth/google/callback', apiLimiter, async (req, res) => {
  try {
    const { code, state, error: oauthErr } = req.query || {};
    const cookieState = req.cookies?.oauth_state;
    res.clearCookie('oauth_state');

    if (oauthErr || !code || !state || !cookieState || state !== cookieState) {
      return res.redirect('/login?oauth_error=google_auth_cancelled');
    }

    let decodedState = {};
    try {
      decodedState = jwt.verify(String(state), JWT_SECRET);
    } catch (e) {
      return res.redirect('/login?oauth_error=google_state_expired');
    }

    const cfg = await getGoogleOAuthConfig();
    if (!cfg.configured) {
      return res.redirect('/login?oauth_error=google_not_configured');
    }

    const baseOrigin = APP_URL || `${req.protocol}://${req.get('host')}`;
    const redirectUri = `${baseOrigin}/api/auth/google/callback`;

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: String(code),
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }).toString(),
    });
    const tokenJson = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || !tokenJson.access_token) {
      console.error('[GOOGLE OAUTH] Token exchange failed:', tokenJson);
      return res.redirect('/login?oauth_error=google_token_failed');
    }

    const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });
    const profile = await profileRes.json().catch(() => ({}));
    const emailLower = (profile.email || '').toLowerCase().trim();
    if (!emailLower || !isValidEmail(emailLower)) {
      return res.redirect('/login?oauth_error=google_no_email');
    }

    let user = await dbGet(
      "SELECT id, email, organisation_id, role, is_super_admin FROM users WHERE LOWER(email) = ? LIMIT 1",
      [emailLower]
    );

    if (!user) {
      // Auto-register a new company workspace for first-time Google Sign-In
      const rawOrgName = (profile.name ? `${profile.name}` : emailLower.split('@')[0]).trim().substring(0, 180) || 'Kardly Ekibi';
      const baseSlug = rawOrgName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'kardly';
      let finalSlug = baseSlug;
      let counter = 1;
      while (await dbGet("SELECT id FROM organisations WHERE slug = ? LIMIT 1", [finalSlug])) {
        finalSlug = `${baseSlug}-${counter++}`;
      }

      const orgId = nodeCrypto.randomUUID();
      const userId = nodeCrypto.randomUUID();
      const randomPassHash = await bcrypt.hash(nodeCrypto.randomBytes(32).toString('hex'), 10);

      await dbRun(
        "INSERT INTO organisations (id, name, slug, subscription_tier) VALUES (?, ?, ?, 'team')",
        [orgId, rawOrgName, finalSlug]
      );
      await dbRun(
        "INSERT INTO users (id, email, password_hash, organisation_id, role, email_verified, is_super_admin) VALUES (?, ?, ?, ?, 'owner', 1, 0)",
        [userId, emailLower, randomPassHash, orgId]
      );

      const defaultColors = getDefaultThemeColors();
      await setOrgSettingValue(orgId, 'default_organisation', rawOrgName);
      await setOrgSettingValue(orgId, 'theme_variant', 'kardly');
      await setOrgSettingValue(orgId, 'theme_colors', JSON.stringify(defaultColors));
      await setOrgSettingValue(orgId, 'allow_theme_customisation', 'true');
      await setOrgSettingValue(orgId, 'allow_image_customisation', 'true');
      await setOrgSettingValue(orgId, 'allow_links_customisation', 'true');
      await setOrgSettingValue(orgId, 'allow_privacy_customisation', 'true');
      await setOrgSettingValue(orgId, 'allow_send_details_customisation', 'true');
      await setOrgSettingValue(orgId, 'plan', 'team');
      await setOrgSettingValue(orgId, 'plan_status', 'active');

      user = { id: userId, email: emailLower, organisation_id: orgId, role: 'owner', is_super_admin: 0 };
    } else if (profile.email_verified) {
      await dbRun("UPDATE users SET email_verified = 1 WHERE id = ?", [user.id]);
    }

    const authToken = jwt.sign(
      {
        user_id: user.id,
        organisation_id: user.organisation_id,
        role: user.role,
        is_super_admin: user.is_super_admin === 1,
        tv: Number(user.token_version || 0),
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );
    res.cookie('authToken', authToken, {
      httpOnly: true,
      secure: NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 24 * 60 * 60 * 1000,
    });

    if (user.is_super_admin === 1 && !user.organisation_id) {
      return res.redirect('/super-admin');
    }
    if (decodedState.plan === 'enterprise') {
      return res.redirect('/settings?checkout=enterprise&cycle=yearly');
    }
    return res.redirect('/people');
  } catch (err) {
    console.error('[GOOGLE OAUTH] Callback error:', err);
    return res.redirect('/login?oauth_error=google_callback_failed');
  }
});

// Image Upload Endpoint
app.post('/api/upload', requireAuth, uploadLimiter, csrfProtection, upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Validate file type by reading actual file content
    const filePath = req.file.path;
    // Dynamic import for ESM-only file-type package
    const { fileTypeFromFile } = await import('file-type');
    const fileType = await fileTypeFromFile(filePath);
    
    if (!fileType || !ALLOWED_MIME_TYPES.includes(fileType.mime)) {
      // Delete the uploaded file if it's not valid
      try {
        const safePath = validateFilePath(filePath);
        await fs.promises.unlink(safePath);
      } catch (unlinkErr) {
        // Log but don't fail the request if cleanup fails
        log('Failed to delete invalid file:', unlinkErr.message);
      }
      return res.status(400).json({ error: 'Invalid file type. Only images are allowed.' });
    }

    // Verify extension matches MIME type
    const ext = path.extname(req.file.filename).toLowerCase();
    const expectedExt = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
      'image/gif': '.gif'
    };
    
    if (expectedExt[fileType.mime] !== ext) {
      try {
        const safePath = validateFilePath(filePath);
        await fs.promises.unlink(safePath);
      } catch (unlinkErr) {
        // Log but don't fail the request if cleanup fails
        log('Failed to delete invalid file:', unlinkErr.message);
      }
      return res.status(400).json({ error: 'File extension does not match file type' });
    }

    // Link icons are rendered tiny (20x20px), so downscale large uploads to keep public pages fast
    if (req.body.purpose === 'link-icon') {
      const metadata = await sharp(filePath).metadata();
      const isAnimatedGif = fileType.mime === 'image/gif' && (metadata.pages || 1) > 1;
      const exceedsLimit = metadata.width > LINK_ICON_MAX_DIMENSION || metadata.height > LINK_ICON_MAX_DIMENSION;
      if (isAnimatedGif || exceedsLimit) {
        const formatByMime = {
          'image/jpeg': 'jpeg',
          'image/png': 'png',
          'image/webp': 'webp',
          'image/gif': 'gif'
        };
        const resized = await sharp(filePath)
          .resize(LINK_ICON_MAX_DIMENSION, LINK_ICON_MAX_DIMENSION, { fit: 'inside', withoutEnlargement: true })
          .toFormat(formatByMime[fileType.mime])
          .toBuffer();
        await fs.promises.writeFile(filePath, resized);
      }
    }

    // Return the public URL
    res.json({ url: `/uploads/${req.file.filename}` });
  } catch (err) {
    // Clean up file if error occurred
    if (req.file && req.file.path && fs.existsSync(req.file.path)) {
      try {
        const safePath = validateFilePath(req.file.path);
        await fs.promises.unlink(safePath);
      } catch (unlinkErr) {
        // Log but don't fail the request if cleanup fails
        log('Failed to delete file on error:', unlinkErr.message);
      }
    }
    next(err);
  }
});

// GET Current User Info
app.get('/api/auth/me', requireAuth, apiLimiter, (req, res, next) => {
  if (!req.user.id) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  db.get(
    `SELECT u.id, u.email, u.organisation_id, u.role, u.email_verified, u.is_super_admin, o.slug as org_slug
     FROM users u LEFT JOIN organisations o ON u.organisation_id = o.id
     WHERE u.id = ?`,
    [req.user.id],
    (err, user) => {
      if (err) return next(err);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json({
        id: user.id,
        email: user.email,
        organisationId: user.organisation_id,
        role: user.role,
        emailVerified: user.email_verified === 1,
        isSuperAdmin: user.is_super_admin === 1,
        orgSlug: user.org_slug || null
      });
    }
  );
});

// Slugs that would shadow an app route or path segment
const RESERVED_SLUGS = new Set([
  'api', 'admin', 'cards', 'uploads', 'manifest', 'icons', 'static', 'invite', 'invitations', 'register',
  'login', 'logout', 'people', 'settings', 'setup', 'users', 'reset-password', 'verify-email',
  'forgot-password', 'change-password', 'preview', 'qr', 'short', 'new', 'edit', 'profile', 'account', 'super-admin', 'nasil-calisir', 'how-it-works'
]);

// Returns an error message if a new card may not claim this slug, otherwise null.
// Existing cards are not re-checked, so this only applies when a slug is first created.
function getNewSlugError(slug) {
  if (RESERVED_SLUGS.has(slug)) {
    return 'That URL is reserved. Please choose a different one.';
  }
  // Slugs that look like short codes collide with the /:shortCode route
  if (/^[a-zA-Z0-9]{7}$/.test(slug)) {
    return 'URLs must not be exactly 7 letters or numbers. Please add a hyphen or choose a different one.';
  }
  return null;
}

// Validation schemas
const slugValidation = param('slug')
  .trim()
  .matches(/^[a-z0-9-]+$/)
  .withMessage('Slug must contain only lowercase letters, numbers, and hyphens')
  .isLength({ min: 1, max: 50 })
  .withMessage('Slug must be between 1 and 50 characters');

// More permissive validation for manifest/icon endpoints (allows uppercase for short codes)
const identifierValidation = param('slug')
  .trim()
  .matches(/^[a-zA-Z0-9-]+$/)
  .withMessage('Identifier must contain only letters, numbers, and hyphens')
  .isLength({ min: 1, max: 50 })
  .withMessage('Identifier must be between 1 and 50 characters');

// Short code generation (generateShortCode lives in short-code.js)
function ensureUniqueShortCode(db, callback) {
  let attempts = 0;
  const tryGenerate = () => {
    const code = generateShortCode();
    db.get("SELECT 1 FROM cards WHERE short_code = ?", [code], (err, row) => {
      if (err) return callback(err);
      if (!row) return callback(null, code);
      attempts++;
      if (attempts > 10) return callback(new Error('Failed to generate unique short code'));
      tryGenerate();
    });
  };
  tryGenerate();
}

const cardDataValidation = [
  body('personal.firstName').optional().trim().isLength({ max: 100 }).withMessage('First name too long'),
  body('personal.lastName').optional().trim().isLength({ max: 100 }).withMessage('Last name too long'),
  body('personal.title').optional().trim().isLength({ max: 200 }).withMessage('Title too long'),
  body('personal.company').optional().trim().isLength({ max: 200 }).withMessage('Company name too long'),
  body('personal.bio').optional().trim().isLength({ max: 1000 }).withMessage('Bio too long'),
  body('personal.location').optional().trim().isLength({ max: 200 }).withMessage('Location too long'),
  body('contact.email').optional().trim().custom((value) => {
    if (value && !validator.isEmail(value)) {
      throw new Error('Invalid email format');
    }
    return true;
  }),
  body('contact.phone').optional().trim().isLength({ max: 50 }).withMessage('Phone too long'),
  body('contact.website').optional().trim().custom((value) => {
    if (value && !validator.isURL(value, { protocols: ['http', 'https'] })) {
      throw new Error('Invalid website URL');
    }
    return true;
  }),
  body('social.linkedin').optional().trim().custom((value) => {
    if (value && !validator.isURL(value, { protocols: ['http', 'https'] })) {
      throw new Error('Invalid LinkedIn URL');
    }
    return true;
  }),
  body('social.twitter').optional().trim().custom((value) => {
    if (value && !validator.isURL(value, { protocols: ['http', 'https'] })) {
      throw new Error('Invalid Twitter URL');
    }
    return true;
  }),
  body('social.instagram').optional().trim().custom((value) => {
    if (value && !validator.isURL(value, { protocols: ['http', 'https'] })) {
      throw new Error('Invalid Instagram URL');
    }
    return true;
  }),
  body('social.github').optional().trim().custom((value) => {
    if (value && !validator.isURL(value, { protocols: ['http', 'https'] })) {
      throw new Error('Invalid GitHub URL');
    }
    return true;
  }),
  body('social.matrix').optional().custom((value) => {
    normalizeMatrixUrl(value);
    return true;
  }),
  body('links').optional().isArray().withMessage('Links must be an array'),
  body('links.*.title').optional().trim().isLength({ max: 200 }).withMessage('Link title too long'),
  body('links.*.url').optional().trim().custom((value) => {
    if (value && !validator.isURL(value, { protocols: ['http', 'https'] })) {
      throw new Error('Invalid link URL');
    }
    return true;
  }),
  body('links.*.iconUrl').optional().trim().isLength({ max: 500 }).withMessage('Link icon URL too long'),
  body('images.avatar').optional().trim().isLength({ max: 500 }).withMessage('Avatar URL too long'),
  body('images.banner').optional().trim().isLength({ max: 500 }).withMessage('Banner URL too long'),
  body('privacy.requireInteraction').optional().isBoolean().withMessage('requireInteraction must be a boolean'),
  body('privacy.clientSideObfuscation').optional().isBoolean().withMessage('clientSideObfuscation must be a boolean'),
  body('privacy.blockRobots').optional().isBoolean().withMessage('blockRobots must be a boolean'),
  body('sendDetails.enabled').optional().isBoolean().withMessage('sendDetails.enabled must be a boolean'),
  body('sendDetails.whatsapp').optional().isBoolean().withMessage('sendDetails.whatsapp must be a boolean'),
  body('sendDetails.email').optional().isBoolean().withMessage('sendDetails.email must be a boolean'),
  body('sendDetails.call').optional().isBoolean().withMessage('sendDetails.call must be a boolean')
];

// GET All Cards (Admin Dashboard)
app.get('/api/admin/cards', requireAuth, apiLimiter, (req, res, next) => {
  if (!req.user.id) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  // Owners see all cards in organisation, members see only their own
  let query, params;
  const isOwner = req.user.role === 'owner';
  
  if (isOwner && req.user.organisationId) {
    // First, ensure organisation has a slug - if not, generate and save it
    db.get("SELECT slug, name FROM organisations WHERE id = ?", [req.user.organisationId], (err, orgRow) => {
      if (err) return next(err);
      
      let orgSlug = orgRow?.slug;
      // If organization doesn't have a slug, generate one from the organization name
      if (!orgSlug && orgRow?.name) {
        // Fix ReDoS: use separate replace calls instead of alternation in single regex
        const generatedSlug = orgRow.name.toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+/, '')  // Remove leading dashes (no alternation)
          .replace(/-+$/, '')  // Remove trailing dashes (no alternation)
          || 'organization';
        // Update organization with generated slug
        db.run("UPDATE organisations SET slug = ? WHERE id = ?", [generatedSlug, req.user.organisationId], (err) => {
          if (err) return next(err);
          orgSlug = generatedSlug;
          executeQuery(orgSlug);
        });
      } else {
        executeQuery(orgSlug);
      }
      
      function executeQuery(orgSlugValue) {
        // Owner with organization: get all users and their cards (LEFT JOIN to include users without cards)
        const query = `
          SELECT 
            u.id as user_id,
            u.email as user_email,
            u.role as user_role,
            u.created_at as user_created_at,
            c.slug,
            c.short_code,
            c.data
          FROM users u
          LEFT JOIN cards c ON c.user_id = u.id
          WHERE u.organisation_id = ?
          ORDER BY u.created_at DESC, c.created_at DESC
        `;
        const params = [req.user.organisationId];
        
        db.all(query, params, async (err, rows) => {
          if (err) {
            log('GET /api/admin/cards - ERROR', { error: err.message, userId: req.user.id, role: req.user.role });
            return next(err);
          }

          let viewMap = {};
          let leadMap = {};
          try {
            const viewRows = await dbAll(
              "SELECT card_slug, COUNT(*) as cnt FROM card_events WHERE organisation_id = ? AND event_type = 'view' GROUP BY card_slug",
              [req.user.organisationId]
            );
            viewRows.forEach(r => { viewMap[r.card_slug] = r.cnt; });
            const leadRows = await dbAll(
              "SELECT card_slug, COUNT(*) as cnt FROM leads WHERE organisation_id = ? GROUP BY card_slug",
              [req.user.organisationId]
            );
            leadRows.forEach(r => { leadMap[r.card_slug] = r.cnt; });
          } catch (statErr) {
            // Safe fallback if analytics tables empty/not yet populated
          }
          
          const list = rows.map(row => {
            const result = {
              userId: row.user_id,
              userEmail: row.user_email,
              userRole: row.user_role,
              userCreatedAt: row.user_created_at,
              slug: row.slug || null,
              shortCode: row.short_code || null,
              orgSlug: orgSlugValue || null,
              name: '',
              title: '',
              avatar: null,
              email: '',
              status: 'active',
              branchId: null,
              viewsCount: row.slug ? (viewMap[row.slug] || 0) : 0,
              leadsCount: row.slug ? (leadMap[row.slug] || 0) : 0,
            };
            
            if (row.slug && row.data) {
              try {
                const parsed = JSON.parse(row.data);
                result.name = `${parsed.personal?.firstName || ''} ${parsed.personal?.lastName || ''}`.trim();
                result.title = parsed.personal?.title || '';
                result.avatar = parsed.images?.avatar || null;
                result.email = (parsed.contact?.email || '').toLowerCase();
                result.status = parsed.status === 'suspended' ? 'suspended' : 'active';
                result.branchId = parsed.branchId || null;
              } catch (e) {
                result.name = 'Invalid card data';
                result.email = row.user_email;
              }
            } else {
              result.name = '';
              result.email = row.user_email;
            }
            
            return result;
          });
          
          res.json(list);
        });
      }
    });
    
    return; // Exit early, we'll handle the response in the callback
  } else if (isOwner) {
    // Owner without organization: get own cards with user info
    query = `
      SELECT c.slug, c.short_code, c.data, c.user_id, u.email as user_email, u.role as user_role, u.created_at as user_created_at, o.slug as org_slug
      FROM cards c
      JOIN users u ON c.user_id = u.id
      LEFT JOIN organisations o ON u.organisation_id = o.id
      WHERE c.user_id = ?
      ORDER BY c.created_at DESC
    `;
    params = [req.user.id];
  } else {
    // Member: get own cards only (no user info needed)
    query = `
      SELECT c.slug, c.short_code, c.data, o.slug as org_slug
      FROM cards c
      JOIN users u ON c.user_id = u.id
      LEFT JOIN organisations o ON u.organisation_id = o.id
      WHERE c.user_id = ?
    `;
    params = [req.user.id];
  }
  
  db.all(query, params, async (err, rows) => {
    if (err) {
      log('GET /api/admin/cards - ERROR', { error: err.message, userId: req.user.id, role: req.user.role });
      return next(err);
    }

    let viewMap = {};
    let leadMap = {};
    try {
      const viewRows = await dbAll(
        "SELECT card_slug, COUNT(*) as cnt FROM card_events WHERE card_user_id = ? AND event_type = 'view' GROUP BY card_slug",
        [req.user.id]
      );
      viewRows.forEach(r => { viewMap[r.card_slug] = r.cnt; });
      const leadRows = await dbAll(
        "SELECT card_slug, COUNT(*) as cnt FROM leads WHERE card_user_id = ? GROUP BY card_slug",
        [req.user.id]
      );
      leadRows.forEach(r => { leadMap[r.card_slug] = r.cnt; });
    } catch (statErr) {}
    
    const list = rows.map(row => {
      try {
        const parsed = JSON.parse(row.data);
        const result = {
          slug: row.slug,
          shortCode: row.short_code || null,
          orgSlug: row.org_slug || null,
          name: `${parsed.personal?.firstName || ''} ${parsed.personal?.lastName || ''}`.trim(),
          title: parsed.personal?.title || '',
          avatar: parsed.images?.avatar || null,
          email: (parsed.contact?.email || '').toLowerCase(),
          status: parsed.status === 'suspended' ? 'suspended' : 'active',
          branchId: parsed.branchId || null,
          viewsCount: viewMap[row.slug] || 0,
          leadsCount: leadMap[row.slug] || 0,
        };
        
        if (isOwner && row.user_id) {
          result.userId = row.user_id;
          result.userEmail = row.user_email;
          result.userRole = row.user_role;
          result.userCreatedAt = row.user_created_at;
          result.orgSlug = row.org_slug || null;
        }
        
        return result;
      } catch (e) {
        const result = {
          slug: row.slug,
          shortCode: row.short_code || null,
          orgSlug: row.org_slug || null,
          name: 'Invalid data',
          title: '',
          avatar: null,
          email: '',
          status: 'active',
          branchId: null,
          viewsCount: 0,
          leadsCount: 0,
        };

        if (isOwner && row.user_id) {
          result.userId = row.user_id;
          result.userEmail = row.user_email;
          result.userRole = row.user_role;
          result.userCreatedAt = row.user_created_at;
        }

        return result;
      }
    });
    res.json(list);
  });
});

// GET Short Code Card (Public endpoint - short code lookup)
// MUST come FIRST before other /api/cards routes to avoid route conflicts
const shortCodeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // 100 requests per window
  message: 'Too many short code lookup attempts',
  standardHeaders: true,
  legacyHeaders: false
});

function getOptionalSessionUser(req) {
  try {
    const token = req?.cookies?.authToken;
    if (!token) return null;
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

async function enrichPublicCardData(cardData, { slug, shortCode, orgSlug, organisationId, cardUserId, req }) {
  if (slug) cardData._slug = slug;
  if (shortCode) cardData._shortCode = shortCode;
  if (orgSlug) cardData._orgSlug = orgSlug;
  cardData.status = cardData.status === 'suspended' ? 'suspended' : 'active';

  const session = getOptionalSessionUser(req);
  let canScan = false;
  if (session && organisationId) {
    if (
      session.user_id === cardUserId ||
      (session.role === 'owner' && session.organisation_id === organisationId) ||
      session.is_super_admin
    ) {
      canScan = true;
    } else if (session.user_id && session.organisation_id === organisationId && cardData?.contact?.email) {
      try {
        const sUser = await dbGet("SELECT email FROM users WHERE id = ?", [session.user_id]);
        if (sUser?.email && sUser.email.toLowerCase() === String(cardData.contact.email).trim().toLowerCase()) {
          canScan = true;
        }
      } catch (e) {}
    }
  }
  if (canScan) {
    cardData._viewerCanScan = true;
    cardData._viewerRole = session.role || 'member';
  } else {
    cardData._viewerCanScan = false;
  }

  if (cardData.branchId && organisationId) {
    try {
      const branch = await dbGet(
        "SELECT id, name, address, google_maps_url, lat, lng, phone, marketplace_json FROM organisation_branches WHERE id = ? AND organisation_id = ?",
        [cardData.branchId, organisationId]
      );
      if (branch) {
        let marketplace = {};
        try { marketplace = JSON.parse(branch.marketplace_json || '{}'); } catch (e) {}
        cardData._branch = {
          id: branch.id,
          name: branch.name,
          address: branch.address || '',
          googleMapsUrl: branch.google_maps_url || '',
          lat: branch.lat || '',
          lng: branch.lng || '',
          phone: branch.phone || '',
          localPlatforms: marketplace,
        };
      }
    } catch (e) {}
  }

  // Fallback to organisation settings if org-level logo/cover/mandatory links exist
  if (organisationId) {
    try {
      const rows = await dbAll(
        "SELECT key, value FROM organisation_settings WHERE organisation_id = ? AND key IN ('company_logo_url', 'default_cover_url', 'mandatory_links', 'default_organisation', 'kvkk_enabled', 'kvkk_text', 'mini_site_enabled', 'enable_team_directory', 'local_platforms')",
        [organisationId]
      );
      const orgMeta = {};
      rows.forEach((r) => {
        if (r.key === 'mandatory_links' || r.key === 'local_platforms') {
          try { orgMeta[r.key] = JSON.parse(r.value); } catch (e) {}
        } else {
          orgMeta[r.key] = r.value;
        }
      });
      let resolvedOrgSlug = orgSlug || '';
      if (!resolvedOrgSlug) {
        const orgRow = await dbGet("SELECT slug FROM organisations WHERE id = ?", [organisationId]);
        resolvedOrgSlug = orgRow?.slug || '';
      }
      cardData._orgBrand = {
        orgSlug: resolvedOrgSlug,
        miniSiteEnabled: orgMeta.mini_site_enabled !== 'false',
        companyLogoUrl: orgMeta.company_logo_url || '',
        defaultCoverUrl: orgMeta.default_cover_url || '',
        mandatoryLinks: Array.isArray(orgMeta.mandatory_links) ? orgMeta.mandatory_links : [],
        localPlatforms: orgMeta.local_platforms && typeof orgMeta.local_platforms === 'object' ? orgMeta.local_platforms : {},
        defaultOrganisation: orgMeta.default_organisation || '',
        kvkkEnabled: orgMeta.kvkk_enabled !== undefined ? orgMeta.kvkk_enabled === 'true' : true,
        kvkkText: orgMeta.kvkk_text || 'Kişisel verilerimin, 6698 sayılı KVKK kapsamında iletişim ve teklif/bilgilendirme süreçlerinin yürütülmesi amacıyla işlenmesini kabul ediyorum.',
      };
    } catch (e) {}
  }

  return cardData;
}

app.get('/api/cards/short/:shortCode', cardReadLimiter, (req, res, next) => {
  const shortCode = (req.params.shortCode || '').trim();
  
  if (!shortCode || shortCode.length !== 7) {
    return res.status(400).json({ error: `Short code must be exactly ${SHORT_CODE_LENGTH} characters` });
  }
  
  if (!new RegExp(`^[a-zA-Z0-9]{${SHORT_CODE_LENGTH}}$`).test(shortCode)) {
    return res.status(400).json({ error: 'Short code must contain only letters and numbers' });
  }
  
  db.get(`
    SELECT c.slug, c.user_id, c.data, c.short_code, o.slug as org_slug, u.organisation_id
    FROM cards c
    JOIN users u ON c.user_id = u.id
    LEFT JOIN organisations o ON u.organisation_id = o.id
    WHERE c.short_code = ?
  `, [shortCode], async (err, row) => {
    if (err) return next(err);
    if (!row) return res.status(404).json({ error: "Card not found" });
    try {
      const cardData = await enrichPublicCardData(JSON.parse(row.data), {
        slug: row.slug,
        shortCode: row.short_code,
        orgSlug: row.org_slug,
        organisationId: row.organisation_id,
        cardUserId: row.user_id,
        req,
      });
      res.setHeader('Cache-Control', 'private, no-store');
      res.json(cardData);
    } catch (e) {
      next(e);
    }
  });
});

// GET Card Preview Image (Social Media Meta Tag)
// MUST come BEFORE org-scoped route so /preview.png matches before being interpreted as cardSlug
// Supports both slug and short_code identifiers
// Route pattern: /api/cards/:identifier/preview.png
app.get('/api/cards/:identifier/preview.png', cardReadLimiter, [
  param('identifier').trim().matches(/^[a-zA-Z0-9-]+$/).withMessage('Invalid identifier')
], handleValidationErrors, async (req, res, next) => {
  try {
    const identifier = req.params.identifier; // Keep original case for short_code lookup
    const identifierLower = identifier.toLowerCase(); // For slug lookup

    // Check cache first (use lowercase for cache key)
    const cachedPath = resolveCachePath(identifierLower);
    if (cachedPath) {
      try {
        const stat = await fs.promises.stat(cachedPath);
        // Check cache age (24 hours)
        if (Date.now() - stat.mtimeMs < PREVIEW_CACHE_MAX_AGE) {
          const cachedBuffer = await fs.promises.readFile(cachedPath);
          res.set({
            'Content-Type': 'image/png',
            'Cache-Control': 'public, max-age=0, must-revalidate', // Always revalidate with ETag
            'ETag': `"${stat.mtime.getTime()}"`,
            'Pragma': 'no-cache'
          });
          return res.send(cachedBuffer);
        }
      } catch (err) {
        // Cache miss or stat error, proceed to generate
        if (err.code !== 'ENOENT') {
          console.error('[Preview] Cache stat error:', err.message);
        }
      }
    }

    // Try to find card by short_code first (exact match)
    let cardRow = await new Promise((resolve, reject) => {
      db.get(`
        SELECT c.data, c.short_code, c.slug, u.organisation_id
        FROM cards c
        JOIN users u ON c.user_id = u.id
        WHERE c.short_code = ?
      `, [identifier], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    // If not found by short_code, try by slug (case-insensitive)
    if (!cardRow) {
      cardRow = await new Promise((resolve, reject) => {
        db.get(`
          SELECT c.data, c.short_code, c.slug, u.organisation_id
          FROM cards c
          JOIN users u ON c.user_id = u.id
          WHERE LOWER(c.slug) = ?
          LIMIT 1
        `, [identifierLower], (err, row) => {
          if (err) reject(err);
          else resolve(row);
        });
      });
    }

    if (!cardRow) {
      console.log('[Preview] Card not found:', identifier);
      return res.status(404).json({ error: 'Card not found' });
    }

    let cardData;
    try {
      cardData = JSON.parse(cardRow.data);
    } catch (e) {
      console.error('[Preview] Failed to parse card data:', e.message);
      return res.status(500).json({ error: 'Invalid card data' });
    }

    console.log('[Preview] Card data loaded for:', identifier);
    console.log('[Preview] Card avatar URL:', cardData.images?.avatar || '(none)');
    console.log('[Preview] Card name:', cardData.personal?.firstName, cardData.personal?.lastName);

    // Privacy Check: Return generic preview if card requires interaction or has obfuscation
    const privacy = cardData.privacy || {};
    if (privacy.requireInteraction || privacy.clientSideObfuscation) {
      console.log('[Preview] Privacy protection active for:', identifier);
      const genericImage = await generateGenericPreviewImage();
      if (!genericImage) {
        return res.status(500).json({ error: 'Failed to generate preview' });
      }

      res.set({
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=0, must-revalidate', // Always revalidate
        'Pragma': 'no-cache'
      });
      return res.send(genericImage);
    }

    // Generate preview image
    const themeColor = cardData.theme?.color || 'indigo';
    const previewBuffer = await generatePreviewImage(cardData, themeColor);

    if (!previewBuffer) {
      console.error('[Preview] Failed to generate preview image');
      return res.status(500).json({ error: 'Failed to generate preview' });
    }

    // Write to cache atomically
    if (cachedPath) {
      await writeToCacheAtomic(`preview_${identifier}.png`, previewBuffer);
    }

    // Return generated preview
    // Use must-revalidate to prevent Caddy from serving stale cached content
    res.set({
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=0, must-revalidate', // Always revalidate with ETag
      'Pragma': 'no-cache'
    });
    res.send(previewBuffer);
  } catch (err) {
    console.error('[Preview] Endpoint error:', err.message);
    next(err);
  }
});

// GET Org-scoped Card (Public endpoint - org slug + card slug)
// MUST come after /api/cards/short/:shortCode and /api/cards/:identifier/preview.png
app.get('/api/cards/:orgSlug/:cardSlug', cardReadLimiter, [
  param('orgSlug').trim().matches(/^[a-z0-9-]+$/).withMessage('Invalid org slug'),
  param('cardSlug').trim().matches(/^[a-z0-9-]+$/).withMessage('Invalid card slug')
], handleValidationErrors, async (req, res, next) => {
  const orgSlug = req.params.orgSlug.toLowerCase();
  const cardSlug = req.params.cardSlug.toLowerCase();
  log(`[API] GET /api/cards/${orgSlug}/${cardSlug} - Request received`);
  
  // Lookup organization by slug
  db.get("SELECT id FROM organisations WHERE slug = ?", [orgSlug], (err, org) => {
    if (err) {
      console.error('[API] Database error fetching org:', err);
      return next(err);
    }
    if (!org) {
      log(`[API] Organization not found: ${orgSlug}`);
      return res.status(404).json({ error: "Card not found" }); // Generic 404, no info leakage
    }
    
    log(`[API] Organization found (id: ${org.id}), querying card...`);
    db.get(`
      SELECT c.slug, c.user_id, c.data, c.short_code, u.organisation_id
      FROM cards c
      JOIN users u ON c.user_id = u.id
      WHERE c.slug = ? AND u.organisation_id = ?
      LIMIT 1
    `, [cardSlug, org.id], async (err, row) => {
      if (err) return next(err);
      if (!row) return res.status(404).json({ error: "Card not found" });
      try {
        const cardData = await enrichPublicCardData(JSON.parse(row.data), {
          slug: row.slug,
          shortCode: row.short_code,
          orgSlug,
          organisationId: row.organisation_id,
          cardUserId: row.user_id,
          req,
        });
        res.setHeader('Cache-Control', 'private, no-store');
        res.json(cardData);
      } catch (e) {
        next(e);
      }
    });
  });
});

// GET Single Card (Legacy endpoint or clean slug on custom corporate domain)
app.get('/api/cards/:slug', cardReadLimiter, [
  slugValidation
], handleValidationErrors, async (req, res, next) => {
  const slug = req.params.slug.toLowerCase();
  try {
    const customOrg = await resolveOrgByHost(req);
    let row = null;
    if (customOrg) {
      row = await dbGet(`
        SELECT c.slug, c.user_id, c.data, c.short_code, u.organisation_id, o.slug as org_slug
        FROM cards c
        JOIN users u ON c.user_id = u.id
        JOIN organisations o ON u.organisation_id = o.id
        WHERE LOWER(c.slug) = ? AND u.organisation_id = ?
        LIMIT 1
      `, [slug, customOrg.id]);
    }
    if (!row) {
      row = await dbGet(`
        SELECT c.slug, c.user_id, c.data, c.short_code, u.organisation_id, o.slug as org_slug
        FROM cards c
        JOIN users u ON c.user_id = u.id
        LEFT JOIN organisations o ON u.organisation_id = o.id
        WHERE c.slug = ? LIMIT 1
      `, [slug]);
    }
    if (!row) return res.status(404).json({ error: "Card not found" });
    const cardData = await enrichPublicCardData(JSON.parse(row.data), {
      slug: row.slug,
      shortCode: row.short_code,
      orgSlug: row.org_slug,
      organisationId: row.organisation_id,
      cardUserId: row.user_id,
      req,
    });
    res.setHeader('Cache-Control', 'private, no-store');
    if (!customOrg) res.setHeader('X-Deprecated', 'true');
    res.json(cardData);
  } catch (e) {
    next(e);
  }
});

// GET Admin Card by Owner (Admin endpoint - fetch a specific user's card by userId and slug)
app.get('/api/admin/cards/:userId/:slug', apiLimiter, requireAuth, requireRole('owner'), [
  param('userId').isUUID().withMessage('Invalid userId'),
  slugValidation
], handleValidationErrors, async (req, res, next) => {
  const targetUserId = req.params.userId;
  const slug = req.params.slug.toLowerCase();

  // Verify the target user belongs to the same organisation as the admin
  db.get(
    `SELECT u.id FROM users u
     WHERE u.id = ? AND u.organisation_id = (
       SELECT organisation_id FROM users WHERE id = ?
     )`,
    [targetUserId, req.user.id],
    (err, user) => {
      if (err) return next(err);
      if (!user) return res.status(404).json({ error: 'User not found in your organisation' });

      db.get(
        "SELECT data, short_code FROM cards WHERE slug = ? AND user_id = ?",
        [slug, targetUserId],
        (err, row) => {
          if (err) return next(err);
          if (!row) return res.status(404).json({ error: 'Card not found' });
          try {
            const cardData = JSON.parse(row.data);
            cardData._shortCode = row.short_code;
            res.json(cardData);
          } catch (e) {
            next(e);
          }
        }
      );
    }
  );
});

// GET the signed-in user's own card (user-scoped, so it can't resolve another user's card with the same slug)
app.get('/api/my/cards/:slug', apiLimiter, requireAuth, [
  slugValidation
], handleValidationErrors, async (req, res, next) => {
  const slug = req.params.slug.toLowerCase();

  db.get(
    "SELECT data, short_code FROM cards WHERE slug = ? AND user_id = ?",
    [slug, req.user.id],
    (err, row) => {
      if (err) return next(err);
      if (!row) return res.status(404).json({ error: 'Card not found' });
      try {
        const cardData = JSON.parse(row.data);
        cardData._shortCode = row.short_code;
        res.json(cardData);
      } catch (e) {
        next(e);
      }
    }
  );
});

// SAVE/UPDATE Card
app.post('/api/cards/:slug', requireAuth, apiLimiter, csrfProtection, [
  slugValidation,
  ...cardDataValidation
], handleValidationErrors, async (req, res, next) => {
  const slug = req.params.slug.toLowerCase();
  
  // Sanitize and validate the data structure
  const sanitizedData = {
    personal: {
      firstName: (req.body.personal?.firstName || '').trim().substring(0, 100),
      lastName: (req.body.personal?.lastName || '').trim().substring(0, 100),
      title: (req.body.personal?.title || '').trim().substring(0, 200),
      company: (req.body.personal?.company || '').trim().substring(0, 200),
      bio: (req.body.personal?.bio || '').trim().substring(0, 1000),
      location: (req.body.personal?.location || '').trim().substring(0, 200)
    },
    contact: {
      email: (req.body.contact?.email || '').trim(),
      phone: (req.body.contact?.phone || '').trim().substring(0, 50),
      website: (req.body.contact?.website || '').trim()
    },
    social: {
      linkedin: (req.body.social?.linkedin || '').trim(),
      twitter: (req.body.social?.twitter || '').trim(),
      instagram: (req.body.social?.instagram || '').trim(),
      github: (req.body.social?.github || '').trim(),
      matrix: normalizeMatrixUrl(req.body.social?.matrix)
    },
    theme: req.body.theme || { color: 'indigo', style: 'modern' },
    images: {
      avatar: (req.body.images?.avatar || '').trim().substring(0, 500),
      banner: (req.body.images?.banner || '').trim().substring(0, 500)
    },
    links: (req.body.links || []).map(link => ({
      id: link.id || Date.now(),
      title: (link.title || '').trim().substring(0, 200),
      url: (link.url || '').trim(),
      icon: link.icon || 'link',
      iconUrl: sanitizeUploadUrl(link.iconUrl)
    })).filter(link => link.url && validator.isURL(link.url, { protocols: ['http', 'https'] })),
    privacy: {
      requireInteraction: typeof req.body.privacy?.requireInteraction === 'boolean' ? req.body.privacy.requireInteraction : true,
      clientSideObfuscation: typeof req.body.privacy?.clientSideObfuscation === 'boolean' ? req.body.privacy.clientSideObfuscation : false,
      blockRobots: typeof req.body.privacy?.blockRobots === 'boolean' ? req.body.privacy.blockRobots : false
    },
    sendDetails: {
      enabled: typeof req.body.sendDetails?.enabled === 'boolean' ? req.body.sendDetails.enabled : true,
      whatsapp: typeof req.body.sendDetails?.whatsapp === 'boolean' ? req.body.sendDetails.whatsapp : true,
      email: typeof req.body.sendDetails?.email === 'boolean' ? req.body.sendDetails.email : true,
      call: typeof req.body.sendDetails?.call === 'boolean' ? req.body.sendDetails.call : true
    },
    navigation: {
      enabled: Boolean(req.body.navigation?.enabled),
      label: (req.body.navigation?.label || '').trim().substring(0, 120),
      address: (req.body.navigation?.address || '').trim().substring(0, 300),
      googleMapsUrl: (req.body.navigation?.googleMapsUrl || '').trim().substring(0, 500),
      lat: (req.body.navigation?.lat || '').toString().trim().substring(0, 30),
      lng: (req.body.navigation?.lng || '').toString().trim().substring(0, 30)
    },
    localPlatforms: Object.fromEntries(
      ['trendyol', 'hepsiburada', 'sahibinden', 'getircarsi', 'yemeksepeti', 'bionluk', 'armut'].map(key => {
        const raw = (req.body.localPlatforms?.[key] || '').trim().substring(0, 500);
        const valid = raw && validator.isURL(raw, { protocols: ['http', 'https'] }) ? raw : '';
        return [key, valid];
      })
    ),
    status: req.body.status === 'suspended' ? 'suspended' : 'active',
    branchId: req.body.branchId ? parseInt(req.body.branchId, 10) || null : null,
    offboarding: {
      redirectType: ['org', 'card', 'message'].includes(req.body.offboarding?.redirectType)
        ? req.body.offboarding.redirectType
        : 'message',
      redirectSlug: (req.body.offboarding?.redirectSlug || '').trim().toLowerCase().replace(/[^a-z0-9-]/g, '').substring(0, 100),
      redirectMessage: (req.body.offboarding?.redirectMessage || '').trim().substring(0, 400),
      contactPhone: (req.body.offboarding?.contactPhone || '').trim().substring(0, 50),
      contactEmail: (req.body.offboarding?.contactEmail || '').trim().substring(0, 120),
    },
    booking: {
      enabled: Boolean(req.body.booking?.enabled),
      label: (req.body.booking?.label || '').trim().substring(0, 120),
      url: (() => {
        const raw = (req.body.booking?.url || '').trim().substring(0, 500);
        return raw && validator.isURL(raw, { protocols: ['http', 'https'] }) ? raw : '';
      })(),
    },
    media: {
      pdfTitle: (req.body.media?.pdfTitle || '').trim().substring(0, 120),
      pdfUrl: (() => {
        const raw = (req.body.media?.pdfUrl || '').trim().substring(0, 500);
        if (raw.startsWith('/uploads/')) return sanitizeUploadUrl(raw);
        return raw && validator.isURL(raw, { protocols: ['http', 'https'] }) ? raw : '';
      })(),
      videoTitle: (req.body.media?.videoTitle || '').trim().substring(0, 120),
      videoUrl: (() => {
        const raw = (req.body.media?.videoUrl || '').trim().substring(0, 500);
        return raw && validator.isURL(raw, { protocols: ['http', 'https'] }) ? raw : '';
      })(),
    },
    review: {
      enabled: Boolean(req.body.review?.enabled),
      label: (req.body.review?.label || '').trim().substring(0, 120),
      url: (() => {
        const raw = (req.body.review?.url || '').trim().substring(0, 500);
        return raw && validator.isURL(raw, { protocols: ['http', 'https'] }) ? raw : '';
      })(),
    }
  };

  // Defaults used when a card-level setting group is locked by the organisation
  const DEFAULT_PRIVACY = { requireInteraction: true, clientSideObfuscation: false, blockRobots: false };
  const DEFAULT_SEND_DETAILS = { enabled: true, whatsapp: true, email: true, call: true };

  // Ensure user is authenticated
  if (!req.user.id || !req.user.organisationId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  // Determine target userId for card creation
  // Owners can create cards for other users in their organization
  // Members can only create cards for themselves
  let targetUserId = req.user.id; // Default to current user
  
  // Helper function to proceed with card save using determined targetUserId
  const proceedWithCardSave = (finalTargetUserId) => {
    // Get organization settings to enforce policies
    getOrganizationSettings(req.user.organisationId, (err, orgSettings) => {
      if (err) return next(err);
    
    // Enforce default_organisation - override user's company field
    if (orgSettings.default_organisation) {
      sanitizedData.personal.company = orgSettings.default_organisation;
    }
    
    // Enforce theme customisation policy
    if (!orgSettings.allow_theme_customisation) {
      // If theme customisation not allowed, validate theme colour is in org's theme_colours
      const requestedColor = sanitizedData.theme?.color;
      const allowedColors = orgSettings.theme_colors || [];
      const colorExists = allowedColors.some(c => c.name === requestedColor);
      
      if (!colorExists && requestedColor) {
        // Use first available color from org's palette, or default to 'indigo'
        sanitizedData.theme.color = allowedColors.length > 0 ? allowedColors[0].name : 'indigo';
      }
    }
    
    // Enforce image customisation policy
    if (!orgSettings.allow_image_customisation) {
      // Remove custom images if not allowed
      sanitizedData.images.avatar = '';
      sanitizedData.images.banner = '';
      // Remove custom link icon images too
      sanitizedData.links = sanitizedData.links.map(link => ({ ...link, iconUrl: '' }));
    }
    
    // Enforce links customisation policy
    if (!orgSettings.allow_links_customisation) {
      // Remove all custom links if not allowed
      sanitizedData.links = [];
    }
    
    // Enforce privacy / send-details customisation locks.
    // When a group is locked by the organisation, the card keeps its existing stored
    // values for that group (or the group's defaults for a brand-new card) regardless
    // of what was submitted in this request.
    const privacyLocked = !orgSettings.allow_privacy_customisation;
    const sendDetailsLocked = !orgSettings.allow_send_details_customisation;

    // Finishes sanitizedData (applying any locked-group overrides) and performs the
    // insert/update. Shared by both the locked and unlocked paths below so the save
    // logic only exists once.
    const saveCard = (existingData) => {
      if (privacyLocked) {
        sanitizedData.privacy = existingData?.privacy || DEFAULT_PRIVACY;
      }
      if (sendDetailsLocked) {
        sanitizedData.sendDetails = existingData?.sendDetails || DEFAULT_SEND_DETAILS;
      }

      // Check if card exists to get short code, or generate new one
      db.get("SELECT short_code FROM cards WHERE slug = ? AND user_id = ?", [slug, finalTargetUserId], (err, existingCardWithCode) => {
        if (err) return next(err);

        const existingShortCode = existingCardWithCode?.short_code;

        // If card exists with short code, use it; otherwise generate new one
        if (existingShortCode) {
          // Card exists with short code, just update data
          const jsonContent = JSON.stringify(sanitizedData);

          const query = `
            UPDATE cards 
            SET data = ?, updated_at = CURRENT_TIMESTAMP
            WHERE slug = ? AND user_id = ?
          `;

          db.run(query, [jsonContent, slug, finalTargetUserId], async function(err) {
            if (err) return next(err);
            await invalidatePreviewCache(slug, existingShortCode);
            res.json({ success: true, slug, shortCode: existingShortCode });
          });
        } else {
          // Only organisation owners can create new corporate cards; members can only update their assigned cards
          if (req.user.role !== 'owner') {
            return res.status(403).json({ error: 'Yeni kartvizit oluşturma yetkisi yalnızca kurum yöneticisine aittir.' });
          }

          // Card doesn't exist or has no short code, so this slug is being claimed
          const slugError = getNewSlugError(slug);
          if (slugError) {
            return res.status(400).json({ error: slugError });
          }

          // Slugs are only unique per user, but several routes resolve cards by slug alone,
          // so refuse a slug that another user's card already holds
          db.get("SELECT 1 FROM cards WHERE slug = ? AND user_id != ? LIMIT 1", [slug, finalTargetUserId], async (err, clash) => {
            if (err) return next(err);
            if (clash) {
              return res.status(409).json({ error: 'That URL is already in use. Please choose a different one.' });
            }

            // Enforce SaaS card quota for newly created cards
            try {
              const quota = await getOrgPlanAndUsage(req.user.organisationId);
              if (quota.planStatus === 'suspended') {
                return res.status(403).json({
                  error: 'Organizasyon aboneliğiniz askıya alınmış. Lütfen paket durumunuzu kontrol edin.',
                  code: 'PLAN_SUSPENDED',
                });
              }
              if (quota.cardCount >= quota.limits.cards) {
                return res.status(403).json({
                  error: `Mevcut (${quota.planRow?.name_tr || quota.planKey}) paketinizin ${quota.limits.cards} kartvizit kotası doldu. Üst pakete yükseltin.`,
                  code: 'QUOTA_EXCEEDED',
                });
              }
            } catch (qErr) {
              return next(qErr);
            }

            // Generate a short code for the new card
            ensureUniqueShortCode(db, (err, shortCode) => {
              if (err) return next(err);

              const jsonContent = JSON.stringify(sanitizedData);

              const query = `
                INSERT INTO cards (slug, user_id, short_code, data, updated_at)
                VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
                ON CONFLICT(slug, user_id) DO UPDATE SET
                  data = excluded.data,
                  short_code = COALESCE(cards.short_code, excluded.short_code),
                  updated_at = CURRENT_TIMESTAMP
              `;

              db.run(query, [slug, finalTargetUserId, shortCode, jsonContent], async function(err) {
                if (err) return next(err);
                await invalidatePreviewCache(slug, shortCode);
                res.json({ success: true, slug, shortCode });
              });
            });
          });
        }
      });
    };

    if (privacyLocked || sendDetailsLocked) {
      // Need the existing card's data to preserve locked group(s)
      db.get("SELECT data FROM cards WHERE slug = ? AND user_id = ?", [slug, finalTargetUserId], (err, existingCard) => {
        if (err) return next(err);

        let existingData = null;
        if (existingCard) {
          try {
            existingData = JSON.parse(existingCard.data);
          } catch (e) {
            existingData = null;
          }
        }

        saveCard(existingData);
      });
    } else {
      saveCard(null);
    }
    });
  };
  
  // Determine target user and proceed
  if (req.body.userId && req.user.role === 'owner') {
    // Owner wants to create card for another user - verify they're in same organization
    db.get("SELECT id, organisation_id FROM users WHERE id = ?", [req.body.userId], (err, targetUser) => {
      if (err) return next(err);
      if (!targetUser) {
        return res.status(404).json({ error: 'Target user not found' });
      }
      if (targetUser.organisation_id !== req.user.organisationId) {
        return res.status(403).json({ error: 'Cannot create card for user outside your organization' });
      }
      // Valid target user, proceed with card creation
      proceedWithCardSave(req.body.userId);
    });
  } else if (req.user.role === 'owner') {
    // Owner saving without an explicit userId. Preserve the existing card's owner so
    // a re-save (e.g. after uploading an image) doesn't silently reassign the card to
    // the owner's own account. Fall back to the current user only when no card with
    // this slug exists yet in the organisation.
    db.get(
      `SELECT c.user_id
       FROM cards c
       JOIN users u ON u.id = c.user_id
       WHERE c.slug = ? AND u.organisation_id = ?
       ORDER BY (c.user_id = ?) DESC, c.updated_at DESC
       LIMIT 1`,
      [slug, req.user.organisationId, req.user.id],
      (err, existing) => {
        if (err) return next(err);
        proceedWithCardSave(existing ? existing.user_id : req.user.id);
      }
    );
  } else {
    // Member provided userId - ignore it, they can only create for themselves
    // Or no userId provided - use current user
    proceedWithCardSave(req.user.id);
  }
});

// DELETE Card
app.delete('/api/cards/:slug', requireAuth, apiLimiter, csrfProtection, [
  slugValidation
], handleValidationErrors, async (req, res, next) => {
  const slug = req.params.slug.toLowerCase();
  // Ensure user is authenticated
  if (!req.user.id) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  if (req.user.role !== 'owner') {
    return res.status(403).json({ error: 'Kartvizit silme yetkisi yalnızca kurum yöneticisine aittir.' });
  }

  // Owners may pass ?userId= to delete another user's card within their organisation
  const requestedUserId = req.query.userId || null;
  const isOwnerDeletingForUser =
    req.user.role === 'owner' && requestedUserId && requestedUserId !== req.user.id;

  const performDelete = (targetUserId) => {
    // First, fetch the card to get short_code for cache invalidation
    db.get("SELECT short_code FROM cards WHERE slug = ? AND user_id = ?", [slug, targetUserId], (err, card) => {
      if (err) return next(err);
      if (!card) {
        return res.status(404).json({ error: 'Card not found' });
      }

      const shortCode = card.short_code;

      // Now delete the card
      db.run("DELETE FROM cards WHERE slug = ? AND user_id = ?", [slug, targetUserId], async function(err) {
        if (err) return next(err);
        if (this.changes === 0) {
          return res.status(404).json({ error: 'Card not found' });
        }

        // Invalidate cache for both slug and short_code
        await invalidatePreviewCache(slug, shortCode);

        res.json({ success: true });
      });
    });
  };

  if (isOwnerDeletingForUser) {
    // Verify the target user belongs to the same organisation (use subquery to avoid stale JWT org value)
    db.get(
      "SELECT id FROM users WHERE id = ? AND organisation_id = (SELECT organisation_id FROM users WHERE id = ?)",
      [requestedUserId, req.user.id],
      (err, user) => {
        if (err) return next(err);
        if (!user) return res.status(404).json({ error: 'User not found in your organisation' });
        performDelete(requestedUserId);
      }
    );
  } else {
    performDelete(req.user.id);
  }
});

function parseOrgSettingsRows(rows = []) {
  const settings = {};
  rows.forEach(row => {
    try {
      if (['theme_colors', 'mandatory_links', 'local_platforms', 'mini_site_services', 'mini_site_highlights', 'mini_site_socials'].includes(row.key)) {
        settings[row.key] = JSON.parse(row.value);
      } else if (row.key.startsWith('allow_') || row.key.startsWith('notify_') || row.key.startsWith('enable_') || row.key === 'kvkk_enabled' || row.key === 'mini_site_enabled') {
        settings[row.key] = row.value === 'true';
      } else {
        settings[row.key] = row.value;
      }
    } catch (e) {
      console.error(`Error parsing setting ${row.key}:`, e);
    }
  });

  if (!settings.default_organisation) settings.default_organisation = 'My Organisation';
  if (!settings.theme_colors || !Array.isArray(settings.theme_colors)) {
    settings.theme_colors = getDefaultThemeColors();
  }
  if (!settings.theme_variant) settings.theme_variant = 'kardly';
  if (!settings.default_card_style) settings.default_card_style = 'wave';
  if (!settings.company_logo_url) settings.company_logo_url = '';
  if (!settings.default_cover_url) settings.default_cover_url = '';
  if (!Array.isArray(settings.mandatory_links)) settings.mandatory_links = [];
  if (!settings.local_platforms || typeof settings.local_platforms !== 'object') settings.local_platforms = {};
  if (!settings.lead_webhook_url) settings.lead_webhook_url = '';
  if (settings.notify_leads_email === undefined) settings.notify_leads_email = true;
  if (settings.kvkk_enabled === undefined) settings.kvkk_enabled = true;
  if (!settings.kvkk_text) settings.kvkk_text = 'Kişisel verilerimin, 6698 sayılı KVKK kapsamında iletişim ve teklif/bilgilendirme süreçlerinin yürütülmesi amacıyla işlenmesini kabul ediyorum.';
  if (settings.enable_team_directory === undefined) settings.enable_team_directory = false;
  if (settings.mini_site_enabled === undefined) settings.mini_site_enabled = true;
  if (!settings.mini_site_tagline) settings.mini_site_tagline = '';
  if (!settings.mini_site_about) settings.mini_site_about = '';
  if (!Array.isArray(settings.mini_site_highlights)) settings.mini_site_highlights = [];
  if (!settings.mini_site_phone) settings.mini_site_phone = '';
  if (!settings.mini_site_whatsapp) settings.mini_site_whatsapp = '';
  if (!settings.mini_site_email) settings.mini_site_email = '';
  if (!settings.mini_site_website) settings.mini_site_website = '';
  if (!settings.mini_site_catalog_url) settings.mini_site_catalog_url = '';
  if (!settings.mini_site_booking_url) settings.mini_site_booking_url = '';
  if (!Array.isArray(settings.mini_site_services)) settings.mini_site_services = [];
  if (!settings.mini_site_socials || typeof settings.mini_site_socials !== 'object') settings.mini_site_socials = {};
  if (!settings.custom_domain) settings.custom_domain = '';
  if (!['team', 'enterprise'].includes(settings.plan)) settings.plan = 'team';
  if (!settings.plan_status) settings.plan_status = 'active';
  if (!settings.plan_billing_cycle) settings.plan_billing_cycle = 'monthly';
  if (!settings.plan_expires_at) settings.plan_expires_at = '';
  if (!settings.pending_plan) settings.pending_plan = '';
  if (settings.allow_theme_customisation === undefined) settings.allow_theme_customisation = true;
  if (settings.allow_image_customisation === undefined) settings.allow_image_customisation = true;
  if (settings.allow_links_customisation === undefined) settings.allow_links_customisation = true;
  if (settings.allow_privacy_customisation === undefined) settings.allow_privacy_customisation = true;
  if (settings.allow_send_details_customisation === undefined) settings.allow_send_details_customisation = true;

  return settings;
}

// Helper function to get organization settings
const getOrganizationSettings = (organisationId, callback) => {
  db.all("SELECT key, value FROM organisation_settings WHERE organisation_id = ?", [organisationId], (err, rows) => {
    if (err) return callback(err, null);
    callback(null, parseOrgSettingsRows(rows));
  });
};

// GET Public Settings (theme_colors, theme_variant, and default_organisation, no auth required)
// Returns settings from specified organization or default organization
// Accepts optional ?orgSlug= parameter to get settings for a specific organization
app.get('/api/settings', apiLimiter, (req, res, next) => {
  const orgSlug = req.query.orgSlug || 'default';
  
  db.all(`
    SELECT os.key, os.value 
    FROM organisation_settings os
    JOIN organisations o ON os.organisation_id = o.id
    WHERE o.slug = ? AND os.key IN ('theme_colors', 'theme_variant', 'default_card_style', 'default_organisation', 'company_logo_url', 'default_cover_url', 'mandatory_links', 'local_platforms', 'enable_team_directory', 'kvkk_enabled', 'kvkk_text', 'allow_theme_customisation', 'allow_image_customisation', 'allow_links_customisation', 'allow_privacy_customisation', 'allow_send_details_customisation')
  `, [orgSlug], (err, rows) => {
    if (err) {
      return next(err);
    }
    res.json(parseOrgSettingsRows(rows));
  });
});

// GET Settings (Admin - full settings + live usage counts)
app.get('/api/admin/settings', requireAuth, requireRole('owner'), apiLimiter, (req, res, next) => {
  if (!req.user.organisationId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  db.all("SELECT key, value FROM organisation_settings WHERE organisation_id = ?", [req.user.organisationId], async (err, rows) => {
    if (err) {
      log('GET /api/admin/settings - Database error', { error: err.message });
      return next(err);
    }
    const parsed = parseOrgSettingsRows(rows);
    try {
      const orgRow = await dbGet("SELECT slug FROM organisations WHERE id = ?", [req.user.organisationId]);
      const usage = await getOrgPlanAndUsage(req.user.organisationId);
      const pendingOrder = await dbGet(
        "SELECT * FROM subscription_orders WHERE organisation_id = ? AND status = 'pending_approval' ORDER BY created_at DESC LIMIT 1",
        [req.user.organisationId]
      );
      parsed.org_slug = orgRow?.slug || '';
      parsed.plan = usage.planKey;
      parsed.plan_status = usage.planStatus;
      parsed.plan_billing_cycle = usage.billingCycle;
      parsed.plan_expires_at = usage.expiresAt;
      parsed.pending_plan = usage.pendingPlan;
      parsed._usage = {
        cardCount: usage.cardCount,
        branchCount: usage.branchCount,
        limits: usage.limits,
      };
      parsed._pendingOrder = pendingOrder || null;
    } catch (e) {}
    res.json(parsed);
  });
});

// POST Settings (Update)
app.post('/api/admin/settings', requireAuth, requireRole('owner'), apiLimiter, csrfProtection, [
  body('default_organisation').optional().trim().isLength({ max: 200 }).withMessage('Organisation name too long'),
  body('theme_colors').optional().isArray().withMessage('Theme colors must be an array'),
  body('theme_colors.*.name').optional().trim().isLength({ max: 50 }).withMessage('Color name too long'),
  body('theme_colors.*.gradient').optional().trim().isLength({ max: 200 }).withMessage('Gradient too long'),
  body('theme_colors.*.button').optional().trim().isLength({ max: 200 }).withMessage('Button classes too long'),
  body('theme_colors.*.link').optional().trim().isLength({ max: 200 }).withMessage('Link classes too long'),
  body('theme_colors.*.text').optional().trim().isLength({ max: 200 }).withMessage('Text classes too long'),
  // Add validation for hex color properties
  body('theme_colors.*.gradientStyle').optional().trim().isLength({ max: 500 }).withMessage('Gradient style too long'),
  body('theme_colors.*.buttonStyle').optional().trim().isLength({ max: 50 }).withMessage('Button style too long'),
  body('theme_colors.*.linkStyle').optional().trim().isLength({ max: 50 }).withMessage('Link style too long'),
  body('theme_colors.*.textStyle').optional().trim().isLength({ max: 50 }).withMessage('Text style too long'),
  body('theme_colors.*.colorType').optional().isIn(['standard', 'custom']).withMessage('Invalid color type'),
  body('theme_colors.*.hexBase').optional().custom((value) => {
    if (value === null || value === undefined || value === '') return true;
    return /^#[0-9A-Fa-f]{6}$/.test(value);
  }).withMessage('Invalid hex base color'),
  body('theme_colors.*.hexSecondary').optional().custom((value) => {
    if (value === null || value === undefined || value === '') return true;
    return /^#[0-9A-Fa-f]{6}$/.test(value);
  }).withMessage('Invalid hex secondary color'),
  body('theme_colors.*.baseColor').optional().trim().isLength({ max: 50 }).withMessage('Base color too long'),
  body('theme_colors.*.secondaryColor').optional().trim().isLength({ max: 50 }).withMessage('Secondary color too long'),
  body('theme_colors.*.shade').optional().isInt({ min: 100, max: 900 }).withMessage('Invalid shade'),
  // Validation for override toggles
  body('allow_theme_customisation').optional().isBoolean().withMessage('allow_theme_customisation must be a boolean'),
  body('allow_image_customisation').optional().isBoolean().withMessage('allow_image_customisation must be a boolean'),
  body('allow_links_customisation').optional().isBoolean().withMessage('allow_links_customisation must be a boolean'),
  body('allow_privacy_customisation').optional().isBoolean().withMessage('allow_privacy_customisation must be a boolean'),
  body('allow_send_details_customisation').optional().isBoolean().withMessage('allow_send_details_customisation must be a boolean')
], handleValidationErrors, async (req, res, next) => {
  // Ensure user is authenticated and has organization
  if (!req.user.organisationId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  const { 
    default_organisation, 
    theme_colors,
    theme_variant,
    default_card_style,
    company_logo_url,
    default_cover_url,
    mandatory_links,
    local_platforms,
    lead_webhook_url,
    notify_leads_email,
    kvkk_enabled,
    kvkk_text,
    enable_team_directory,
    mini_site_enabled,
    mini_site_tagline,
    mini_site_about,
    mini_site_highlights,
    mini_site_phone,
    mini_site_whatsapp,
    mini_site_email,
    mini_site_website,
    mini_site_catalog_url,
    mini_site_booking_url,
    mini_site_services,
    mini_site_socials,
    custom_domain,
    plan,
    apply_to_existing_cards,
    primary_color_name,
    allow_theme_customisation,
    allow_image_customisation,
    allow_links_customisation,
    allow_privacy_customisation,
    allow_send_details_customisation
  } = req.body;
  
  log('POST /api/admin/settings - Received settings update', {
    organisationId: req.user.organisationId,
    default_organisation,
    allow_theme_customisation,
    allow_image_customisation,
    allow_links_customisation,
    allow_privacy_customisation,
    allow_send_details_customisation,
  theme_variant,
    theme_colors_count: theme_colors?.length
  });
  
  // Use promises to wait for all database operations to complete
  const promises = [];
  
  if (default_organisation !== undefined) {
    const sanitized = default_organisation.trim().substring(0, 200);
    promises.push(new Promise((resolve, reject) => {
      db.run(
        "INSERT INTO organisation_settings (organisation_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP) ON CONFLICT(organisation_id, key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP",
        [req.user.organisationId, 'default_organisation', sanitized],
        (err) => {
          if (err) return reject(err);
          resolve();
        }
      );
    }));
  }
  
  if (theme_colors !== undefined && Array.isArray(theme_colors)) {
    // Sanitize theme colors - preserve ALL properties, not just Tailwind classes
    const sanitized = theme_colors.map(color => {
      const sanitizedColor = {
        name: (color.name || '').trim().substring(0, 50),
        // Preserve Tailwind classes (may be null for hex colors)
        gradient: color.gradient ? (color.gradient || '').trim().substring(0, 200) : null,
        button: color.button ? (color.button || '').trim().substring(0, 200) : null,
        link: color.link ? (color.link || '').trim().substring(0, 200) : null,
        text: color.text ? (color.text || '').trim().substring(0, 200) : null,
        // Preserve hex styles (may be null for Tailwind colors)
        gradientStyle: color.gradientStyle || null,
        buttonStyle: color.buttonStyle || null,
        linkStyle: color.linkStyle || null,
        textStyle: color.textStyle || null,
        // Preserve color type and hex values
        colorType: color.colorType || null,
        hexBase: color.hexBase || null,
        hexSecondary: color.hexSecondary || null,
        // Preserve base color metadata
        baseColor: color.baseColor || null,
        secondaryColor: color.secondaryColor || null,
        shade: color.shade || null
      };
      return sanitizedColor;
    });
    
    promises.push(new Promise((resolve, reject) => {
      db.run(
        "INSERT INTO organisation_settings (organisation_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP) ON CONFLICT(organisation_id, key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP",
        [req.user.organisationId, 'theme_colors', JSON.stringify(sanitized)],
        (err) => {
          if (err) return reject(err);
          resolve();
        }
      );
    }));
  }

  if (theme_variant !== undefined) {
    const variant = typeof theme_variant === 'string' ? theme_variant.trim().substring(0, 50) : 'kardly';
    promises.push(new Promise((resolve, reject) => {
      db.run(
        "INSERT INTO organisation_settings (organisation_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP) ON CONFLICT(organisation_id, key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP",
        [req.user.organisationId, 'theme_variant', variant],
        (err) => {
          if (err) return reject(err);
          resolve();
        }
      );
    }));
  }

  if (default_card_style !== undefined) {
    const allowedStyles = ['wave', 'vip', 'bento', 'creator', 'editorial', 'modern'];
    const styleVal = allowedStyles.includes(default_card_style) ? default_card_style : 'wave';
    promises.push(new Promise((resolve, reject) => {
      db.run(
        "INSERT INTO organisation_settings (organisation_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP) ON CONFLICT(organisation_id, key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP",
        [req.user.organisationId, 'default_card_style', styleVal],
        (err) => {
          if (err) return reject(err);
          resolve();
        }
      );
    }));
  }

  if (company_logo_url !== undefined) {
    const safeLogo = sanitizeUploadUrl(company_logo_url);
    promises.push(dbRun(
      "INSERT INTO organisation_settings (organisation_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP) ON CONFLICT(organisation_id, key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP",
      [req.user.organisationId, 'company_logo_url', safeLogo]
    ));
  }

  if (default_cover_url !== undefined) {
    const safeCover = sanitizeUploadUrl(default_cover_url);
    promises.push(dbRun(
      "INSERT INTO organisation_settings (organisation_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP) ON CONFLICT(organisation_id, key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP",
      [req.user.organisationId, 'default_cover_url', safeCover]
    ));
  }

  if (mandatory_links !== undefined && Array.isArray(mandatory_links)) {
    const sanitizedMandatory = mandatory_links
      .slice(0, 10)
      .map((item, idx) => ({
        id: item.id || `org-link-${idx + 1}`,
        title: (item.title || '').trim().substring(0, 120),
        url: (item.url || '').trim().substring(0, 500),
        icon: (item.icon || 'globe').trim().substring(0, 30),
      }))
      .filter((item) => item.title && item.url && validator.isURL(item.url, { protocols: ['http', 'https'] }));

    promises.push(dbRun(
      "INSERT INTO organisation_settings (organisation_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP) ON CONFLICT(organisation_id, key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP",
      [req.user.organisationId, 'mandatory_links', JSON.stringify(sanitizedMandatory)]
    ));
  }
  
  // Save override toggles (convert boolean to "true"/"false" string for storage)
  const saveToggle = (key, value) => {
    if (value !== undefined && typeof value === 'boolean') {
      promises.push(new Promise((resolve, reject) => {
        db.run(
          "INSERT INTO organisation_settings (organisation_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP) ON CONFLICT(organisation_id, key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP",
          [req.user.organisationId, key, value ? 'true' : 'false'],
          (err) => {
            if (err) return reject(err);
            resolve();
          }
        );
      }));
    }
  };
  
  saveToggle('allow_theme_customisation', allow_theme_customisation);
  saveToggle('allow_image_customisation', allow_image_customisation);
  saveToggle('allow_links_customisation', allow_links_customisation);
  saveToggle('allow_privacy_customisation', allow_privacy_customisation);
  saveToggle('allow_send_details_customisation', allow_send_details_customisation);
  saveToggle('notify_leads_email', notify_leads_email);
  saveToggle('kvkk_enabled', kvkk_enabled);
  saveToggle('enable_team_directory', enable_team_directory);
  saveToggle('mini_site_enabled', mini_site_enabled);

  const upsertOrgSetting = (key, val) => {
    promises.push(dbRun(
      "INSERT INTO organisation_settings (organisation_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP) ON CONFLICT(organisation_id, key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP",
      [req.user.organisationId, key, val]
    ));
  };
  if (mini_site_tagline !== undefined) upsertOrgSetting('mini_site_tagline', String(mini_site_tagline || '').trim().substring(0, 220));
  if (mini_site_about !== undefined) upsertOrgSetting('mini_site_about', String(mini_site_about || '').trim().substring(0, 2000));
  if (mini_site_phone !== undefined) upsertOrgSetting('mini_site_phone', String(mini_site_phone || '').trim().substring(0, 60));
  if (mini_site_whatsapp !== undefined) upsertOrgSetting('mini_site_whatsapp', String(mini_site_whatsapp || '').trim().substring(0, 60));
  if (mini_site_email !== undefined) upsertOrgSetting('mini_site_email', String(mini_site_email || '').trim().substring(0, 150));
  const safeHttpUrl = (raw) => {
    const t = String(raw || '').trim().substring(0, 500);
    return t && validator.isURL(t, { protocols: ['http', 'https'], require_tld: false }) ? t : '';
  };
  if (mini_site_website !== undefined) upsertOrgSetting('mini_site_website', safeHttpUrl(mini_site_website));
  if (mini_site_catalog_url !== undefined) upsertOrgSetting('mini_site_catalog_url', safeHttpUrl(mini_site_catalog_url));
  if (mini_site_booking_url !== undefined) upsertOrgSetting('mini_site_booking_url', safeHttpUrl(mini_site_booking_url));
  if (Array.isArray(mini_site_highlights)) {
    const cleanHighlights = mini_site_highlights.slice(0, 6).map((h) => ({
      value: String(h?.value || '').trim().substring(0, 40),
      label: String(h?.label || '').trim().substring(0, 60),
    })).filter((h) => h.value || h.label);
    upsertOrgSetting('mini_site_highlights', JSON.stringify(cleanHighlights));
  }
  if (Array.isArray(mini_site_services)) {
    const cleanServices = mini_site_services.slice(0, 12).map((s, idx) => ({
      id: String(s?.id || `svc-${idx + 1}`).substring(0, 40),
      title: String(s?.title || '').trim().substring(0, 120),
      badge: String(s?.badge || '').trim().substring(0, 40),
      description: String(s?.description || '').trim().substring(0, 400),
      url: safeHttpUrl(s?.url || ''),
    })).filter((s) => s.title);
    upsertOrgSetting('mini_site_services', JSON.stringify(cleanServices));
  }
  if (mini_site_socials && typeof mini_site_socials === 'object') {
    const cleanSocials = {};
    for (const k of ['instagram', 'linkedin', 'youtube', 'facebook', 'x']) {
      if (mini_site_socials[k]) cleanSocials[k] = safeHttpUrl(mini_site_socials[k]);
    }
    upsertOrgSetting('mini_site_socials', JSON.stringify(cleanSocials));
  }
  if (local_platforms && typeof local_platforms === 'object') {
    const cleanPlatforms = {};
    for (const k of ['trendyol', 'hepsiburada', 'sahibinden', 'getircarsi', 'yemeksepeti', 'bionluk', 'armut']) {
      const safe = safeHttpUrl(local_platforms[k]);
      if (safe) cleanPlatforms[k] = safe;
    }
    upsertOrgSetting('local_platforms', JSON.stringify(cleanPlatforms));
  }

  if (kvkk_text !== undefined) {
    const cleanKvkk = typeof kvkk_text === 'string' ? kvkk_text.trim().substring(0, 1000) : '';
    promises.push(dbRun(
      "INSERT INTO organisation_settings (organisation_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP) ON CONFLICT(organisation_id, key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP",
      [req.user.organisationId, 'kvkk_text', cleanKvkk]
    ));
  }

  if (custom_domain !== undefined) {
    const cleanDomain = typeof custom_domain === 'string'
      ? custom_domain.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/:\d+$/, '').replace(/[^a-z0-9.-]/g, '').replace(/^\.+|\.+$/g, '').substring(0, 150)
      : '';
    if (cleanDomain && (RESERVED_CUSTOM_DOMAINS.has(cleanDomain) || !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(cleanDomain))) {
      return res.status(400).json({ error: 'Geçersiz veya platforma ayrılmış bir alan adı girdiniz (örn. kart.firmaniz.com).' });
    }
    promises.push((async () => {
      if (cleanDomain) {
        const dup = await dbGet(
          "SELECT organisation_id FROM organisation_settings WHERE key = 'custom_domain' AND LOWER(value) = ? AND organisation_id != ? LIMIT 1",
          [cleanDomain, req.user.organisationId]
        );
        if (dup) {
          const dupErr = new Error('Bu özel alan adı başka bir kurum tarafından kullanılıyor.');
          dupErr.status = 409;
          throw dupErr;
        }
      }
      await dbRun(
        "INSERT INTO organisation_settings (organisation_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP) ON CONFLICT(organisation_id, key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP",
        [req.user.organisationId, 'custom_domain', cleanDomain]
      );
    })());
  }

  // Note: Subscription plan changes require checkout payment (/api/billing/checkout) or Super Admin assignment.

  if (lead_webhook_url !== undefined) {
    const rawWebhook = typeof lead_webhook_url === 'string' ? lead_webhook_url.trim().substring(0, 500) : '';
    let safeWebhook = '';
    if (rawWebhook) {
      const check = await validatePublicWebhookUrl(rawWebhook);
      if (!check.ok) {
        return res.status(400).json({ error: check.error });
      }
      safeWebhook = check.url;
    }
    promises.push(dbRun(
      "INSERT INTO organisation_settings (organisation_id, key, value, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP) ON CONFLICT(organisation_id, key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP",
      [req.user.organisationId, 'lead_webhook_url', safeWebhook]
    ));
  }
  
  // Wait for all database operations to complete before sending response
  Promise.all(promises)
    .then(async () => {
      let updatedCardsCount = 0;
      if (apply_to_existing_cards === true) {
        const allowedStyles = ['wave', 'vip', 'bento', 'creator', 'editorial', 'modern'];
        const targetStyle = allowedStyles.includes(default_card_style) ? default_card_style : null;
        const targetColor = (typeof primary_color_name === 'string' && primary_color_name.trim())
          ? primary_color_name.trim().substring(0, 50)
          : (Array.isArray(theme_colors) && theme_colors[0]?.name ? theme_colors[0].name : null);
        const targetOrg = typeof default_organisation === 'string' ? default_organisation.trim().substring(0, 200) : null;

        const orgCards = await new Promise((resolve, reject) => {
          db.all(
            "SELECT slug, user_id, data FROM cards WHERE user_id IN (SELECT id FROM users WHERE organisation_id = ?)",
            [req.user.organisationId],
            (err, rows) => (err ? reject(err) : resolve(rows || []))
          );
        });

        for (const row of orgCards) {
          try {
            const parsed = JSON.parse(row.data || '{}');
            if (!parsed.personal) parsed.personal = {};
            if (!parsed.theme) parsed.theme = {};
            if (targetOrg !== null && targetOrg !== '') parsed.personal.company = targetOrg;
            if (targetStyle) parsed.theme.style = targetStyle;
            if (targetColor) parsed.theme.color = targetColor;
            await dbRun(
              "UPDATE cards SET data = ?, updated_at = CURRENT_TIMESTAMP WHERE slug = ? AND user_id = ?",
              [JSON.stringify(parsed), row.slug, row.user_id]
            );
            updatedCardsCount++;
          } catch (parseErr) {
            log('POST /api/admin/settings - Skipping malformed card JSON during bulk apply', { slug: row.slug });
          }
        }
      }

      log('POST /api/admin/settings - Successfully saved all settings', {
        organisationId: req.user.organisationId,
        promisesCompleted: promises.length,
        updatedCardsCount
      });
      res.json({ success: true, updatedCardsCount });
    })
    .catch((err) => {
      if (err && err.status) {
        return res.status(err.status).json({ error: err.message });
      }
      log('POST /api/admin/settings - Error saving settings', { error: err.message, stack: err.stack });
      next(err);
    });
});

// Verify custom CNAME / DNS configuration for the organization's white-label domain
app.get('/api/admin/domain-status', requireAuth, requireRole('owner'), apiLimiter, async (req, res, next) => {
  try {
    let domain = String(req.query.domain || '')
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '')
      .replace(/:\d+$/, '')
      .replace(/[^a-z0-9.-]/g, '');
    if (!domain) {
      const saved = await dbGet(
        "SELECT value FROM organisation_settings WHERE organisation_id = ? AND key = 'custom_domain' LIMIT 1",
        [req.user.organisationId]
      );
      domain = (saved?.value || '').trim().toLowerCase();
    }
    if (!domain) {
      return res.status(400).json({ error: 'Önce kontrol edilecek özel alan adını girin.' });
    }
    if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(domain)) {
      return res.status(400).json({ error: 'Geçersiz alan adı formatı.' });
    }

    let expectedTarget = 'kardly.site';
    try {
      const parsedApp = new URL(APP_URL);
      if (parsedApp.hostname && parsedApp.hostname !== 'localhost' && parsedApp.hostname !== '127.0.0.1') {
        expectedTarget = parsedApp.hostname.toLowerCase();
      }
    } catch (e) {}

    const withTimeout = (p, ms = 4000) => Promise.race([
      p,
      new Promise((_, reject) => setTimeout(() => reject(new Error('DNS_TIMEOUT')), ms))
    ]);

    const [cnameRes, domainARes, expectedARes] = await Promise.allSettled([
      withTimeout(dnsPromises.resolveCname(domain)),
      withTimeout(dnsPromises.resolve4(domain)),
      withTimeout(dnsPromises.resolve4(expectedTarget)),
    ]);

    const cnameTargets = cnameRes.status === 'fulfilled'
      ? (cnameRes.value || []).map((c) => String(c).toLowerCase().replace(/\.$/, ''))
      : [];
    const resolvedIps = domainARes.status === 'fulfilled' ? (domainARes.value || []) : [];
    const expectedIps = expectedARes.status === 'fulfilled' ? (expectedARes.value || []) : [];

    const cnameMatched = cnameTargets.some((t) => t === expectedTarget || t.endsWith(`.${expectedTarget}`));
    const ipMatched = resolvedIps.length > 0 && expectedIps.length > 0 && resolvedIps.some((ip) => expectedIps.includes(ip));
    const dnsVerified = Boolean(cnameMatched || ipMatched);

    let status = 'unconfigured';
    let message = `${domain} için henüz ${expectedTarget} adresine yönlenen bir CNAME veya IP kaydı bulunamadı.`;
    if (dnsVerified) {
      status = 'verified';
      message = cnameMatched
        ? `Harika! ${domain} CNAME kaydı doğru şekilde ${cnameTargets[0]} adresine yönleniyor.`
        : `Doğrulandı! ${domain} (${resolvedIps[0]}) sunucu IP adresi ile eşleşiyor (Cloudflare/A kaydı).`;
    } else if (cnameTargets.length > 0 || resolvedIps.length > 0) {
      status = 'mismatch';
      const found = cnameTargets.length > 0 ? `CNAME: ${cnameTargets.join(', ')}` : `IP: ${resolvedIps.join(', ')}`;
      message = `${domain} şu anda farklı bir hedefe (${found}) yönleniyor. Lütfen CNAME değerini ${expectedTarget} olarak güncelleyin.`;
    }

    res.json({
      domain,
      expectedTarget,
      cnameTargets,
      resolvedIps,
      expectedIps,
      dnsVerified,
      status,
      message,
    });
  } catch (err) {
    next(err);
  }
});

// --- USER MANAGEMENT ENDPOINTS (Owners only) ---

// GET All Users in Organization (with verification badge & card count)
app.get('/api/admin/users', requireAuth, requireRole('owner'), apiLimiter, (req, res, next) => {
  if (!req.user.organisationId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  db.all(
    `SELECT u.id, u.email, u.role, u.email_verified, u.created_at,
            (SELECT COUNT(*) FROM cards c WHERE c.user_id = u.id) AS card_count
     FROM users u
     WHERE u.organisation_id = ?
     ORDER BY u.created_at DESC`,
    [req.user.organisationId],
    (err, rows) => {
      if (err) return next(err);
      res.json(rows);
    }
  );
});

// POST Create User (Manual creation by owner)
app.post('/api/admin/users', requireAuth, requireRole('owner'), apiLimiter, csrfProtection, [
  body('email').custom((value) => {
    if (isValidEmail(value)) return true;
    throw new Error('Valid email required');
  }),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('role').isIn(['owner', 'member']).withMessage('Role must be owner or member')
], handleValidationErrors, async (req, res, next) => {
  if (!req.user.organisationId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  const { email, password, role } = req.body;
  
  // Check if email already exists
  db.get("SELECT id FROM users WHERE email = ?", [email.toLowerCase()], async (err, existingUser) => {
    if (err) return next(err);
    if (existingUser) {
      return res.status(400).json({ error: 'Bu e-posta adresiyle kayıtlı bir kullanıcı zaten mevcut.' });
    }

    // Check if ACTIVE invitation exists (pending/sent, not expired)
    db.get(
      "SELECT id, status FROM invitations WHERE email = ? AND organisation_id = ? AND status IN ('pending', 'sent') AND expires_at > datetime('now')",
      [email.toLowerCase(), req.user.organisationId],
      (err, existingInvitation) => {
        if (err) return next(err);
        if (existingInvitation) {
          return res.status(400).json({
            error: 'An active invitation already exists for this email. Please wait for the user to accept the invitation or delete it first.',
            invitationStatus: existingInvitation.status
          });
        }

        // Create user (owner or member) - no restriction on creating members
        // Owners can always create members regardless of how many owners exist
        const userId = require('crypto').randomUUID();
        bcrypt.hash(password, 10, (err, passwordHash) => {
          if (err) return next(err);

          db.run(
            "INSERT INTO users (id, email, password_hash, organisation_id, role, email_verified) VALUES (?, ?, ?, ?, ?, ?)",
            [userId, email.toLowerCase(), passwordHash, req.user.organisationId, role, 0],
            (err) => {
              if (err) return next(err);
              logAudit('admin.user_created', 'user', userId, { email: email.toLowerCase(), role }, req.user.id, req.user.organisationId).catch(() => {});
              res.json({ success: true, userId, email: email.toLowerCase(), role });
            }
          );
        });
      }
    );
  });
});

// PATCH Update User Role
app.patch('/api/admin/users/:userId', requireAuth, requireRole('owner'), apiLimiter, csrfProtection, [
  param('userId').isUUID().withMessage('Invalid user ID'),
  body('role').isIn(['owner', 'member']).withMessage('Role must be owner or member')
], handleValidationErrors, async (req, res, next) => {
  if (!req.user.organisationId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  const { userId } = req.params;
  const { role } = req.body;
  
  // Cannot change own role
  if (userId === req.user.id) {
    return res.status(400).json({ error: 'Cannot change your own role' });
  }
  
  // Verify user is in same organization
  db.get("SELECT id, email, role FROM users WHERE id = ? AND organisation_id = ?", [userId, req.user.organisationId], (err, user) => {
    if (err) return next(err);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // If changing from owner to member, check if this is the last owner
    if (user.role === 'owner' && role === 'member') {
      db.get("SELECT COUNT(*) as count FROM users WHERE organisation_id = ? AND role = 'owner'", [req.user.organisationId], (err, ownerCount) => {
        if (err) return next(err);
        if (ownerCount.count === 1) {
          return res.status(400).json({ error: 'Cannot remove last owner from organization' });
        }
        
        // Update role
        db.run("UPDATE users SET role = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [role, userId], (err) => {
          if (err) return next(err);
          logAudit('admin.user_role_updated', 'user', userId, { email: user.email, fromRole: user.role, toRole: role }, req.user.id, req.user.organisationId).catch(() => {});
          res.json({ success: true });
        });
      });
    } else {
      // Update role
      db.run("UPDATE users SET role = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [role, userId], (err) => {
        if (err) return next(err);
        logAudit('admin.user_role_updated', 'user', userId, { email: user.email, fromRole: user.role, toRole: role }, req.user.id, req.user.organisationId).catch(() => {});
        res.json({ success: true });
      });
    }
  });
});

// PATCH Set Temporary Password for an Organization User (Owners only; invalidates active sessions)
app.patch('/api/admin/users/:userId/password', requireAuth, requireRole('owner'), apiLimiter, csrfProtection, [
  param('userId').isUUID().withMessage('Invalid user ID'),
  body('newPassword').isLength({ min: 8, max: 128 }).withMessage('Şifre en az 8 karakter olmalıdır'),
], handleValidationErrors, async (req, res, next) => {
  try {
    if (!req.user.organisationId) return res.status(401).json({ error: 'Unauthorized' });
    const target = await dbGet(
      "SELECT id, email, is_super_admin FROM users WHERE id = ? AND organisation_id = ?",
      [req.params.userId, req.user.organisationId]
    );
    if (!target) return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    if (target.is_super_admin === 1 && !req.user.isSuperAdmin) {
      return res.status(403).json({ error: 'Süper Admin hesabının şifresi değiştirilemez.' });
    }
    const passwordHash = await bcrypt.hash(req.body.newPassword, 10);
    await dbRun(
      "UPDATE users SET password_hash = ?, token_version = COALESCE(token_version, 0) + 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [passwordHash, target.id]
    );
    logAudit('admin.user_password_reset', 'user', target.id, { email: target.email }, req.user.id, req.user.organisationId).catch(() => {});
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// GET Scoped Audit Logs for Organization (Owners only)
app.get('/api/admin/audit-logs', requireAuth, requireRole('owner'), apiLimiter, async (req, res, next) => {
  try {
    if (!req.user.organisationId) return res.status(401).json({ error: 'Unauthorized' });
    const rows = await dbAll(
      `SELECT a.id, a.event_type, a.entity_type, a.entity_id, a.entity_data, a.performed_at AS created_at,
              u.email AS actor_email
       FROM audit_log a
       LEFT JOIN users u ON a.performed_by = u.id
       WHERE a.organisation_id = ?
       ORDER BY a.performed_at DESC
       LIMIT 60`,
      [req.user.organisationId]
    );
    res.json(rows.map((r) => {
      let data = {};
      try { data = JSON.parse(r.entity_data || '{}'); } catch {}
      return { ...r, details: data };
    }));
  } catch (err) {
    next(err);
  }
});

// DELETE Remove User from Organization (Hard Delete with Cascade)
app.delete('/api/admin/users/:userId', requireAuth, requireRole('owner'), apiLimiter, csrfProtection, [
  param('userId').isUUID().withMessage('Invalid user ID')
], handleValidationErrors, async (req, res, next) => {
  if (!req.user.organisationId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { userId } = req.params;

  // Cannot delete yourself
  if (userId === req.user.id) {
    return res.status(400).json({ error: 'Cannot delete yourself' });
  }

  try {
    // Verify user is in same organization and get their info
    const user = await new Promise((resolve, reject) => {
      db.get("SELECT id, email, role, organisation_id FROM users WHERE id = ? AND organisation_id = ?",
        [userId, req.user.organisationId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // If deleting owner, check if this is the last owner
    if (user.role === 'owner') {
      const ownerCount = await new Promise((resolve, reject) => {
        db.get("SELECT COUNT(*) as count FROM users WHERE organisation_id = ? AND role = 'owner'",
          [req.user.organisationId],
          (err, row) => {
            if (err) reject(err);
            else resolve(row);
          }
        );
      });

      if (ownerCount.count === 1) {
        return res.status(400).json({ error: 'Cannot delete last owner from organization' });
      }
    }

    // Capture snapshot of user and their cards for audit
    const cards = await new Promise((resolve, reject) => {
      db.all("SELECT * FROM cards WHERE user_id = ?", [userId], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });

    const userSettings = await new Promise((resolve, reject) => {
      db.get("SELECT * FROM user_settings WHERE user_id = ?", [userId], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    // Log to audit before deletion
    await logAudit(
      'user_deleted',
      'user',
      userId,
      {
        user: user,
        cards: cards,
        settings: userSettings,
        card_count: cards.length
      },
      req.user.id,
      req.user.organisationId
    );

    // TRUE HARD DELETE - foreign keys will CASCADE to all child records
    // This will automatically delete:
    // - cards (ON DELETE CASCADE)
    // - user_settings (ON DELETE CASCADE)
    // - password_reset_tokens (ON DELETE CASCADE)
    // - email_verification_tokens (ON DELETE CASCADE)
    // - invitations where user is inviter (ON DELETE CASCADE)
    await new Promise((resolve, reject) => {
      db.run("DELETE FROM users WHERE id = ?", [userId], (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    console.log(`[USER DELETED] User ${user.email} deleted by ${req.user.email}, ${cards.length} cards cascaded`);

    res.json({
      success: true,
      deletedCards: cards.length
    });

  } catch (err) {
    console.error('[USER DELETE ERROR]', err);
    next(err);
  }
});

// --- INVITATION ENDPOINTS ---

// POST Create and Send Invitation
app.post('/api/admin/invitations', requireAuth, requireRole('owner'), apiLimiter, csrfProtection, [
  body('email').custom((value) => {
    if (isValidEmail(value)) return true;
    throw new Error('Valid email required');
  }),
  body('role').isIn(['owner', 'member']).withMessage('Role must be owner or member')
], handleValidationErrors, async (req, res, next) => {
  if (!req.user.organisationId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { email, role } = req.body;
  const emailLower = email.toLowerCase();

  try {
    // Check if user already exists
    const existingUser = await new Promise((resolve, reject) => {
      db.get("SELECT id FROM users WHERE email = ?", [emailLower], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    if (existingUser) {
      return res.status(400).json({ error: 'Bu e-posta adresiyle kayıtlı bir kullanıcı zaten mevcut.' });
    }

    // Check if ACTIVE invitation exists (pending/sent, not expired)
    // NOTE: This allows retries after failed/expired invitations
    const existingInvitation = await new Promise((resolve, reject) => {
      db.get(
        "SELECT id, status FROM invitations WHERE email = ? AND organisation_id = ? AND status IN ('pending', 'sent') AND expires_at > datetime('now')",
        [emailLower, req.user.organisationId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    if (existingInvitation) {
      return res.status(400).json({
        error: 'Active invitation already exists for this email',
        status: existingInvitation.status
      });
    }

    // Generate secure token
    const token = require('crypto').randomBytes(32).toString('hex');
    const invitationId = require('crypto').randomUUID();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    // Create invitation with status='pending' first
    await new Promise((resolve, reject) => {
      db.run(
        "INSERT INTO invitations (id, organisation_id, email, token, role, invited_by, expires_at, status) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')",
        [invitationId, req.user.organisationId, emailLower, token, role, req.user.id, expiresAt.toISOString()],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    // Get organization name for email
    const org = await new Promise((resolve, reject) => {
      db.get("SELECT name FROM organisations WHERE id = ?", [req.user.organisationId], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
    const orgName = org ? org.name : 'Organization';

    // Attempt to send email using live SMTP config (DB + .env)
    const mailer = await getActiveMailTransport();
    let emailStatus = mailer.configured ? 'sent' : 'pending';
    let emailError = mailer.configured ? null : 'SMTP is not configured';

    try {
      if (mailer.transporter) {
        const invitationUrl = `${APP_URL}/invite/${token}`;
        const safeOrgName = escapeXml(orgName);
        const safeInviteUrl = escapeXml(invitationUrl);
        const emailHtml = `
          <h2>${safeOrgName} ekibine davet edildiniz</h2>
          <p>Kardly.site üzerinde ${safeOrgName} kurumuna katılmaya davet edildiniz. Daveti kabul edip hesabınızı oluşturmak için aşağıdaki bağlantıya tıklayın.</p>
          <p><a href="${safeInviteUrl}" style="background-color: #F43F7A; color: white; padding: 10px 20px; text-decoration: none; border-radius: 8px; display: inline-block;">Daveti Kabul Et</a></p>
          <p>Bu davetiye 7 gün içinde sona erecektir.</p>
          <p>Bu davetiyeyi beklemiyorsanız bu e-postayı güvenle yok sayabilirsiniz.</p>
        `;
        const emailText = `Kardly.site üzerinde ${orgName} kurumuna davet edildiniz. Katılmak için ziyaret edin: ${invitationUrl} (7 gün geçerlidir).`;

        await mailer.transporter.sendMail({
          from: mailer.from,
          to: emailLower,
          subject: `${orgName} — Kardly.site Ekip Davetiyesi`,
          text: emailText,
          html: emailHtml
        });
      }
    } catch (emailErr) {
      console.error('Failed to send invitation email:', emailErr);
      emailStatus = 'failed';
      emailError = emailErr.message;
    }

    // Update invitation status
    await new Promise((resolve, reject) => {
      db.run(
        "UPDATE invitations SET status = ? WHERE id = ?",
        [emailStatus, invitationId],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    // Log audit event
    await logAudit(
      'invitation_created',
      'invitation',
      invitationId,
      { email: emailLower, role, status: emailStatus },
      req.user.id,
      req.user.organisationId
    );

    // Return success with status info
    res.json({
      success: true,
      invitationId,
      expiresAt: expiresAt.toISOString(),
      status: emailStatus,
      ...(emailStatus !== 'sent' && {
        // Returned so the admin can share the link manually when email was not delivered
        invitationUrl: `${APP_URL}/invite/${token}`,
        warning: emailStatus === 'pending'
          ? 'Davetiye oluşturuldu! SMTP e-posta ayarı yapılmadığı için otomatik mail gönderilmedi; alttaki davet linkini kopyalayıp çalışana iletebilirsiniz.'
          : `Davetiye oluşturuldu ancak e-posta gönderilemedi (${emailError || 'SMTP bağlantısı zaman aşımı'}). Alttaki davet linkini kopyalayıp doğrudan paylaşabilirsiniz.`
      })
    });

  } catch (err) {
    next(err);
  }
});

// GET Invitation Details (Public)
app.get('/api/invitations/:token', publicReadLimiter, [
  param('token').isLength({ min: 64, max: 64 }).withMessage('Invalid invitation token')
], handleValidationErrors, async (req, res, next) => {
  const { token } = req.params;
  
  db.get(
    "SELECT i.id, i.email, i.role, i.expires_at, i.accepted_at, o.name as organization_name FROM invitations i JOIN organisations o ON i.organisation_id = o.id WHERE i.token = ?",
    [token],
    (err, invitation) => {
      if (err) return next(err);
      if (!invitation) {
        return res.status(404).json({ error: 'Invitation not found' });
      }
      if (invitation.accepted_at) {
        return res.status(400).json({ error: 'Invitation has already been accepted' });
      }
      if (new Date(invitation.expires_at) < new Date()) {
        return res.status(400).json({ error: 'Davetiyenin süresi dolmuş.' });
      }
      res.json({
        email: invitation.email,
        role: invitation.role,
        organisationName: invitation.organization_name,
        expiresAt: invitation.expires_at
      });
    }
  );
});

// POST Accept Invitation
app.post('/api/invitations/:token/accept', publicReadLimiter, [
  param('token').isLength({ min: 64, max: 64 }).withMessage('Invalid invitation token'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
], handleValidationErrors, async (req, res, next) => {
  const { token } = req.params;
  const { password } = req.body;
  
  // Get invitation
  db.get(
    "SELECT * FROM invitations WHERE token = ?",
    [token],
    async (err, invitation) => {
      if (err) return next(err);
      if (!invitation) {
        return res.status(404).json({ error: 'Invitation not found' });
      }
      if (invitation.accepted_at) {
        return res.status(400).json({ error: 'Invitation has already been accepted' });
      }
      if (new Date(invitation.expires_at) < new Date()) {
        return res.status(400).json({ error: 'Davetiyenin süresi dolmuş.' });
      }
      
      // Check if user already exists
      db.get("SELECT id FROM users WHERE email = ?", [invitation.email], async (err, existingUser) => {
        if (err) return next(err);
        if (existingUser) {
          return res.status(400).json({ error: 'Bu e-posta adresiyle kayıtlı bir kullanıcı zaten mevcut.' });
        }
        
        // Create user
        const userId = require('crypto').randomUUID();
        const passwordHash = await bcrypt.hash(password, 10);
        
        db.run(
          "INSERT INTO users (id, email, password_hash, organisation_id, role, email_verified) VALUES (?, ?, ?, ?, ?, ?)",
          [userId, invitation.email, passwordHash, invitation.organisation_id, invitation.role, 0],
          (err) => {
            if (err) return next(err);
            
            // Mark invitation as accepted
            db.run(
              "UPDATE invitations SET accepted_at = CURRENT_TIMESTAMP, status = 'accepted' WHERE id = ?",
              [invitation.id],
              async (err) => {
                if (err) {
                  console.error('Failed to mark invitation as accepted:', err);
                  // Don't fail the request
                } else {
                  // Log audit event for invitation acceptance
                  try {
                    await logAudit(
                      'invitation_accepted',
                      'invitation',
                      invitation.id,
                      { email: invitation.email, role: invitation.role },
                      userId,
                      invitation.organisation_id
                    );
                  } catch (auditErr) {
                    console.error('Failed to log invitation acceptance audit:', auditErr);
                    // Don't fail the request if audit logging fails
                  }
                }
                
                // Claim any pre-created org cards (e.g. from Bulk CSV import) matching the invited email
                try {
                  const orgCards = await dbAll(
                    "SELECT c.slug, c.user_id, c.data FROM cards c JOIN users u ON c.user_id = u.id WHERE u.organisation_id = ?",
                    [invitation.organisation_id]
                  );
                  for (const oc of orgCards) {
                    try {
                      const parsed = JSON.parse(oc.data || '{}');
                      if ((parsed.contact?.email || '').trim().toLowerCase() === invitation.email.toLowerCase() && oc.user_id !== userId) {
                        await dbRun("UPDATE cards SET user_id = ? WHERE slug = ? AND user_id = ?", [userId, oc.slug, oc.user_id]);
                        await dbRun("UPDATE leads SET card_user_id = ? WHERE card_slug = ? AND organisation_id = ?", [userId, oc.slug, invitation.organisation_id]);
                        await dbRun("UPDATE card_events SET card_user_id = ? WHERE card_slug = ? AND organisation_id = ?", [userId, oc.slug, invitation.organisation_id]);
                      }
                    } catch (e) {}
                  }
                } catch (claimErr) {}

                // Generate JWT token
                const jwtToken = jwt.sign(
                  {
                    user_id: userId,
                    organisation_id: invitation.organisation_id,
                    role: invitation.role,
                    tv: 0
                  },
                  JWT_SECRET,
                  { expiresIn: JWT_EXPIRES_IN }
                );
                
                // Set httpOnly cookie
                res.cookie('authToken', jwtToken, {
                  httpOnly: true,
                  secure: NODE_ENV === 'production',
                  sameSite: 'strict',
                  maxAge: 24 * 60 * 60 * 1000 // 24 hours
                });
                
                res.json({ success: true, userId, email: invitation.email, role: invitation.role });
              }
            );
          }
        );
      });
    }
  );
});

// --- INVITATION MANAGEMENT ENDPOINTS ---

// GET List all invitations for organization
app.get('/api/admin/invitations', requireAuth, requireRole('owner'), apiLimiter, (req, res, next) => {
  if (!req.user.organisationId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  db.all(
    `SELECT
      i.id,
      i.email,
      i.role,
      i.status,
      i.created_at,
      i.expires_at,
      i.accepted_at,
      i.token,
      u.email as invited_by_email
    FROM invitations i
    LEFT JOIN users u ON i.invited_by = u.id
    WHERE i.organisation_id = ?
    ORDER BY i.created_at DESC`,
    [req.user.organisationId],
    (err, invitations) => {
      if (err) return next(err);
      // invitationUrl lets owners copy a pending invitation link when no email could be sent
      res.json({
        invitations: invitations.map(({ token, ...invitation }) => ({
          ...invitation,
          invitationUrl: token ? `${APP_URL}/invite/${token}` : null
        }))
      });
    }
  );
});

// DELETE Cancel invitation
app.delete('/api/admin/invitations/:invitationId', requireAuth, requireRole('owner'), apiLimiter, csrfProtection, [
  param('invitationId').isUUID().withMessage('Invalid invitation ID')
], handleValidationErrors, async (req, res, next) => {
  if (!req.user.organisationId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { invitationId } = req.params;

  try {
    // Verify invitation belongs to organization
    const invitation = await new Promise((resolve, reject) => {
      db.get(
        "SELECT id, email, status, accepted_at FROM invitations WHERE id = ? AND organisation_id = ?",
        [invitationId, req.user.organisationId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    if (!invitation) {
      return res.status(404).json({ error: 'Invitation not found' });
    }

    // Don't allow deletion of accepted invitations (for audit trail)
    if (invitation.accepted_at) {
      return res.status(400).json({ error: 'Cannot delete accepted invitation' });
    }

    // Log audit before deletion
    await logAudit(
      'invitation_deleted',
      'invitation',
      invitationId,
      { email: invitation.email, status: invitation.status },
      req.user.id,
      req.user.organisationId
    );

    // Delete invitation
    await new Promise((resolve, reject) => {
      db.run("DELETE FROM invitations WHERE id = ?", [invitationId], (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    res.json({ success: true });

  } catch (err) {
    next(err);
  }
});

// POST Retry sending failed invitation
app.post('/api/admin/invitations/:invitationId/retry', requireAuth, requireRole('owner'), apiLimiter, csrfProtection, [
  param('invitationId').isUUID().withMessage('Invalid invitation ID')
], handleValidationErrors, async (req, res, next) => {
  if (!req.user.organisationId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { invitationId } = req.params;

  try {
    // Get invitation
    const invitation = await new Promise((resolve, reject) => {
      db.get(
        `SELECT i.*, o.name as org_name
         FROM invitations i
         JOIN organisations o ON i.organisation_id = o.id
         WHERE i.id = ? AND i.organisation_id = ?`,
        [invitationId, req.user.organisationId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    if (!invitation) {
      return res.status(404).json({ error: 'Invitation not found' });
    }

    // Only allow retry for failed or pending invitations
    if (invitation.status !== 'failed' && invitation.status !== 'pending') {
      return res.status(400).json({ error: `Cannot retry invitation with status: ${invitation.status}` });
    }

    // Check if expired
    if (new Date(invitation.expires_at) < new Date()) {
      return res.status(400).json({ error: 'Davetiyenin süresi dolmuş. Lütfen eski davetiyeyi silip yenisini oluşturun.' });
    }

    // Attempt to send email using live SMTP config
    const mailer = await getActiveMailTransport();
    let emailStatus = mailer.configured ? 'sent' : 'pending';
    let emailError = mailer.configured ? null : 'SMTP is not configured';

    try {
      if (mailer.transporter) {
        const invitationUrl = `${APP_URL}/invite/${invitation.token}`;
        const safeOrgName = escapeXml(invitation.org_name);
        const safeInviteUrl = escapeXml(invitationUrl);
        const emailHtml = `
          <h2>${safeOrgName} ekibine davet edildiniz</h2>
          <p>Kardly.site üzerinde ${safeOrgName} kurumuna katılmaya davet edildiniz. Daveti kabul edip hesabınızı oluşturmak için aşağıdaki bağlantıya tıklayın.</p>
          <p><a href="${safeInviteUrl}" style="background-color: #F43F7A; color: white; padding: 10px 20px; text-decoration: none; border-radius: 8px; display: inline-block;">Daveti Kabul Et</a></p>
          <p>Bu davetiye 7 gün içinde sona erecektir.</p>
          <p>Bu davetiyeyi beklemiyorsanız bu e-postayı güvenle yok sayabilirsiniz.</p>
        `;
        const emailText = `Kardly.site üzerinde ${invitation.org_name} kurumuna davet edildiniz. Katılmak için ziyaret edin: ${invitationUrl} (7 gün geçerlidir).`;

        await mailer.transporter.sendMail({
          from: mailer.from,
          to: invitation.email,
          subject: `${invitation.org_name} — Kardly.site Ekip Davetiyesi`,
          text: emailText,
          html: emailHtml
        });
      }
    } catch (emailErr) {
      console.error('Failed to send invitation email:', emailErr);
      emailStatus = 'failed';
      emailError = emailErr.message;
    }

    // Update invitation status
    await new Promise((resolve, reject) => {
      db.run(
        "UPDATE invitations SET status = ? WHERE id = ?",
        [emailStatus, invitationId],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    // Log audit
    await logAudit(
      'invitation_retry',
      'invitation',
      invitationId,
      { email: invitation.email, new_status: emailStatus },
      req.user.id,
      req.user.organisationId
    );

    res.json({
      success: emailStatus === 'sent',
      status: emailStatus,
      ...(emailStatus === 'pending' && { error: 'SMTP e-posta ayarı yapılmadığı için mail gönderilmedi.' }),
      ...(emailStatus === 'failed' && { error: 'E-posta gönderilemedi. Lütfen Süper Admin -> SMTP ayarlarını kontrol edin.' })
    });

  } catch (err) {
    next(err);
  }
});

// --- PASSWORD RESET ENDPOINTS ---

// POST Forgot Password (Request password reset)
app.post('/api/auth/forgot-password', authSensitiveLimiter, [
  body('email').custom((value) => {
    if (isValidEmail(value)) return true;
    throw new Error('Valid email required');
  })
], handleValidationErrors, async (req, res, next) => {
  const { email } = req.body;
  const emailLower = email.toLowerCase();
  
  // Find user by email
  db.get("SELECT id, email FROM users WHERE email = ?", [emailLower], async (err, user) => {
    if (err) return next(err);
    
    // Always return success (don't reveal if email exists)
    if (!user) {
      return res.json({ success: true, message: 'If an account exists with this email, a password reset link has been sent' });
    }
    
    // Generate secure token
    const token = require('crypto').randomBytes(32).toString('hex');
    const tokenId = require('crypto').randomUUID();
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 1); // 1 hour expiry
    
    // Delete any existing unused tokens for this user
    db.run("DELETE FROM password_reset_tokens WHERE user_id = ? AND used_at IS NULL", [user.id], (err) => {
      if (err) {
        console.error('Error deleting old tokens:', err);
        // Continue anyway
      }
      
      // Create password reset token
      db.run(
        "INSERT INTO password_reset_tokens (id, user_id, token, expires_at) VALUES (?, ?, ?, ?)",
        [tokenId, user.id, token, expiresAt.toISOString()],
        async (err) => {
          if (err) return next(err);
          
          // Send password reset email
          const resetUrl = `${APP_URL}/reset-password/${token}`;
          const emailHtml = `
            <h2>Şifre Sıfırlama Talebi</h2>
            <p>Kardly.site hesabınız için şifre sıfırlama talebinde bulundunuz. Yeni şifrenizi belirlemek için aşağıdaki bağlantıya tıklayın:</p>
            <p><a href="${resetUrl}" style="background-color: #F43F7A; color: white; padding: 10px 20px; text-decoration: none; border-radius: 8px; display: inline-block;">Şifremi Sıfırla</a></p>
            <p>Bu bağlantı 1 saat içinde sona erecektir.</p>
            <p>Bu talebi siz oluşturmadıysanız bu e-postayı güvenle yok sayabilirsiniz.</p>
          `;
          const emailText = `Kardly.site şifre sıfırlama bağlantınız: ${resetUrl} (1 saat geçerlidir).`;

          const mailer = await getActiveMailTransport();
          let emailDeliveryOk = false;
          let emailDeliveryError = null;
          try {
            if (mailer.transporter) {
              await mailer.transporter.sendMail({
                from: mailer.from,
                to: emailLower,
                subject: 'Kardly.site Şifre Sıfırlama',
                text: emailText,
                html: emailHtml
              });
              emailDeliveryOk = mailer.configured;
            }
          } catch (emailErr) {
            emailDeliveryError = emailErr.message || 'SMTP hatası';
            console.error('Failed to send password reset email:', emailErr);
          }

          const payload = {
            success: true,
            smtpConfigured: mailer.configured,
            emailSent: emailDeliveryOk,
            message: mailer.configured
              ? (emailDeliveryOk
                ? 'Şifre sıfırlama bağlantısı e-posta adresinize gönderildi.'
                : 'E-posta sunucusuna bağlanılamadı. Lütfen Süper Admin -> SMTP ayarlarını kontrol edin.')
              : 'SMTP sunucusu henüz yapılandırılmamış.'
          };
          if (!mailer.configured && NODE_ENV !== 'production') {
            payload.devResetUrl = resetUrl;
          }
          if (emailDeliveryError && NODE_ENV !== 'production') {
            payload.emailError = emailDeliveryError;
          }
          res.json(payload);
        }
      );
    });
  });
});

// POST Reset Password (with token)
app.post('/api/auth/reset-password', authSensitiveLimiter, [
  body('token').isLength({ min: 64, max: 64 }).withMessage('Invalid reset token'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
], handleValidationErrors, async (req, res, next) => {
  const { token, password } = req.body;
  
  // Get reset token
  db.get(
    "SELECT prt.*, u.id as user_id FROM password_reset_tokens prt JOIN users u ON prt.user_id = u.id WHERE prt.token = ?",
    [token],
    async (err, resetToken) => {
      if (err) return next(err);
      if (!resetToken) {
        return res.status(400).json({ error: 'Invalid or expired reset token' });
      }
      if (resetToken.used_at) {
        return res.status(400).json({ error: 'This reset token has already been used' });
      }
      if (new Date(resetToken.expires_at) < new Date()) {
        return res.status(400).json({ error: 'Reset token has expired' });
      }
      
      // Hash new password
      const passwordHash = await bcrypt.hash(password, 10);
      
      // Update user password and bump token_version to revoke old sessions
      db.run(
        "UPDATE users SET password_hash = ?, token_version = COALESCE(token_version, 0) + 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        [passwordHash, resetToken.user_id],
        (err) => {
          if (err) return next(err);
          
          // Mark token as used
          db.run(
            "UPDATE password_reset_tokens SET used_at = CURRENT_TIMESTAMP WHERE id = ?",
            [resetToken.id],
            (err) => {
              if (err) {
                console.error('Failed to mark token as used:', err);
                // Don't fail the request
              }
              logAudit('auth.password_reset', 'user', resetToken.user_id, {}, resetToken.user_id, null).catch(() => {});
              res.json({ success: true, message: 'Password has been reset successfully' });
            }
          );
        }
      );
    }
  );
});

// POST Change Password (when logged in)
app.post('/api/auth/change-password', requireAuth, apiLimiter, csrfProtection, [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters')
], handleValidationErrors, async (req, res, next) => {
  if (!req.user.id) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  const { currentPassword, newPassword } = req.body;
  
  // Get user
  db.get("SELECT password_hash, organisation_id, role, is_super_admin, COALESCE(token_version, 0) AS token_version FROM users WHERE id = ?", [req.user.id], async (err, user) => {
    if (err) return next(err);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Verify current password
    const passwordMatch = await bcrypt.compare(currentPassword, user.password_hash);
    if (!passwordMatch) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }
    
    // Hash new password
    const passwordHash = await bcrypt.hash(newPassword, 10);
    const nextTv = Number(user.token_version || 0) + 1;
    
    // Update password & bump token_version (revokes all other sessions while refreshing current session cookie)
    db.run(
      "UPDATE users SET password_hash = ?, token_version = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [passwordHash, nextTv, req.user.id],
      (err) => {
        if (err) return next(err);
        const refreshedToken = jwt.sign(
          {
            user_id: req.user.id,
            organisation_id: user.organisation_id,
            role: user.role,
            is_super_admin: user.is_super_admin === 1,
            tv: nextTv,
          },
          JWT_SECRET,
          { expiresIn: JWT_EXPIRES_IN }
        );
        res.cookie('authToken', refreshedToken, {
          httpOnly: true,
          secure: NODE_ENV === 'production',
          sameSite: 'strict',
          maxAge: 24 * 60 * 60 * 1000,
        });
        logAudit('auth.password_changed', 'user', req.user.id, {}, req.user.id, user.organisation_id).catch(() => {});
        res.json({ success: true, message: 'Password has been changed successfully' });
      }
    );
  });
});

// --- EMAIL VERIFICATION ENDPOINTS ---

// POST Send Verification Email
app.post('/api/auth/send-verification', requireAuth, apiLimiter, csrfProtection, async (req, res, next) => {
  if (!req.user.id) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  // Get user email
  db.get("SELECT email, email_verified FROM users WHERE id = ?", [req.user.id], async (err, user) => {
    if (err) return next(err);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    if (user.email_verified) {
      return res.status(400).json({ error: 'Email is already verified' });
    }
    
    // Check for existing unused verification token
    db.get(
      "SELECT id FROM email_verification_tokens WHERE user_id = ? AND verified_at IS NULL AND expires_at > datetime('now')",
      [req.user.id],
      async (err, existingToken) => {
        if (err) return next(err);
        if (existingToken) {
          return res.status(400).json({ error: 'Verification email already sent. Please check your email or wait before requesting another.' });
        }
        
        // Generate verification token
        const token = require('crypto').randomBytes(32).toString('hex');
        const tokenId = require('crypto').randomUUID();
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7); // 7 days expiry
        
        // Create verification token
        db.run(
          "INSERT INTO email_verification_tokens (id, user_id, token, expires_at) VALUES (?, ?, ?, ?)",
          [tokenId, req.user.id, token, expiresAt.toISOString()],
          async (err) => {
            if (err) return next(err);
            
            // Send verification email
            const verifyUrl = `${APP_URL}/verify-email/${token}`;
            const emailHtml = `
              <h2>E-posta Adresinizi Doğrulayın</h2>
              <p>Kardly.site hesabınızın e-posta adresini doğrulamak için aşağıdaki bağlantıya tıklayın:</p>
              <p><a href="${verifyUrl}" style="background-color: #F43F7A; color: white; padding: 10px 20px; text-decoration: none; border-radius: 8px; display: inline-block;">E-postayı Doğrula</a></p>
              <p>Bu bağlantı 7 gün içinde sona erecektir.</p>
              <p>Bu hesabı siz oluşturmadıysanız bu e-postayı güvenle yok sayabilirsiniz.</p>
            `;
            const emailText = `E-posta adresinizi doğrulamak için ziyaret edin: ${verifyUrl} (7 gün geçerlidir).`;
            
            try {
              const mailer = await getActiveMailTransport();
              if (mailer.transporter) {
                await mailer.transporter.sendMail({
                  from: mailer.from,
                  to: user.email,
                  subject: 'Kardly.site E-posta Doğrulama',
                  text: emailText,
                  html: emailHtml
                });
              }
            } catch (emailErr) {
              console.error('Failed to send verification email:', emailErr);
              return res.status(500).json({ error: 'Failed to send verification email' });
            }
            
            res.json({ success: true, message: 'Verification email sent' });
          }
        );
      }
    );
  });
});

// GET Verify Email (with token)
app.get('/api/auth/verify-email/:token', publicReadLimiter, [
  param('token').isLength({ min: 64, max: 64 }).withMessage('Invalid verification token')
], handleValidationErrors, async (req, res, next) => {
  const { token } = req.params;
  
  // Get verification token
  db.get(
    "SELECT evt.*, u.id as user_id, u.email FROM email_verification_tokens evt JOIN users u ON evt.user_id = u.id WHERE evt.token = ?",
    [token],
    (err, verificationToken) => {
      if (err) return next(err);
      if (!verificationToken) {
        return res.status(400).json({ error: 'Invalid or expired verification token' });
      }
      if (verificationToken.verified_at) {
        // Verification links are commonly opened more than once (refreshes, link
        // scanners, or StrictMode double effects). Treat that as success so the
        // landing page does not show an error for an already-verified address.
        return res.json({ success: true, message: 'Email is already verified' });
      }
      if (new Date(verificationToken.expires_at) < new Date()) {
        return res.status(400).json({ error: 'Verification token has expired' });
      }
      
      // Mark email as verified
      db.run(
        "UPDATE users SET email_verified = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        [verificationToken.user_id],
        (err) => {
          if (err) return next(err);
          
          // Mark token as verified
          db.run(
            "UPDATE email_verification_tokens SET verified_at = CURRENT_TIMESTAMP WHERE id = ?",
            [verificationToken.id],
            (err) => {
              if (err) {
                console.error('Failed to mark token as verified:', err);
                // Don't fail the request
              }
              
              res.json({ success: true, message: 'Email verified successfully' });
            }
          );
        }
      );
    }
  );
});

// Shared helper to serve dynamic per-card Web App Manifest (supports /:slug.json and /:orgSlug/:cardSlug.json)
async function serveDynamicCardManifest({ req, orgSlug, identifierParam, res, next }) {
  const originalIdentifier = String(identifierParam || '').trim();
  const isShortCode = !orgSlug && /^[a-zA-Z0-9]{7}$/.test(originalIdentifier);
  const identifier = isShortCode ? originalIdentifier : originalIdentifier.toLowerCase();
  const customOrg = (!orgSlug && req) ? await resolveOrgByHost(req) : null;

  let baseManifest = {
    short_name: 'Kardly.site',
    name: 'Kardly.site',
    start_url: '.',
    display: 'standalone',
    background_color: '#0B0E22',
    theme_color: '#F43F7A',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ]
  };

  try {
    const manifestPath = path.join(__dirname, 'public', 'manifest.json');
    const raw = await fs.promises.readFile(manifestPath, 'utf8');
    const parsed = JSON.parse(raw);
    baseManifest = {
      short_name: parsed.short_name || baseManifest.short_name,
      name: parsed.name || baseManifest.name,
      start_url: parsed.start_url || baseManifest.start_url,
      display: parsed.display || baseManifest.display,
      background_color: parsed.background_color || baseManifest.background_color,
      theme_color: parsed.theme_color || baseManifest.theme_color,
      icons: Array.isArray(parsed.icons) && parsed.icons.length > 0 ? parsed.icons : baseManifest.icons
    };
  } catch (readErr) {
    // fallback is fine
  }

  let row = null;
  try {
    if (orgSlug) {
      row = await dbGet(`
        SELECT c.data, c.slug, c.short_code, o.slug AS org_slug
        FROM cards c
        JOIN users u ON c.user_id = u.id
        JOIN organisations o ON u.organisation_id = o.id
        WHERE LOWER(o.slug) = LOWER(?) AND LOWER(c.slug) = LOWER(?)
        LIMIT 1
      `, [String(orgSlug).trim(), identifier]);
    } else if (isShortCode) {
      row = await dbGet("SELECT data, slug, short_code, NULL AS org_slug FROM cards WHERE short_code = ? LIMIT 1", [identifier]);
    } else {
      if (customOrg) {
        row = await dbGet(`
          SELECT c.data, c.slug, c.short_code, o.slug AS org_slug
          FROM cards c
          JOIN users u ON c.user_id = u.id
          JOIN organisations o ON u.organisation_id = o.id
          WHERE u.organisation_id = ? AND LOWER(c.slug) = LOWER(?)
          LIMIT 1
        `, [customOrg.id, identifier]);
      }
      if (!row) {
        row = await dbGet("SELECT data, slug, short_code, NULL AS org_slug FROM cards WHERE LOWER(slug) = LOWER(?) LIMIT 1", [identifier]);
      }
    }
  } catch (err) {
    return next(err);
  }

  if (!row) {
    return res.status(404).json({ error: 'Card not found' });
  }

  const cardSlug = row.slug;
  let cardName = 'Kardly.site Kartvizit';
  let cardTitle = '';
  let cardCompany = '';
  if (row && row.data) {
    try {
      const parsed = JSON.parse(row.data);
      const first = (parsed.personal?.firstName || '').trim();
      const last = (parsed.personal?.lastName || '').trim();
      const full = `${first} ${last}`.trim();
      cardTitle = (parsed.personal?.title || '').trim();
      cardCompany = (parsed.personal?.company || '').trim();
      cardName = full || cardCompany || cardName;
    } catch (e) {
      // fallback to default cardName
    }
  }

  const startUrl = (row.org_slug && !customOrg)
    ? `/${row.org_slug}/${cardSlug}`
    : `/${originalIdentifier}`;

  const manifest = {
    ...baseManifest,
    id: startUrl,
    name: cardName,
    short_name: cardName.length > 20 ? cardName.slice(0, 20) : cardName,
    description: cardTitle
      ? `${cardName} — ${cardTitle}${cardCompany ? ` (${cardCompany})` : ''}`
      : `${cardName} — Dijital Kartvizit`,
    start_url: startUrl,
    scope: startUrl,
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: `/icons/${cardSlug}.svg`, sizes: 'any', type: 'image/svg+xml', purpose: 'any' }
    ]
  };

  res.set('Cache-Control', 'no-cache');
  res.type('application/manifest+json; charset=utf-8');
  res.send(JSON.stringify(manifest));
}

// Dynamic per-card manifest endpoints (both /:orgSlug/:cardSlug.json and /:slug.json)
app.get('/manifest/:orgSlug/:cardSlug.json', publicReadLimiter, [
  param('orgSlug').trim().matches(/^[a-zA-Z0-9-]+$/).withMessage('Invalid org identifier'),
  param('cardSlug').trim().matches(/^[a-zA-Z0-9-]+$/).withMessage('Invalid card identifier')
], handleValidationErrors, async (req, res, next) => {
  return serveDynamicCardManifest({
    req,
    orgSlug: req.params.orgSlug,
    identifierParam: req.params.cardSlug,
    res,
    next
  });
});

app.get('/manifest/:slug.json', publicReadLimiter, [
  identifierValidation
], handleValidationErrors, async (req, res, next) => {
  return serveDynamicCardManifest({
    req,
    orgSlug: null,
    identifierParam: req.params.slug,
    res,
    next
  });
});

// Downloadable offline-ready HTML shortcut card (reliable fallback for Android WebAPK/WebView where blob: downloads are blocked)
app.get('/api/public/card-shortcut', publicReadLimiter, async (req, res, next) => {
  try {
    const rawPath = String(req.query.path || '').trim();
    const parts = rawPath.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
    const customOrg = await resolveOrgByHost(req);
    let cardRow = null;
    if (parts.length === 2 && /^[a-zA-Z0-9-]+$/.test(parts[0]) && /^[a-zA-Z0-9-]+$/.test(parts[1])) {
      cardRow = await dbGet(
        `SELECT c.data, c.slug, c.short_code, o.slug AS org_slug
         FROM cards c JOIN users u ON c.user_id = u.id JOIN organisations o ON u.organisation_id = o.id
         WHERE LOWER(o.slug) = LOWER(?) AND LOWER(c.slug) = LOWER(?) LIMIT 1`,
        [parts[0], parts[1]]
      );
    } else if (parts.length === 1 && /^[a-zA-Z0-9-]+$/.test(parts[0])) {
      const id = parts[0];
      if (customOrg) {
        cardRow = await dbGet(
          `SELECT c.data, c.slug, c.short_code, o.slug AS org_slug
           FROM cards c JOIN users u ON c.user_id = u.id JOIN organisations o ON u.organisation_id = o.id
           WHERE u.organisation_id = ? AND LOWER(c.slug) = LOWER(?) LIMIT 1`,
          [customOrg.id, id]
        );
      }
      if (!cardRow) {
        cardRow = await dbGet(
          `SELECT c.data, c.slug, c.short_code, o.slug AS org_slug
           FROM cards c LEFT JOIN users u ON c.user_id = u.id LEFT JOIN organisations o ON u.organisation_id = o.id
           WHERE c.short_code = ? OR LOWER(c.slug) = LOWER(?) LIMIT 1`,
          [id, id]
        );
      }
    }

    let fullName = 'Kardly.site Dijital Kartvizit';
    let title = 'Dijital Kartvizit';
    let phone = '';
    let email = '';
    let fileSlug = 'kardly-kartvizit';
    let targetPath = '/';

    if (cardRow) {
      let parsed = {};
      try { parsed = JSON.parse(cardRow.data || '{}'); } catch (e) {}
      const fn = `${parsed.personal?.firstName || ''} ${parsed.personal?.lastName || ''}`.trim();
      if (fn) fullName = fn;
      title = [parsed.personal?.title, parsed.personal?.company].filter(Boolean).join(' • ') || title;
      phone = parsed.contact?.phone || '';
      email = parsed.contact?.email || '';
      fileSlug = (cardRow.slug || 'kartvizit').replace(/[^a-zA-Z0-9-]+/g, '-');
      targetPath = customOrg
        ? `/${cardRow.slug}`
        : (cardRow.short_code
          ? `/${cardRow.short_code}`
          : (cardRow.org_slug ? `/${cardRow.org_slug}/${cardRow.slug}` : `/${cardRow.slug}`));
    }

    const origin = customOrg ? getRequestOrigin(req) : (APP_URL || getRequestOrigin(req));
    const liveUrl = `${origin}${targetPath}`;
    const html = `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${escapeXml(fullName)}</title>
<meta http-equiv="refresh" content="0;url=${escapeXml(liveUrl)}"/>
<style>
  body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:Arial,Helvetica,sans-serif;background:linear-gradient(135deg,#0B1021,#192244);color:#fff;padding:24px;text-align:center}
  .card{max-width:380px;width:100%;padding:28px;border-radius:24px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.15);box-shadow:0 20px 50px rgba(0,0,0,.35)}
  h1{margin:0 0 6px;font-size:22px}
  p{margin:0 0 14px;color:#CBD5E1;font-size:14px}
  .info{font-size:13px;color:#E2E8F0;margin-bottom:18px;line-height:1.5}
  .btn{display:inline-block;padding:13px 26px;border-radius:999px;background:#F43F7A;color:#fff;font-weight:700;text-decoration:none;font-size:14px}
</style>
</head>
<body>
  <div class="card">
    <h1>${escapeXml(fullName)}</h1>
    <p>${escapeXml(title)}</p>
    ${(phone || email) ? `<div class="info">${phone ? escapeXml(phone) + '<br/>' : ''}${email ? escapeXml(email) : ''}</div>` : ''}
    <a class="btn" href="${escapeXml(liveUrl)}">Dijital Kartviziti Aç</a>
  </div>
</body>
</html>`;

    res.set('Content-Type', 'text/html; charset=utf-8');
    res.set('Content-Disposition', `attachment; filename="${fileSlug}-kartvizit.html"`);
    res.set('Cache-Control', 'no-store');
    res.send(html);
  } catch (err) {
    next(err);
  }
});

// Dynamic themed SVG icon endpoint
app.get('/icons/:slug.svg', publicReadLimiter, [
  identifierValidation
], handleValidationErrors, async (req, res, next) => {
  const slug = req.params.slug.toLowerCase();

  // Get card data AND the user's organization_id in one query
  db.get(`
    SELECT c.data, u.organisation_id
    FROM cards c
    JOIN users u ON c.user_id = u.id
    WHERE c.slug = ?
  `, [slug], (err, row) => {
    if (err) return next(err);

    if (!row) {
      return res.status(404).type('image/svg+xml').send(`<svg xmlns="http://www.w3.org/2000/svg"><text>Card not found</text></svg>`);
    }

    let themeColor = 'indigo';
    if (row.data) {
      try {
        const parsed = JSON.parse(row.data);
        themeColor = parsed.theme?.color || 'indigo';
      } catch (e) {
        // fallback to indigo
      }
    }

    // Query settings for theme_colors from the card's ACTUAL organization
    const orgId = row.organisation_id;
    
    const renderThemedDeviceIconSvg = (fillHex) => `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none" role="img" aria-label="Kardly.site">
  <rect width="512" height="512" rx="128" fill="${fillHex}"/>
  <rect x="132" y="132" width="248" height="248" rx="48" stroke="#FFFFFF" stroke-width="34"/>
  <path d="M210 198V314M302 198L214 262M242 242L304 314" stroke="#FFFFFF" stroke-width="32" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

    // Handle case where organisation_id might be null
    if (!orgId) {
      const fillColor = getThemeColorHex(themeColor);
      return res.type('image/svg+xml').send(renderThemedDeviceIconSvg(fillColor));
    }
    
    db.get(`
      SELECT os.value 
      FROM organisation_settings os
      WHERE os.organisation_id = ? AND os.key = ?
    `, [orgId, 'theme_colors'], (settingsErr, settingsRow) => {
      let fillColor = '#4f46e5'; // default to indigo
      
      if (!settingsErr && settingsRow && settingsRow.value) {
        try {
          const theme_colors = JSON.parse(settingsRow.value);
          const colorEntry = theme_colors.find(c => c.name === themeColor);
          
          if (colorEntry) {
            // Use textStyle (hex value) or hexBase, fall back to colorMap
            fillColor = colorEntry.textStyle || colorEntry.hexBase || getThemeColorHex(themeColor);
          } else {
            // Color not found in settings, use colorMap
            fillColor = getThemeColorHex(themeColor);
          }
        } catch (e) {
          // Parse error, fall back to colorMap
          fillColor = getThemeColorHex(themeColor);
        }
      } else {
        // No settings found, use colorMap
        fillColor = getThemeColorHex(themeColor);
      }


      res.type('image/svg+xml').send(renderThemedDeviceIconSvg(fillColor));
    });
  });
});

// Super Admin endpoint to view sanitized recent server logs
app.get('/api/admin/logs', requireAuth, requireSuperAdmin, apiLimiter, (req, res, next) => {
  try {
    const recentLogs = logLines.slice(-100).map(redactLogLine);
    res.json({ logs: recentLogs, totalLines: logLines.length });
  } catch (err) {
    next(err);
  }
});

// QR Code Generation Endpoint
// GET: accepts slug or short code, generates QR with short code URL
app.get('/api/qr/:identifier', publicReadLimiter, [
  param('identifier').trim().matches(/^[a-zA-Z0-9-]+$/).withMessage('Invalid identifier')
], handleValidationErrors, async (req, res, next) => {
  try {
    const identifier = req.params.identifier;
    const baseUrl = req.protocol + '://' + req.get('host');
    
    // Check if it's a short code (exactly 7 alphanumeric chars) or slug
    const isShortCode = /^[a-zA-Z0-9]{7}$/.test(identifier);
    
    let cardUrl;
    if (isShortCode) {
      // Append ?src=qr so QR scans are tracked distinctly from normal link opens
      cardUrl = `${baseUrl}/${identifier}?src=qr`;
      
      const qrDataUrl = await QRCode.toDataURL(cardUrl, {
        errorCorrectionLevel: 'M',
        type: 'image/png',
        width: 200,
        margin: 1
      });
      
      res.json({ qrCode: qrDataUrl });
    } else {
      // Legacy: lookup by slug to get short code
      const slug = identifier.toLowerCase();
      db.get("SELECT short_code FROM cards WHERE slug = ? LIMIT 1", [slug], async (err, row) => {
        if (err) return next(err);
        if (!row || !row.short_code) {
          return res.status(404).json({ error: "Card not found" });
        }
        cardUrl = `${baseUrl}/${row.short_code}?src=qr`;
        
        try {
          const qrDataUrl = await QRCode.toDataURL(cardUrl, {
            errorCorrectionLevel: 'M',
            type: 'image/png',
            width: 200,
            margin: 1
          });
          res.json({ qrCode: qrDataUrl });
        } catch (qrErr) {
          next(qrErr);
        }
      });
    }
  } catch (err) {
    next(err);
  }
});

// POST: optionally accept a rich payload to encode in the QR,
// falling back to the card short code URL if payload is missing/invalid.
app.post('/api/qr/:identifier', publicReadLimiter, [
  param('identifier').trim().matches(/^[a-zA-Z0-9-]+$/).withMessage('Invalid identifier'),
  body('payload')
    .optional()
    .isString()
    .isLength({ max: 5000 })
    .withMessage('payload must be a string up to 5000 characters')
], handleValidationErrors, async (req, res, next) => {
  try {
    const identifier = req.params.identifier;
    const baseUrl = req.protocol + '://' + req.get('host');
    
    // Check if it's a short code (exactly 7 alphanumeric chars) or slug
    const isShortCode = /^[a-zA-Z0-9]{7}$/.test(identifier);
    
    let cardUrl;
    if (isShortCode) {
      cardUrl = `${baseUrl}/${identifier}?src=qr`;
    } else {
      const slug = identifier.toLowerCase();
      db.get("SELECT short_code FROM cards WHERE slug = ? LIMIT 1", [slug], async (err, row) => {
        if (err) return next(err);
        if (!row || !row.short_code) {
          return res.status(404).json({ error: "Card not found" });
        }
        cardUrl = `${baseUrl}/${row.short_code}?src=qr`;
        
        let qrContent = cardUrl;
        if (typeof req.body?.payload === 'string' && req.body.payload.trim()) {
          // Use the provided payload as-is; it may itself be JSON
          qrContent = req.body.payload.trim();
        }

        try {
          const qrDataUrl = await QRCode.toDataURL(qrContent, {
            errorCorrectionLevel: 'M',
            type: 'image/png',
            width: 200,
            margin: 1
          });
          res.json({ qrCode: qrDataUrl });
        } catch (qrErr) {
          next(qrErr);
        }
      });
      return;
    }

    let qrContent = cardUrl;
    if (typeof req.body?.payload === 'string' && req.body.payload.trim()) {
      // Use the provided payload as-is; it may itself be JSON
      qrContent = req.body.payload.trim();
    }

    const qrDataUrl = await QRCode.toDataURL(qrContent, {
      errorCorrectionLevel: 'M',
      type: 'image/png',
      width: 200,
      margin: 1
    });

    res.json({ qrCode: qrDataUrl });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// ENTERPRISE B2B ENDPOINTS: LEADS CRM, ANALYTICS, BRANCHES, BULK CSV & QR PACK
// ============================================================================

async function resolvePublicCardOwner({ slug, shortCode, orgSlug }) {
  if (shortCode && /^[a-zA-Z0-9]{7}$/.test(shortCode)) {
    const row = await dbGet(`
      SELECT c.slug, c.user_id, c.data, u.organisation_id
      FROM cards c JOIN users u ON c.user_id = u.id
      WHERE c.short_code = ? LIMIT 1
    `, [shortCode.trim()]);
    if (row) return row;
  }
  if (orgSlug && slug) {
    const row = await dbGet(`
      SELECT c.slug, c.user_id, c.data, u.organisation_id
      FROM cards c JOIN users u ON c.user_id = u.id
      JOIN organisations o ON u.organisation_id = o.id
      WHERE LOWER(o.slug) = LOWER(?) AND LOWER(c.slug) = LOWER(?) LIMIT 1
    `, [orgSlug.trim(), slug.trim()]);
    if (row) return row;
  }
  if (slug) {
    const row = await dbGet(`
      SELECT c.slug, c.user_id, c.data, u.organisation_id
      FROM cards c JOIN users u ON c.user_id = u.id
      WHERE LOWER(c.slug) = LOWER(?) LIMIT 1
    `, [slug.trim()]);
    if (row) return row;
  }
  return null;
}

async function dispatchLeadAlerts({ organisationId, lead, cardSlug, cardOwnerUserId, cardOwnerName, cardEmail }) {
  try {
    const orgSettings = await new Promise((resolve, reject) => {
      getOrganizationSettings(organisationId, (err, s) => (err ? reject(err) : resolve(s)));
    });

    // 1. Webhook alert (Zapier / Make / n8n / HubSpot / Custom CRM) with SSRF guard
    const webhookUrl = (orgSettings.lead_webhook_url || '').trim();
    if (webhookUrl) {
      const check = await validatePublicWebhookUrl(webhookUrl);
      if (check.ok) {
        fetch(check.url, {
          method: 'POST',
          redirect: 'manual',
          headers: { 'Content-Type': 'application/json', 'User-Agent': 'Kardly-Webhook/1.0' },
          body: JSON.stringify({
            event: 'lead.created',
            timestamp: new Date().toISOString(),
            organisation: orgSettings.default_organisation || '',
            cardSlug,
            cardOwnerName,
            lead,
          }),
          signal: AbortSignal.timeout(5000),
        }).catch((err) => {
          log('[WEBHOOK] Lead webhook delivery error', { error: err.message });
        });
      } else {
        log('[WEBHOOK] Blocked unsafe webhook URL', { reason: check.error });
      }
    }

    // 2. Email alert to card owner
    const mailer = await getActiveMailTransport();
    if (orgSettings.notify_leads_email !== false && mailer.transporter) {
      let recipientEmail = (cardEmail || '').trim();
      if (!recipientEmail && cardOwnerUserId) {
        const ownerRow = await dbGet("SELECT email FROM users WHERE id = ?", [cardOwnerUserId]);
        recipientEmail = ownerRow?.email || '';
      }
      if (recipientEmail && validator.isEmail(recipientEmail)) {
        const orgTitle = orgSettings.default_organisation || 'Kardly.site';
        const safeOrgTitle = escapeXml(orgTitle);
        const safeOwnerName = escapeXml(cardOwnerName || '');
        const safeName = escapeXml(lead.visitorName || '');
        const safeCompany = escapeXml(lead.visitorCompany || '');
        const safeTitle = escapeXml(lead.visitorTitle || '');
        const safePhone = escapeXml(lead.visitorPhone || '');
        const safeEmail = escapeXml(lead.visitorEmail || '');
        const safeNotes = escapeXml(lead.notes || '');
        const mailHtml = `
          <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:16px;">
            <h2 style="margin:0 0 12px;color:#111633;">Yeni Kartvizit Müşteri Talebi (Lead)</h2>
            <p style="margin:0 0 16px;color:#475569;font-size:14px;">
              <strong>${safeOwnerName}</strong> (${safeOrgTitle}) kartviziti üzerinden yeni bir ziyaretçi iletişim bilgilerini paylaştı:
            </p>
            <table style="width:100%;border-collapse:collapse;font-size:14px;background:#f8fafc;border-radius:12px;">
              <tr><td style="padding:8px 12px;font-weight:700;">Ad Soyad:</td><td style="padding:8px 12px;">${safeName}</td></tr>
              ${safeCompany ? `<tr><td style="padding:8px 12px;font-weight:700;">Firma:</td><td style="padding:8px 12px;">${safeCompany}</td></tr>` : ''}
              ${safeTitle ? `<tr><td style="padding:8px 12px;font-weight:700;">Unvan:</td><td style="padding:8px 12px;">${safeTitle}</td></tr>` : ''}
              ${safePhone ? `<tr><td style="padding:8px 12px;font-weight:700;">Telefon:</td><td style="padding:8px 12px;">${safePhone}</td></tr>` : ''}
              ${safeEmail ? `<tr><td style="padding:8px 12px;font-weight:700;">E-Posta:</td><td style="padding:8px 12px;">${safeEmail}</td></tr>` : ''}
              ${safeNotes ? `<tr><td style="padding:8px 12px;font-weight:700;">Not:</td><td style="padding:8px 12px;">${safeNotes}</td></tr>` : ''}
            </table>
            <p style="margin:18px 0 0;font-size:12px;color:#64748b;">
              Tüm detayları <a href="${escapeXml(APP_URL)}/people">Kardly.site Lead Havuzu</a> panelinden yönetebilir ve Excel/CSV olarak indirebilirsiniz.
            </p>
          </div>
        `;
        mailer.transporter.sendMail({
          from: mailer.from,
          to: recipientEmail,
          subject: `[${orgTitle}] Yeni Lead: ${lead.visitorName}`,
          text: `${cardOwnerName} kartviziti üzerinden yeni lead: ${lead.visitorName} (${lead.visitorCompany || '-'}) Tel: ${lead.visitorPhone || '-'} E-posta: ${lead.visitorEmail || '-'} Not: ${lead.notes || '-'}`,
          html: mailHtml,
        }).catch((err) => {
          log('[EMAIL] Lead alert delivery failed', { error: err.message });
        });
      }
    }
  } catch (err) {
    log('[LEADS] dispatchLeadAlerts error', { error: err.message });
  }
}

// 1. PUBLIC LEAD CAPTURE (Visitor submits contact info on a card)
app.post('/api/leads', apiLimiter, [
  body('visitorName').trim().isLength({ min: 2, max: 120 }).withMessage('Ad soyad en az 2 karakter olmalıdır'),
  body('visitorPhone').optional({ checkFalsy: true }).trim().isLength({ max: 50 }),
  body('visitorEmail').optional({ checkFalsy: true }).trim().isEmail().withMessage('Geçersiz e-posta adresi'),
  body('visitorCompany').optional({ checkFalsy: true }).trim().isLength({ max: 150 }),
  body('visitorTitle').optional({ checkFalsy: true }).trim().isLength({ max: 150 }),
  body('notes').optional({ checkFalsy: true }).trim().isLength({ max: 1000 }),
  body('slug').optional().trim(),
  body('shortCode').optional().trim(),
  body('orgSlug').optional().trim()
], handleValidationErrors, async (req, res, next) => {
  try {
    let target = await resolvePublicCardOwner({
      slug: req.body.slug,
      shortCode: req.body.shortCode,
      orgSlug: req.body.orgSlug
    });
    let isCorporateLead = false;
    if ((!target || !target.organisation_id) && req.body.corporateLead && req.body.orgSlug) {
      const orgRow = await dbGet("SELECT id, name FROM organisations WHERE LOWER(slug) = LOWER(?) LIMIT 1", [String(req.body.orgSlug).trim()]);
      if (orgRow) {
        const ownerRow = await dbGet("SELECT id, email FROM users WHERE organisation_id = ? ORDER BY CASE WHEN role = 'owner' THEN 0 ELSE 1 END, id ASC LIMIT 1", [orgRow.id]);
        target = {
          organisation_id: orgRow.id,
          slug: '__corporate__',
          user_id: ownerRow?.id || null,
          data: '{}',
        };
        isCorporateLead = true;
      }
    }
    if (!target || !target.organisation_id) {
      return res.status(404).json({ error: 'Kartvizit veya kurum bulunamadı' });
    }
    let parsedCard = {};
    try { parsedCard = JSON.parse(target.data || '{}'); } catch (e) {}
    const orgSettings = await new Promise((resolve, reject) => {
      getOrganizationSettings(target.organisation_id, (err, s) => (err ? reject(err) : resolve(s)));
    });
    const cardOwnerName = isCorporateLead
      ? `${orgSettings.default_organisation || 'Kurum'} Mini Site`
      : (`${parsedCard.personal?.firstName || ''} ${parsedCard.personal?.lastName || ''}`.trim() || target.slug);

    const kvkkRequired = orgSettings.kvkk_enabled !== false;
    const kvkkAccepted = Boolean(req.body.kvkkAccepted);
    if (kvkkRequired && !kvkkAccepted) {
      return res.status(400).json({
        error: 'Devam etmek için KVKK aydınlatma ve açık rıza onayını işaretlemelisiniz.',
        code: 'KVKK_REQUIRED',
      });
    }

    const rawIp = (req.headers['x-forwarded-for'] || req.ip || '127.0.0.1').toString().split(',')[0].trim();
    const kvkkIp = (rawIp === '::1' || rawIp === '::ffff:127.0.0.1') ? '127.0.0.1' : rawIp.replace(/^::ffff:/, '').substring(0, 64);
    const kvkkAcceptedAt = kvkkAccepted ? new Date().toISOString() : null;
    const kvkkTextSnapshot = kvkkAccepted ? (orgSettings.kvkk_text || '').substring(0, 1000) : '';
    const leadSource = isCorporateLead
      ? 'corporate_minisite'
      : (['card_form', 'card_scanner'].includes(req.body.source) ? req.body.source : 'card_form');

    const leadPayload = {
      visitorName: req.body.visitorName,
      visitorCompany: req.body.visitorCompany || '',
      visitorTitle: req.body.visitorTitle || '',
      visitorPhone: req.body.visitorPhone || '',
      visitorEmail: req.body.visitorEmail || '',
      notes: req.body.notes || '',
      kvkkAccepted,
      kvkkAcceptedAt,
      kvkkIp,
    };

    const result = await new Promise((resolve, reject) => {
      db.run(
        `INSERT INTO leads (
          organisation_id, card_slug, card_user_id, card_owner_name,
          visitor_name, visitor_company, visitor_title, visitor_phone, visitor_email,
          notes, source, status, kvkk_accepted, kvkk_accepted_at, kvkk_ip, kvkk_text_snapshot
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, ?, ?, ?)`,
        [
          target.organisation_id,
          target.slug,
          target.user_id,
          cardOwnerName,
          leadPayload.visitorName,
          leadPayload.visitorCompany,
          leadPayload.visitorTitle,
          leadPayload.visitorPhone,
          leadPayload.visitorEmail,
          leadPayload.notes,
          leadSource,
          kvkkAccepted ? 1 : 0,
          kvkkAcceptedAt,
          kvkkIp,
          kvkkTextSnapshot,
        ],
        function (err) {
          if (err) reject(err);
          else resolve({ id: this.lastID });
        }
      );
    });

    // Fire email & webhook alerts asynchronously
    dispatchLeadAlerts({
      organisationId: target.organisation_id,
      lead: { id: result.id, ...leadPayload },
      cardSlug: target.slug,
      cardOwnerUserId: target.user_id,
      cardOwnerName,
      cardEmail: parsedCard.contact?.email || '',
    });

    res.status(201).json({ success: true, id: result.id });
  } catch (err) {
    next(err);
  }
});

// 1b. TEST WEBHOOK ENDPOINT (Owners only, SSRF-protected)
app.post('/api/admin/settings/test-webhook', requireAuth, requireRole('owner'), apiLimiter, csrfProtection, [
  body('webhookUrl').trim().isLength({ min: 8, max: 500 }).withMessage('Geçerli bir http/https webhook URL girin')
], handleValidationErrors, async (req, res) => {
  try {
    const check = await validatePublicWebhookUrl(req.body.webhookUrl);
    if (!check.ok) {
      return res.status(400).json({ success: false, error: check.error });
    }
    const response = await fetch(check.url, {
      method: 'POST',
      redirect: 'manual',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'Kardly-Webhook/1.0' },
      body: JSON.stringify({
        event: 'webhook.test',
        timestamp: new Date().toISOString(),
        message: 'Kardly.site CRM Webhook bağlantı testi başarılı.',
      }),
      signal: AbortSignal.timeout(5000),
    });
    res.json({ success: response.ok, status: response.status });
  } catch (err) {
    res.status(502).json({ success: false, error: err.message || 'Webhook adresine ulaşılamadı' });
  }
});

// 2. ADMIN LEADS LIST & EXPORT
app.get('/api/admin/leads', requireAuth, apiLimiter, async (req, res, next) => {
  try {
    if (!req.user.organisationId) return res.status(401).json({ error: 'Unauthorized' });
    const isOwner = req.user.role === 'owner';
    const whereClauses = ['organisation_id = ?'];
    const params = [req.user.organisationId];

    if (!isOwner) {
      whereClauses.push('card_user_id = ?');
      params.push(req.user.id);
    }
    if (req.query.status && ['new', 'contacted', 'quoted', 'won', 'archived'].includes(req.query.status)) {
      whereClauses.push('status = ?');
      params.push(req.query.status);
    }
    if (req.query.slug) {
      whereClauses.push('card_slug = ?');
      params.push(req.query.slug);
    }
    if (req.query.search) {
      const q = `%${req.query.search.trim()}%`;
      whereClauses.push('(visitor_name LIKE ? OR visitor_company LIKE ? OR visitor_email LIKE ? OR visitor_phone LIKE ? OR card_owner_name LIKE ? OR sales_notes LIKE ?)');
      params.push(q, q, q, q, q, q);
    }

    const leads = await dbAll(
      `SELECT * FROM leads WHERE ${whereClauses.join(' AND ')} ORDER BY created_at DESC LIMIT 500`,
      params
    );
    res.json(leads);
  } catch (err) {
    next(err);
  }
});

app.patch('/api/admin/leads/:id', requireAuth, apiLimiter, csrfProtection, [
  body('status').optional().isIn(['new', 'contacted', 'quoted', 'won', 'archived']),
  body('sales_notes').optional().isString().isLength({ max: 2000 }),
  body('follow_up_at').optional().isString().isLength({ max: 30 }),
], handleValidationErrors, async (req, res, next) => {
  try {
    const leadId = parseInt(req.params.id, 10);
    if (!leadId) return res.status(400).json({ error: 'Invalid lead ID' });
    const isOwner = req.user.role === 'owner';

    const sets = [];
    const vals = [];
    if (req.body.status !== undefined) {
      sets.push('status = ?');
      vals.push(req.body.status);
      if (req.body.status !== 'new') {
        sets.push('last_contacted_at = CURRENT_TIMESTAMP');
      }
    }
    if (req.body.sales_notes !== undefined) {
      sets.push('sales_notes = ?');
      vals.push(req.body.sales_notes.trim().substring(0, 2000));
    }
    if (req.body.follow_up_at !== undefined) {
      sets.push('follow_up_at = ?');
      vals.push(req.body.follow_up_at.trim().substring(0, 30));
    }
    if (req.body.markContacted === true && !sets.includes('last_contacted_at = CURRENT_TIMESTAMP')) {
      sets.push('last_contacted_at = CURRENT_TIMESTAMP');
    }
    if (sets.length === 0) {
      return res.status(400).json({ error: 'Güncellenecek alan belirtilmedi.' });
    }

    const sql = isOwner
      ? `UPDATE leads SET ${sets.join(', ')} WHERE id = ? AND organisation_id = ?`
      : `UPDATE leads SET ${sets.join(', ')} WHERE id = ? AND organisation_id = ? AND card_user_id = ?`;
    const params = isOwner
      ? [...vals, leadId, req.user.organisationId]
      : [...vals, leadId, req.user.organisationId, req.user.id];

    const changes = await new Promise((resolve, reject) => {
      db.run(sql, params, function (err) {
        if (err) reject(err);
        else resolve(this.changes);
      });
    });
    if (!changes) return res.status(404).json({ error: 'Lead not found' });
    const updated = await dbGet("SELECT * FROM leads WHERE id = ?", [leadId]);
    res.json({ success: true, lead: updated });
  } catch (err) {
    next(err);
  }
});

app.delete('/api/admin/leads/:id', requireAuth, requireRole('owner'), apiLimiter, csrfProtection, async (req, res, next) => {
  try {
    const leadId = parseInt(req.params.id, 10);
    if (!leadId) return res.status(400).json({ error: 'Invalid lead ID' });
    await dbRun("DELETE FROM leads WHERE id = ? AND organisation_id = ?", [leadId, req.user.organisationId]);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// 2b. PAPER BUSINESS CARD OCR (Image / Camera -> Structured Lead Fields)
const ocrUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

let sharedOcrWorkerPromise = null;
async function getSharedOcrWorker() {
  if (!sharedOcrWorkerPromise) {
    const tessCacheDir = path.join(__dirname, 'data', 'tessdata');
    if (!fs.existsSync(tessCacheDir)) {
      fs.mkdirSync(tessCacheDir, { recursive: true });
    }
    sharedOcrWorkerPromise = Tesseract.createWorker('tur+eng', 1, {
      cachePath: tessCacheDir,
    }).catch((err) => {
      sharedOcrWorkerPromise = null;
      throw err;
    });
  }
  return sharedOcrWorkerPromise;
}

function parseBusinessCardTextServer(rawText = '') {
  const cleanLineNoise = (l) => String(l || '')
    .replace(/^[^A-Za-z0-9ÇĞİÖŞÜçğıöşü+(@]+/, '')
    .replace(/[|_~`^*]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map(cleanLineNoise)
    .filter((l) => {
      const alphaNum = l.replace(/[^A-Za-z0-9ÇĞİÖŞÜçğıöşü]/g, '');
      return l.length >= 2 && alphaNum.length >= 2;
    });

  const normalizedForContact = lines.join('\n');
  const emailMatch = normalizedForContact.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const urlMatch = normalizedForContact.match(/(?:https?:\/\/|www\.)[^\s,;]+/i);

  // Prioritize mobile/main phone lines over fax lines
  const phoneCandidates = [];
  for (const line of lines) {
    const isFax = /\b(faks|fax)\b/i.test(line);
    const cleanedDigitsLine = line.replace(/(?<=\d)[Oo](?=\d)/g, '0').replace(/(?<=\d)[Il](?=\d)/g, '1');
    const matches = cleanedDigitsLine.match(/(?:\+?90\s*)?(?:\(?0?\d{3}\)?[\s.-]*\d{3}[\s.-]*\d{2}[\s.-]*\d{2}|\+?\d[\d\s\-().]{7,}\d)/g) || [];
    for (const m of matches) {
      const digits = m.replace(/\D/g, '');
      if (digits.length >= 10 && digits.length <= 15) {
        phoneCandidates.push({
          value: m.replace(/\s+/g, ' ').trim(),
          digits,
          isMobile: /^(90)?0?5\d{9}$/.test(digits),
          isFax,
        });
      }
    }
  }
  const bestPhoneObj =
    phoneCandidates.find((p) => !p.isFax && p.isMobile) ||
    phoneCandidates.find((p) => !p.isFax) ||
    phoneCandidates[0];
  const bestPhone = bestPhoneObj?.value || '';

  const isTitleLine = (l) => /\b(müdür|müdürü|direktör|direktörü|uzman|uzmanı|yönetici|kurucu|ortak|ceo|cto|cfo|coo|vp|manager|director|head|engineer|developer|designer|mimar|avukat|doktor|dr\.|danışman|temsilci|koordinatör|başkan|genel|yetkili|satış|pazarlama|teknik|sorumlu)\b/i.test(l);
  const isCompanyLine = (l) => /\b(a\.?ş\.?|ltd\.?|şti\.?|inc\.?|llc|corp|holding|grup|group|teknoloji|lojistik|inşaat|ajans|bilişim|danışmanlık|mühendislik|sanayi|ticaret|güvenlik|sistemleri|kamera|elektrik|elektronik|otomotiv|yapı|mimarlık|sağlık|gıda|tekstil|enerji|medya|turizm|sigorta|gayrimenkul|emlak|hizmetleri)\b/i.test(l);
  const isAddressLine = (l) => /\b(mah\.?|mahalle|mahallesi|cad\.?|cadde|caddesi|sok\.?|sokak|no:|kat:|daire|bulvar|bulvarı|ilçe|adres|istanbul|ankara|izmir|bursa|antalya|adana|konya|gaziantep|türkiye|turkey)\b/i.test(l) || /\b\d{5}\b/.test(l);
  const isContactMetaLine = (l) => /^(tel|gsm|cep|mob|mobil|faks|fax|e-?posta|e-?mail|mail|web)\b[:\s]/i.test(l);
  const isProbablePersonName = (l) => {
    if (/\d/.test(l) || isCompanyLine(l) || isTitleLine(l) || isAddressLine(l)) return false;
    const words = l.split(/\s+/).filter(Boolean);
    return words.length >= 2 && words.length <= 4 && words.every((w) => /^[A-Za-zÇĞİÖŞÜçğıöşü.\-']{2,}$/.test(w));
  };

  const candidateLines = lines.filter((line) => {
    if (emailMatch && line.toLowerCase().includes(emailMatch[0].toLowerCase())) return false;
    if (bestPhone && line.includes(bestPhone)) return false;
    if (urlMatch && line.toLowerCase().includes(urlMatch[0].toLowerCase())) return false;
    if (/^\+?\d[\d\s\-().]+$/.test(line)) return false;
    if (/^[A-ZÇĞİÖŞÜ]{1,2}$/.test(line)) return false;
    if (isAddressLine(line) || isContactMetaLine(line)) return false;
    return true;
  });

  let visitorTitle = candidateLines.find(isTitleLine) || '';
  let visitorCompany = candidateLines.find((l) => l !== visitorTitle && isCompanyLine(l)) || '';
  const remaining = candidateLines.filter((l) => l !== visitorTitle && l !== visitorCompany);

  let visitorName = remaining.find(isProbablePersonName) || remaining.find((l) => l.length >= 4 && !/^[A-ZÇĞİÖŞÜ\s!]{12,}$/.test(l)) || remaining[0] || '';
  if (!visitorTitle) {
    visitorTitle = remaining.find((l) => l !== visitorName) || '';
  }
  if (!visitorCompany) {
    visitorCompany = remaining.find((l) => l !== visitorName && l !== visitorTitle) || '';
  }

  // If company still empty, infer brand name from email domain or URL when non-generic
  if (!visitorCompany) {
    const domainSrc = (emailMatch?.[0]?.split('@')[1] || urlMatch?.[0] || '').toLowerCase().replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
    const genericMail = ['gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com', 'icloud.com', 'yandex.com'].includes(domainSrc);
    if (domainSrc && !genericMail) {
      const base = domainSrc.split('.')[0];
      if (base && base.length >= 2) {
        visitorCompany = base.charAt(0).toUpperCase() + base.slice(1);
      }
    }
  }

  return {
    visitorName,
    visitorTitle,
    visitorCompany,
    visitorEmail: emailMatch ? emailMatch[0] : '',
    visitorPhone: bestPhone,
    notes: rawText.trim().slice(0, 400),
  };
}

function scoreOcrExtraction(text = '', confidence = 0) {
  const trimmed = String(text || '').trim();
  if (!trimmed) return 0;
  const parsed = parseBusinessCardTextServer(trimmed);
  const readableWords = (trimmed.match(/[A-Za-zÇĞİÖŞÜçğıöşü]{3,}/g) || []).length;
  let score = Number(confidence || 0) * 0.5 + Math.min(readableWords, 18) * 3;
  if (parsed.visitorEmail) score += 25;
  if (parsed.visitorPhone) score += 25;
  if (parsed.visitorName) score += 12;
  if (parsed.visitorCompany) score += 10;
  return score;
}

app.post('/api/admin/ocr-card', requireAuth, apiLimiter, ocrUpload.single('file'), csrfProtection, async (req, res, next) => {
  try {
    if (!req.user.organisationId) return res.status(401).json({ error: 'Unauthorized' });

    let imgBuffer = req.file?.buffer || null;
    if (!imgBuffer && req.body?.imageDataUrl) {
      const m = String(req.body.imageDataUrl).match(/^data:image\/[a-zA-Z0-9+.-]+;base64,(.+)$/);
      if (!m) return res.status(400).json({ error: 'Geçersiz kartvizit görseli formatı.' });
      imgBuffer = Buffer.from(m[1], 'base64');
      if (imgBuffer.length > 10 * 1024 * 1024) {
        return res.status(400).json({ error: 'Görsel boyutu 10MB sınırını aşıyor.' });
      }
    }
    if (!imgBuffer || imgBuffer.length === 0) {
      return res.status(400).json({ error: 'Okunacak kartvizit fotoğrafı bulunamadı.' });
    }

    const worker = await getSharedOcrWorker();
    const orientedBuf = await sharp(imgBuffer).rotate().toBuffer();
    const meta = await sharp(orientedBuf).metadata();
    const origW = meta.width || 1200;
    const origH = meta.height || 800;

    // Pass 1: Local adaptive contrast (CLAHE) + 2000px upscale -> handles dark desk borders & flash glare
    const pass1Buf = await sharp(orientedBuf)
      .resize({ width: 2000, withoutEnlargement: false, kernel: 'lanczos3' })
      .grayscale()
      .clahe({ width: 48, height: 48, maxSlope: 3 })
      .sharpen({ sigma: 1.2 })
      .png()
      .toBuffer();

    let bestResult = await worker.recognize(pass1Buf);
    let bestScore = scoreOcrExtraction(bestResult?.data?.text, bestResult?.data?.confidence);

    // Pass 2: If score is weak (e.g. card is small inside desk/table photo or sparse layout), center-crop + boost contrast
    if (bestScore < 72) {
      const cropW = Math.max(200, Math.round(origW * 0.78));
      const cropH = Math.max(150, Math.round(origH * 0.72));
      const cropLeft = Math.max(0, Math.round((origW - cropW) / 2));
      const cropTop = Math.max(0, Math.round((origH - cropH) / 2));

      const pass2Buf = await sharp(orientedBuf)
        .extract({ left: cropLeft, top: cropTop, width: cropW, height: cropH })
        .resize({ width: 2000, withoutEnlargement: false, kernel: 'lanczos3' })
        .grayscale()
        .linear(1.35, -35)
        .sharpen({ sigma: 1.4 })
        .png()
        .toBuffer();

      const res2 = await worker.recognize(pass2Buf);
      const score2 = scoreOcrExtraction(res2?.data?.text, res2?.data?.confidence);
      if (score2 > bestScore) {
        bestResult = res2;
        bestScore = score2;
      }
    }

    // Pass 3: If photo came in vertical/sideways and text is still sparse, try 90-degree rotation
    if (bestScore < 45 && origH > origW * 1.1) {
      const pass3Buf = await sharp(orientedBuf)
        .rotate(90)
        .resize({ width: 2000, withoutEnlargement: false, kernel: 'lanczos3' })
        .grayscale()
        .clahe({ width: 48, height: 48, maxSlope: 3 })
        .sharpen({ sigma: 1.2 })
        .png()
        .toBuffer();
      const res3 = await worker.recognize(pass3Buf);
      const score3 = scoreOcrExtraction(res3?.data?.text, res3?.data?.confidence);
      if (score3 > bestScore) {
        bestResult = res3;
        bestScore = score3;
      }
    }

    const extractedText = String(bestResult?.data?.text || '').trim();
    const parsed = parseBusinessCardTextServer(extractedText);

    res.json({
      success: true,
      text: extractedText,
      confidence: Math.round(bestResult?.data?.confidence || 0),
      parsed,
    });
  } catch (err) {
    log('[OCR] Card OCR failed', { error: err.message });
    res.status(400).json({ error: 'Kartvizit fotoğrafı okunamadı. Lütfen daha net ve aydınlık bir fotoğraf deneyin.' });
  }
});

function escapeCsvCell(v) {
  let s = String(v ?? '');
  // Guard Excel/Google Sheets CSV formula injection
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}

app.get('/api/admin/leads/export.csv', requireAuth, apiLimiter, async (req, res, next) => {
  try {
    if (!req.user.organisationId) return res.status(401).json({ error: 'Unauthorized' });
    const isOwner = req.user.role === 'owner';
    const leads = await dbAll(
      isOwner
        ? "SELECT * FROM leads WHERE organisation_id = ? ORDER BY created_at DESC"
        : "SELECT * FROM leads WHERE organisation_id = ? AND card_user_id = ? ORDER BY created_at DESC",
      isOwner ? [req.user.organisationId] : [req.user.organisationId, req.user.id]
    );
    const headers = ['Tarih', 'Temsilci', 'Kart URL', 'Ziyaretçi Adı', 'Firma', 'Unvan', 'Telefon', 'E-Posta', 'Not', 'Durum', 'Satış Notu', 'Takip Tarihi', 'KVKK Onay', 'KVKK Tarih', 'KVKK IP'];
    const lines = [headers.map(escapeCsvCell).join(',')];
    leads.forEach((l) => {
      lines.push([
        l.created_at,
        l.card_owner_name,
        l.card_slug,
        l.visitor_name,
        l.visitor_company,
        l.visitor_title,
        l.visitor_phone,
        l.visitor_email,
        l.notes,
        l.status,
        l.sales_notes || '',
        l.follow_up_at || '',
        l.kvkk_accepted ? 'Evet' : 'Hayır',
        l.kvkk_accepted_at || '',
        l.kvkk_ip || ''
      ].map(escapeCsvCell).join(','));
    });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="kardly-leads.csv"');
    res.send('\uFEFF' + lines.join('\r\n'));
  } catch (err) {
    next(err);
  }
});

// Full Organisation Data Backup (JSON — Owner only; excludes password hashes & secret tokens)
app.get('/api/admin/backup/export', requireAuth, requireRole('owner'), apiLimiter, async (req, res, next) => {
  try {
    if (!req.user.organisationId) return res.status(401).json({ error: 'Unauthorized' });
    const orgId = req.user.organisationId;

    const [orgRow, settingRows, branchRows, userRows, cardRows, leadRows, inviteRows, eventSummaryRows, recentEventRows] = await Promise.all([
      dbGet("SELECT id, name, slug, subscription_tier, created_at FROM organisations WHERE id = ?", [orgId]),
      dbAll("SELECT key, value FROM organisation_settings WHERE organisation_id = ?", [orgId]),
      dbAll("SELECT id, name, address, phone, google_maps_url, lat, lng, marketplace_json, created_at FROM organisation_branches WHERE organisation_id = ? ORDER BY id ASC", [orgId]),
      dbAll("SELECT id, email, role, email_verified, created_at FROM users WHERE organisation_id = ? ORDER BY created_at ASC", [orgId]),
      dbAll(
        `SELECT c.slug, c.short_code, c.user_id, c.data, c.created_at, c.updated_at, u.email AS owner_email
         FROM cards c JOIN users u ON c.user_id = u.id
         WHERE u.organisation_id = ?
         ORDER BY c.created_at DESC`,
        [orgId]
      ),
      dbAll("SELECT * FROM leads WHERE organisation_id = ? ORDER BY created_at DESC", [orgId]),
      dbAll("SELECT id, email, role, status, accepted_at, expires_at, created_at FROM invitations WHERE organisation_id = ? ORDER BY created_at DESC", [orgId]),
      dbAll("SELECT card_slug, event_type, COUNT(*) AS count FROM card_events WHERE organisation_id = ? GROUP BY card_slug, event_type", [orgId]),
      dbAll("SELECT id, card_slug, card_user_id, event_type, meta, created_at FROM card_events WHERE organisation_id = ? ORDER BY created_at DESC LIMIT 5000", [orgId]),
    ]);

    const settings = parseOrgSettingsRows(settingRows);
    const branches = branchRows.map((b) => {
      let localPlatforms = {};
      try { localPlatforms = JSON.parse(b.marketplace_json || '{}'); } catch (e) {}
      return {
        id: b.id,
        name: b.name,
        address: b.address || '',
        phone: b.phone || '',
        googleMapsUrl: b.google_maps_url || '',
        lat: b.lat || '',
        lng: b.lng || '',
        localPlatforms,
        createdAt: b.created_at,
      };
    });

    const cards = cardRows.map((c) => {
      let parsed = {};
      try { parsed = JSON.parse(c.data || '{}'); } catch (e) {}
      return {
        slug: c.slug,
        shortCode: c.short_code || '',
        userId: c.user_id,
        ownerEmail: c.owner_email || '',
        createdAt: c.created_at,
        updatedAt: c.updated_at,
        data: parsed,
      };
    });

    const payload = {
      backupVersion: 1,
      platform: 'Kardly.site',
      exportedAt: new Date().toISOString(),
      organisation: orgRow || { id: orgId, name: settings.default_organisation || 'Kurum', slug: 'org' },
      settings,
      branches,
      teamMembers: userRows.map((u) => ({
        id: u.id,
        email: u.email,
        role: u.role,
        emailVerified: u.email_verified === 1,
        createdAt: u.created_at,
      })),
      cards,
      leads: leadRows,
      invitations: inviteRows,
      analyticsSummary: eventSummaryRows,
      recentEvents: recentEventRows,
    };

    const safeSlug = String(orgRow?.slug || 'kardly').replace(/[^a-z0-9-]+/gi, '-').toLowerCase();
    const dateStamp = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="kardly-kurum-yedek-${safeSlug}-${dateStamp}.json"`);
    res.setHeader('Cache-Control', 'no-store');
    res.send(JSON.stringify(payload, null, 2));
  } catch (err) {
    next(err);
  }
});

// Organisation Cards Backup (CSV / Excel compatible — Owner only)
app.get('/api/admin/backup/cards.csv', requireAuth, requireRole('owner'), apiLimiter, async (req, res, next) => {
  try {
    if (!req.user.organisationId) return res.status(401).json({ error: 'Unauthorized' });
    const orgId = req.user.organisationId;
    const [orgRow, branchRows, cardRows] = await Promise.all([
      dbGet("SELECT slug FROM organisations WHERE id = ?", [orgId]),
      dbAll("SELECT id, name FROM organisation_branches WHERE organisation_id = ?", [orgId]),
      dbAll(
        `SELECT c.slug, c.short_code, c.data, c.created_at, u.email AS owner_email
         FROM cards c JOIN users u ON c.user_id = u.id
         WHERE u.organisation_id = ?
         ORDER BY c.created_at DESC`,
        [orgId]
      ),
    ]);

    const branchMap = new Map(branchRows.map((b) => [String(b.id), b.name]));
    const orgSlug = orgRow?.slug || 'default';
    const origin = getRequestOrigin(req);

    const headers = [
      'Ad', 'Soyad', 'Unvan', 'Kurum', 'E-Posta', 'Telefon', 'Web',
      'Konum', 'Şube', 'Durum', 'Hesap E-Postası', 'Kart Slug', 'Kısa Kod',
      'Tam Kart Linki', 'Kısa Link', 'LinkedIn', 'Instagram', 'Oluşturulma'
    ];
    const lines = [headers.map(escapeCsvCell).join(',')];

    cardRows.forEach((c) => {
      let d = {};
      try { d = JSON.parse(c.data || '{}'); } catch (e) {}
      const branchName = d.branchId ? (branchMap.get(String(d.branchId)) || '') : '';
      const fullUrl = `${origin}/${orgSlug}/${c.slug}`;
      const shortUrl = c.short_code ? `${origin}/${c.short_code}` : '';
      lines.push([
        d.personal?.firstName || '',
        d.personal?.lastName || '',
        d.personal?.title || '',
        d.personal?.company || '',
        d.contact?.email || '',
        d.contact?.phone || '',
        d.contact?.website || '',
        d.personal?.location || '',
        branchName,
        d.status === 'suspended' ? 'Askıda' : 'Aktif',
        c.owner_email || '',
        c.slug,
        c.short_code || '',
        fullUrl,
        shortUrl,
        d.social?.linkedin || '',
        d.social?.instagram || '',
        c.created_at || '',
      ].map(escapeCsvCell).join(','));
    });

    const safeSlug = String(orgSlug).replace(/[^a-z0-9-]+/gi, '-').toLowerCase();
    const dateStamp = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="kardly-kartvizitler-${safeSlug}-${dateStamp}.csv"`);
    res.setHeader('Cache-Control', 'no-store');
    res.send('\uFEFF' + lines.join('\r\n'));
  } catch (err) {
    next(err);
  }
});

// Personal Data Backup (JSON — Any authenticated user's own account, cards & leads)
app.get('/api/account/backup', requireAuth, apiLimiter, async (req, res, next) => {
  try {
    if (!req.user.id) return res.status(401).json({ error: 'Unauthorized' });
    const [userRow, cardRows, leadRows] = await Promise.all([
      dbGet("SELECT id, email, role, email_verified, created_at FROM users WHERE id = ?", [req.user.id]),
      dbAll("SELECT slug, short_code, data, created_at, updated_at FROM cards WHERE user_id = ? ORDER BY created_at DESC", [req.user.id]),
      dbAll("SELECT * FROM leads WHERE card_user_id = ? ORDER BY created_at DESC", [req.user.id]),
    ]);

    const cards = cardRows.map((c) => {
      let parsed = {};
      try { parsed = JSON.parse(c.data || '{}'); } catch (e) {}
      return {
        slug: c.slug,
        shortCode: c.short_code || '',
        createdAt: c.created_at,
        updatedAt: c.updated_at,
        data: parsed,
      };
    });

    const dateStamp = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="kardly-kisisel-yedek-${dateStamp}.json"`);
    res.setHeader('Cache-Control', 'no-store');
    res.send(JSON.stringify({
      backupVersion: 1,
      platform: 'Kardly.site',
      exportedAt: new Date().toISOString(),
      user: userRow ? {
        id: userRow.id,
        email: userRow.email,
        role: userRow.role,
        emailVerified: userRow.email_verified === 1,
        createdAt: userRow.created_at,
      } : null,
      cards,
      leads: leadRows,
    }, null, 2));
  } catch (err) {
    next(err);
  }
});

// 3. PRIVACY-FRIENDLY CARD ANALYTICS
app.post('/api/analytics/event', publicReadLimiter, [
  body('eventType').isIn(['view', 'vcard', 'qr_scan', 'whatsapp', 'email', 'call', 'link_click', 'booking_click', 'pdf_click', 'video_click', 'review_click']),
  body('slug').optional().trim(),
  body('shortCode').optional().trim(),
  body('orgSlug').optional().trim(),
  body('meta').optional().trim().isLength({ max: 200 })
], handleValidationErrors, async (req, res, next) => {
  try {
    const target = await resolvePublicCardOwner({
      slug: req.body.slug,
      shortCode: req.body.shortCode,
      orgSlug: req.body.orgSlug
    });
    if (!target || !target.organisation_id) return res.json({ ok: true });
    await dbRun(
      "INSERT INTO card_events (organisation_id, card_slug, card_user_id, event_type, meta) VALUES (?, ?, ?, ?, ?)",
      [target.organisation_id, target.slug, target.user_id, req.body.eventType, req.body.meta || '']
    );
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

app.get('/api/admin/analytics', requireAuth, apiLimiter, async (req, res, next) => {
  try {
    if (!req.user.organisationId) return res.status(401).json({ error: 'Unauthorized' });
    const isOwner = req.user.role === 'owner';
    const scopeSql = isOwner ? "organisation_id = ?" : "organisation_id = ? AND card_user_id = ?";
    const scopeParams = isOwner ? [req.user.organisationId] : [req.user.organisationId, req.user.id];

    const summaryRows = await dbAll(
      `SELECT event_type, COUNT(*) as total FROM card_events WHERE ${scopeSql} GROUP BY event_type`,
      scopeParams
    );
    const totals = {
      view: 0, vcard: 0, qr_scan: 0, whatsapp: 0, email: 0, call: 0, link_click: 0,
      booking_click: 0, pdf_click: 0, video_click: 0, review_click: 0,
    };
    summaryRows.forEach((r) => { totals[r.event_type] = r.total; });

    const leadCountRow = await dbGet(
      `SELECT COUNT(*) as total FROM leads WHERE ${scopeSql}`,
      scopeParams
    );

    const dailyRows = await dbAll(
      `SELECT date(created_at) as day,
              SUM(CASE WHEN event_type = 'view' THEN 1 ELSE 0 END) as views,
              SUM(CASE WHEN event_type != 'view' THEN 1 ELSE 0 END) as actions
       FROM card_events
       WHERE ${scopeSql} AND created_at >= date('now', '-14 days')
       GROUP BY date(created_at)
       ORDER BY day ASC`,
      scopeParams
    );

    const eventRows = await dbAll(
      `SELECT card_slug,
              SUM(CASE WHEN event_type = 'view' THEN 1 ELSE 0 END) as views,
              SUM(CASE WHEN event_type = 'vcard' THEN 1 ELSE 0 END) as vcards,
              SUM(CASE WHEN event_type IN ('whatsapp', 'call', 'email', 'link_click', 'booking_click', 'pdf_click', 'video_click', 'review_click') THEN 1 ELSE 0 END) as clicks
       FROM card_events
       WHERE ${scopeSql}
       GROUP BY card_slug`,
      scopeParams
    );

    const leadRows = await dbAll(
      `SELECT card_slug, COUNT(*) as leads
       FROM leads
       WHERE ${scopeSql}
       GROUP BY card_slug`,
      scopeParams
    );

    const cardRows = await dbAll(
      `SELECT c.slug, c.data
       FROM cards c JOIN users u ON c.user_id = u.id
       WHERE ${isOwner ? 'u.organisation_id = ?' : 'u.organisation_id = ? AND c.user_id = ?'}`,
      scopeParams
    );

    const branchRows = await dbAll(
      `SELECT id, name FROM organisation_branches WHERE organisation_id = ? ORDER BY name ASC`,
      [req.user.organisationId]
    );

    const branchMap = {};
    branchRows.forEach((b) => {
      branchMap[String(b.id)] = b.name;
    });

    const eventsBySlug = {};
    eventRows.forEach((r) => {
      eventsBySlug[r.card_slug] = {
        views: Number(r.views) || 0,
        vcards: Number(r.vcards) || 0,
        clicks: Number(r.clicks) || 0,
      };
    });

    const leadsBySlug = {};
    leadRows.forEach((r) => {
      leadsBySlug[r.card_slug] = Number(r.leads) || 0;
    });

    const cardMetaBySlug = {};
    cardRows.forEach((c) => {
      let parsed = {};
      try { parsed = JSON.parse(c.data || '{}'); } catch (e) {}
      const fullName = `${parsed.personal?.firstName || ''} ${parsed.personal?.lastName || ''}`.trim();
      const bId = parsed.branchId ? String(parsed.branchId) : '';
      cardMetaBySlug[c.slug] = {
        name: fullName || c.slug,
        title: parsed.personal?.title || '',
        branchId: bId || null,
        branchName: bId && branchMap[bId] ? branchMap[bId] : '',
      };
    });

    const allSlugs = new Set([
      ...Object.keys(cardMetaBySlug),
      ...Object.keys(eventsBySlug),
      ...Object.keys(leadsBySlug),
    ]);

    const enrichedCards = [];
    const branchAgg = {};
    branchRows.forEach((b) => {
      branchAgg[String(b.id)] = {
        branchId: b.id,
        branchName: b.name,
        cardCount: 0,
        views: 0,
        vcards: 0,
        clicks: 0,
        leads: 0,
      };
    });

    allSlugs.forEach((slugKey) => {
      const ev = eventsBySlug[slugKey] || { views: 0, vcards: 0, clicks: 0 };
      const ld = leadsBySlug[slugKey] || 0;
      const meta = cardMetaBySlug[slugKey] || {
        name: slugKey === '__corporate__' ? 'Kurumsal Mini Site' : slugKey,
        title: slugKey === '__corporate__' ? 'Ortak Şirket Sayfası' : '',
        branchId: null,
        branchName: '',
      };
      const hasActivity = ev.views > 0 || ev.vcards > 0 || ev.clicks > 0 || ld > 0 || Boolean(cardMetaBySlug[slugKey]);
      if (!hasActivity) return;

      enrichedCards.push({
        card_slug: slugKey,
        name: meta.name,
        title: meta.title,
        branchId: meta.branchId,
        branchName: meta.branchName,
        views: ev.views,
        vcards: ev.vcards,
        clicks: ev.clicks,
        leads: ld,
      });

      if (isOwner && slugKey !== '__corporate__') {
        const bKey = (meta.branchId && branchAgg[meta.branchId]) ? meta.branchId : '_general';
        if (!branchAgg[bKey]) {
          branchAgg[bKey] = {
            branchId: null,
            branchName: 'Şubesiz / Merkez',
            cardCount: 0,
            views: 0,
            vcards: 0,
            clicks: 0,
            leads: 0,
          };
        }
        if (cardMetaBySlug[slugKey]) branchAgg[bKey].cardCount += 1;
        branchAgg[bKey].views += ev.views;
        branchAgg[bKey].vcards += ev.vcards;
        branchAgg[bKey].clicks += ev.clicks;
        branchAgg[bKey].leads += ld;
      }
    });

    enrichedCards.sort((a, b) => (b.views - a.views) || (b.leads - a.leads) || (b.vcards - a.vcards) || (b.clicks - a.clicks));
    const topCards = enrichedCards.slice(0, 25);
    const branchLeaderboard = isOwner
      ? Object.values(branchAgg).sort((a, b) => (b.leads - a.leads) || (b.views - a.views) || (b.vcards - a.vcards))
      : [];

    res.json({
      totals,
      totalLeads: leadCountRow?.total || 0,
      daily: dailyRows,
      topCards,
      branchLeaderboard,
    });
  } catch (err) {
    next(err);
  }
});

// 4. BRANCH / DEPARTMENT PROFILES
app.get('/api/admin/branches', requireAuth, apiLimiter, async (req, res, next) => {
  try {
    if (!req.user.organisationId) return res.status(401).json({ error: 'Unauthorized' });
    const rows = await dbAll(
      "SELECT * FROM organisation_branches WHERE organisation_id = ? ORDER BY id ASC",
      [req.user.organisationId]
    );
    res.json(rows.map((b) => {
      let localPlatforms = {};
      try { localPlatforms = JSON.parse(b.marketplace_json || '{}'); } catch (e) {}
      return {
        id: b.id,
        name: b.name,
        address: b.address || '',
        googleMapsUrl: b.google_maps_url || '',
        lat: b.lat || '',
        lng: b.lng || '',
        phone: b.phone || '',
        localPlatforms,
      };
    }));
  } catch (err) {
    next(err);
  }
});

app.post('/api/admin/branches', requireAuth, requireRole('owner'), apiLimiter, csrfProtection, [
  body('name').trim().isLength({ min: 1, max: 120 }),
  body('address').optional({ checkFalsy: true }).trim().isLength({ max: 300 }),
  body('googleMapsUrl').optional({ checkFalsy: true }).trim().isLength({ max: 500 }),
  body('lat').optional({ checkFalsy: true }).trim().isLength({ max: 30 }),
  body('lng').optional({ checkFalsy: true }).trim().isLength({ max: 30 }),
  body('phone').optional({ checkFalsy: true }).trim().isLength({ max: 50 })
], handleValidationErrors, async (req, res, next) => {
  try {
    const quota = await getOrgPlanAndUsage(req.user.organisationId);
    if (quota.branchCount >= quota.limits.branches) {
      return res.status(403).json({
        error: `Mevcut (${quota.planRow?.name_tr || quota.planKey}) paketinizin ${quota.limits.branches} şube kotası doldu. Üst pakete yükseltin.`,
        code: 'QUOTA_EXCEEDED',
      });
    }
    const mpJson = JSON.stringify(req.body.localPlatforms || {});
    const created = await new Promise((resolve, reject) => {
      db.run(
        `INSERT INTO organisation_branches (organisation_id, name, address, google_maps_url, lat, lng, phone, marketplace_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          req.user.organisationId,
          req.body.name,
          req.body.address || '',
          req.body.googleMapsUrl || '',
          req.body.lat || '',
          req.body.lng || '',
          req.body.phone || '',
          mpJson
        ],
        function (err) {
          if (err) reject(err);
          else resolve({ id: this.lastID });
        }
      );
    });
    res.status(201).json({ success: true, id: created.id });
  } catch (err) {
    next(err);
  }
});

app.put('/api/admin/branches/:id', requireAuth, requireRole('owner'), apiLimiter, csrfProtection, [
  body('name').trim().isLength({ min: 1, max: 120 })
], handleValidationErrors, async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!id) return res.status(400).json({ error: 'Invalid branch ID' });
    await dbRun(
      `UPDATE organisation_branches
       SET name = ?, address = ?, google_maps_url = ?, lat = ?, lng = ?, phone = ?, marketplace_json = ?
       WHERE id = ? AND organisation_id = ?`,
      [
        req.body.name,
        req.body.address || '',
        req.body.googleMapsUrl || '',
        req.body.lat || '',
        req.body.lng || '',
        req.body.phone || '',
        JSON.stringify(req.body.localPlatforms || {}),
        id,
        req.user.organisationId
      ]
    );
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

app.delete('/api/admin/branches/:id', requireAuth, requireRole('owner'), apiLimiter, csrfProtection, async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!id) return res.status(400).json({ error: 'Invalid branch ID' });
    await dbRun("DELETE FROM organisation_branches WHERE id = ? AND organisation_id = ?", [id, req.user.organisationId]);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// 5. OFFBOARDING QUICK STATUS & REDIRECT TOGGLE
app.patch('/api/admin/cards/:userId/:slug/status', requireAuth, requireRole('owner'), apiLimiter, csrfProtection, [
  param('userId').isUUID(),
  slugValidation,
  body('status').isIn(['active', 'suspended'])
], handleValidationErrors, async (req, res, next) => {
  try {
    const targetUserId = req.params.userId;
    const slug = req.params.slug.toLowerCase();
    const row = await dbGet(
      `SELECT c.data, c.short_code FROM cards c
       JOIN users u ON c.user_id = u.id
       WHERE c.slug = ? AND c.user_id = ? AND u.organisation_id = ?`,
      [slug, targetUserId, req.user.organisationId]
    );
    if (!row) return res.status(404).json({ error: 'Card not found' });

    const cardData = JSON.parse(row.data || '{}');
    cardData.status = req.body.status;
    if (req.body.offboarding && typeof req.body.offboarding === 'object') {
      cardData.offboarding = {
        redirectType: ['org', 'card', 'message'].includes(req.body.offboarding.redirectType) ? req.body.offboarding.redirectType : 'message',
        redirectSlug: (req.body.offboarding.redirectSlug || '').trim().toLowerCase().replace(/[^a-z0-9-]/g, '').substring(0, 100),
        redirectMessage: (req.body.offboarding.redirectMessage || '').trim().substring(0, 400),
        contactPhone: (req.body.offboarding.contactPhone || '').trim().substring(0, 50),
        contactEmail: (req.body.offboarding.contactEmail || '').trim().substring(0, 120),
      };
    }
    await dbRun("UPDATE cards SET data = ?, updated_at = CURRENT_TIMESTAMP WHERE slug = ? AND user_id = ?", [JSON.stringify(cardData), slug, targetUserId]);
    await invalidatePreviewCache(slug, row.short_code);
    res.json({ success: true, status: cardData.status });
  } catch (err) {
    next(err);
  }
});

// 5b. ASSIGN / CREATE EMPLOYEE LOGIN OR INVITE FOR AN EXISTING CARD (Owners only)
app.patch('/api/admin/cards/:userId/:slug/assign', requireAuth, requireRole('owner'), apiLimiter, csrfProtection, [
  param('userId').isUUID(),
  slugValidation,
  body('mode').isIn(['existing', 'create_user', 'invite'])
], handleValidationErrors, async (req, res, next) => {
  try {
    const currentOwnerId = req.params.userId;
    const slug = req.params.slug.toLowerCase();
    const { mode, targetUserId, email, password, branchId } = req.body;

    const cardRow = await dbGet(
      `SELECT c.data, c.short_code, u.organisation_id
       FROM cards c
       JOIN users u ON c.user_id = u.id
       WHERE c.slug = ? AND c.user_id = ? AND u.organisation_id = ?`,
      [slug, currentOwnerId, req.user.organisationId]
    );
    if (!cardRow) return res.status(404).json({ error: 'Kartvizit bulunamadı.' });

    let cardData = {};
    try { cardData = JSON.parse(cardRow.data || '{}'); } catch (e) {}
    if (!cardData.contact) cardData.contact = {};
    if (branchId !== undefined) {
      cardData.branchId = branchId ? parseInt(branchId, 10) || null : null;
    }

    const moveCardToUser = async (nextUserId) => {
      await dbRun(
        "UPDATE cards SET user_id = ?, data = ?, updated_at = CURRENT_TIMESTAMP WHERE slug = ? AND user_id = ?",
        [nextUserId, JSON.stringify(cardData), slug, currentOwnerId]
      );
      await dbRun(
        "UPDATE leads SET card_user_id = ? WHERE card_slug = ? AND organisation_id = ?",
        [nextUserId, slug, req.user.organisationId]
      );
      await dbRun(
        "UPDATE card_events SET card_user_id = ? WHERE card_slug = ? AND organisation_id = ?",
        [nextUserId, slug, req.user.organisationId]
      );
      await invalidatePreviewCache(slug, cardRow.short_code);
    };

    if (mode === 'existing') {
      if (!targetUserId || !validator.isUUID(String(targetUserId))) {
        return res.status(400).json({ error: 'Geçerli bir ekip üyesi seçin.' });
      }
      const targetUser = await dbGet(
        "SELECT id, email, role FROM users WHERE id = ? AND organisation_id = ?",
        [targetUserId, req.user.organisationId]
      );
      if (!targetUser) return res.status(404).json({ error: 'Hedef kullanıcı kurumunuzda bulunamadı.' });
      await moveCardToUser(targetUser.id);
      return res.json({ success: true, userId: targetUser.id, email: targetUser.email, role: targetUser.role });
    }

    const emailLower = String(email || '').trim().toLowerCase();
    if (!isValidEmail(emailLower)) {
      return res.status(400).json({ error: 'Geçerli bir e-posta adresi girin.' });
    }

    if (mode === 'create_user') {
      if (!password || String(password).length < 8) {
        return res.status(400).json({ error: 'Şifre en az 8 karakter olmalıdır.' });
      }
      const existingUser = await dbGet("SELECT id, organisation_id FROM users WHERE email = ?", [emailLower]);
      if (existingUser) {
        return res.status(400).json({ error: 'Bu e-posta adresiyle kayıtlı bir kullanıcı zaten mevcut.' });
      }
      const newUserId = nodeCrypto.randomUUID();
      const passwordHash = await bcrypt.hash(String(password), 10);
      await dbRun(
        "INSERT INTO users (id, email, password_hash, organisation_id, role, email_verified) VALUES (?, ?, ?, ?, 'member', 0)",
        [newUserId, emailLower, passwordHash, req.user.organisationId]
      );
      cardData.contact.email = emailLower;
      await moveCardToUser(newUserId);
      return res.json({ success: true, userId: newUserId, email: emailLower, role: 'member' });
    }

    // mode === 'invite'
    const existingUser = await dbGet("SELECT id, organisation_id, role FROM users WHERE email = ?", [emailLower]);
    if (existingUser) {
      if (existingUser.organisation_id === req.user.organisationId) {
        cardData.contact.email = emailLower;
        await moveCardToUser(existingUser.id);
        return res.json({ success: true, alreadyRegistered: true, userId: existingUser.id, email: emailLower, role: existingUser.role });
      }
      return res.status(400).json({ error: 'Bu e-posta adresi başka bir kurumda zaten kayıtlı.' });
    }

    cardData.contact.email = emailLower;
    await dbRun(
      "UPDATE cards SET data = ?, updated_at = CURRENT_TIMESTAMP WHERE slug = ? AND user_id = ?",
      [JSON.stringify(cardData), slug, currentOwnerId]
    );
    await invalidatePreviewCache(slug, cardRow.short_code);

    const existingInv = await dbGet(
      "SELECT id, token, status FROM invitations WHERE email = ? AND organisation_id = ? AND status IN ('pending', 'sent') AND expires_at > datetime('now')",
      [emailLower, req.user.organisationId]
    );
    if (existingInv) {
      return res.json({
        success: true,
        invitationId: existingInv.id,
        status: existingInv.status,
        invitationUrl: `${APP_URL}/invite/${existingInv.token}`,
        warning: 'Bu e-posta için zaten aktif bir davet mevcut; aynı davet linki bu kartla eşleştirildi.',
      });
    }

    const token = nodeCrypto.randomBytes(32).toString('hex');
    const invitationId = nodeCrypto.randomUUID();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);
    await dbRun(
      "INSERT INTO invitations (id, organisation_id, email, token, role, invited_by, expires_at, status) VALUES (?, ?, ?, ?, 'member', ?, ?, 'pending')",
      [invitationId, req.user.organisationId, emailLower, token, req.user.id, expiresAt.toISOString()]
    );

    const org = await dbGet("SELECT name FROM organisations WHERE id = ?", [req.user.organisationId]);
    const orgName = org?.name || 'Kardly.site';
    const invitationUrl = `${APP_URL}/invite/${token}`;
    const mailer = await getActiveMailTransport();
    let emailStatus = mailer.configured ? 'sent' : 'pending';
    let emailError = mailer.configured ? null : 'SMTP is not configured';
    try {
      if (mailer.transporter) {
        const safeOrgName = escapeXml(orgName);
        const safeInviteUrl = escapeXml(invitationUrl);
        await mailer.transporter.sendMail({
          from: mailer.from,
          to: emailLower,
          subject: `${orgName} — Kardly.site Dijital Kartvizit & Panel Davetiyesi`,
          text: `${orgName} ekibindeki dijital kartvizitiniz hazır! Şifrenizi belirleyip panelinize giriş yapmak için tıklayın: ${invitationUrl} (7 gün geçerlidir).`,
          html: `
            <h2>${safeOrgName} ekibine davet edildiniz</h2>
            <p>Kardly.site üzerinde dijital kartvizitiniz oluşturuldu. Şifrenizi belirleyip kartvizit ve lead panelinize girmek için aşağıdaki bağlantıya tıklayın:</p>
            <p><a href="${safeInviteUrl}" style="background-color: #F43F7A; color: white; padding: 10px 20px; text-decoration: none; border-radius: 8px; display: inline-block;">Daveti Kabul Et</a></p>
            <p>Bu davetiye 7 gün geçerlidir.</p>
          `
        });
      }
    } catch (e) {
      emailStatus = 'failed';
      emailError = e.message;
    }
    await dbRun("UPDATE invitations SET status = ? WHERE id = ?", [emailStatus, invitationId]);

    return res.json({
      success: true,
      invitationId,
      status: emailStatus,
      invitationUrl,
      ...(emailStatus !== 'sent' && {
        warning: emailStatus === 'pending'
          ? 'Kart davetle eşleştirildi. E-posta sunucusu tanımlı olmadığı için alttaki davet linkini kopyalayıp çalışana gönderebilirsiniz.'
          : `Kart eşleştirildi ancak e-posta gönderilemedi (${emailError}). Alttaki davet linkini kopyalayıp doğrudan iletebilirsiniz.`,
      }),
    });
  } catch (err) {
    next(err);
  }
});

// 6. BULK CSV EMPLOYEE IMPORT
const ensureUniqueShortCodeAsync = () => new Promise((resolve, reject) => {
  ensureUniqueShortCode(db, (err, code) => (err ? reject(err) : resolve(code)));
});

const turkishSlugify = (str = '') => {
  const map = { ç: 'c', ğ: 'g', ı: 'i', İ: 'i', ö: 'o', ş: 's', ü: 'u', Ç: 'c', Ğ: 'g', Ö: 'o', Ş: 's', Ü: 'u' };
  return str
    .replace(/[çğıİöşüÇĞÖŞÜ]/g, (m) => map[m] || m)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .substring(0, 45);
};

app.post('/api/admin/cards/bulk-import', requireAuth, requireRole('owner'), apiLimiter, csrfProtection, [
  body('rows').isArray({ min: 1, max: 200 }),
  body('sendInvites').optional().isBoolean()
], handleValidationErrors, async (req, res, next) => {
  try {
    const orgSettings = await new Promise((resolve, reject) => {
      getOrganizationSettings(req.user.organisationId, (err, s) => (err ? reject(err) : resolve(s)));
    });
    const quota = await getOrgPlanAndUsage(req.user.organisationId);
    if (quota.cardCount >= quota.limits.cards) {
      return res.status(403).json({
        error: `Mevcut (${quota.planRow?.name_tr || quota.planKey}) paketinizin ${quota.limits.cards} kartvizit kotası doldu. Toplu ekleme için üst pakete yükseltin.`,
        code: 'QUOTA_EXCEEDED',
      });
    }
    const sendInvites = Boolean(req.body.sendInvites);
    const primaryColor = orgSettings.theme_colors?.[0]?.name || 'rose';
    const created = [];
    const skipped = [];
    const invitationsCreated = [];

    for (const raw of req.body.rows) {
      if (quota.cardCount + created.length >= quota.limits.cards) {
        skipped.push({ row: raw, reason: `Paket kotası (${quota.limits.cards} kartvizit) doldu` });
        continue;
      }
      const firstName = (raw.firstName || '').trim().substring(0, 100);
      const lastName = (raw.lastName || '').trim().substring(0, 100);
      if (!firstName && !lastName) {
        skipped.push({ row: raw, reason: 'Ad soyad boş' });
        continue;
      }

      const rowEmail = (raw.email || '').trim().substring(0, 150).toLowerCase();
      let assignedUserId = req.user.id;
      let inviteUrlForCard = null;

      if (sendInvites && rowEmail && validator.isEmail(rowEmail)) {
        const existingUser = await dbGet(
          "SELECT id FROM users WHERE LOWER(email) = ? AND organisation_id = ? LIMIT 1",
          [rowEmail, req.user.organisationId]
        );
        if (existingUser) {
          assignedUserId = existingUser.id;
        } else {
          // Ensure pending invitation exists for this email
          const existingInv = await dbGet(
            "SELECT token FROM invitations WHERE LOWER(email) = ? AND organisation_id = ? AND accepted_at IS NULL LIMIT 1",
            [rowEmail, req.user.organisationId]
          );
          if (existingInv?.token) {
            inviteUrlForCard = `${APP_URL}/invite/${existingInv.token}`;
          } else {
            const invId = nodeCrypto.randomUUID();
            const invToken = nodeCrypto.randomBytes(32).toString('hex');
            const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
            await dbRun(
              `INSERT INTO invitations (id, email, organisation_id, role, token, invited_by, expires_at, status)
               VALUES (?, ?, ?, 'member', ?, ?, ?, 'pending')`,
              [invId, rowEmail, req.user.organisationId, invToken, req.user.id, expiresAt]
            );
            inviteUrlForCard = `${APP_URL}/invite/${invToken}`;
            invitationsCreated.push({ email: rowEmail, invitationUrl: inviteUrlForCard });

            const bulkMailer = await getActiveMailTransport();
            if (bulkMailer.transporter) {
              const orgName = orgSettings.default_organisation || 'Kardly.site';
              const safeOrgName = escapeXml(orgName);
              const safeInviteUrl = escapeXml(inviteUrlForCard);
              bulkMailer.transporter.sendMail({
                from: bulkMailer.from,
                to: rowEmail,
                subject: `${orgName} — Dijital Kartvizit Hesabınız Hazır`,
                text: `${orgName} ekibi için dijital kartvizitiniz oluşturuldu. Hesabınızı aktif etmek için davet linkine tıklayın: ${inviteUrlForCard}`,
                html: `<p><strong>${safeOrgName}</strong> ekibi için dijital kartvizitiniz oluşturuldu.</p><p>Şifrenizi belirleyip kartınızı düzenlemek için tıklayın: <a href="${safeInviteUrl}">${safeInviteUrl}</a></p>`,
              }).catch(() => {});
            }
          }
        }
      }

      let baseSlug = turkishSlugify(raw.slug || `${firstName}-${lastName}`) || `uye-${Date.now().toString(36)}`;
      if (baseSlug.length < 2) baseSlug = `${baseSlug}-kart`;
      if (/^[a-zA-Z0-9]{7}$/.test(baseSlug) || RESERVED_SLUGS.has(baseSlug)) {
        baseSlug = `${baseSlug}-ekip`;
      }

      // Find unique slug
      let candidateSlug = baseSlug;
      let suffix = 2;
      while (true) {
        const clash = await dbGet("SELECT 1 FROM cards WHERE slug = ? LIMIT 1", [candidateSlug]);
        if (!clash && !RESERVED_SLUGS.has(candidateSlug) && !/^[a-zA-Z0-9]{7}$/.test(candidateSlug)) break;
        candidateSlug = `${baseSlug}-${suffix++}`;
      }

      const shortCode = await ensureUniqueShortCodeAsync();
      const cardData = {
        personal: {
          firstName,
          lastName,
          title: (raw.title || '').trim().substring(0, 200),
          company: orgSettings.default_organisation || '',
          bio: (raw.bio || '').trim().substring(0, 1000),
          location: (raw.location || '').trim().substring(0, 200),
        },
        contact: {
          email: rowEmail,
          phone: (raw.phone || '').trim().substring(0, 50),
          website: (raw.website || '').trim().substring(0, 300),
        },
        social: { linkedin: '', twitter: '', instagram: '', github: '', matrix: '' },
        theme: { color: primaryColor, style: orgSettings.default_card_style || 'wave' },
        images: { avatar: '', banner: '' },
        links: [],
        privacy: { requireInteraction: true, clientSideObfuscation: false, blockRobots: false },
        sendDetails: { enabled: true, whatsapp: true, email: true, call: true },
        navigation: { enabled: false, label: '', address: '', googleMapsUrl: '', lat: '', lng: '' },
        localPlatforms: {},
        status: 'active',
        branchId: raw.branchId ? parseInt(raw.branchId, 10) || null : null,
      };

      await dbRun(
        "INSERT INTO cards (slug, user_id, data, short_code) VALUES (?, ?, ?, ?)",
        [candidateSlug, assignedUserId, JSON.stringify(cardData), shortCode]
      );
      created.push({
        slug: candidateSlug,
        shortCode,
        name: `${firstName} ${lastName}`.trim(),
        email: rowEmail,
        invitationUrl: inviteUrlForCard,
      });
    }

    res.json({
      success: true,
      createdCount: created.length,
      skippedCount: skipped.length,
      invitationsCreated,
      created,
      skipped,
    });
  } catch (err) {
    next(err);
  }
});

// 7. BULK NFC / QR PRINT PACK
app.get('/api/admin/cards/qr-pack', requireAuth, requireRole('owner'), apiLimiter, async (req, res, next) => {
  try {
    if (!req.user.organisationId) return res.status(401).json({ error: 'Unauthorized' });
    const orgRow = await dbGet("SELECT slug, name FROM organisations WHERE id = ?", [req.user.organisationId]);
    const orgSlug = orgRow?.slug || 'default';
    const rows = await dbAll(
      `SELECT c.slug, c.short_code, c.data
       FROM cards c JOIN users u ON c.user_id = u.id
       WHERE u.organisation_id = ?
       ORDER BY c.created_at DESC`,
      [req.user.organisationId]
    );

    const origin = getRequestOrigin(req);
    const customOrg = await resolveOrgByHost(req);
    const items = [];
    for (const r of rows) {
      let parsed = {};
      try { parsed = JSON.parse(r.data || '{}'); } catch (e) {}
      if (parsed.status === 'suspended') continue;
      const fullUrl = (customOrg && customOrg.id === req.user.organisationId)
        ? `${origin}/${r.slug}`
        : `${origin}/${orgSlug}/${r.slug}`;
      const shortUrl = r.short_code ? `${origin}/${r.short_code}` : fullUrl;
      const qrScanUrl = `${shortUrl}?src=qr`;
      const qrDataUrl = await QRCode.toDataURL(qrScanUrl, { errorCorrectionLevel: 'M', width: 220, margin: 1 });
      items.push({
        slug: r.slug,
        shortCode: r.short_code || '',
        name: `${parsed.personal?.firstName || ''} ${parsed.personal?.lastName || ''}`.trim() || r.slug,
        title: parsed.personal?.title || '',
        email: parsed.contact?.email || '',
        phone: parsed.contact?.phone || '',
        fullUrl,
        shortUrl,
        qrDataUrl,
      });
    }
    res.json({ orgName: orgRow?.name || '', orgSlug, items });
  } catch (err) {
    next(err);
  }
});

// 8. PUBLIC TEAM DIRECTORY (/{orgSlug}/ekip) & CUSTOM DOMAIN HOST LOOKUP
app.get('/api/org/:orgSlug/directory', publicReadLimiter, [
  param('orgSlug').trim().matches(/^[a-z0-9-]+$/)
], handleValidationErrors, async (req, res, next) => {
  try {
    const orgSlug = req.params.orgSlug.toLowerCase();
    const org = await dbGet("SELECT id, name, slug FROM organisations WHERE slug = ?", [orgSlug]);
    if (!org) return res.status(404).json({ error: 'Kurum bulunamadı' });

    const settings = await new Promise((resolve, reject) => {
      getOrganizationSettings(org.id, (err, s) => (err ? reject(err) : resolve(s)));
    });
    if (settings.enable_team_directory === false && settings.mini_site_enabled === false) {
      return res.status(403).json({ error: 'Bu kurum için herkese açık kurumsal sayfa ve ekip dizini kapalı.' });
    }

    const branches = await dbAll(
      "SELECT id, name, address, phone, google_maps_url, lat, lng FROM organisation_branches WHERE organisation_id = ? ORDER BY name ASC",
      [org.id]
    );
    const cardRows = await dbAll(
      `SELECT c.slug, c.short_code, c.data
       FROM cards c JOIN users u ON c.user_id = u.id
       WHERE u.organisation_id = ?
       ORDER BY c.created_at DESC`,
      [org.id]
    );

    const members = [];
    cardRows.forEach((r) => {
      try {
        const parsed = JSON.parse(r.data || '{}');
        if (parsed.status === 'suspended') return;
        members.push({
          slug: r.slug,
          shortCode: r.short_code || null,
          name: `${parsed.personal?.firstName || ''} ${parsed.personal?.lastName || ''}`.trim() || r.slug,
          title: parsed.personal?.title || '',
          location: parsed.personal?.location || '',
          phone: parsed.contact?.phone || '',
          email: parsed.contact?.email || '',
          avatar: parsed.images?.avatar || '',
          branchId: parsed.branchId || null,
        });
      } catch (e) {}
    });

    const primaryColorObj = Array.isArray(settings.theme_colors) && settings.theme_colors[0] ? settings.theme_colors[0] : null;
    res.json({
      orgName: settings.default_organisation || org.name,
      orgSlug: org.slug,
      companyLogoUrl: settings.company_logo_url || '',
      defaultCoverUrl: settings.default_cover_url || '',
      themeVariant: settings.theme_variant || 'kardly',
      primaryGradient: primaryColorObj?.gradientStyle || 'linear-gradient(135deg, #F43F7A, #7C3AED)',
      primaryAccent: primaryColorObj?.textStyle || primaryColorObj?.hexBase || '#F43F7A',
      kvkkEnabled: settings.kvkk_enabled !== false,
      kvkkText: settings.kvkk_text || '',
      mandatoryLinks: Array.isArray(settings.mandatory_links) ? settings.mandatory_links : [],
      miniSite: {
        enabled: settings.mini_site_enabled !== false,
        tagline: settings.mini_site_tagline || '',
        about: settings.mini_site_about || '',
        highlights: Array.isArray(settings.mini_site_highlights) ? settings.mini_site_highlights : [],
        phone: settings.mini_site_phone || '',
        whatsapp: settings.mini_site_whatsapp || '',
        email: settings.mini_site_email || '',
        website: settings.mini_site_website || '',
        catalogUrl: settings.mini_site_catalog_url || '',
        bookingUrl: settings.mini_site_booking_url || '',
        services: Array.isArray(settings.mini_site_services) ? settings.mini_site_services : [],
        socials: settings.mini_site_socials || {},
        localPlatforms: settings.local_platforms && typeof settings.local_platforms === 'object' ? settings.local_platforms : {},
      },
      branches,
      members,
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/org/by-host', publicReadLimiter, async (req, res, next) => {
  try {
    const row = await resolveOrgByHost(req, req.query.host || null);
    if (!row) return res.json({ matched: false });
    res.json({ matched: true, orgSlug: row.slug, orgName: row.name, customDomain: row.custom_domain });
  } catch (err) {
    next(err);
  }
});

// ==================== SAAS SUBSCRIPTION, BILLING & SUPER ADMIN ====================

function formatPlanRow(row) {
  let features = { tr: [], en: [], de: [] };
  try {
    const parsed = JSON.parse(row.features_json || '{}');
    if (Array.isArray(parsed)) {
      features = { tr: parsed, en: parsed, de: parsed };
    } else if (parsed && typeof parsed === 'object') {
      features = {
        tr: Array.isArray(parsed.tr) ? parsed.tr : [],
        en: Array.isArray(parsed.en) ? parsed.en : [],
        de: Array.isArray(parsed.de) ? parsed.de : [],
      };
    }
  } catch (e) {}
  return {
    plan_key: row.plan_key,
    name_tr: row.name_tr,
    name_en: row.name_en,
    name_de: row.name_de,
    badge_tr: row.badge_tr || '',
    badge_en: row.badge_en || '',
    badge_de: row.badge_de || '',
    description_tr: row.description_tr || '',
    description_en: row.description_en || '',
    description_de: row.description_de || '',
    price_monthly: Number(row.price_monthly || 0),
    price_yearly: Number(row.price_yearly || 0),
    max_cards: Number(row.max_cards || 3),
    max_branches: Number(row.max_branches || 1),
    features_tr: features.tr,
    features_en: features.en,
    features_de: features.de,
    is_popular: Boolean(row.is_popular),
    is_active: Boolean(row.is_active),
    sort_order: Number(row.sort_order || 0),
  };
}

// Public: Active SaaS Subscription Plans (shared by Homepage & /settings)
app.get('/api/plans', publicReadLimiter, async (req, res, next) => {
  try {
    const rows = await dbAll("SELECT * FROM subscription_plans WHERE is_active = 1 ORDER BY sort_order ASC");
    res.json(rows.map(formatPlanRow));
  } catch (err) {
    next(err);
  }
});

async function getPlatformSettingsMap() {
  const rows = await dbAll("SELECT key, value FROM platform_settings");
  const map = {};
  (rows || []).forEach((r) => { map[r.key] = r.value; });
  return map;
}

function parseFromAddress(rawFrom = '', fallbackEmail = 'noreply@kardly.site') {
  const str = String(rawFrom || '').trim();
  const bracketMatch = str.match(/^(.*)<([^<>@\s]+@[^<>@\s]+)>$/);
  if (bracketMatch) {
    return {
      name: bracketMatch[1].replace(/^["']|["']$/g, '').trim() || 'Kardly.site',
      email: bracketMatch[2].trim(),
    };
  }
  const emailOnly = str.match(/([^\s<>]+@[^\s<>]+)/);
  return {
    name: 'Kardly.site',
    email: emailOnly ? emailOnly[1].trim() : fallbackEmail,
  };
}

async function getSmtpConfig() {
  const map = await getPlatformSettingsMap();
  const host = (map.smtp_host || SMTP_HOST || '').trim();
  const port = parseInt(map.smtp_port || SMTP_PORT || 587, 10) || 587;
  const secure = map.smtp_secure !== undefined ? map.smtp_secure === 'true' : SMTP_SECURE;
  const user = (map.smtp_user || SMTP_USER || '').trim();
  const pass = decryptSecret(map.smtp_password) || (SMTP_PASSWORD || '').trim();
  const from = (map.smtp_from || SMTP_FROM || (user.includes('@') ? user : '') || 'noreply@kardly.site').trim();
  const isBrevoApi = /^xkeysib-/i.test(pass) || host.toLowerCase() === 'api.brevo.com';
  const isResendApi = /^re_/i.test(pass) || host.toLowerCase() === 'api.resend.com';
  const configured = isBrevoApi || isResendApi
    ? Boolean(pass && from)
    : Boolean(host && user && pass);
  return { configured, host, port, secure, user, pass, from, isBrevoApi, isResendApi };
}

async function getActiveMailTransport() {
  const cfg = await getSmtpConfig();
  if (cfg.configured && cfg.isBrevoApi) {
    return {
      configured: true,
      from: cfg.from,
      transporter: {
        sendMail: async (mailOptions) => {
          const sender = parseFromAddress(mailOptions.from || cfg.from);
          const toList = (Array.isArray(mailOptions.to) ? mailOptions.to : [mailOptions.to])
            .filter(Boolean)
            .map((addr) => {
              const p = parseFromAddress(addr, addr);
              return { email: p.email };
            });
          const res = await fetch('https://api.brevo.com/v3/smtp/email', {
            method: 'POST',
            headers: {
              'accept': 'application/json',
              'content-type': 'application/json',
              'api-key': cfg.pass,
            },
            body: JSON.stringify({
              sender,
              to: toList,
              subject: mailOptions.subject || 'Kardly.site',
              htmlContent: mailOptions.html || undefined,
              textContent: mailOptions.text || undefined,
            }),
          });
          const json = await res.json().catch(() => ({}));
          if (!res.ok) {
            throw new Error(json.message || json.code || `Brevo API HTTP ${res.status}`);
          }
          return { messageId: json.messageId || 'brevo-api' };
        },
      },
    };
  }
  if (cfg.configured && cfg.isResendApi) {
    return {
      configured: true,
      from: cfg.from,
      transporter: {
        sendMail: async (mailOptions) => {
          const res = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              'authorization': `Bearer ${cfg.pass}`,
            },
            body: JSON.stringify({
              from: mailOptions.from || cfg.from,
              to: Array.isArray(mailOptions.to) ? mailOptions.to : [mailOptions.to],
              subject: mailOptions.subject || 'Kardly.site',
              html: mailOptions.html || undefined,
              text: mailOptions.text || undefined,
            }),
          });
          const json = await res.json().catch(() => ({}));
          if (!res.ok) {
            throw new Error(json.message || json.name || `Resend API HTTP ${res.status}`);
          }
          return { messageId: json.id || 'resend-api' };
        },
      },
    };
  }
  if (cfg.configured) {
    const resolvedSecure = cfg.port === 465 ? true : (cfg.port === 587 ? false : cfg.secure);
    const cleanedPass = cfg.host.toLowerCase().includes('gmail')
      ? cfg.pass.replace(/\s+/g, '')
      : cfg.pass;
    return {
      configured: true,
      from: cfg.from,
      transporter: nodemailer.createTransport({
        host: cfg.host,
        port: cfg.port,
        secure: resolvedSecure,
        auth: { user: cfg.user, pass: cleanedPass },
        family: 4, // Force IPv4 so Docker containers without IPv6 routing never hang on connect
        connectionTimeout: 7000,
        greetingTimeout: 7000,
        socketTimeout: 10000,
      }),
    };
  }
  if (NODE_ENV === 'development') {
    return {
      configured: false,
      from: cfg.from,
      transporter: emailTransporter,
    };
  }
  return { configured: false, from: cfg.from, transporter: null };
}

async function getGoogleOAuthConfig() {
  const map = await getPlatformSettingsMap();
  const clientId = (map.google_client_id || process.env.GOOGLE_CLIENT_ID || '').trim();
  const clientSecret = decryptSecret(map.google_client_secret) || (process.env.GOOGLE_CLIENT_SECRET || '').trim();
  const enabledFlag = map.google_oauth_enabled !== undefined
    ? map.google_oauth_enabled === 'true'
    : Boolean(clientId && clientSecret);
  const configured = Boolean(enabledFlag && clientId && clientSecret);
  return { enabled: enabledFlag, configured, clientId, clientSecret };
}

async function getPaytrConfig() {
  const map = await getPlatformSettingsMap();
  const merchantId = (map.paytr_merchant_id || process.env.PAYTR_MERCHANT_ID || '').trim();
  const merchantKey = decryptSecret(map.paytr_merchant_key) || (process.env.PAYTR_MERCHANT_KEY || '').trim();
  const merchantSalt = decryptSecret(map.paytr_merchant_salt) || (process.env.PAYTR_MERCHANT_SALT || '').trim();
  const enabledFlag = map.paytr_enabled !== undefined
    ? map.paytr_enabled === 'true'
    : Boolean(merchantId && merchantKey && merchantSalt);
  const testMode = (map.paytr_test_mode || process.env.PAYTR_TEST_MODE || '1') === '0' ? '0' : '1';
  const configured = Boolean(enabledFlag && merchantId && merchantKey && merchantSalt);
  return {
    enabled: enabledFlag,
    configured,
    merchantId,
    merchantKey,
    merchantSalt,
    testMode,
    bankRecipient: map.bank_recipient || 'Kardly Teknoloji A.Ş.',
    bankIban: map.bank_iban || 'TR12 0006 2000 0001 2345 6789 01',
  };
}

// Org Owner: Available payment methods (PayTR active status + Bank transfer info)
app.get('/api/billing/methods', requireAuth, requireRole('owner'), apiLimiter, async (req, res, next) => {
  try {
    const cfg = await getPaytrConfig();
    res.json({
      paytr: {
        enabled: cfg.configured,
        testMode: cfg.testMode === '1',
      },
      bankTransfer: {
        enabled: true,
        recipient: cfg.bankRecipient,
        iban: cfg.bankIban,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Org Owner: Initialize PayTR iFrame Token (real HMAC-SHA256 PayTR Direct/iFrame API)
app.post('/api/billing/paytr/init', requireAuth, requireRole('owner'), apiLimiter, csrfProtection, [
  body('planKey').isIn(['team', 'enterprise']),
  body('billingCycle').optional().isIn(['monthly', 'yearly']),
], handleValidationErrors, async (req, res, next) => {
  try {
    if (!req.user.organisationId) return res.status(401).json({ error: 'Unauthorized' });
    const cfg = await getPaytrConfig();
    if (!cfg.configured) {
      return res.status(503).json({
        error: 'PayTR sanal POS henüz yapılandırılmamış. Süper Admin -> Ödeme Ayarları bölümünden mağaza anahtarlarını girin.',
        code: 'PAYTR_NOT_CONFIGURED',
      });
    }

    const planKey = req.body.planKey;
    const billingCycle = planKey === 'enterprise' ? 'yearly' : (req.body.billingCycle === 'yearly' ? 'yearly' : 'monthly');
    const planRow = await dbGet("SELECT * FROM subscription_plans WHERE plan_key = ? AND is_active = 1", [planKey]);
    if (!planRow) return res.status(404).json({ error: 'Seçilen abonelik paketi bulunamadı.' });

    const amount = billingCycle === 'yearly' ? Number(planRow.price_yearly || 0) : Number(planRow.price_monthly || 0);
    if (amount <= 0) return res.status(400).json({ error: 'Ücretsiz paket için PayTR gerekmez.' });

    const userRow = await dbGet("SELECT email FROM users WHERE id = ?", [req.user.id]);
    const orgRow = await dbGet("SELECT name FROM organisations WHERE id = ?", [req.user.organisationId]);
    const userEmail = (userRow?.email || 'billing@kardly.site').trim();
    const userName = (orgRow?.name || 'Kardly Musterisi').substring(0, 60);

    // PayTR requires alphanumeric merchant_oid (no hyphens)
    const merchantOid = `KRD${Date.now()}${nodeCrypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const orderId = nodeCrypto.randomUUID();
    const daysToAdd = billingCycle === 'yearly' ? 365 : 30;
    const expiresAt = new Date(Date.now() + daysToAdd * 24 * 60 * 60 * 1000).toISOString();

    await dbRun(
      `INSERT INTO subscription_orders (
        id, organisation_id, user_id, plan_key, billing_cycle, amount, currency,
        payment_method, status, payment_ref, notes, expires_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'TRY', 'paytr', 'pending_payment', ?, ?, ?)`,
      [
        orderId, req.user.organisationId, req.user.id, planKey, billingCycle, amount,
        merchantOid, `${planRow.name_tr} (${billingCycle === 'yearly' ? 'Yıllık' : 'Aylık'}) PayTR iFrame başlatıldı`, expiresAt,
      ]
    );

    const rawIp = (req.headers['x-forwarded-for'] || req.ip || '127.0.0.1').toString().split(',')[0].trim();
    const userIp = (rawIp === '::1' || rawIp === '::ffff:127.0.0.1') ? '127.0.0.1' : rawIp.replace(/^::ffff:/, '');
    const paymentAmount = String(Math.round(amount * 100));
    const userBasket = Buffer.from(
      JSON.stringify([[`${planRow.name_tr} Paketi (${billingCycle === 'yearly' ? 'Yıllık' : 'Aylık'})`, `${amount.toFixed(2)}`, 1]])
    ).toString('base64');
    const noInstallment = '0';
    const maxInstallment = '0';
    const currency = 'TL';

    const hashStr = `${cfg.merchantId}${userIp}${merchantOid}${userEmail}${paymentAmount}${userBasket}${noInstallment}${maxInstallment}${currency}${cfg.testMode}`;
    const paytrToken = nodeCrypto
      .createHmac('sha256', cfg.merchantKey)
      .update(hashStr + cfg.merchantSalt)
      .digest('base64');

    const baseOrigin = APP_URL || `${req.protocol}://${req.get('host')}`;
    const formParams = new URLSearchParams({
      merchant_id: cfg.merchantId,
      user_ip: userIp,
      merchant_oid: merchantOid,
      email: userEmail,
      payment_amount: paymentAmount,
      paytr_token: paytrToken,
      user_basket: userBasket,
      debug_on: cfg.testMode,
      no_installment: noInstallment,
      max_installment: maxInstallment,
      user_name: userName,
      user_address: 'Türkiye',
      user_phone: '05320000000',
      merchant_ok_url: `${baseOrigin}/settings?tab=billing&paytr=ok&oid=${merchantOid}`,
      merchant_fail_url: `${baseOrigin}/settings?tab=billing&paytr=fail&oid=${merchantOid}`,
      timeout_limit: '30',
      currency,
      test_mode: cfg.testMode,
      lang: 'tr',
    });

    const paytrRes = await fetch('https://www.paytr.com/odeme/api/get-token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formParams.toString(),
    });
    const paytrJson = await paytrRes.json().catch(() => ({}));

    if (paytrJson.status !== 'success' || !paytrJson.token) {
      await dbRun(
        "UPDATE subscription_orders SET status = 'cancelled', notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        [`PayTR token hatası: ${paytrJson.reason || paytrRes.status}`, orderId]
      );
      return res.status(400).json({
        error: paytrJson.reason || 'PayTR ödeme oturumu başlatılamadı.',
      });
    }

    return res.json({
      success: true,
      token: paytrJson.token,
      iframeUrl: `https://www.paytr.com/odeme/guvenli/${paytrJson.token}`,
      merchantOid,
      orderId,
    });
  } catch (err) {
    next(err);
  }
});

// PayTR Server-to-Server Callback URL (verified by HMAC-SHA256 signature; returns plain text OK)
app.post('/api/billing/paytr/callback', async (req, res) => {
  try {
    const { merchant_oid, status, total_amount, hash, failed_reason_msg } = req.body || {};
    if (!merchant_oid || !status || !total_amount || !hash) {
      return res.status(400).send('PAYTR missing parameters');
    }

    const cfg = await getPaytrConfig();
    if (!cfg.merchantKey || !cfg.merchantSalt) {
      return res.status(503).send('PAYTR not configured');
    }

    const hashStr = `${merchant_oid}${cfg.merchantSalt}${status}${total_amount}`;
    const expectedHash = nodeCrypto
      .createHmac('sha256', cfg.merchantKey)
      .update(hashStr)
      .digest('base64');

    const expectedBuf = Buffer.from(expectedHash, 'utf8');
    const actualBuf = Buffer.from(String(hash || ''), 'utf8');
    if (expectedBuf.length !== actualBuf.length || !nodeCrypto.timingSafeEqual(expectedBuf, actualBuf)) {
      console.warn('[PAYTR] Callback hash mismatch for merchant_oid:', merchant_oid);
      return res.status(400).send('PAYTR notification failed: bad hash');
    }

    const order = await dbGet("SELECT * FROM subscription_orders WHERE payment_ref = ?", [merchant_oid]);
    if (!order) {
      return res.status(404).send('Order not found');
    }

    // Idempotent: do not re-process already settled orders
    if (order.status === 'paid') {
      return res.send('OK');
    }

    if (status === 'success') {
      const days = order.billing_cycle === 'yearly' ? 365 : 30;
      const expiresAt = order.expires_at || new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
      await dbRun(
        "UPDATE subscription_orders SET status = 'paid', notes = 'PayTR sanal POS ödemesi onaylandı', expires_at = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        [expiresAt, order.id]
      );
      await setOrgSettingValue(order.organisation_id, 'plan', order.plan_key);
      await setOrgSettingValue(order.organisation_id, 'plan_status', 'active');
      await setOrgSettingValue(order.organisation_id, 'plan_billing_cycle', order.billing_cycle || 'monthly');
      await setOrgSettingValue(order.organisation_id, 'plan_expires_at', expiresAt);
      await setOrgSettingValue(order.organisation_id, 'pending_plan', '');
      await dbRun("UPDATE organisations SET subscription_tier = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [order.plan_key, order.organisation_id]);
      console.log(`[PAYTR] Activated plan '${order.plan_key}' for org ${order.organisation_id} (OID: ${merchant_oid})`);
    } else {
      await dbRun(
        "UPDATE subscription_orders SET status = 'cancelled', notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        [(failed_reason_msg || 'PayTR ödeme başarısız').toString().substring(0, 300), order.id]
      );
    }

    return res.send('OK');
  } catch (err) {
    console.error('[PAYTR] Callback error:', err);
    return res.status(500).send('Callback error');
  }
});

// Org Owner: List subscription orders / invoices for own organisation
app.get('/api/billing/orders', requireAuth, requireRole('owner'), apiLimiter, async (req, res, next) => {
  try {
    if (!req.user.organisationId) return res.status(401).json({ error: 'Unauthorized' });
    const orders = await dbAll(
      `SELECT o.*, sp.name_tr as plan_name_tr
       FROM subscription_orders o
       LEFT JOIN subscription_plans sp ON o.plan_key = sp.plan_key
       WHERE o.organisation_id = ?
       ORDER BY o.created_at DESC
       LIMIT 50`,
      [req.user.organisationId]
    );
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

// Org Owner: Checkout / Activate Package (card -> instant active; bank_transfer -> pending Super Admin approval)
app.post('/api/billing/checkout', requireAuth, requireRole('owner'), apiLimiter, csrfProtection, [
  body('planKey').isIn(['team', 'enterprise']),
  body('billingCycle').optional().isIn(['monthly', 'yearly']),
  body('paymentMethod').optional().isIn(['card', 'bank_transfer']),
], handleValidationErrors, async (req, res, next) => {
  try {
    if (!req.user.organisationId) return res.status(401).json({ error: 'Unauthorized' });
    const planKey = req.body.planKey;
    const billingCycle = planKey === 'enterprise' ? 'yearly' : (req.body.billingCycle === 'yearly' ? 'yearly' : 'monthly');
    const paymentMethod = req.body.paymentMethod === 'bank_transfer' ? 'bank_transfer' : 'card';

    const planRow = await dbGet("SELECT * FROM subscription_plans WHERE plan_key = ? AND is_active = 1", [planKey]);
    if (!planRow) {
      return res.status(404).json({ error: 'Seçilen abonelik paketi bulunamadı.' });
    }

    const amount = billingCycle === 'yearly' ? Number(planRow.price_yearly || 0) : Number(planRow.price_monthly || 0);
    const daysToAdd = billingCycle === 'yearly' ? 365 : 30;
    const expiresAt = amount > 0 ? new Date(Date.now() + daysToAdd * 24 * 60 * 60 * 1000).toISOString() : '';
    const orderId = nodeCrypto.randomUUID();
    const paymentRef = `KRD-${Date.now().toString(36).toUpperCase()}-${nodeCrypto.randomBytes(2).toString('hex').toUpperCase()}`;

    if (amount === 0) {
      await dbRun(
        `INSERT INTO subscription_orders (id, organisation_id, user_id, plan_key, billing_cycle, amount, payment_method, status, payment_ref, notes)
         VALUES (?, ?, ?, ?, ?, 0, 'free', 'paid', ?, 'Ücretsiz Ekip paketine geçiş')`,
        [orderId, req.user.organisationId, req.user.id, planKey, billingCycle, paymentRef]
      );
      await setOrgSettingValue(req.user.organisationId, 'plan', planKey);
      await setOrgSettingValue(req.user.organisationId, 'plan_status', 'active');
      await setOrgSettingValue(req.user.organisationId, 'plan_billing_cycle', billingCycle);
      await setOrgSettingValue(req.user.organisationId, 'plan_expires_at', '');
      await setOrgSettingValue(req.user.organisationId, 'pending_plan', '');
      await dbRun("UPDATE organisations SET subscription_tier = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [planKey, req.user.organisationId]);
      return res.json({ success: true, activated: true, planKey, orderId, paymentRef });
    }

    if (paymentMethod === 'card') {
      if (process.env.ALLOW_DEMO_CARD_CHECKOUT !== 'true') {
        return res.status(503).json({
          error: 'Online kredi kartı ödemesi (Sanal POS) şu an pasiftir. Lütfen Havale / EFT ile ödeme bildirimi gönderin.',
          code: 'CARD_PAYMENT_DISABLED',
        });
      }
      const cardDigits = (req.body.cardNumber || '').toString().replace(/\D/g, '');
      const cardHolder = (req.body.cardHolder || '').toString().trim();
      const expiry = (req.body.expiry || '').toString().trim();
      const cvv = (req.body.cvv || '').toString().replace(/\D/g, '');
      if (cardHolder.length < 3 || cardDigits.length < 12 || !/^\d{2}\s*\/\s*\d{2}$/.test(expiry) || cvv.length < 3) {
        return res.status(400).json({ error: 'Lütfen geçerli kart sahibi, 16 haneli kart numarası, AA/YY son kullanma tarihi ve CVV girin.' });
      }
      const last4 = cardDigits.slice(-4);

      await dbRun(
        `INSERT INTO subscription_orders (
          id, organisation_id, user_id, plan_key, billing_cycle, amount, currency,
          payment_method, status, payment_ref, card_last4, notes, expires_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'TRY', 'card', 'paid', ?, ?, ?, ?)`,
        [
          orderId, req.user.organisationId, req.user.id, planKey, billingCycle, amount,
          paymentRef, last4, `${planRow.name_tr} (${billingCycle === 'yearly' ? 'Yıllık' : 'Aylık'}) online kart ödemesi`, expiresAt,
        ]
      );

      await setOrgSettingValue(req.user.organisationId, 'plan', planKey);
      await setOrgSettingValue(req.user.organisationId, 'plan_status', 'active');
      await setOrgSettingValue(req.user.organisationId, 'plan_billing_cycle', billingCycle);
      await setOrgSettingValue(req.user.organisationId, 'plan_expires_at', expiresAt);
      await setOrgSettingValue(req.user.organisationId, 'pending_plan', '');
      await dbRun("UPDATE organisations SET subscription_tier = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [planKey, req.user.organisationId]);

      return res.json({
        success: true,
        activated: true,
        planKey,
        orderId,
        paymentRef,
        expiresAt,
      });
    }

    // bank_transfer -> creates pending_approval order for SaaS Super Admin review
    const transferNote = (req.body.transferNote || '').toString().trim().substring(0, 300);
    await dbRun(
      `INSERT INTO subscription_orders (
        id, organisation_id, user_id, plan_key, billing_cycle, amount, currency,
        payment_method, status, payment_ref, notes, expires_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'TRY', 'bank_transfer', 'pending_approval', ?, ?, ?)`,
      [
        orderId, req.user.organisationId, req.user.id, planKey, billingCycle, amount,
        paymentRef, transferNote || 'Havale/EFT dekontu admin onayı bekliyor', expiresAt,
      ]
    );
    await setOrgSettingValue(req.user.organisationId, 'pending_plan', planKey);

    return res.json({
      success: true,
      activated: false,
      pendingApproval: true,
      planKey,
      orderId,
      paymentRef,
    });
  } catch (err) {
    next(err);
  }
});

// Super Admin: Platform Overview (MRR, Orgs, Orders, Plans)
app.get('/api/super-admin/overview', requireAuth, requireSuperAdmin, apiLimiter, async (req, res, next) => {
  try {
    const orgs = await dbAll("SELECT id, name, slug, subscription_tier, created_at FROM organisations ORDER BY created_at DESC");
    const plans = await dbAll("SELECT * FROM subscription_plans WHERE is_active = 1 ORDER BY sort_order ASC");
    const planMap = {};
    plans.forEach((p) => { planMap[p.plan_key] = p; });

    const totalCardsRow = await dbGet("SELECT COUNT(*) as cnt FROM cards");
    const totalLeadsRow = await dbGet("SELECT COUNT(*) as cnt FROM leads");
    const pendingRow = await dbGet("SELECT COUNT(*) as cnt FROM subscription_orders WHERE status = 'pending_approval'");
    const totalRevenueRow = await dbGet("SELECT COALESCE(SUM(amount), 0) as total FROM subscription_orders WHERE status = 'paid'");

    let activePaidOrgs = 0;
    let estimatedMrr = 0;
    for (const org of orgs) {
      const planSetting = await dbGet("SELECT value FROM organisation_settings WHERE organisation_id = ? AND key = 'plan'", [org.id]);
      const statusSetting = await dbGet("SELECT value FROM organisation_settings WHERE organisation_id = ? AND key = 'plan_status'", [org.id]);
      const pKey = planSetting?.value === 'enterprise' ? 'enterprise' : 'team';
      const pStatus = statusSetting?.value || 'active';
      const pInfo = planMap[pKey];
      const yearlyPrice = Number(pInfo?.price_yearly || 0);
      if (pKey === 'enterprise' && pStatus === 'active' && pInfo && yearlyPrice > 0) {
        activePaidOrgs += 1;
        estimatedMrr += Math.round(yearlyPrice / 12);
      }
    }

    res.json({
      totalOrgs: orgs.length,
      activePaidOrgs,
      pendingOrdersCount: pendingRow?.cnt || 0,
      totalCards: totalCardsRow?.cnt || 0,
      totalLeads: totalLeadsRow?.cnt || 0,
      estimatedMrr,
      totalRevenue: totalRevenueRow?.total || 0,
      plans: plans.map(formatPlanRow),
    });
  } catch (err) {
    next(err);
  }
});

// Super Admin: List all organisations with owner, active plan & live usage
app.get('/api/super-admin/organisations', requireAuth, requireSuperAdmin, apiLimiter, async (req, res, next) => {
  try {
    const orgs = await dbAll("SELECT id, name, slug, subscription_tier, created_at FROM organisations ORDER BY created_at DESC");
    const results = [];
    for (const org of orgs) {
      const owner = await dbGet(
        "SELECT email FROM users WHERE organisation_id = ? AND role = 'owner' ORDER BY created_at ASC LIMIT 1",
        [org.id]
      );
      const usage = await getOrgPlanAndUsage(org.id);
      const customDomainRow = await dbGet(
        "SELECT value FROM organisation_settings WHERE organisation_id = ? AND key = 'custom_domain'",
        [org.id]
      );
      results.push({
        id: org.id,
        name: org.name,
        slug: org.slug,
        ownerEmail: owner?.email || '-',
        planKey: usage.planKey,
        planName: usage.planRow?.name_tr || usage.planKey,
        planStatus: usage.planStatus,
        billingCycle: usage.billingCycle,
        expiresAt: usage.expiresAt,
        pendingPlan: usage.pendingPlan,
        customDomain: customDomainRow?.value || '',
        cardCount: usage.cardCount,
        branchCount: usage.branchCount,
        limits: usage.limits,
        createdAt: org.created_at,
      });
    }
    res.json(results);
  } catch (err) {
    next(err);
  }
});

// Super Admin: Assign / Override plan & status for any organisation
app.put('/api/super-admin/organisations/:orgId/plan', requireAuth, requireSuperAdmin, apiLimiter, csrfProtection, [
  body('planKey').isIn(['team', 'enterprise']),
  body('planStatus').optional().isIn(['active', 'pending_payment', 'suspended']),
  body('billingCycle').optional().isIn(['monthly', 'yearly']),
], handleValidationErrors, async (req, res, next) => {
  try {
    const { orgId } = req.params;
    const org = await dbGet("SELECT id, name FROM organisations WHERE id = ?", [orgId]);
    if (!org) return res.status(404).json({ error: 'Organizasyon bulunamadı.' });

    const { planKey, planStatus = 'active', billingCycle = 'yearly', durationDays } = req.body;
    const days = parseInt(durationDays, 10);
    const expiresAt = planKey !== 'enterprise'
      ? ''
      : new Date(Date.now() + ((days > 0 ? days : 365) * 24 * 60 * 60 * 1000)).toISOString();

    await setOrgSettingValue(orgId, 'plan', planKey);
    await setOrgSettingValue(orgId, 'plan_status', planStatus);
    await setOrgSettingValue(orgId, 'plan_billing_cycle', billingCycle);
    await setOrgSettingValue(orgId, 'plan_expires_at', expiresAt);
    await setOrgSettingValue(orgId, 'pending_plan', '');
    await dbRun("UPDATE organisations SET subscription_tier = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [planKey, orgId]);

    await dbRun(
      `INSERT INTO subscription_orders (id, organisation_id, user_id, plan_key, billing_cycle, amount, payment_method, status, payment_ref, notes, expires_at, approved_by)
       VALUES (?, ?, ?, ?, ?, 0, 'super_admin', 'paid', ?, ?, ?, ?)`,
      [
        nodeCrypto.randomUUID(), orgId, req.user.id, planKey, billingCycle,
        `ADM-${Date.now().toString(36).toUpperCase()}`,
        `Süper Admin manuel atama (${planKey} / ${planStatus})`, expiresAt, req.user.id,
      ]
    );

    logAudit('super_admin.org_plan_assigned', 'organisation', String(orgId), {
      orgName: org.name, planKey, planStatus, billingCycle, expiresAt
    }, req.user.id, orgId).catch(() => {});

    res.json({ success: true, orgId, planKey, planStatus, expiresAt });
  } catch (err) {
    next(err);
  }
});

// Super Admin: List all subscription orders
app.get('/api/super-admin/orders', requireAuth, requireSuperAdmin, apiLimiter, async (req, res, next) => {
  try {
    const orders = await dbAll(
      `SELECT so.*, o.name as org_name, o.slug as org_slug, sp.name_tr as plan_name_tr
       FROM subscription_orders so
       LEFT JOIN organisations o ON so.organisation_id = o.id
       LEFT JOIN subscription_plans sp ON so.plan_key = sp.plan_key
       ORDER BY (so.status = 'pending_approval') DESC, so.created_at DESC
       LIMIT 100`
    );
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

// Super Admin: Approve pending Havale/EFT order & activate plan
app.post('/api/super-admin/orders/:orderId/approve', requireAuth, requireSuperAdmin, apiLimiter, csrfProtection, async (req, res, next) => {
  try {
    const order = await dbGet("SELECT * FROM subscription_orders WHERE id = ?", [req.params.orderId]);
    if (!order) return res.status(404).json({ error: 'Sipariş bulunamadı.' });
    const days = order.billing_cycle === 'yearly' ? 365 : 30;
    const expiresAt = order.expires_at || new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

    await dbRun(
      "UPDATE subscription_orders SET status = 'paid', approved_by = ?, expires_at = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [req.user.id, expiresAt, order.id]
    );
    await setOrgSettingValue(order.organisation_id, 'plan', order.plan_key);
    await setOrgSettingValue(order.organisation_id, 'plan_status', 'active');
    await setOrgSettingValue(order.organisation_id, 'plan_billing_cycle', order.billing_cycle || 'monthly');
    await setOrgSettingValue(order.organisation_id, 'plan_expires_at', expiresAt);
    await setOrgSettingValue(order.organisation_id, 'pending_plan', '');
    await dbRun("UPDATE organisations SET subscription_tier = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [order.plan_key, order.organisation_id]);

    logAudit('super_admin.order_approved', 'subscription_order', order.id, {
      planKey: order.plan_key, amount: order.amount, expiresAt
    }, req.user.id, order.organisation_id).catch(() => {});

    res.json({ success: true, orderId: order.id, planKey: order.plan_key, expiresAt });
  } catch (err) {
    next(err);
  }
});

// Super Admin: Reject / Cancel pending order
app.post('/api/super-admin/orders/:orderId/reject', requireAuth, requireSuperAdmin, apiLimiter, csrfProtection, async (req, res, next) => {
  try {
    const order = await dbGet("SELECT * FROM subscription_orders WHERE id = ?", [req.params.orderId]);
    if (!order) return res.status(404).json({ error: 'Sipariş bulunamadı.' });

    await dbRun(
      "UPDATE subscription_orders SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [order.id]
    );
    await setOrgSettingValue(order.organisation_id, 'pending_plan', '');
    logAudit('super_admin.order_rejected', 'subscription_order', order.id, {
      planKey: order.plan_key, amount: order.amount
    }, req.user.id, order.organisation_id).catch(() => {});
    res.json({ success: true, orderId: order.id });
  } catch (err) {
    next(err);
  }
});

// Super Admin: Update Subscription Plan Catalog (live prices, limits, features)
app.put('/api/super-admin/plans/:planKey', requireAuth, requireSuperAdmin, apiLimiter, csrfProtection, [
  param('planKey').isIn(['team', 'enterprise']),
  body('name_tr').optional().trim().isLength({ min: 1, max: 80 }),
  body('price_monthly').optional().isInt({ min: 0, max: 500000 }),
  body('price_yearly').optional().isInt({ min: 0, max: 5000000 }),
  body('max_cards').optional().isInt({ min: 1, max: 999999 }),
  body('max_branches').optional().isInt({ min: 1, max: 99999 }),
], handleValidationErrors, async (req, res, next) => {
  try {
    const existing = await dbGet("SELECT * FROM subscription_plans WHERE plan_key = ?", [req.params.planKey]);
    if (!existing) return res.status(404).json({ error: 'Paket bulunamadı.' });

    let featuresObj = { tr: [], en: [], de: [] };
    try {
      const parsed = JSON.parse(existing.features_json || '{}');
      featuresObj = {
        tr: Array.isArray(parsed.tr) ? parsed.tr : [],
        en: Array.isArray(parsed.en) ? parsed.en : [],
        de: Array.isArray(parsed.de) ? parsed.de : [],
      };
    } catch (e) {}

    if (Array.isArray(req.body.features_tr)) {
      featuresObj.tr = req.body.features_tr.map((f) => String(f || '').trim()).filter(Boolean).slice(0, 12);
    }

    await dbRun(
      `UPDATE subscription_plans SET
        name_tr = ?,
        badge_tr = ?,
        description_tr = ?,
        price_monthly = ?,
        price_yearly = ?,
        max_cards = ?,
        max_branches = ?,
        features_json = ?,
        is_popular = ?,
        is_active = ?,
        updated_at = CURRENT_TIMESTAMP
       WHERE plan_key = ?`,
      [
        req.body.name_tr !== undefined ? req.body.name_tr : existing.name_tr,
        req.body.badge_tr !== undefined ? String(req.body.badge_tr).trim().substring(0, 50) : existing.badge_tr,
        req.body.description_tr !== undefined ? String(req.body.description_tr).trim().substring(0, 250) : existing.description_tr,
        req.body.price_monthly !== undefined ? parseInt(req.body.price_monthly, 10) : existing.price_monthly,
        req.body.price_yearly !== undefined ? parseInt(req.body.price_yearly, 10) : existing.price_yearly,
        req.body.max_cards !== undefined ? parseInt(req.body.max_cards, 10) : existing.max_cards,
        req.body.max_branches !== undefined ? parseInt(req.body.max_branches, 10) : existing.max_branches,
        JSON.stringify(featuresObj),
        req.body.is_popular !== undefined ? (req.body.is_popular ? 1 : 0) : existing.is_popular,
        req.body.is_active !== undefined ? (req.body.is_active ? 1 : 0) : existing.is_active,
        req.params.planKey,
      ]
    );

    const updated = await dbGet("SELECT * FROM subscription_plans WHERE plan_key = ?", [req.params.planKey]);
    res.json({ success: true, plan: formatPlanRow(updated) });
  } catch (err) {
    next(err);
  }
});

// Super Admin: Get / Update PayTR, Bank Transfer, SMTP Email & Google OAuth Settings
app.get('/api/super-admin/payment-settings', requireAuth, requireSuperAdmin, apiLimiter, async (req, res, next) => {
  try {
    const [cfg, smtp, google] = await Promise.all([
      getPaytrConfig(),
      getSmtpConfig(),
      getGoogleOAuthConfig(),
    ]);
    res.json({
      paytr_enabled: cfg.enabled,
      paytr_configured: cfg.configured,
      paytr_merchant_id: cfg.merchantId,
      paytr_has_key: Boolean(cfg.merchantKey),
      paytr_has_salt: Boolean(cfg.merchantSalt),
      paytr_test_mode: cfg.testMode,
      bank_recipient: cfg.bankRecipient,
      bank_iban: cfg.bankIban,
      smtp_configured: smtp.configured,
      smtp_host: smtp.host,
      smtp_port: String(smtp.port),
      smtp_secure: smtp.secure,
      smtp_user: smtp.user,
      smtp_has_password: Boolean(smtp.pass),
      smtp_from: smtp.from,
      google_oauth_enabled: google.enabled,
      google_oauth_configured: google.configured,
      google_client_id: google.clientId,
      google_has_secret: Boolean(google.clientSecret),
    });
  } catch (err) {
    next(err);
  }
});

app.put('/api/super-admin/payment-settings', requireAuth, requireSuperAdmin, apiLimiter, csrfProtection, async (req, res, next) => {
  try {
    const {
      paytr_enabled,
      paytr_merchant_id,
      paytr_merchant_key,
      paytr_merchant_salt,
      paytr_test_mode,
      bank_recipient,
      bank_iban,
      smtp_host,
      smtp_port,
      smtp_secure,
      smtp_user,
      smtp_password,
      smtp_from,
      google_oauth_enabled,
      google_client_id,
      google_client_secret,
    } = req.body || {};

    const upsert = (key, val) => dbRun(
      "INSERT INTO platform_settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP",
      [key, String(val ?? '')]
    );

    if (paytr_enabled !== undefined) await upsert('paytr_enabled', paytr_enabled ? 'true' : 'false');
    if (paytr_merchant_id !== undefined) await upsert('paytr_merchant_id', String(paytr_merchant_id).trim().substring(0, 64));
    if (typeof paytr_merchant_key === 'string' && paytr_merchant_key.trim()) {
      await upsert('paytr_merchant_key', encryptSecret(paytr_merchant_key.trim().substring(0, 128)));
    }
    if (typeof paytr_merchant_salt === 'string' && paytr_merchant_salt.trim()) {
      await upsert('paytr_merchant_salt', encryptSecret(paytr_merchant_salt.trim().substring(0, 128)));
    }
    if (paytr_test_mode !== undefined) await upsert('paytr_test_mode', paytr_test_mode === '0' || paytr_test_mode === 0 ? '0' : '1');
    if (bank_recipient !== undefined) await upsert('bank_recipient', String(bank_recipient).trim().substring(0, 150));
    if (bank_iban !== undefined) await upsert('bank_iban', String(bank_iban).trim().substring(0, 64));

    if (smtp_host !== undefined) await upsert('smtp_host', String(smtp_host).trim().substring(0, 150));
    if (smtp_port !== undefined) await upsert('smtp_port', String(parseInt(smtp_port, 10) || 587));
    if (smtp_secure !== undefined) await upsert('smtp_secure', smtp_secure ? 'true' : 'false');
    if (smtp_user !== undefined) await upsert('smtp_user', String(smtp_user).trim().substring(0, 150));
    if (typeof smtp_password === 'string' && smtp_password.trim()) {
      await upsert('smtp_password', encryptSecret(smtp_password.trim().substring(0, 200)));
    }
    if (smtp_from !== undefined) await upsert('smtp_from', String(smtp_from).trim().substring(0, 150));

    if (google_oauth_enabled !== undefined) await upsert('google_oauth_enabled', google_oauth_enabled ? 'true' : 'false');
    if (google_client_id !== undefined) await upsert('google_client_id', String(google_client_id).trim().substring(0, 250));
    if (typeof google_client_secret === 'string' && google_client_secret.trim()) {
      await upsert('google_client_secret', encryptSecret(google_client_secret.trim().substring(0, 250)));
    }

    logAudit('super_admin.platform_settings_updated', 'platform_settings', 'global', {
      paytrUpdated: Boolean(paytr_merchant_key || paytr_merchant_salt || paytr_enabled !== undefined),
      smtpUpdated: Boolean(smtp_password || smtp_host !== undefined),
      googleUpdated: Boolean(google_client_secret || google_oauth_enabled !== undefined),
    }, req.user.id, null).catch(() => {});

    const [cfg, smtp, google] = await Promise.all([
      getPaytrConfig(),
      getSmtpConfig(),
      getGoogleOAuthConfig(),
    ]);
    res.json({
      success: true,
      paytr_enabled: cfg.enabled,
      paytr_configured: cfg.configured,
      paytr_merchant_id: cfg.merchantId,
      paytr_has_key: Boolean(cfg.merchantKey),
      paytr_has_salt: Boolean(cfg.merchantSalt),
      paytr_test_mode: cfg.testMode,
      bank_recipient: cfg.bankRecipient,
      bank_iban: cfg.bankIban,
      smtp_configured: smtp.configured,
      smtp_host: smtp.host,
      smtp_port: String(smtp.port),
      smtp_secure: smtp.secure,
      smtp_user: smtp.user,
      smtp_has_password: Boolean(smtp.pass),
      smtp_from: smtp.from,
      google_oauth_enabled: google.enabled,
      google_oauth_configured: google.configured,
      google_client_id: google.clientId,
      google_has_secret: Boolean(google.clientSecret),
    });
  } catch (err) {
    next(err);
  }
});

// Super Admin: Test SMTP Email Delivery
app.post('/api/super-admin/test-email', requireAuth, requireSuperAdmin, apiLimiter, csrfProtection, [
  body('toEmail').isEmail().withMessage('Geçerli bir test e-posta adresi girin'),
], handleValidationErrors, async (req, res) => {
  try {
    const mailer = await getActiveMailTransport();
    if (!mailer.configured || !mailer.transporter) {
      return res.status(400).json({
        error: 'SMTP sunucusu henüz tanımlı değil (Host, Kullanıcı ve Şifre doldurulmalıdır).',
      });
    }
    const info = await mailer.transporter.sendMail({
      from: mailer.from,
      to: req.body.toEmail.trim(),
      subject: 'Kardly.site — SMTP Test E-postası',
      text: 'Kardly.site SMTP ayarlarınız doğru çalışıyor. Şifre sıfırlama ve bildirim e-postaları aktif.',
      html: '<p><strong>Kardly.site SMTP ayarlarınız doğru çalışıyor!</strong> Şifre sıfırlama, ekip davetiyesi ve lead bildirim e-postaları artık iletilecektir.</p>',
    });
    res.json({ success: true, messageId: info?.messageId || 'sent' });
  } catch (err) {
    res.status(502).json({ error: err.message || 'SMTP sunucusuna bağlanılamadı.' });
  }
});

// Super Admin: Get Deep Details for a Single Organisation
app.get('/api/super-admin/organisations/:orgId', requireAuth, requireSuperAdmin, apiLimiter, async (req, res, next) => {
  try {
    const org = await dbGet("SELECT id, name, slug, subscription_tier, created_at, updated_at FROM organisations WHERE id = ?", [req.params.orgId]);
    if (!org) return res.status(404).json({ error: 'Organizasyon bulunamadı.' });

    const [usage, users, cardRows, leadsCntRow, customDomainRow, orders] = await Promise.all([
      getOrgPlanAndUsage(org.id),
      dbAll(
        "SELECT id, email, role, email_verified, is_super_admin, created_at FROM users WHERE organisation_id = ? ORDER BY role DESC, created_at ASC",
        [org.id]
      ),
      dbAll(
        `SELECT c.slug, c.short_code, c.data, c.created_at, u.email AS owner_email
         FROM cards c JOIN users u ON c.user_id = u.id
         WHERE u.organisation_id = ?
         ORDER BY c.created_at DESC
         LIMIT 50`,
        [org.id]
      ),
      dbGet("SELECT COUNT(*) AS cnt FROM leads WHERE organisation_id = ?", [org.id]),
      dbGet("SELECT value FROM organisation_settings WHERE organisation_id = ? AND key = 'custom_domain'", [org.id]),
      dbAll("SELECT id, plan_key, amount, payment_method, status, payment_ref, created_at FROM subscription_orders WHERE organisation_id = ? ORDER BY created_at DESC LIMIT 15", [org.id]),
    ]);

    const cards = cardRows.map((c) => {
      let d = {};
      try { d = JSON.parse(c.data || '{}'); } catch {}
      return {
        slug: c.slug,
        shortCode: c.short_code || '',
        fullName: [d.personal?.firstName, d.personal?.lastName].filter(Boolean).join(' ') || c.slug,
        title: d.personal?.title || '',
        status: d.status === 'suspended' ? 'suspended' : 'active',
        ownerEmail: c.owner_email || '',
        createdAt: c.created_at,
      };
    });

    res.json({
      organisation: {
        ...org,
        customDomain: customDomainRow?.value || '',
        planKey: usage.planKey,
        planStatus: usage.planStatus,
        billingCycle: usage.billingCycle,
        expiresAt: usage.expiresAt,
        cardCount: usage.cardCount,
        branchCount: usage.branchCount,
        leadsCount: leadsCntRow?.cnt || 0,
        limits: usage.limits,
      },
      users,
      cards,
      recentOrders: orders,
    });
  } catch (err) {
    next(err);
  }
});

// Super Admin: Update Organisation Name, Slug, Custom Domain or Plan Status
app.patch('/api/super-admin/organisations/:orgId', requireAuth, requireSuperAdmin, apiLimiter, csrfProtection, [
  body('name').optional().trim().isLength({ min: 1, max: 200 }),
  body('slug').optional().trim().matches(/^[a-z0-9-]+$/).isLength({ min: 2, max: 80 }),
  body('planStatus').optional().isIn(['active', 'pending_payment', 'suspended']),
], handleValidationErrors, async (req, res, next) => {
  try {
    const org = await dbGet("SELECT id, name, slug FROM organisations WHERE id = ?", [req.params.orgId]);
    if (!org) return res.status(404).json({ error: 'Organizasyon bulunamadı.' });

    const { name, slug, customDomain, planStatus } = req.body || {};
    let nextName = org.name;
    let nextSlug = org.slug;

    if (name !== undefined) {
      nextName = name.trim();
      await setOrgSettingValue(org.id, 'default_organisation', nextName);
    }
    if (slug !== undefined && slug.trim() !== org.slug) {
      const cleanSlug = slug.trim().toLowerCase();
      if (['login', 'logout', 'people', 'settings', 'setup', 'users', 'account', 'super-admin', 'api'].includes(cleanSlug)) {
        return res.status(400).json({ error: 'Bu slug sistem tarafından ayrılmıştır.' });
      }
      const conflict = await dbGet("SELECT id FROM organisations WHERE LOWER(slug) = ? AND id != ?", [cleanSlug, org.id]);
      if (conflict) return res.status(409).json({ error: 'Bu kurum slug adresi başka bir kurum tarafından kullanılıyor.' });
      nextSlug = cleanSlug;
    }
    if (name !== undefined || slug !== undefined) {
      await dbRun("UPDATE organisations SET name = ?, slug = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [nextName, nextSlug, org.id]);
    }
    if (customDomain !== undefined) {
      const cleanDom = String(customDomain || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/:\d+$/, '');
      if (cleanDom) {
        if (RESERVED_CUSTOM_DOMAINS.has(cleanDom)) {
          return res.status(400).json({ error: 'Ana platform alan adı özel domain olarak atanamaz.' });
        }
        const domDup = await dbGet(
          "SELECT organisation_id FROM organisation_settings WHERE key = 'custom_domain' AND LOWER(value) = ? AND organisation_id != ?",
          [cleanDom, org.id]
        );
        if (domDup) return res.status(409).json({ error: 'Bu alan adı başka bir kuruma bağlı.' });
      }
      await setOrgSettingValue(org.id, 'custom_domain', cleanDom);
    }
    if (planStatus !== undefined) {
      await setOrgSettingValue(org.id, 'plan_status', planStatus);
    }

    logAudit('super_admin.org_updated', 'organisation', String(org.id), {
      name: nextName, slug: nextSlug, customDomain, planStatus
    }, req.user.id, org.id).catch(() => {});

    res.json({ success: true, id: org.id, name: nextName, slug: nextSlug });
  } catch (err) {
    next(err);
  }
});

// Super Admin: Permanently Delete Organisation (Requires confirmSlug matching)
app.delete('/api/super-admin/organisations/:orgId', requireAuth, requireSuperAdmin, apiLimiter, csrfProtection, [
  body('confirmSlug').trim().notEmpty().withMessage('Onay için kurum slug adresi gereklidir'),
], handleValidationErrors, async (req, res, next) => {
  try {
    const org = await dbGet("SELECT id, name, slug FROM organisations WHERE id = ?", [req.params.orgId]);
    if (!org) return res.status(404).json({ error: 'Organizasyon bulunamadı.' });
    if (req.body.confirmSlug !== org.slug) {
      return res.status(400).json({ error: `Silme onayı için kurum slug adresini (${org.slug}) eksiksiz yazın.` });
    }
    if (req.user.organisationId && String(req.user.organisationId) === String(org.id)) {
      return res.status(400).json({ error: 'Kendi bağlı olduğunuz kurumu silemezsiniz.' });
    }
    const superAdminInOrg = await dbGet("SELECT id FROM users WHERE organisation_id = ? AND is_super_admin = 1 LIMIT 1", [org.id]);
    if (superAdminInOrg) {
      return res.status(400).json({ error: 'İçerisinde Süper Admin hesabı bulunan kurum silinemez.' });
    }

    await dbRun("DELETE FROM card_events WHERE organisation_id = ?", [org.id]);
    await dbRun("DELETE FROM leads WHERE organisation_id = ?", [org.id]);
    await dbRun("DELETE FROM cards WHERE user_id IN (SELECT id FROM users WHERE organisation_id = ?)", [org.id]);
    await dbRun("DELETE FROM invitations WHERE organisation_id = ?", [org.id]);
    await dbRun("DELETE FROM organisation_branches WHERE organisation_id = ?", [org.id]);
    await dbRun("DELETE FROM organisation_settings WHERE organisation_id = ?", [org.id]);
    await dbRun("DELETE FROM subscription_orders WHERE organisation_id = ?", [org.id]);
    await dbRun("DELETE FROM user_settings WHERE user_id IN (SELECT id FROM users WHERE organisation_id = ?)", [org.id]);
    await dbRun("DELETE FROM users WHERE organisation_id = ?", [org.id]);
    await dbRun("DELETE FROM organisations WHERE id = ?", [org.id]);

    logAudit('super_admin.org_deleted', 'organisation', String(org.id), { name: org.name, slug: org.slug }, req.user.id, null).catch(() => {});
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// Super Admin: List All Users Across Platform
app.get('/api/super-admin/users', requireAuth, requireSuperAdmin, apiLimiter, async (req, res, next) => {
  try {
    const users = await dbAll(
      `SELECT u.id, u.email, u.role, u.email_verified, u.is_super_admin, u.organisation_id, u.created_at,
              o.name AS org_name, o.slug AS org_slug,
              (SELECT COUNT(*) FROM cards c WHERE c.user_id = u.id) AS card_count
       FROM users u
       LEFT JOIN organisations o ON u.organisation_id = o.id
       ORDER BY u.is_super_admin DESC, u.created_at DESC
       LIMIT 300`
    );
    res.json(users);
  } catch (err) {
    next(err);
  }
});

// Super Admin: Manage User (Verify Email, Role, Super Admin Privilege, Force Password Reset, Revoke Sessions)
app.patch('/api/super-admin/users/:userId', requireAuth, requireSuperAdmin, apiLimiter, csrfProtection, [
  body('role').optional().isIn(['owner', 'member', 'super_admin']),
  body('emailVerified').optional().isBoolean(),
  body('isSuperAdmin').optional().isBoolean(),
  body('revokeSessions').optional().isBoolean(),
  body('newPassword').optional().isLength({ min: 8, max: 128 }),
], handleValidationErrors, async (req, res, next) => {
  try {
    const target = await dbGet(
      "SELECT id, email, role, email_verified, is_super_admin, organisation_id FROM users WHERE id = ?",
      [req.params.userId]
    );
    if (!target) return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });

    const { role, emailVerified, isSuperAdmin, revokeSessions, newPassword } = req.body || {};

    if (isSuperAdmin === false && target.id === req.user.id) {
      return res.status(400).json({ error: 'Kendi Süper Admin yetkinizi kaldıramazsınız.' });
    }
    if (isSuperAdmin === false && target.is_super_admin === 1) {
      const saCount = await dbGet("SELECT COUNT(*) AS cnt FROM users WHERE is_super_admin = 1");
      if ((saCount?.cnt || 0) <= 1) {
        return res.status(400).json({ error: 'Sistemdeki son Süper Admin yetkisi kaldırılamaz.' });
      }
    }

    const updates = [];
    const params = [];

    if (role !== undefined) {
      updates.push('role = ?');
      params.push(role);
    }
    if (emailVerified !== undefined) {
      updates.push('email_verified = ?');
      params.push(emailVerified ? 1 : 0);
    }
    if (isSuperAdmin !== undefined) {
      updates.push('is_super_admin = ?');
      params.push(isSuperAdmin ? 1 : 0);
    }
    if (typeof newPassword === 'string' && newPassword.length >= 8) {
      const hash = await bcrypt.hash(newPassword, 10);
      updates.push('password_hash = ?');
      params.push(hash);
      updates.push('token_version = COALESCE(token_version, 0) + 1');
    } else if (revokeSessions === true) {
      updates.push('token_version = COALESCE(token_version, 0) + 1');
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'Güncellenecek alan belirtilmedi.' });
    }

    updates.push('updated_at = CURRENT_TIMESTAMP');
    params.push(target.id);
    await dbRun(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params);

    logAudit('super_admin.user_updated', 'user', target.id, {
      email: target.email,
      roleChanged: role,
      emailVerified,
      isSuperAdmin,
      passwordReset: Boolean(newPassword),
      sessionsRevoked: Boolean(revokeSessions || newPassword),
    }, req.user.id, target.organisation_id || null).catch(() => {});

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// Super Admin: Delete a User Account
app.delete('/api/super-admin/users/:userId', requireAuth, requireSuperAdmin, apiLimiter, csrfProtection, async (req, res, next) => {
  try {
    const target = await dbGet(
      "SELECT id, email, role, is_super_admin, organisation_id FROM users WHERE id = ?",
      [req.params.userId]
    );
    if (!target) return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    if (target.id === req.user.id) {
      return res.status(400).json({ error: 'Kendi hesabınızı silemezsiniz.' });
    }
    if (target.is_super_admin === 1) {
      const saCount = await dbGet("SELECT COUNT(*) AS cnt FROM users WHERE is_super_admin = 1");
      if ((saCount?.cnt || 0) <= 1) {
        return res.status(400).json({ error: 'Sistemdeki son Süper Admin silinemez.' });
      }
    }

    await dbRun("DELETE FROM card_events WHERE card_user_id = ?", [target.id]);
    await dbRun("DELETE FROM leads WHERE card_user_id = ?", [target.id]);
    await dbRun("DELETE FROM cards WHERE user_id = ?", [target.id]);
    await dbRun("DELETE FROM password_reset_tokens WHERE user_id = ?", [target.id]);
    await dbRun("DELETE FROM email_verification_tokens WHERE user_id = ?", [target.id]);
    await dbRun("DELETE FROM user_settings WHERE user_id = ?", [target.id]);
    await dbRun("DELETE FROM users WHERE id = ?", [target.id]);

    logAudit('super_admin.user_deleted', 'user', target.id, { email: target.email }, req.user.id, target.organisation_id || null).catch(() => {});
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// Super Admin: Platform Security Posture & System Health
app.get('/api/super-admin/security-status', requireAuth, requireSuperAdmin, apiLimiter, async (req, res, next) => {
  try {
    const [paytr, smtp, google, userCnt, orgCnt, cardCnt, leadCnt, auditCnt, superAdmins] = await Promise.all([
      getPaytrConfig(),
      getSmtpConfig(),
      getGoogleOAuthConfig(),
      dbGet("SELECT COUNT(*) AS cnt FROM users"),
      dbGet("SELECT COUNT(*) AS cnt FROM organisations"),
      dbGet("SELECT COUNT(*) AS cnt FROM cards"),
      dbGet("SELECT COUNT(*) AS cnt FROM leads"),
      dbGet("SELECT COUNT(*) AS cnt FROM audit_log"),
      dbAll("SELECT id, email, password_hash FROM users WHERE is_super_admin = 1"),
    ]);

    let usingDefaultSuperAdminPassword = false;
    for (const sa of (superAdmins || [])) {
      try {
        if (await bcrypt.compare('KardlyAdmin2026!', sa.password_hash)) {
          usingDefaultSuperAdminPassword = true;
          break;
        }
      } catch {}
    }

    let dbSizeBytes = 0;
    try {
      const dbFullPath = path.join(DATA_DIR, DB_FILENAME);
      if (fs.existsSync(dbFullPath)) {
        dbSizeBytes = fs.statSync(dbFullPath).size;
      }
    } catch {}

    const jwtSecretStr = String(JWT_SECRET || '');
    const jwtSecretStrong = jwtSecretStr.length >= 32 && !/change|default|example|secret/i.test(jwtSecretStr);
    const encryptionKeyDedicated = Boolean(process.env.DATA_ENCRYPTION_KEY && process.env.DATA_ENCRYPTION_KEY.length >= 32);

    res.json({
      checks: {
        jwtSecretStrong,
        encryptionAtRestActive: true,
        encryptionKeyDedicated,
        usingDefaultSuperAdminPassword,
        cookieSecureProduction: NODE_ENV === 'production',
        ssrfGuardActive: true,
        csrfProtectionActive: true,
        strictDbRbacActive: true,
        smtpConfigured: smtp.configured,
        paytrConfigured: paytr.configured,
        googleOauthConfigured: google.configured,
      },
      metrics: {
        userCount: userCnt?.cnt || 0,
        orgCount: orgCnt?.cnt || 0,
        cardCount: cardCnt?.cnt || 0,
        leadCount: leadCnt?.cnt || 0,
        auditCount: auditCnt?.cnt || 0,
        dbSizeBytes,
        nodeVersion: process.version,
        uptimeSeconds: Math.floor(process.uptime()),
        envMode: NODE_ENV,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Super Admin: Platform Audit Logs
app.get('/api/super-admin/audit-logs', requireAuth, requireSuperAdmin, apiLimiter, async (req, res, next) => {
  try {
    const typeFilter = String(req.query.type || '').trim();
    const q = String(req.query.q || '').trim().toLowerCase();
    const where = [];
    const params = [];
    if (typeFilter) {
      where.push('a.event_type LIKE ?');
      params.push(`${typeFilter}%`);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const rows = await dbAll(
      `SELECT a.id, a.event_type, a.entity_type, a.entity_id, a.entity_data, a.organisation_id, a.performed_at AS created_at,
              u.email AS actor_email,
              o.name AS org_name
       FROM audit_log a
       LEFT JOIN users u ON a.performed_by = u.id
       LEFT JOIN organisations o ON a.organisation_id = o.id
       ${whereSql}
       ORDER BY a.performed_at DESC
       LIMIT 200`,
      params
    );

    const formatted = rows.map((r) => {
      let details = {};
      try { details = JSON.parse(r.entity_data || '{}'); } catch {}
      return { ...r, details };
    }).filter((r) => {
      if (!q) return true;
      return (
        (r.event_type || '').toLowerCase().includes(q) ||
        (r.actor_email || '').toLowerCase().includes(q) ||
        (r.org_name || '').toLowerCase().includes(q) ||
        JSON.stringify(r.details).toLowerCase().includes(q)
      );
    });

    res.json(formatted);
  } catch (err) {
    next(err);
  }
});

function mapCountryToLang(countryCode) {
  const c = String(countryCode || '').trim().toUpperCase();
  if (!c || c === 'XX' || c === 'T1') return '';
  if (c === 'TR') return 'tr';
  if (['DE', 'AT', 'CH', 'LI', 'LU'].includes(c)) return 'de';
  return 'en';
}

function mapAcceptLangHeader(headerVal) {
  const raw = String(headerVal || '').toLowerCase();
  if (!raw) return '';
  const first = raw.split(',')[0].split(';')[0].trim();
  if (first.startsWith('tr')) return 'tr';
  if (first.startsWith('de')) return 'de';
  if (/^[a-z]{2}/.test(first)) return 'en';
  return '';
}

// Detect visitor locale from CDN country headers (Cloudflare / Vercel / CloudFront) or Accept-Language
app.get('/api/geo/locale', publicReadLimiter, (req, res) => {
  const queryCountry = req.query.country ? String(req.query.country).trim().toUpperCase() : '';
  const headerCountry = (
    queryCountry ||
    req.headers['cf-ipcountry'] ||
    req.headers['x-vercel-ip-country'] ||
    req.headers['x-country-code'] ||
    req.headers['cloudfront-viewer-country'] ||
    req.headers['x-geo-country'] ||
    ''
  ).toString().split(',')[0].trim().toUpperCase();

  const geoLang = mapCountryToLang(headerCountry);
  if (geoLang) {
    return res.json({ country: headerCountry, lang: geoLang, source: 'geo-header' });
  }

  const acceptLang = mapAcceptLangHeader(req.headers['accept-language']);
  if (acceptLang) {
    return res.json({ country: '', lang: acceptLang, source: 'accept-language' });
  }

  return res.json({ country: '', lang: 'tr', source: 'default' });
});

// Readiness / Health check endpoint (for reverse proxies, Docker, PM2, uptime monitors)
app.get('/api/health', async (req, res) => {
  try {
    await dbGet('SELECT 1 AS ok');
    res.json({
      status: 'ok',
      service: 'kardly-platform',
      uptimeSec: Math.round(process.uptime()),
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(503).json({ status: 'error', error: 'Database unavailable' });
  }
});

// Error handling middleware (must be last)
app.use(errorHandler);

function stripDefaultShareMeta(html) {
  return html
    .replace(/<title>.*?<\/title>/gi, '')
    .replace(/<meta[^>]+name=["']description["'][^>]*>\s*/gi, '')
    .replace(/<meta[^>]+property=["']og:[^"']+["'][^>]*>\s*/gi, '')
    .replace(/<meta[^>]+name=["']twitter:[^"']+["'][^>]*>\s*/gi, '');
}

async function injectOrgMiniSiteMetaTags(html, orgSlug, subPath, reqOrigin = APP_URL) {
  const orgRow = await new Promise((resolve) => {
    db.get("SELECT id, name, slug FROM organisations WHERE LOWER(slug) = LOWER(?) LIMIT 1", [orgSlug], (err, row) => {
      resolve(err ? null : row);
    });
  });
  if (!orgRow) return html;

  const brandSetting = await new Promise((resolve) => {
    db.get("SELECT value FROM organisation_settings WHERE organisation_id = ? AND key = 'default_organisation' LIMIT 1", [orgRow.id], (err, row) => {
      resolve(!err && row?.value ? row.value : '');
    });
  });

  const orgName = escapeXml(brandSetting || orgRow.name || orgSlug);
  const pageTitle = `${orgName} — Kurumsal İletişim & Ekip Rehberi`;
  const description = `${orgName} resmi kurumsal dijital kartvizit rehberi, şube konumları ve tek tık iletişim kanalları.`;
  const baseOrigin = reqOrigin || APP_URL;
  const pageUrl = subPath ? `${baseOrigin}/${subPath === 'kurum' || subPath === 'ekip' ? `${orgRow.slug || orgSlug}/${subPath}` : subPath}` : baseOrigin;
  const ogImg = `${baseOrigin}/graphics/og-share.png`;

  html = stripDefaultShareMeta(html);
  const metaTags = `
        <title>${pageTitle}</title>
        <meta name="description" content="${description}">
        <meta property="og:site_name" content="${orgName}">
        <meta property="og:url" content="${escapeXml(pageUrl)}">
        <meta property="og:title" content="${pageTitle}">
        <meta property="og:description" content="${description}">
        <meta property="og:image" content="${escapeXml(ogImg)}">
        <meta property="og:image:width" content="1200">
        <meta property="og:image:height" content="630">
        <meta property="og:image:type" content="image/png">
        <meta property="og:type" content="website">
        <meta name="twitter:card" content="summary_large_image">
        <meta name="twitter:title" content="${pageTitle}">
        <meta name="twitter:description" content="${description}">
        <meta name="twitter:image" content="${escapeXml(ogImg)}">
      `;
  return html.replace('</head>', metaTags + '</head>');
}

function finalizeDefaultShareMeta(html, req, customOrg = null) {
  const origin = customOrg ? getRequestOrigin(req) : (APP_URL || getRequestOrigin(req));
  const absOgImg = `${origin}/graphics/og-share.png`;
  const canonicalUrl = `${origin}${req.path === '/' ? '' : req.path}`;
  html = html.replace(/content="[^"]*\/graphics\/og-share\.png"/gi, `content="${escapeXml(absOgImg)}"`);
  if (!/<meta[^>]+property=["']og:url["']/i.test(html)) {
    html = html.replace('</head>', `<meta property="og:url" content="${escapeXml(canonicalUrl)}" /></head>`);
  }
  return html;
}

// Helper function to inject meta tags for social media sharing
async function injectMetaTags(html, cardIdentifier, displayIdentifier, reqOrigin = APP_URL, canonicalPath = null) {
  // cardIdentifier is what we use for lookups
  // displayIdentifier is what we show in preview URLs (might include orgSlug for org-scoped)

  // Try to find card by short_code, slug, or org-scoped combination
  let cardRow;

  // Check if it's an org-scoped lookup (contains /)
  if (displayIdentifier.includes('/')) {
    const [orgSlug, cardSlug] = displayIdentifier.split('/');
    // Look up by organization + card slug
    cardRow = await new Promise((resolve, reject) => {
      db.get(`
        SELECT c.data, c.short_code, c.updated_at
        FROM cards c
        JOIN users u ON c.user_id = u.id
        JOIN organisations o ON u.organisation_id = o.id
        WHERE LOWER(o.slug) = LOWER(?) AND LOWER(c.slug) = LOWER(?)
        LIMIT 1
      `, [orgSlug, cardSlug], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  } else {
    // Original logic for short code or slug lookup
    cardRow = await new Promise((resolve, reject) => {
      db.get(`
        SELECT c.data, c.short_code, c.updated_at
        FROM cards c
        WHERE c.short_code = ? OR LOWER(c.slug) = LOWER(?)
        LIMIT 1
      `, [cardIdentifier, cardIdentifier], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }

  if (!cardRow) {
    return html; // Card not found, return unmodified HTML
  }

  // Point manifest link directly to this specific employee card's manifest in SSR HTML
  const perCardManifestHref = `/manifest/${escapeXml(displayIdentifier)}.json`;
  if (/<link[^>]*id=["']pwa-manifest["'][^>]*>/i.test(html)) {
    html = html.replace(
      /<link[^>]*id=["']pwa-manifest["'][^>]*>/i,
      `<link rel="manifest" id="pwa-manifest" href="${perCardManifestHref}" />`
    );
  }

  try {
    const cardData = JSON.parse(cardRow.data);
    const privacy = cardData.privacy || {};

    // Privacy Leak Fix: "Block Robots" mode completely hides user identity
    if (privacy.blockRobots) {
      const robotsMeta = `
        <title>Gizli Kartvizit | Kardly.site</title>
        <meta name="robots" content="noindex, nofollow">
        <meta name="googlebot" content="noindex, nofollow">
      `;
      html = stripDefaultShareMeta(html);
      return html.replace('</head>', robotsMeta + '</head>');
    }

    // Privacy Check: Don't expose preview for cards requiring interaction
    if (privacy.requireInteraction || privacy.clientSideObfuscation) {
      const privateMeta = `
        <title>Kartvizit Önizleme | Kardly.site</title>
        <meta name="robots" content="noindex, follow">
      `;
      html = stripDefaultShareMeta(html);
      return html.replace('</head>', privateMeta + '</head>');
    }

    // Safe to include preview - construct meta tags
    const firstName = escapeXml(cardData.personal?.firstName || '');
    const lastName = escapeXml(cardData.personal?.lastName || '');
    const title = escapeXml(cardData.personal?.title || '');
    const company = escapeXml(cardData.personal?.company || '');
    const fullName = `${firstName} ${lastName}`.trim() || company || 'Kardly.site Kartvizit';
    const description = title
      ? (company ? `${title} • ${company} — Dijital Kartvizit` : `${title} — Dijital Kartvizit`)
      : (company ? `${company} — Dijital Kartvizit` : 'Kardly.site Dijital Kartvizit');

    // Construct preview image URL with cache-busting timestamp
    // Use short_code if available (globally unique), otherwise use the identifier
    const previewIdentifier = cardRow.short_code || cardIdentifier;
    // Add timestamp hash to force refresh when card is updated
    const updateTimestamp = cardRow.updated_at ? new Date(cardRow.updated_at).getTime() : Date.now();
    const baseOrigin = reqOrigin || APP_URL;
    const previewUrl = `${baseOrigin}/api/cards/${previewIdentifier}/preview.png?v=${updateTimestamp}`;

    // Construct canonical URL for og:url
    const cardPath = canonicalPath || `/${displayIdentifier}`;
    const cardUrl = `${baseOrigin}${cardPath.startsWith('/') ? cardPath : `/${cardPath}`}`;

    html = stripDefaultShareMeta(html);
    const metaTags = `
        <title>${fullName} — Dijital Kartvizit | Kardly.site</title>
        <meta name="apple-mobile-web-app-title" content="${fullName || 'Kardly.site'}">
        <meta name="description" content="${description}">
        <meta property="og:site_name" content="Kardly.site">
        <meta property="og:url" content="${escapeXml(cardUrl)}">
        <meta property="og:title" content="${fullName} — Dijital Kartvizit">
        <meta property="og:description" content="${description}">
        <meta property="og:image" content="${escapeXml(previewUrl)}">
        <meta property="og:image:width" content="1200">
        <meta property="og:image:height" content="630">
        <meta property="og:image:type" content="image/png">
        <meta property="og:type" content="profile">
        <meta name="twitter:card" content="summary_large_image">
        <meta name="twitter:title" content="${fullName} — Dijital Kartvizit">
        <meta name="twitter:description" content="${description}">
        <meta name="twitter:image" content="${escapeXml(previewUrl)}">
        <meta name="robots" content="index, follow">
      `;

    return html.replace('</head>', metaTags + '</head>');
  } catch (err) {
    console.error('[Meta Tags] Error parsing card data:', err.message);
    return html; // Return unmodified on error
  }
}

// SPA Fallback - only for non-API and non-static routes
app.get('*', publicReadLimiter, async (req, res, next) => {
  // Don't serve index.html for static assets or API routes
  if (req.path.startsWith('/static/') || req.path.startsWith('/api/') || req.path.startsWith('/uploads/') || req.path.startsWith('/manifest/') || req.path.startsWith('/icons/')) {
    return res.status(404).json({ error: 'Not found' });
  }

  try {
    // Read index.html from build directory
    const indexPath = path.join(__dirname, 'build', 'index.html');
    let html = await fs.promises.readFile(indexPath, 'utf8');

    // Try to detect card page and inject meta tags
    // Patterns:
    // 1. /{shortCode} - 7 alphanumeric characters (primary)
    // 2. /{orgSlug}/{cardSlug} - organization scoped
    // 3. /{slug} - legacy pattern (deprecated but still supported)

    const customOrg = await resolveOrgByHost(req);
    const reqOrigin = customOrg ? getRequestOrigin(req) : APP_URL;

    const pathParts = req.path.slice(1).split('/').filter(p => p.length > 0);

    // Pattern 1: Short code (7 characters exactly)
    const isShortCode = pathParts.length === 1 && /^[a-zA-Z0-9]{7}$/.test(pathParts[0]);
    if (isShortCode) {
      const shortCode = pathParts[0];
      html = await injectMetaTags(html, shortCode, shortCode, reqOrigin, `/${shortCode}`);
    }
    // Custom Domain root (/ or /kurum or /ekip) -> Corporate Mini-Site
    else if (customOrg && (pathParts.length === 0 || (pathParts.length === 1 && ['kurum', 'ekip'].includes(pathParts[0].toLowerCase())))) {
      html = await injectOrgMiniSiteMetaTags(html, customOrg.slug, pathParts[0]?.toLowerCase() || '', reqOrigin);
    }
    // Pattern 2a: Corporate Mini-Site /{orgSlug}/kurum or /{orgSlug}/ekip
    else if (pathParts.length === 2 && ['kurum', 'ekip'].includes(pathParts[1].toLowerCase())) {
      html = await injectOrgMiniSiteMetaTags(html, pathParts[0], pathParts[1].toLowerCase(), reqOrigin);
    }
    // Pattern 2b: Organization-scoped /{orgSlug}/{cardSlug}
    else if (pathParts.length === 2) {
      const [orgSlug, cardSlug] = pathParts;
      // Look up by org + card slug combination
      html = await injectMetaTags(html, cardSlug, `${orgSlug}/${cardSlug}`, reqOrigin, `/${orgSlug}/${cardSlug}`);
    }
    // Custom Domain single segment /{cardSlug} -> Resolve card under customOrg
    else if (customOrg && pathParts.length === 1 && !RESERVED_SLUGS.has(pathParts[0].toLowerCase())) {
      const slug = pathParts[0];
      html = await injectMetaTags(html, slug, `${customOrg.slug}/${slug}`, reqOrigin, `/${slug}`);
    }
    // Pattern 3: Legacy slug (anything that's not a short code and not org-scoped)
    else if (pathParts.length === 1 && !RESERVED_SLUGS.has(pathParts[0].toLowerCase())) {
      const slug = pathParts[0];
      html = await injectMetaTags(html, slug, slug, reqOrigin, `/${slug}`);
    }

    // Ensure absolute og:image & og:url on general/fallback pages
    html = finalizeDefaultShareMeta(html, req, customOrg);

    // Expose resolved custom corporate domain to client bundle for zero-flash routing
    if (customOrg) {
      const customOrgPayload = JSON.stringify({
        orgSlug: customOrg.slug,
        orgName: customOrg.name,
        customDomain: customOrg.custom_domain || getRequestHost(req),
      }).replace(/</g, '\\u003c');
      html = html.replace('</head>', `<script>window.__KARDLY_CUSTOM_ORG__ = ${customOrgPayload};</script></head>`);
    }

    // Inject nonce into script tags (case-insensitive to catch all variants)
    html = html.replace(
      /<script(\s|>)/gi,
      `<script nonce="${res.locals.nonce}"$1`
    );

    // Replace %PUBLIC_URL% if needed (React build should already handle this, but be safe)
    html = html.replace(/%PUBLIC_URL%/g, '');

    // Set no-cache headers for index.html to ensure fresh content
    res.set({
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0',
      'Content-Type': 'text/html; charset=utf-8'
    });

    res.send(html);
  } catch (err) {
    // If file doesn't exist or can't be read, return 404
    if (err.code === 'ENOENT') {
      return res.status(404).json({ error: 'Not found' });
    }
    next(err);
  }
});

// --- DEMO MODE FUNCTIONS ---

// Seed demo data for Demon Straight company
async function seedDemoData() {
  if (!IS_DEMO_MODE) return;

  try {
    log('[DEMO MODE] Seeding fresh demo data for Demon Straight...');

    // 0. Robustly delete all existing demo data (respecting foreign key constraints)
    // Delete in dependency order: child tables first, then parents

    // Delete all cards for demo users
    await new Promise((resolve, reject) => {
      db.run(
        'DELETE FROM cards WHERE user_id IN (SELECT id FROM users WHERE email LIKE ?)',
        ['%@demonstraight.com'],
        (err) => {
          if (err) {
            console.error('[DEMO MODE] Error deleting demo cards:', err.message);
            // Don't fail on this, could be first run
          }
          resolve();
        }
      );
    });

    // Delete all user settings for demo users
    await new Promise((resolve, reject) => {
      db.run(
        'DELETE FROM user_settings WHERE user_id IN (SELECT id FROM users WHERE email LIKE ?)',
        ['%@demonstraight.com'],
        (err) => {
          if (err) console.error('[DEMO MODE] Error deleting user settings:', err.message);
          resolve();
        }
      );
    });

    // Delete all demo users by email domain (more reliable than org FK)
    await new Promise((resolve, reject) => {
      db.run(
        'DELETE FROM users WHERE email LIKE ?',
        ['%@demonstraight.com'],
        (err) => {
          if (err) console.error('[DEMO MODE] Error deleting demo users:', err.message);
          resolve();
        }
      );
    });

    // Delete organisation settings for Demon Straight
    await new Promise((resolve, reject) => {
      db.run(
        'DELETE FROM organisation_settings WHERE organisation_id IN (SELECT id FROM organisations WHERE slug = ?)',
        ['demon-straight'],
        (err) => {
          if (err) console.error('[DEMO MODE] Error deleting org settings:', err.message);
          resolve();
        }
      );
    });

    // Delete the demo organisation itself
    await new Promise((resolve, reject) => {
      db.run(
        'DELETE FROM organisations WHERE slug = ?',
        ['demon-straight'],
        (err) => {
          if (err) console.error('[DEMO MODE] Error deleting org:', err.message);
          resolve();
        }
      );
    });

    // 1. Define demo users
    const demoUsers = [
      { email: 'alex@demonstraight.com', role: 'owner' },
      { email: 'maria@demonstraight.com', role: 'member' },
      { email: 'james@demonstraight.com', role: 'member' },
      { email: 'sarah@demonstraight.com', role: 'member' },
      { email: 'david@demonstraight.com', role: 'member' },
      { email: 'emma@demonstraight.com', role: 'member' }
    ];

    // 2. Generate UUIDs for organisation and users (TEXT primary keys require explicit generation)
    const { randomUUID } = require('crypto');
    const demoOrgId = randomUUID();
    const demoUserIds = demoUsers.map(() => randomUUID());

    // 3. Create demo organization
    await new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO organisations (id, name, slug) VALUES (?, ?, ?)',
        [demoOrgId, 'Demon Straight', 'demon-straight'],
        function(err) {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    // 4. Create organization settings (individual inserts to avoid key conflicts)
    const settings = [
      { key: 'default_organisation', value: 'Demon Straight' },
      { key: 'theme_colors', value: JSON.stringify(getDefaultThemeColors()) },
      { key: 'theme_variant', value: 'kardly' },
      { key: 'allow_theme_customisation', value: '1' },
      { key: 'allow_image_customisation', value: '1' },
      { key: 'allow_links_customisation', value: '1' },
      { key: 'allow_privacy_customisation', value: '1' },
      // NOTE: getOrganizationSettings() parses allow_* values as `value === 'true'`, so
      // the '1' values above actually evaluate to false for this demo org (pre-existing
      // bug, out of scope here). Using 'true' for the new key to match the parser.
      { key: 'allow_send_details_customisation', value: 'true' }
    ];

    for (const setting of settings) {
      await new Promise((resolve, reject) => {
        db.run(
          'INSERT INTO organisation_settings (organisation_id, key, value) VALUES (?, ?, ?)',
          [demoOrgId, setting.key, setting.value],
          function(err) {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    }

    // 5. Hash password
    const hashedPassword = await new Promise((resolve, reject) => {
      bcrypt.hash('demo123', 10, (err, hash) => {
        if (err) reject(err);
        else resolve(hash);
      });
    });

    // 5. Create users sequentially (using pre-generated UUIDs)
    for (let i = 0; i < demoUsers.length; i++) {
      const user = demoUsers[i];
      const userId = demoUserIds[i];
      await new Promise((resolve, reject) => {
        db.run(
          `INSERT INTO users (id, organisation_id, email, password_hash, role, email_verified)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [userId, demoOrgId, user.email, hashedPassword, user.role, 1],
          function(err) {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    }

    // Store demo owner user ID for auth bypass in middleware
    DEMO_USER_ID = demoUserIds[0];
    log(`[DEMO MODE] Created 6 demo users with IDs: ${demoUserIds.join(',')}`);
    log(`[DEMO MODE] Demo owner user ID set to: ${DEMO_USER_ID}`);

    // 4. Create 6 demo cards
    const demoCards = [
      {
        userId: demoUserIds[0],
        slug: 'alex-ruler',
        shortCode: 'RULER01',
        data: {
          personal: { firstName: 'Alex', lastName: 'Ruler', title: 'Chief Straightness Officer & Founder', company: 'Demon Straight', bio: '30 years making things straight. Never once made a curve. Not even by accident.', location: 'London, UK' },
          contact: { email: 'alex@demonstraight.com', phone: '+44 20 7946 0958', website: 'https://demonstraight.demo' },
          social: { linkedin: 'https://linkedin.com/in/demo-alex-ruler', twitter: 'https://twitter.com/demo_ruler' },
          theme: { color: 'indigo', style: 'modern' },
          images: { avatar: '/demo/avatar-1.jpg', banner: '/demo/banner-1.jpg' },
          links: [
            { icon: 'globe', title: 'Company Website', url: 'https://demonstraight.demo', visible: true },
            { icon: 'download', title: 'Download Product Catalogue', url: 'https://demonstraight.demo/catalogue.pdf', visible: true },
            { icon: 'zap', title: 'View Latest Straightness Report', url: 'https://demonstraight.demo/reports/latest', visible: true },
            { icon: 'calendar', title: 'Book a Meeting', url: 'https://calendly.com/demo-alex', visible: true }
          ],
          privacy: { requireInteraction: false, clientSideObfuscation: false, blockRobots: false }
        }
      },
      {
        userId: demoUserIds[1],
        slug: 'maria-lines',
        shortCode: 'LINES02',
        data: {
          personal: { firstName: 'Maria', lastName: 'Lines', title: 'Director of Perfectly Straight Design', company: 'Demon Straight', bio: 'If it\'s not straight, I won\'t design it. My protractor has never measured an angle.', location: 'Manchester, UK' },
          contact: { email: 'maria@demonstraight.com', website: 'https://portfolio.demo.com/maria' },
          social: { linkedin: 'https://linkedin.com/in/demo-maria-lines' },
          theme: { color: 'purple', style: 'modern' },
          images: { avatar: '/demo/avatar-2.jpg', banner: '/demo/banner-1.jpg' },
          links: [
            { icon: 'eye', title: 'View Design Portfolio', url: 'https://portfolio.demo.com/maria', visible: true },
            { icon: 'book', title: 'Design Principles Guide', url: 'https://portfolio.demo.com/maria/principles', visible: true },
            { icon: 'image', title: 'Latest Design Work', url: 'https://portfolio.demo.com/maria/work', visible: true },
            { icon: 'mail', title: 'Enquire About Design Work', url: 'mailto:maria@demonstraight.com?subject=Design%20Inquiry', visible: true }
          ],
          privacy: { requireInteraction: true, clientSideObfuscation: false, blockRobots: false }
        }
      },
      {
        userId: demoUserIds[2],
        slug: 'james-level',
        shortCode: 'LEVEL03',
        data: {
          personal: { firstName: 'James', lastName: 'Level', title: 'Head of Straightness Solutions', company: 'Demon Straight', bio: 'Connecting businesses with our straight products. My sales pitch? It\'s perfectly straight.', location: 'Birmingham, UK' },
          contact: { email: 'james@demonstraight.com', phone: '+44 121 555 0123' },
          social: { linkedin: 'https://linkedin.com/in/demo-james-level' },
          theme: { color: 'blue', style: 'modern' },
          images: { avatar: '/demo/avatar-3.jpg', banner: '/demo/banner-1.jpg' },
          links: [
            { icon: 'play', title: 'Request a Product Demo', url: 'https://demonstraight.demo/demo-request', visible: true },
            { icon: 'trending-up', title: 'View Case Studies', url: 'https://demonstraight.demo/case-studies', visible: true },
            { icon: 'credit-card', title: 'Download Pricing', url: 'https://demonstraight.demo/pricing.pdf', visible: true },
            { icon: 'phone', title: 'Call Sales Team', url: 'tel:+441215550123', visible: true }
          ],
          privacy: { requireInteraction: false, clientSideObfuscation: false, blockRobots: false }
        }
      },
      {
        userId: demoUserIds[3],
        slug: 'sarah-edge',
        shortCode: 'EDGE04',
        data: {
          personal: { firstName: 'Sarah', lastName: 'Edge', title: 'Marketing & Straight Talk Lead', company: 'Demon Straight', bio: 'No curves in our messaging. Just straight facts about straight products.', location: 'Bristol, UK' },
          contact: { email: 'sarah@demonstraight.com' },
          social: { twitter: 'https://twitter.com/demo_sarah', linkedin: 'https://linkedin.com/in/demo-sarah-edge' },
          theme: { color: 'pink', style: 'modern' },
          images: { avatar: '/demo/avatar-4.jpg', banner: '/demo/banner-1.jpg' },
          links: [
            { icon: 'book', title: 'Read Our Blog', url: 'https://blog.demonstraight.demo', visible: true },
            { icon: 'send', title: 'Subscribe to Newsletter', url: 'https://demonstraight.demo/newsletter', visible: true },
            { icon: 'package', title: 'Download Media Kit', url: 'https://demonstraight.demo/media-kit.zip', visible: true },
            { icon: 'file', title: 'Press Releases', url: 'https://demonstraight.demo/press', visible: true }
          ],
          privacy: { requireInteraction: false, clientSideObfuscation: false, blockRobots: false }
        }
      },
      {
        userId: demoUserIds[4],
        slug: 'david-plumb',
        shortCode: 'PLUMB05',
        data: {
          personal: { firstName: 'David', lastName: 'Plumb', title: 'Senior Straightness Engineer', company: 'Demon Straight', bio: 'I write code as straight as our products. Zero tolerance for crooked semicolons.', location: 'Edinburgh, UK' },
          contact: { email: 'david@demonstraight.com' },
          social: { github: 'https://github.com/demo-david-plumb', linkedin: 'https://linkedin.com/in/demo-david-plumb' },
          theme: { color: 'emerald', style: 'modern' },
          images: { avatar: '/demo/avatar-5.jpg', banner: '/demo/banner-1.jpg' },
          links: [
            { icon: 'code', title: 'View Our Tech Stack', url: 'https://github.com/demon-straight-tech', visible: true },
            { icon: 'zap', title: 'Engineering Blog', url: 'https://tech.demonstraight.demo', visible: true },
            { icon: 'book', title: 'API Documentation', url: 'https://api.demonstraight.demo/docs', visible: true },
            { icon: 'package', title: 'Open Source Projects', url: 'https://github.com/demon-straight', visible: true }
          ],
          privacy: { requireInteraction: true, clientSideObfuscation: false, blockRobots: false }
        }
      },
      {
        userId: demoUserIds[5],
        slug: 'emma-align',
        shortCode: 'ALIGN06',
        data: {
          personal: { firstName: 'Emma', lastName: 'Align', title: 'Minimalist Designer', company: 'Demon Straight', bio: 'Less is more. Straight is best.', location: 'Leeds, UK' },
          contact: { email: 'emma@demonstraight.com' },
          social: { linkedin: 'https://linkedin.com/in/demo-emma-align' },
          theme: { color: 'slate', style: 'modern' },
          images: { avatar: '/demo/avatar-6.jpg' },
          links: [
            { icon: 'minus', title: 'View Minimal Design Work', url: 'https://portfolio.demo.com/emma/minimal', visible: true }
          ],
          privacy: { requireInteraction: false, clientSideObfuscation: false, blockRobots: false }
        }
      }
    ];

    // Create cards
    for (const card of demoCards) {
      await new Promise((resolve, reject) => {
        db.run(
          `INSERT INTO cards (user_id, slug, short_code, data) VALUES (?, ?, ?, ?)`,
          [card.userId, card.slug, card.shortCode, JSON.stringify(card.data)],
          function(err) {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    }

    log('[DEMO MODE] Created 6 demo cards for Demon Straight');
  } catch (error) {
    console.error('[DEMO MODE] Error seeding demo data:', error);
    throw error;
  }
}

// Start hourly demo reset timer
function startDemoResetTimer() {
  if (!IS_DEMO_MODE) return;

  const resetInterval = 60 * 60 * 1000; // 1 hour in milliseconds

  setInterval(async () => {
    try {
      log('[DEMO MODE] Starting hourly reset - wiping demo data...');

      // Delete ONLY demo data (identified by @demonstraight.com emails)
      // This respects foreign key constraints by deleting in dependency order

      // Delete cards for demo users
      await new Promise((resolve) => {
        db.run(
          'DELETE FROM cards WHERE user_id IN (SELECT id FROM users WHERE email LIKE ?)',
          ['%@demonstraight.com'],
          (err) => {
            if (err) console.error('[DEMO MODE] Error deleting cards:', err.message);
            resolve();
          }
        );
      });

      // Delete user settings for demo users
      await new Promise((resolve) => {
        db.run(
          'DELETE FROM user_settings WHERE user_id IN (SELECT id FROM users WHERE email LIKE ?)',
          ['%@demonstraight.com'],
          (err) => {
            if (err) console.error('[DEMO MODE] Error deleting user settings:', err.message);
            resolve();
          }
        );
      });

      // Delete demo users
      await new Promise((resolve) => {
        db.run(
          'DELETE FROM users WHERE email LIKE ?',
          ['%@demonstraight.com'],
          (err) => {
            if (err) console.error('[DEMO MODE] Error deleting users:', err.message);
            resolve();
          }
        );
      });

      // Delete organisation settings for Demon Straight
      await new Promise((resolve) => {
        db.run(
          'DELETE FROM organisation_settings WHERE organisation_id IN (SELECT id FROM organisations WHERE slug = ?)',
          ['demon-straight'],
          (err) => {
            if (err) console.error('[DEMO MODE] Error deleting org settings:', err.message);
            resolve();
          }
        );
      });

      // Delete demo organisation
      await new Promise((resolve) => {
        db.run(
          'DELETE FROM organisations WHERE slug = ?',
          ['demon-straight'],
          (err) => {
            if (err) console.error('[DEMO MODE] Error deleting org:', err.message);
            resolve();
          }
        );
      });

      // Delete all uploaded files except demo images (those are preserved for next cycle)
      const uploadsDir = path.join(__dirname, UPLOADS_DIR);
      if (fs.existsSync(uploadsDir)) {
        const files = fs.readdirSync(uploadsDir);
        for (const file of files) {
          // Keep only demo images and user-uploaded files (if any)
          // In demo mode, assume all non-demo files are temporary user uploads
          if (!file.startsWith('demo-')) {
            try {
              fs.unlinkSync(path.join(uploadsDir, file));
            } catch (err) {
              log(`[DEMO MODE] Warning: Could not delete ${file}`, err.message);
            }
          }
        }
      }

      // Re-seed with fresh demo data
      await seedDemoData();

      log('[DEMO MODE] Reset complete. Fresh demo data restored.');
    } catch (error) {
      console.error('[DEMO MODE] Reset failed:', error);
      log('[DEMO MODE] Reset failed', error.message);
    }
  }, resetInterval);

  log(`[DEMO MODE] Hourly reset timer started (${resetInterval / 1000 / 60} minutes)`);
}

// Run database migrations before starting the server
async function runMigrations() {
  try {
    console.log('Running database migrations...');
    // Use demo environment for demo mode, otherwise use dev
    const migrateEnv = IS_DEMO_MODE ? 'demo' : 'dev';
    execSync(`npx db-migrate up --env ${migrateEnv}`, {
      stdio: 'inherit',
      cwd: __dirname
    });
    console.log('Database migrations completed successfully');

    // Wait for database to be ready
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Verify tables exist before seeding
    const tablesExist = await new Promise((resolve) => {
      db.all("SELECT name FROM sqlite_master WHERE type='table'", (err, tables) => {
        if (err) {
          console.error('Error checking tables:', err.message);
          resolve(false);
        } else {
          const tableNames = tables.map(t => t.name);
          console.log('Tables found:', tableNames);
          resolve(tableNames.includes('organisations') && tableNames.includes('users'));
        }
      });
    });

    if (!tablesExist) {
      console.error('ERROR: Database tables were not created by migrations');
      process.exit(1);
    }

    // Seed demo data if demo mode is enabled
    if (IS_DEMO_MODE) {
      await seedDemoData();
      startDemoResetTimer();
    }

    // Run additive enterprise table migrations
    await ensureEnterpriseSchema();

    // Run data migration after schema migrations and seeding
    try {
      backfillShortCodes();
    } catch (err) {
      // Ignore errors if no cards exist yet
      if (err.code !== 'SQLITE_ERROR') {
        throw err;
      }
    }
  } catch (error) {
    console.error('Migration failed:', error.message);
    process.exit(1);
  }
}

// Uploads removed from a card or setting are only deleted here, not at delete time: the same
// file can be referenced from more than one place, and every delete path would need to clean up.
const UPLOAD_SWEEP_INTERVAL_MS = 24 * 60 * 60 * 1000; // daily
const UPLOAD_SWEEP_GRACE_MS = 24 * 60 * 60 * 1000; // keeps uploads that haven't been saved yet
const UPLOAD_SWEEP_DRY_RUN = process.env.UPLOAD_SWEEP_DRY_RUN === 'true';

// Deletes files in uploads/ that no card or organisation setting references any more.
// Files newer than the grace period are kept, so an upload that hasn't been saved yet survives.
// Demo files and dotfiles are never removed.
function sweepOrphanedUploads({ dryRun = UPLOAD_SWEEP_DRY_RUN, graceMs = UPLOAD_SWEEP_GRACE_MS } = {}) {
  return new Promise((resolve, reject) => {
    let files;
    try {
      files = fs.readdirSync(UPLOADS_DIR);
    } catch (err) {
      return reject(err);
    }

    // Every text column that can hold an upload URL (card JSON and organisation settings)
    db.all(
      "SELECT data AS text FROM cards UNION ALL SELECT value AS text FROM organisation_settings",
      [],
      (err, rows) => {
        if (err) return reject(err);

        const referenced = new Set();
        const uploadUrl = /\/uploads\/([^\s"'<>\\?#]+)/g;
        for (const row of rows) {
          for (const match of String(row.text || '').matchAll(uploadUrl)) {
            referenced.add(match[1]);
          }
        }

        const cutoff = Date.now() - graceMs;
        const removed = [];
        for (const file of files) {
          if (file.startsWith('.') || file.startsWith('demo-') || referenced.has(file)) continue;
          const filePath = path.join(UPLOADS_DIR, file);
          try {
            const stat = fs.statSync(filePath);
            if (!stat.isFile() || stat.mtimeMs > cutoff) continue;
            if (!dryRun) fs.unlinkSync(filePath);
            removed.push(file);
          } catch (fileErr) {
            console.error(`[Uploads] Could not remove ${file}:`, fileErr.message);
          }
        }

        resolve({ dryRun, removed });
      }
    );
  });
}

function startUploadSweep() {
  const run = () => {
    sweepOrphanedUploads()
      .then(({ dryRun, removed }) => {
        if (removed.length > 0) {
          console.log(`[Uploads] ${dryRun ? 'Would remove' : 'Removed'} ${removed.length} unreferenced file(s)`);
        }
      })
      .catch(err => console.error('[Uploads] Sweep failed:', err.message));
  };
  run();
  setInterval(run, UPLOAD_SWEEP_INTERVAL_MS).unref();
}

// Run migrations and start server
// IMPORTANT: Wait for migrations to complete before accepting requests
// This ensures DEMO_USER_ID is set before auth middleware runs in demo mode
(async () => {
  try {
    await runMigrations();

    const server = app.listen(PORT, () => {
      // Startup logs are always useful, keep them
      console.log(`Server running on port ${PORT}`);
      console.log(`Environment: ${NODE_ENV}`);
      if (NODE_ENV === 'production') {
        console.log('HTTPS enforcement and security features enabled');
        if (!process.env.SUPER_ADMIN_PASSWORD) {
          console.warn('[SECURITY WARNING] SUPER_ADMIN_PASSWORD env degiskeni tanimlanmamis; varsayilan sifre aktif!');
        }
        if (!process.env.JWT_SECRET || String(process.env.JWT_SECRET).length < 32) {
          console.warn('[SECURITY WARNING] JWT_SECRET env degiskeni zayif veya kisa (en az 32 karakter onerilir).');
        }
      }
      startUploadSweep();
    });

    // Graceful shutdown handler to close database connection
    function gracefulShutdown(signal) {
      console.log(`\n${signal} received. Closing database connection and shutting down gracefully...`);

      // Close database connection
      db.close((err) => {
        if (err) {
          console.error('Error closing database:', err.message);
        } else {
          console.log('Database connection closed.');
        }

        // Close server
        server.close(() => {
          console.log('Server closed.');
          process.exit(0);
        });

        // Force close after 10 seconds
        setTimeout(() => {
          console.error('Forced shutdown after timeout');
          process.exit(1);
        }, 10000);
      });
    }

    // Handle shutdown signals
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
})();
