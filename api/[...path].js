// Vercel serverless entry point for the Express API.
// Every request under /api/* is handled by this function, so the frontend can keep
// calling the same-origin `/api` base URL in production (no CORS or URL config needed).
import app from '../server/src/app.js';
import { connectDB } from '../server/src/config/db.js';
import { seedIfEmpty } from '../server/src/seed/seedData.js';

// Reuse the DB connection/initialisation across warm serverless invocations.
let initPromise = null;

function init() {
  if (!initPromise) {
    initPromise = (async () => {
      await connectDB();
      if (process.env.SEED_ON_START === 'true') {
        const seeded = await seedIfEmpty();
        if (seeded) console.log('[SEED] Database was empty — seeded initial data.');
      }
    })().catch((err) => {
      // Reset so the next request retries instead of permanently caching the failure.
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

export default async function handler(req, res) {
  try {
    await init();
  } catch (err) {
    console.error('[VERCEL] API initialisation failed:', err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    return res.end(
      JSON.stringify({
        error: 'API failed to initialise. Check the MONGO_URI environment variable.',
        detail: process.env.NODE_ENV === 'production' ? undefined : err.message
      })
    );
  }

  return app(req, res);
}
