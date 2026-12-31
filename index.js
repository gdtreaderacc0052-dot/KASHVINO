import "dotenv/config";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const DIST_DIR = path.join(ROOT_DIR, "dist");

const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";
const COOKIE_NAME = "tm_admin_session";
const OTP_TTL_MS = 5 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;
const SESSION_TTL_SEC = 60 * 60 * 2; // 2 hours

// Never hardcode a static JWT secret. Fall back to an ephemeral per-boot secret
// so the starter can boot cleanly when JWT_SECRET is not yet configured.
const JWT_SECRET =
  process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16
    ? process.env.JWT_SECRET.trim()
    : crypto.randomBytes(32).toString("hex");

if (!process.env.JWT_SECRET) {
  console.warn(
    "[TRADEMASTER AI] JWT_SECRET not set — using ephemeral in-memory secret for this session."
  );
}

// In-memory store replacing native better-sqlite3 for AI Studio compatibility.
// Data is reset when the server restarts.
const otpStore = new Map();
const auditLog = [];

const marketSnapshot = {
  index: {
    symbol: "TMAX 50",
    name: "TradeMaster Fictional Composite",
    value: 14820.45,
    change: 184.2,
    changePct: 1.26,
    high: 14890.1,
    low: 14605.8,
    volumeLabel: "2.48M sim units",
    points: [14580, 14610, 14605, 14665, 14640, 14710, 14695, 14755, 14790, 14772, 14805, 14820.45]
  },
  watchlist: [
    {
      symbol: "NVAQ",
      name: "Novacore Quantum Labs",
      sector: "Semiconductors",
      price: 214.8,
      changePct: 2.84,
      volume: "482K",
      marketCap: "118B sim",
      sparkline: [204, 206, 205, 208, 210, 209, 212, 214.8]
    },
    {
      symbol: "SOLV",
      name: "Solstice Grid Energy",
      sector: "Clean Power",
      price: 86.35,
      changePct: 1.42,
      volume: "310K",
      marketCap: "42B sim",
      sparkline: [83.9, 84.5, 84.1, 85.0, 85.4, 85.1, 86.0, 86.35]
    },
    {
      symbol: "ARCS",
      name: "Arcadia Freight Systems",
      sector: "Logistics",
      price: 132.15,
      changePct: -0.91,
      volume: "215K",
      marketCap: "31B sim",
      sparkline: [134.8, 134.1, 133.9, 133.2, 132.8, 133.0, 132.5, 132.15]
    },
    {
      symbol: "VRTX",
      name: "Veridian BioCompute",
      sector: "Biotech",
      price: 178.5,
      changePct: 3.17,
      volume: "390K",
      marketCap: "64B sim",
      sparkline: [170, 171.4, 173, 172.1, 174.8, 175.9, 177.2, 178.5]
    },
    {
      symbol: "KSTR",
      name: "Kestrel Orbital Comms",
      sector: "Telecom",
      price: 54.92,
      changePct: -1.65,
      volume: "528K",
      marketCap: "19B sim",
      sparkline: [56.8, 56.5, 56.1, 55.8, 55.4, 55.7, 55.1, 54.92]
    },
    {
      symbol: "MRDX",
      name: "Meridian Cloud Foundry",
      sector: "Software",
      price: 309.4,
      changePct: 0.74,
      volume: "612K",
      marketCap: "152B sim",
      sparkline: [305.2, 306.0, 305.8, 307.1, 307.9, 308.2, 308.9, 309.4]
    }
  ],
  news: [
    {
      id: "news-1",
      tag: "EARNINGS SIM",
      time: "12m ago",
      headline: "Novacore Quantum Labs raises fictional Q4 foundry capacity guidance",
      summary: "Simulated analyst desks cite higher optical interconnect demand across the TMAX 50 semiconductor cohort.",
      impact: "Bullish"
    },
    {
      id: "news-2",
      tag: "MACRO DRILL",
      time: "38m ago",
      headline: "Virtual Central Reserve holds synthetic benchmark rate steady at 4.25%",
      summary: "Educational scenario highlights how stable rate expectations affect growth vs. defensive sector rotation.",
      impact: "Neutral"
    },
    {
      id: "news-3",
      tag: "SECTOR WATCH",
      time: "1h ago",
      headline: "Kestrel Orbital Comms faces simulated launch-window delay",
      summary: "Short-term volatility drill demonstrates gap risk and stop-loss placement during catalyst events.",
      impact: "Bearish"
    },
    {
      id: "news-4",
      tag: "GRID UPDATE",
      time: "2h ago",
      headline: "Solstice Grid Energy completes synthetic coastal storage pilot",
      summary: "Fictional utility expands battery buffer capacity in the simulated clean-energy index basket.",
      impact: "Bullish"
    }
  ]
};

