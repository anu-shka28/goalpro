import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useStore } from './store/useStore';
import { AuthPage } from './pages/AuthPage';
import { Dashboard } from './pages/Dashboard';
import { MyTasks } from './pages/MyTasks';
import { AcademicPlanner } from './pages/AcademicPlanner';
import { Assignments } from './pages/Assignments';
import { FocusRoom } from './pages/FocusRoom';
import { NotesResources } from './pages/NotesResources';
import { HabitTracker } from './pages/HabitTracker';
import { Analytics } from './pages/Analytics';
import { Settings } from './pages/Settings';
import { Layout } from './components/Layout';
import { ToastContainer } from './components/ToastContainer';
import { ConfettiBurst } from './components/ConfettiBurst';
import { GlobalSearch } from './components/GlobalSearch';
import { AIAssistant } from './components/AIAssistant';
import { RagebaitProvider } from './ragebait/RagebaitProvider';

function ProtectedApp() {
  const activeUserId = useStore((s) => s.activeUserId);
  if (!activeUserId) return <Navigate to="/auth" replace />;

  return (
    <RagebaitProvider>
      {({ onSidebarTrollClick }) => (
        <Layout onSidebarTrollClick={onSidebarTrollClick}>
          <Routes>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/tasks" element={<MyTasks />} />
            <Route path="/planner" element={<AcademicPlanner />} />
            <Route path="/assignments" element={<Assignments />} />
            <Route path="/focus" element={<FocusRoom />} />
            <Route path="/notes" element={<NotesResources />} />
            <Route path="/habits" element={<HabitTracker />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
          <GlobalSearch />
          <AIAssistant />
        </Layout>
      )}
    </RagebaitProvider>
  );
}

export function App() {
  const theme = useStore((s) => s.theme);
  const activeUserId = useStore((s) => s.activeUserId);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/auth"
          element={activeUserId ? <Navigate to="/dashboard" replace /> : <AuthPage />}
        />
        <Route path="/*" element={<ProtectedApp />} />
      </Routes>
      <ToastContainer />
      <ConfettiBurst />
    </BrowserRouter>
  );
}

export default App;
