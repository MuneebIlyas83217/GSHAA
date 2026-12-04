import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';
import { seedIfEmpty } from './seed/seedData.js';

const PORT = process.env.PORT || 5000;

async function start() {
  await connectDB();
  const seeded = await seedIfEmpty();
  if (seeded) {
    console.log('[SEED] Database was empty — seeded initial GSHA Phase 1 data.');
  }
  app.listen(PORT, () => {
    console.log(`[SERVER] GSHA Directory API listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('[SERVER] Fatal startup error:', err);
  process.exit(1);
});
