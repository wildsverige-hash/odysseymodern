// Dedicated server entry point: `npm run server`
import { startServer } from './server.js';

const { stop } = await startServer({
  port: Number(process.env.PORT) || 3000,
  dataDir: process.env.DATA_DIR || undefined,
});
const shutdown = () => { stop(); process.exit(0); };
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
