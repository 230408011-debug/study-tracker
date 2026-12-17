import mongoose from 'mongoose';
import { toJSONOptions } from './jsonTransform.js';

export const TASK_STATUSES = ['todo', 'doing', 'done'];

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      minlength: [1, 'Task title must be at least 1 character'],
      maxlength: [120, 'Task title must be at most 120 characters'],
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: [true, 'Course is required'],
    },
    status: {
      type: String,
      enum: {
        values: TASK_STATUSES,
        message: 'Status must be todo, doing, or done',
      },
      default: 'todo',
    },
    dueDate: {
      type: Date,
    },
  },
  {
    timestamps: true,
    toJSON: toJSONOptions,
  }
);

export const Task = mongoose.model('Task', taskSchema);
