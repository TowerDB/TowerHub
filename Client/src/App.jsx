import { BrowserRouter, Route, Routes } from 'react-router';
import Layout from './components/layout/Layout';
import ThemeProvider from './components/ThemeProvider';
import ToastProvider from './components/ToastProvider';
import EternalPage from './pages/eternals/EternalPage';
import EternalsPage from './pages/eternals/EternalsPage';
import HomePage from './pages/home/HomePage';

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<HomePage />} />
              <Route path="eternals" element={<EternalsPage />} />
              <Route path="eternals/:slug" element={<EternalPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </ThemeProvider>
  );
}
