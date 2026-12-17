import { useState } from 'react';

export default function TaskForm({ courses, fixedCourseId = '', onCreate }) {
  const [title, setTitle] = useState('');
  const [course, setCourse] = useState(fixedCourseId);
  const [status, setStatus] = useState('todo');
  const [dueDate, setDueDate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const selectedCourse = fixedCourseId || course;
      await onCreate({
        title,
        course: selectedCourse,
        status,
        ...(dueDate ? { dueDate } : {}),
      });
      setTitle('');
      setStatus('todo');
      setDueDate('');
    } catch (err) {
      setError(err.message || 'Could not create task');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <h3>Add Task</h3>
      {error && (
        <p className="error-box" role="alert">
          {error}
        </p>
      )}
      <div className="form-row">
        <label htmlFor="task-title">Title</label>
        <input
          id="task-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Finish Docker Compose setup"
          disabled={submitting}
        />
      </div>

      {!fixedCourseId && (
        <div className="form-row">
          <label htmlFor="task-course">Course</label>
          <select
            id="task-course"
            value={course}
            onChange={(e) => setCourse(e.target.value)}
            disabled={submitting}
          >
            <option value="">Select a course...</option>
            {courses.map((item) => (
              <option key={item.id} value={item.id}>
                {item.code} — {item.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="form-grid">
        <div className="form-row">
          <label htmlFor="task-status">Status</label>
          <select
            id="task-status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            disabled={submitting}
          >
            <option value="todo">todo</option>
            <option value="doing">doing</option>
            <option value="done">done</option>
          </select>
        </div>

        <div className="form-row">
          <label htmlFor="task-due">Due Date (optional)</label>
          <input
            id="task-due"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            disabled={submitting}
          />
        </div>
      </div>

      <button type="submit" className="btn btn-primary" disabled={submitting}>
        {submitting ? 'Creating...' : 'Create Task'}
      </button>
    </form>
  );
}
