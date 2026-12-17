import mongoose from 'mongoose';
import { toJSONOptions } from './jsonTransform.js';

const courseSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Course name is required'],
      trim: true,
      minlength: [2, 'Course name must be at least 2 characters'],
      maxlength: [80, 'Course name must be at most 80 characters'],
    },
    code: {
      type: String,
      required: [true, 'Course code is required'],
      trim: true,
      uppercase: true,
      unique: true,
      minlength: [2, 'Course code must be at least 2 characters'],
      maxlength: [20, 'Course code must be at most 20 characters'],
    },
  },
  {
    timestamps: true,
    toJSON: toJSONOptions,
  }
);

export const Course = mongoose.model('Course', courseSchema);
