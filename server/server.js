import mongoose from 'mongoose';
import { createApp } from './app.js';
import { config } from './config.js';
import { Course } from './models/Course.js';

async function start() {
  await mongoose.connect(config.mongodbUri);
  await Course.syncIndexes();

  const app = createApp();
  const server = app.listen(config.port, '0.0.0.0', () => {
    console.log(
      `Study Tracker API listening on http://0.0.0.0:${config.port} (${config.nodeEnv})`
    );
  });

  const shutdown = () => {
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('Failed to start Study Tracker API:', err);
  process.exit(1);
});
