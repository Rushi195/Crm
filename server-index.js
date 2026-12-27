import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { getDbType, initDb } from './db.js';
import { seedIfEmpty } from './seed.js';
import coreRoutes from './routes/core.js';
import inventoryRoutes from './routes/inventory.js';
import commsRoutes from './routes/comms.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Uploaded media & generated brochure assets
const uploadsDir = path.join(rootDir, 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });
app.use('/uploads', express.static(uploadsDir));

// Healthcheck endpoint for Hostinger / Hostycare / Load Balancers
app.get('/api/health', (_, res) => {
  res.json({ status: 'ok', app: 'Antoc AI CRM', db: getDbType(), timestamp: new Date().toISOString() });
});

// Mount API routes
app.use('/api', coreRoutes);
app.use('/api', inventoryRoutes);
app.use('/api', commsRoutes);

// Serve built React frontend in production (or when dist/ exists)
const distDir = path.join(rootDir, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

async function start() {
  await initDb();
  await seedIfEmpty();
  app.listen(PORT, () => {
    console.log(`[Antoc AI CRM] Server listening on http://localhost:${PORT} (DB: ${getDbType()})`);
  });
}

start().catch((err) => {
  console.error('[Fatal]', err);
  process.exit(1);
});
