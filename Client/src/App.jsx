import { BrowserRouter, Route, Routes } from 'react-router';
import Layout from './components/Layout';
import ThemeProvider from './components/ThemeProvider';
import HomePage from './pages/HomePage';

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}
