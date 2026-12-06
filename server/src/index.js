import http from 'http';
import env from './config/env.js';
import { connectDB } from './config/db.js';
import app from './app.js';
import { initSocketIO } from './sockets/socketHandler.js';

const httpServer = http.createServer(app);
initSocketIO(httpServer);

if (!process.env.VERCEL) {
  connectDB()
    .then(() => {
      httpServer.listen(env.port, () => {
        console.log(`[SERVER] Sahulat API + Socket.IO listening on http://localhost:${env.port}`);
      });
    })
    .catch((err) => {
      console.error('[SERVER] Fatal startup error:', err);
      process.exit(1);
    });
}

export default httpServer;
