import { env } from './config/env.js';
import { prisma } from './config/prisma.js';
import app from './app.js';

const server = app.listen(env.PORT, () => console.log(`API sur http://localhost:${env.PORT}`));

const shutdown = async () => {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);