// Persistent shared fictional market state. All connected users read this same server snapshot.
const MARKET_STATE_FILE = path.join(ROOT_DIR, "data", "market-state.json");
let marketUpdatedAt = new Date().toISOString();
try {
  if (fs.existsSync(MARKET_STATE_FILE)) {
    const saved = JSON.parse(fs.readFileSync(MARKET_STATE_FILE, "utf8"));
    if (saved?.watchlist?.length === marketSnapshot.watchlist.length) {
      Object.assign(marketSnapshot, saved.snapshot || saved);
      marketUpdatedAt = saved.updatedAt || marketUpdatedAt;
    }
  }
} catch (error) {
  console.warn("[TRADEMASTER AI] Could not load saved market state:", error.message);
}

function saveMarketState() {
  fs.mkdirSync(path.dirname(MARKET_STATE_FILE), { recursive: true });
  fs.writeFileSync(MARKET_STATE_FILE, JSON.stringify({ snapshot: marketSnapshot, updatedAt: marketUpdatedAt }, null, 2));
}

function advanceMarket() {
  for (const stock of marketSnapshot.watchlist) {
    const previous = stock.price;
    // Small bounded simulated movement; never represents a real security or real market feed.
    const drift = (Math.random() - 0.49) * 0.012;
    stock.price = Math.max(1, Number((previous * (1 + drift)).toFixed(2)));
    stock.changePct = Number((stock.changePct + drift * 100).toFixed(2));
    stock.sparkline = [...(stock.sparkline || []).slice(-7), stock.price];
  }
  const averageMove = marketSnapshot.watchlist.reduce((sum, stock) => sum + stock.changePct, 0) / marketSnapshot.watchlist.length;
  marketSnapshot.index.changePct = Number(averageMove.toFixed(2));
  marketSnapshot.index.value = Number((marketSnapshot.index.value * (1 + averageMove / 10000)).toFixed(2));
  marketSnapshot.index.change = Number((marketSnapshot.index.value - 14636.25).toFixed(2));
  marketSnapshot.index.points = [...marketSnapshot.index.points.slice(-11), marketSnapshot.index.value];
  marketUpdatedAt = new Date().toISOString();
  try { saveMarketState(); } catch (error) { console.error("[TRADEMASTER AI] Market persistence failed:", error.message); }
}

function recordAudit(event, email, detail) {
  auditLog.unshift({
    id: crypto.randomUUID(),
    event,
    email: email || "unknown",
    detail: detail || "",
    at: new Date().toISOString()
  });
  if (auditLog.length > 100) {
    auditLog.length = 100;
  }
}

function getNormalizedAdminEmail() {
  return (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
}

function isSmtpConfigured() {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_PORT &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS &&
      process.env.MAIL_FROM
  );
}

function createTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: String(process.env.SMTP_SECURE).toLowerCase() === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
}

function hashOtp(otp, salt) {
  return crypto.scryptSync(otp, salt, 32).toString("hex");
}

function verifyOtpHash(otp, salt, expectedHex) {
  const actualBuf = Buffer.from(hashOtp(otp, salt), "hex");
  const expectedBuf = Buffer.from(expectedHex, "hex");
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function isSecureCookie(req) {
  return (
    req.secure ||
    req.headers["x-forwarded-proto"] === "https" ||
    process.env.NODE_ENV === "production"
  );
}

function readAdminSession(req) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return null;
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    if (!payload || payload.role !== "owner") return null;
    const configuredAdmin = getNormalizedAdminEmail();
    if (!configuredAdmin || payload.email !== configuredAdmin) return null;
    return payload;
  } catch {
    return null;
  }
}

function requireOwner(req, res, next) {
  const session = readAdminSession(req);
  if (!session) {
    return res.status(401).json({ error: "Owner authentication required." });
  }
  req.admin = session;
  next();
}

const app = express();
app.set("trust proxy", 1);

app.use(
  helmet({
    // Disabled so the preview iframe can embed the app cleanly.
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    frameguard: false
  })
);

if (process.env.APP_ORIGIN) {
  app.use(
    cors({
      origin: process.env.APP_ORIGIN.split(",").map((o) => o.trim()),
      credentials: true
    })
  );
} else {
  app.use(cors({ origin: true, credentials: true }));
}

app.use(express.json({ limit: "32kb" }));
app.use(cookieParser());

const otpRequestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many OTP requests. Please try again later." }
});

const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many verification attempts. Please try again later." }
});

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "trademaster-ai", storage: "persistent-json-market" });
});

app.get("/api/market", (_req, res) => {
  res.json({
    ...marketSnapshot,
    updatedAt: marketUpdatedAt,
    notice:
      "All tickers, index values, news headlines, and balances are fictional educational simulations. No real-money trading."
  });
});

