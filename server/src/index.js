import http from 'http';
import env from './config/env.js';
import { connectDB } from './config/db.js';
import app from './app.js';
import { initSocketIO } from './sockets/socketHandler.js';

async function bootstrap() {
  await connectDB();
  const httpServer = http.createServer(app);
  initSocketIO(httpServer);

  httpServer.listen(env.port, () => {
    console.log(`[SERVER] Sahulat API + Socket.IO listening on http://localhost:${env.port}`);
  });
}

bootstrap().catch((err) => {
  console.error('[SERVER] Fatal startup error:', err);
  process.exit(1);
});
