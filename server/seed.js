import mongoose from 'mongoose';
import { config } from './config.js';
import { Course } from './models/Course.js';
import { Task } from './models/Task.js';

const SEED_COURSES = [
  { code: 'WEB101', name: 'Web Programming' },
  { code: 'DB202', name: 'Database Systems' },
  { code: 'OS301', name: 'Operating Systems' },
];

const SEED_TASKS = [
  {
    courseCode: 'WEB101',
    title: 'Build Express 5 routers and error handler',
    status: 'done',
    dueDate: '2026-12-10',
  },
  {
    courseCode: 'WEB101',
    title: 'Configure nginx reverse proxy and SPA fallback',
    status: 'doing',
    dueDate: '2026-12-17',
  },
  {
    courseCode: 'WEB101',
    title: 'Write Docker Compose healthcheck notes',
    status: 'todo',
    dueDate: '2026-12-20',
  },
  {
    courseCode: 'DB202',
    title: 'Review MongoDB unique indexes and pagination',
    status: 'doing',
    dueDate: '2026-12-18',
  },
  {
    courseCode: 'DB202',
    title: 'Practice aggregation pipeline queries',
    status: 'todo',
    dueDate: '2026-12-22',
  },
  {
    courseCode: 'OS301',
    title: 'Read Linux containers and namespaces chapter',
    status: 'done',
    dueDate: '2026-12-12',
  },
];

async function seed() {
  await mongoose.connect(config.mongodbUri);
  await Course.syncIndexes();

  const courseMap = new Map();
  let coursesCreated = 0;

  for (const item of SEED_COURSES) {
    let course = await Course.findOne({ code: item.code });
    if (!course) {
      course = await Course.create(item);
      coursesCreated += 1;
    }
    courseMap.set(course.code, course);
  }

  let tasksCreated = 0;

  for (const item of SEED_TASKS) {
    const course = courseMap.get(item.courseCode);
    const existing = await Task.findOne({
      title: item.title,
      course: course._id,
    });
    if (!existing) {
      await Task.create({
        title: item.title,
        course: course._id,
        status: item.status,
        dueDate: new Date(item.dueDate),
      });
      tasksCreated += 1;
    }
  }

  console.log(
    `Seed complete: ${coursesCreated} new course(s), ${tasksCreated} new task(s).`
  );
  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error('Seed failed:', err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
