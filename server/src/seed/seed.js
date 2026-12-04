import 'dotenv/config';
import { connectDB, disconnectDB } from '../config/db.js';
import { runSeed } from './seedData.js';

async function main() {
  await connectDB();
  await runSeed();
  console.log('[SEED] GSHA Directory seeded successfully.');
  await disconnectDB();
  process.exit(0);
}

main().catch((err) => {
  console.error('[SEED] Error:', err);
  process.exit(1);
});
