export default function TaskFilters({
  status,
  course,
  courses,
  onStatusChange,
  onCourseChange,
}) {
  return (
    <div className="card filters">
      <div className="form-row">
        <label htmlFor="filter-status">Filter by status</label>
        <select
          id="filter-status"
          value={status}
          onChange={(e) => onStatusChange(e.target.value)}
        >
          <option value="">All statuses</option>
          <option value="todo">todo</option>
          <option value="doing">doing</option>
          <option value="done">done</option>
        </select>
      </div>

      <div className="form-row">
        <label htmlFor="filter-course">Filter by course</label>
        <select
          id="filter-course"
          value={course}
          onChange={(e) => onCourseChange(e.target.value)}
        >
          <option value="">All courses</option>
          {courses.map((item) => (
            <option key={item.id} value={item.id}>
              {item.code} — {item.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
