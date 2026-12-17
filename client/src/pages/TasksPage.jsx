import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  createCourse,
  deleteCourse,
  listCourses,
} from '../api/courses.js';
import {
  createTask,
  deleteTask,
  listTasks,
  updateTask,
} from '../api/tasks.js';
import CourseForm from '../components/CourseForm.jsx';
import Pagination from '../components/Pagination.jsx';
import TaskFilters from '../components/TaskFilters.jsx';
import TaskForm from '../components/TaskForm.jsx';

const PAGE_LIMIT = 5;

function formatDate(value) {
  if (!value) return 'No due date';
  return new Date(value).toLocaleDateString();
}

export default function TasksPage() {
  const [courses, setCourses] = useState([]);
  const [tasksData, setTasksData] = useState({
    items: [],
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
  });
  const [statusFilter, setStatusFilter] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [coursesRes, tasksRes] = await Promise.all([
        listCourses(),
        listTasks({
          status: statusFilter,
          course: courseFilter,
          page,
          limit: PAGE_LIMIT,
        }),
      ]);
      setCourses(coursesRes);
      setTasksData(tasksRes);
    } catch (err) {
      setError(err.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, courseFilter, page]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleCreateCourse(payload) {
    const created = await createCourse(payload);
    setCourses((prev) => [created, ...prev]);
  }

  async function handleDeleteCourse(id) {
    setError('');
    try {
      await deleteCourse(id);
      setCourses((prev) => prev.filter((item) => item.id !== id));
      if (courseFilter === id) {
        setCourseFilter('');
        setPage(1);
      }
    } catch (err) {
      setError(err.message || 'Could not delete course');
    }
  }

  async function handleCreateTask(payload) {
    await createTask(payload);
    setPage(1);
    await loadAll();
  }

  async function handleStatusChange(taskId, nextStatus) {
    setError('');
    try {
      const updated = await updateTask(taskId, { status: nextStatus });
      setTasksData((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.id === taskId ? updated : item
        ),
      }));
    } catch (err) {
      setError(err.message || 'Could not update task');
    }
  }

  async function handleDeleteTask(taskId) {
    setError('');
    try {
      await deleteTask(taskId);
      await loadAll();
    } catch (err) {
      setError(err.message || 'Could not delete task');
    }
  }

  return (
    <div className="page-grid">
      <section className="main-col">
        <h1>Tasks</h1>

        {error && (
          <p className="error-box" role="alert">
            {error}
          </p>
        )}

        <TaskFilters
          status={statusFilter}
          course={courseFilter}
          courses={courses}
          onStatusChange={(next) => {
            setStatusFilter(next);
            setPage(1);
          }}
          onCourseChange={(next) => {
            setCourseFilter(next);
            setPage(1);
          }}
        />

        {loading ? (
          <p className="card muted">Loading tasks...</p>
        ) : tasksData.items.length === 0 ? (
          <p className="card muted">No tasks match the current filter.</p>
        ) : (
          <div className="card">
            <ul className="item-list">
              {tasksData.items.map((task) => (
                <li key={task.id} className="task-item">
                  <div>
                    <div className="task-title">{task.title}</div>
                    <div className="task-meta">
                      {task.course && (
                        <Link
                          to={`/courses/${task.course.id}`}
                          className="course-link"
                        >
                          {task.course.code} — {task.course.name}
                        </Link>
                      )}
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

            <Pagination
              page={tasksData.page}
              limit={tasksData.limit}
              total={tasksData.total}
              onPageChange={setPage}
            />
          </div>
        )}

        <TaskForm courses={courses} onCreate={handleCreateTask} />
      </section>

      <aside className="side-col">
        <h2>Courses</h2>

        <div className="card">
          {courses.length === 0 ? (
            <p className="muted">No courses yet.</p>
          ) : (
            <ul className="item-list">
              {courses.map((course) => (
                <li key={course.id} className="course-item">
                  <Link to={`/courses/${course.id}`} className="course-link">
                    <strong>{course.code}</strong> — {course.name}
                  </Link>
                  <button
                    type="button"
                    className="btn btn-danger btn-small"
                    onClick={() => handleDeleteCourse(course.id)}
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <CourseForm onCreate={handleCreateCourse} />
      </aside>
    </div>
  );
}
