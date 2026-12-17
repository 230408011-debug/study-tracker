import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import CoursePage from './pages/CoursePage.jsx';
import TasksPage from './pages/TasksPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<TasksPage />} />
          <Route path="/courses/:id" element={<CoursePage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