app.post("/api/admin/request-otp", otpRequestLimiter, async (req, res) => {
  const rawEmail = typeof req.body?.email === "string" ? req.body.email : "";
  const email = rawEmail.trim().toLowerCase();

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: "Enter a valid email address." });
  }

  const configuredAdmin = getNormalizedAdminEmail();
  if (!configuredAdmin) {
    return res.status(503).json({
      error: "Owner login is not configured. Set ADMIN_EMAIL on the server."
    });
  }

  if (email !== configuredAdmin) {
    recordAudit("otp_denied", email, "Email not in owner allowlist");
    return res.status(403).json({ error: "This email is not authorized for owner access." });
  }

  if (!isSmtpConfigured()) {
    recordAudit("otp_smtp_missing", email, "SMTP environment variables not configured");
    return res.status(503).json({
      error:
        "Email delivery is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, and MAIL_FROM on the server."
    });
  }

  const otp = String(crypto.randomInt(100000, 1000000));
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = hashOtp(otp, salt);

  otpStore.set(email, {
    hash,
    salt,
    expiresAt: Date.now() + OTP_TTL_MS,
    attempts: 0,
    requestedAt: Date.now()
  });

  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: process.env.MAIL_FROM,
      to: email,
      subject: "TRADEMASTER AI — Owner verification code",
      text: `Your one-time verification code is ${otp}. It expires in 5 minutes.`
    });
    recordAudit("otp_sent", email, "Verification email dispatched");
    return res.json({
      message: "Verification code sent. It expires in 5 minutes.",
      expiresInSeconds: OTP_TTL_MS / 1000
    });
  } catch (err) {
    otpStore.delete(email);
    recordAudit("otp_send_failed", email, err instanceof Error ? err.message : "SMTP error");
    return res.status(502).json({
      error: "Unable to send verification email. Check server SMTP settings."
    });
  }
});

app.post("/api/admin/verify-otp", otpVerifyLimiter, (req, res) => {
  const rawEmail = typeof req.body?.email === "string" ? req.body.email : "";
  const rawOtp = typeof req.body?.otp === "string" ? req.body.otp : "";
  const email = rawEmail.trim().toLowerCase();
  const otp = rawOtp.trim();

  if (!email || !/^\d{6}$/.test(otp)) {
    return res.status(400).json({ error: "Provide a valid email and 6-digit code." });
  }

  const configuredAdmin = getNormalizedAdminEmail();
  if (!configuredAdmin || email !== configuredAdmin) {
    recordAudit("otp_verify_denied", email, "Unauthorized email");
    return res.status(403).json({ error: "Unauthorized email or invalid code." });
  }

  const entry = otpStore.get(email);
  if (!entry) {
    return res.status(400).json({ error: "No active verification code found. Request a new code." });
  }

  if (Date.now() > entry.expiresAt) {
    otpStore.delete(email);
    recordAudit("otp_expired", email, "OTP expired before verification");
    return res.status(400).json({ error: "Verification code expired. Request a new code." });
  }

  if (entry.attempts >= MAX_OTP_ATTEMPTS) {
    otpStore.delete(email);
    recordAudit("otp_locked", email, "Maximum OTP attempts reached");
    return res.status(429).json({ error: "Too many failed attempts. Request a new code." });
  }

  if (!verifyOtpHash(otp, entry.salt, entry.hash)) {
    entry.attempts += 1;
    recordAudit("otp_invalid", email, `Invalid code (${entry.attempts}/${MAX_OTP_ATTEMPTS})`);
    const remaining = MAX_OTP_ATTEMPTS - entry.attempts;
    if (remaining <= 0) {
      otpStore.delete(email);
      return res.status(429).json({ error: "Too many failed attempts. Request a new code." });
    }
    return res.status(401).json({
      error: `Invalid verification code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
    });
  }

  otpStore.delete(email);
  const token = jwt.sign({ email, role: "owner" }, JWT_SECRET, {
    expiresIn: SESSION_TTL_SEC
  });

  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookie(req),
    maxAge: SESSION_TTL_SEC * 1000,
    path: "/"
  });

  recordAudit("login_success", email, "Owner session issued");
  return res.json({
    authenticated: true,
    email,
    expiresInSeconds: SESSION_TTL_SEC
  });
});

app.get("/api/admin/session", (req, res) => {
  const session = readAdminSession(req);
  if (!session) {
    return res.json({ authenticated: false });
  }
  return res.json({ authenticated: true, email: session.email });
});

app.get("/api/admin/overview", requireOwner, (req, res) => {
  return res.json({
    ownerEmail: req.admin.email,
    privileges: [
      "Owner-only access verified via email OTP allowlist",
      "Intended unlimited owner privileges (starter preview)",
      "Wallet ledger, user management, market controls, and course CRUD are not yet implemented"
    ],
    storageMode: "In-memory preview (better-sqlite3 replaced for this environment)",
    recentAudit: auditLog.slice(0, 12),
    watchlistCount: marketSnapshot.watchlist.length,
    newsCount: marketSnapshot.news.length
  });
});

app.post("/api/admin/logout", (req, res) => {
  const session = readAdminSession(req);
  if (session) {
    recordAudit("logout", session.email, "Owner signed out");
  }
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookie(req),
    path: "/"
  });
  res.json({ authenticated: false });
});

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "API route not found." });
});

if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(DIST_DIR, "index.html"));
  });
} else {
  app.get("*", (_req, res) => {
    res
      .status(200)
      .send("TRADEMASTER AI backend running. Build frontend with `npm run build`.");
  });
}

// Advance the shared simulation on the server, not independently in each browser.
setInterval(advanceMarket, 5000);

app.listen(PORT, HOST, () => {
  console.log(`[TRADEMASTER AI] Server listening on http://${HOST}:${PORT}`);
});
