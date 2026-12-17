import express from 'express';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import coursesRouter from './routes/courses.js';
import tasksRouter from './routes/tasks.js';

export function createApp() {
  const app = express();

  app.use(express.json());

  app.use('/api/courses', coursesRouter);
  app.use('/api/tasks', tasksRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
