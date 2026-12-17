import { useState } from 'react';

export default function CourseForm({ onCreate }) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onCreate({ name, code });
      setName('');
      setCode('');
    } catch (err) {
      setError(err.message || 'Could not create course');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <h3>Add Course</h3>
      {error && (
        <p className="error-box" role="alert">
          {error}
        </p>
      )}
      <div className="form-row">
        <label htmlFor="course-code">Code</label>
        <input
          id="course-code"
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="WEB101"
          disabled={submitting}
        />
      </div>
      <div className="form-row">
        <label htmlFor="course-name">Name</label>
        <input
          id="course-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Web Programming"
          disabled={submitting}
        />
      </div>
      <button type="submit" className="btn btn-primary" disabled={submitting}>
        {submitting ? 'Creating...' : 'Create Course'}
      </button>
    </form>
  );
}
