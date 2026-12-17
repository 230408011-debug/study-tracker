import { Router } from 'express';
import { HttpError } from '../middleware/HttpError.js';
import { Course } from '../models/Course.js';
import { Task } from '../models/Task.js';

const router = Router();

router.get('/', async (_req, res) => {
  const courses = await Course.find().sort({ createdAt: -1 });
  res.status(200).json(courses);
});

router.get('/:id', async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) {
    throw new HttpError(404, 'Course not found');
  }
  res.status(200).json(course);
});

router.post('/', async (req, res) => {
  const { name, code } = req.body ?? {};
  const course = await Course.create({ name, code });
  res.status(201).json(course);
});

router.patch('/:id', async (req, res) => {
  const updates = {};
  if (req.body && Object.hasOwn(req.body, 'name')) {
    updates.name = req.body.name;
  }
  if (req.body && Object.hasOwn(req.body, 'code')) {
    updates.code = req.body.code;
  }

  const course = await Course.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });

  if (!course) {
    throw new HttpError(404, 'Course not found');
  }

  res.status(200).json(course);
});

router.delete('/:id', async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) {
    throw new HttpError(404, 'Course not found');
  }

  const taskCount = await Task.countDocuments({ course: course._id });
  if (taskCount > 0) {
    throw new HttpError(409, 'Cannot delete a course that still has tasks');
  }

  await course.deleteOne();
  res.status(204).end();
});

export default router;
