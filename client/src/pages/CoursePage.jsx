import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { deleteCourse, getCourse } from '../api/courses.js';
import {
  createTask,
  deleteTask,
  listTasks,
  updateTask,
} from '../api/tasks.js';
import TaskForm from '../components/TaskForm.jsx';

function formatDate(value) {
  if (!value) return 'No due date';
  return new Date(value).toLocaleDateString();
}

export default function CoursePage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [course, setCourse] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadCourseData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [courseRes, tasksRes] = await Promise.all([
        getCourse(id),
        listTasks({ course: id, page: 1, limit: 50 }),
      ]);
      setCourse(courseRes);
      setTasks(tasksRes.items);
    } catch (err) {
      setError(err.message || 'Could not load course');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadCourseData();
  }, [loadCourseData]);

  async function handleCreateTask(payload) {
    const created = await createTask(payload);
    setTasks((prev) => [created, ...prev]);
  }

  async function handleStatusChange(taskId, nextStatus) {
    setError('');
    try {
      const updated = await updateTask(taskId, { status: nextStatus });
      setTasks((prev) =>
        prev.map((item) => (item.id === taskId ? updated : item))
      );
    } catch (err) {
      setError(err.message || 'Could not update task');
    }
  }

  async function handleDeleteTask(taskId) {
    setError('');
    try {
      await deleteTask(taskId);
      setTasks((prev) => prev.filter((item) => item.id !== taskId));
    } catch (err) {
      setError(err.message || 'Could not delete task');
    }
  }

  async function handleDeleteCourse() {
    setError('');
    try {
      await deleteCourse(id);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Could not delete course');
    }
  }

  if (loading) {
    return <p className="card muted">Loading course...</p>;
  }

  if (!course) {
    return (
      <div className="card">
        <p className="error-box" role="alert">
          {error || 'Course not found'}
        </p>
        <Link to="/" className="btn">
          Back to All Tasks
        </Link>
      </div>
    );
  }

  return (
    <div className="course-page">
      <div className="course-header">
        <div>
          <Link to="/" className="muted">
            &larr; Back to all tasks
          </Link>
          <h1>
            {course.code} — {course.name}
          </h1>
        </div>
        <button
          type="button"
          className="btn btn-danger"
          onClick={handleDeleteCourse}
        >
          Delete Course
        </button>
      </div>

      {error && (
        <p className="error-box" role="alert">
          {error}
        </p>
      )}

      <div className="card">
        <h2>Tasks ({tasks.length})</h2>
        {tasks.length === 0 ? (
          <p className="muted">No tasks for this course yet.</p>
        ) : (
          <ul className="item-list">
            {tasks.map((task) => (
              <li key={task.id} className="task-item">
                <div>
                  <div className="task-title">{task.title}</div>
                  <div className="task-meta">
                    <span>{formatDate(task.dueDate)}</span>
                  </div>
                </div>
                <div className="task-controls">
                  <select
                    aria-label={`Status for ${task.title}`}
                    value={task.status}
                    onChange={(e) =>
                      handleStatusChange(task.id, e.target.value)
                    }
                  >
                    <option value="todo">todo</option>
                    <option value="doing">doing</option>
                    <option value="done">done</option>
                  </select>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => handleDeleteTask(task.id)}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <TaskForm
        courses={[course]}
        fixedCourseId={course.id}
        onCreate={handleCreateTask}
      />
    </div>
  );
}
