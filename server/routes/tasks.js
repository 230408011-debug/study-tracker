import { Router } from 'express';
import mongoose from 'mongoose';
import { HttpError } from '../middleware/HttpError.js';
import { Course } from '../models/Course.js';
import { TASK_STATUSES, Task } from '../models/Task.js';

const router = Router();

function parsePositiveInt(raw, fallback) {
  if (raw === undefined || raw === '') {
    return fallback;
  }
  if (typeof raw !== 'string' || !/^\d+$/.test(raw)) {
    return null;
  }
  const value = Number.parseInt(raw, 10);
  return value >= 1 ? value : null;
}

router.get('/', async (req, res) => {
  const filter = {};

  if (req.query.status !== undefined && req.query.status !== '') {
    if (!TASK_STATUSES.includes(req.query.status)) {
      throw new HttpError(400, 'Invalid status filter', [
        { field: 'status', message: 'Status must be todo, doing, or done' },
      ]);
    }
    filter.status = req.query.status;
  }

  if (req.query.course !== undefined && req.query.course !== '') {
    if (!mongoose.isValidObjectId(req.query.course)) {
      throw new HttpError(400, 'Invalid id', [
        { field: 'course', message: 'Course id is malformed' },
      ]);
    }
    filter.course = req.query.course;
  }

  const page = parsePositiveInt(req.query.page, 1);
  if (page === null) {
    throw new HttpError(400, 'Invalid page parameter', [
      { field: 'page', message: 'Page must be a positive integer' },
    ]);
  }

  const limit = parsePositiveInt(req.query.limit, 10);
  if (limit === null || limit > 50) {
    throw new HttpError(400, 'Invalid limit parameter', [
      { field: 'limit', message: 'Limit must be an integer between 1 and 50' },
    ]);
  }

  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Task.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('course', 'name code'),
    Task.countDocuments(filter),
  ]);

  res.status(200).json({ items, page, limit, total });
});

router.get('/:id', async (req, res) => {
  const task = await Task.findById(req.params.id).populate(
    'course',
    'name code'
  );
  if (!task) {
    throw new HttpError(404, 'Task not found');
  }
  res.status(200).json(task);
});

router.post('/', async (req, res) => {
  const { title, course, status, dueDate } = req.body ?? {};

  if (course !== undefined && course !== null && course !== '') {
    if (!mongoose.isValidObjectId(course)) {
      throw new HttpError(400, 'Invalid id', [
        { field: 'course', message: 'Course id is malformed' },
      ]);
    }
    const exists = await Course.exists({ _id: course });
    if (!exists) {
      throw new HttpError(404, 'Course not found');
    }
  }

  const payload = { title, course };
  if (status !== undefined) {
    payload.status = status;
  }
  if (dueDate !== undefined && dueDate !== '') {
    payload.dueDate = dueDate;
  }

  const created = await Task.create(payload);
  await created.populate('course', 'name code');

  res.status(201).json(created);
});

router.patch('/:id', async (req, res) => {
  const updates = {};
  if (req.body && Object.hasOwn(req.body, 'title')) {
    updates.title = req.body.title;
  }
  if (req.body && Object.hasOwn(req.body, 'status')) {
    updates.status = req.body.status;
  }
  if (req.body && Object.hasOwn(req.body, 'dueDate')) {
    updates.dueDate = req.body.dueDate === '' ? null : req.body.dueDate;
  }

  const task = await Task.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  }).populate('course', 'name code');

  if (!task) {
    throw new HttpError(404, 'Task not found');
  }

  res.status(200).json(task);
});

router.delete('/:id', async (req, res) => {
  const task = await Task.findByIdAndDelete(req.params.id);
  if (!task) {
    throw new HttpError(404, 'Task not found');
  }
  res.status(204).end();
});

export default router;
