import { BrowserRouter } from 'react-router-dom';
import { AppRoutes } from './routes';
import { useThemeStore } from './store/themeStore';
import { ToastContainer } from './components/Toast';
import { Toaster } from 'react-hot-toast';
import { WebSocketProvider } from './contexts/WebSocketContext';
import { useEffect } from 'react';

function App() {
  const { isDarkMode, setTheme } = useThemeStore();

  useEffect(() => {
    setTheme(isDarkMode);
  }, []);

  return (
    <BrowserRouter>
      <WebSocketProvider>
        <AppRoutes />
        <ToastContainer />
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: isDarkMode ? '#1f2937' : '#fff',
              color: isDarkMode ? '#fff' : '#1f2937',
            },
          }}
        />
      </WebSocketProvider>
    </BrowserRouter>
  );
}

export default App;
