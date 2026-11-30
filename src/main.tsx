import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AnnouncementProvider } from './context/AnnouncementContext';
import { NotificationProvider } from './context/NotificationContext';

createRoot(document.getElementById('root')!).render(
  <ThemeProvider>
    <AuthProvider>
      <ToastProvider>
        <NotificationProvider>
          <AnnouncementProvider>
            <App />
          </AnnouncementProvider>
        </NotificationProvider>
      </ToastProvider>
    </AuthProvider>
  </ThemeProvider>
);
