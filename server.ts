import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Secure configuration loader (Server-side runtime only)
let serverConfig: Record<string, string> = {};
try {
  const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(configPath)) {
    serverConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
  }
} catch {
  // Graceful fallback
}

// =============================================================================
// SLIDING-WINDOW IN-MEMORY RATE LIMITER (ANTI-DOS GATEWAY DEFENSE)
// =============================================================================
interface RateLimitRecord {
  timestamps: number[];
}

const rateLimitStore = new Map<string, RateLimitRecord>();

// Clean up stale rate limiter entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, record] of rateLimitStore.entries()) {
    record.timestamps = record.timestamps.filter((ts) => now - ts < 15 * 60 * 1000);
    if (record.timestamps.length === 0) {
      rateLimitStore.delete(key);
    }
  }
}, 5 * 60 * 1000);

const createRateLimiter = (maxRequests: number, windowMs: number, customMessage?: string) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const rawIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
    const clientIp = Array.isArray(rawIp) ? rawIp[0] : rawIp.split(',')[0].trim();
    const endpointKey = `${req.path}:${clientIp}`;

    const now = Date.now();
    let record = rateLimitStore.get(endpointKey);

    if (!record) {
      record = { timestamps: [] };
      rateLimitStore.set(endpointKey, record);
    }

    record.timestamps = record.timestamps.filter((ts) => now - ts < windowMs);

    if (record.timestamps.length >= maxRequests) {
      const oldestTs = record.timestamps[0];
      const resetTime = Math.ceil((oldestTs + windowMs - now) / 1000);

      res.setHeader('Retry-After', resetTime.toString());
      res.setHeader('X-RateLimit-Limit', maxRequests.toString());
      res.setHeader('X-RateLimit-Remaining', '0');
      res.setHeader('X-RateLimit-Reset', resetTime.toString());

      return res.status(429).json({
        error: 'Too Many Requests',
        message: customMessage || 'Rate limit threshold exceeded. Please retry later.',
        retryAfterSeconds: Math.max(1, resetTime),
      });
    }

    record.timestamps.push(now);
    res.setHeader('X-RateLimit-Limit', maxRequests.toString());
    res.setHeader('X-RateLimit-Remaining', (maxRequests - record.timestamps.length).toString());

    return next();
  };
};

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  const isProduction = process.env.NODE_ENV === 'production';

  // 1. Strict Request Size Limits (Buffer Bomb Protection)
  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: true, limit: '100kb' }));

  // 2. Comprehensive Security Protocol Headers Middleware
  app.use((_req: Request, res: Response, next: NextFunction) => {
    // Allow framing within AI Studio development iFrame and same origin
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');

    // Prevent MIME-sniffing
    res.setHeader('X-Content-Type-Options', 'nosniff');

    // Legacy XSS filter activation
    res.setHeader('X-XSS-Protection', '1; mode=block');

    // Strict Transport Security (HSTS)
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');

    // Referrer Policy
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

    // Hardware & Sensor Permissions Policy
    res.setHeader('Permissions-Policy', 'camera=(self), geolocation=(), microphone=()');

    // Hardened Content Security Policy allowing preview embedding in AI Studio & Google Cloud Run
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' https://apis.google.com https://www.gstatic.com https://*.firebaseio.com",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com data:",
        "img-src 'self' data: blob: https:",
        "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://*.cloudfunctions.net https://*.run.app",
        "frame-src 'self' https://*.firebaseapp.com https://*.google.com",
        "frame-ancestors 'self' https://*.run.app https://*.google.com https://*.aistudio.google.com https://aistudio.google.com",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join('; ')
    );

    // Disable technology fingerprinting
    res.removeHeader('X-Powered-By');

    next();
  });

  // 3. Sliding Window Rate Limiters
  const generalLimiter = createRateLimiter(120, 15 * 60 * 1000, 'Too many requests from this IP address.');
  const sensitiveLimiter = createRateLimiter(
    15,
    15 * 60 * 1000,
    'Sensitive configuration rate limit exceeded. Please wait 15 minutes.'
  );

  app.use('/api', generalLimiter);

  // 4. API Endpoints
  // Health check endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({
      status: 'healthy',
      environment: isProduction ? 'production' : 'development',
      timestamp: new Date().toISOString(),
    });
  });

  // Protected configuration endpoint
  app.get('/api/config', sensitiveLimiter, (_req: Request, res: Response) => {
    res.status(200).json({
      apiKey: process.env.FIREBASE_API_KEY || serverConfig.apiKey || '',
      authDomain: process.env.FIREBASE_AUTH_DOMAIN || serverConfig.authDomain || '',
      projectId: process.env.FIREBASE_PROJECT_ID || serverConfig.projectId || '',
      storageBucket: process.env.FIREBASE_STORAGE_BUCKET || serverConfig.storageBucket || '',
      messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || serverConfig.messagingSenderId || '',
      appId: process.env.FIREBASE_APP_ID || serverConfig.appId || '',
      firestoreDatabaseId: process.env.FIREBASE_FIRESTORE_DATABASE_ID || serverConfig.firestoreDatabaseId || '(default)',
    });
  });

  // Global API 404 handler for unknown backend routes
  app.use('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Endpoint Not Found', message: 'The requested API route does not exist.' });
  });

  // 5. Development Vite Middleware vs Production Static Assets
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  // 6. Production-Grade Central Error Submasking Middleware
  app.use((err: Error, req: Request, res: Response, _next: NextFunction) => {
    // Generate an isolated cryptographic incident identifier for administrator diagnostics
    const incidentId = `INC-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

    // Securely log internal stack metrics on the server console (Never leak to HTTP stream)
    console.error(`[Security Incident Log ${incidentId}] Path: ${req.method} ${req.originalUrl} | Error: ${err.message}`);
    if (err.stack) {
      console.error(`[Security Incident Log ${incidentId} Trace]:\n${err.stack}`);
    }

    // Emit sanitized opaque error payload without leaking file paths or stacks
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'A secure processing exception occurred. Reference this incident ID for administrative inquiries.',
      incidentId,
    });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Zero-Trust Gateway] Server actively listening at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Critical server initialization error:', err);
  process.exit(1);
});
