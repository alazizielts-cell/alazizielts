import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import Home from './pages/Home';
import StartAttempt from './pages/StartAttempt';
import ListeningTest from './pages/ListeningTest';
import ReadingTest from './pages/ReadingTest';
import WritingTest from './pages/WritingTest';
import Result from './pages/Result';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import AttemptDetail from './pages/AttemptDetail';
import AdminStats from './pages/AdminStats';
import AdminTests from './pages/AdminTests';
import AdminSettings from './pages/AdminSettings';
import AdminMockSeats from './pages/AdminMockSeats';
import VerifyCertificate from './pages/VerifyCertificate';
import PageTransition from './components/PageTransition';

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <Routes location={location}>
      <Route path="/" element={<PageTransition key={location.pathname}><Home /></PageTransition>} />
      <Route path="/start/:testId" element={<PageTransition key={location.pathname}><StartAttempt /></PageTransition>} />
      <Route path="/test/:testId/attempt/:attemptId" element={<PageTransition key={location.pathname}><ListeningTest /></PageTransition>} />
      <Route path="/test/:testId/attempt/:attemptId/reading" element={<PageTransition key={location.pathname}><ReadingTest /></PageTransition>} />
      <Route path="/test/:testId/attempt/:attemptId/writing" element={<PageTransition key={location.pathname}><WritingTest /></PageTransition>} />
      <Route path="/result/:attemptId" element={<PageTransition key={location.pathname}><Result /></PageTransition>} />
      <Route path="/verify/:token" element={<VerifyCertificate />} />
      <Route path="/admin/login" element={<PageTransition key={location.pathname}><AdminLogin /></PageTransition>} />
      <Route path="/admin/dashboard" element={<PageTransition key={location.pathname}><AdminDashboard /></PageTransition>} />
      <Route path="/admin/attempt/:attemptId" element={<PageTransition key={location.pathname}><AttemptDetail /></PageTransition>} />
      <Route path="/admin/stats" element={<PageTransition key={location.pathname}><AdminStats /></PageTransition>} />
      <Route path="/admin/tests" element={<PageTransition key={location.pathname}><AdminTests /></PageTransition>} />
      <Route path="/admin/seats" element={<PageTransition key={location.pathname}><AdminMockSeats /></PageTransition>} />
      <Route path="/admin/settings" element={<PageTransition key={location.pathname}><AdminSettings /></PageTransition>} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AnimatedRoutes />
    </BrowserRouter>
  );
}

export default App;
