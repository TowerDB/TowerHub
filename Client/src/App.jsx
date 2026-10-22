import { BrowserRouter, Route, Routes } from 'react-router';
import { CurrentUserProvider } from './components/CurrentUserProvider';
import { Layout } from './components/layout/Layout';
import { ThemeProvider } from './components/ThemeProvider';
import { ToastProvider } from './components/ToastProvider';
import { BuildPage } from './pages/builds/BuildPage';
import { BuildsPage } from './pages/builds/BuildsPage';
import { DraftPage } from './pages/draft/DraftPage';
import { NotFoundPage } from './pages/errors/NotFoundPage';
import { EternalPage } from './pages/eternals/EternalPage';
import { EternalsPage } from './pages/eternals/EternalsPage';
import { GuidePage } from './pages/guides/GuidePage';
import { GuidesPage } from './pages/guides/GuidesPage';
import { NewGuidePage } from './pages/guides/NewGuidePage';
import { HomePage } from './pages/home/HomePage';
import { ItemPage } from './pages/items/ItemPage';
import { ItemsPage } from './pages/items/ItemsPage';
import { NewsArticlePage } from './pages/news/NewsArticlePage';
import { NewsPage } from './pages/news/NewsPage';
import { PrivacyPolicyPage } from './pages/privacy/PrivacyPolicyPage';
import { ProfilePage } from './pages/profile/ProfilePage';
import { UserPage } from './pages/users/UserPage';

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <CurrentUserProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<HomePage />} />
                <Route path="eternals" element={<EternalsPage />} />
                <Route path="eternals/:slug" element={<EternalPage />} />
                <Route path="items" element={<ItemsPage />} />
                <Route path="items/:slug" element={<ItemPage />} />
                <Route path="builds" element={<BuildsPage />} />
                <Route path="builds/:id" element={<BuildPage />} />
                <Route path="news" element={<NewsPage />} />
                <Route path="news/:slug" element={<NewsArticlePage />} />
                <Route path="guides" element={<GuidesPage />} />
                <Route path="guides/new" element={<NewGuidePage />} />
                <Route path="guides/:id" element={<GuidePage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="users/:id" element={<UserPage />} />
                <Route path="draft" element={<DraftPage />} />
                <Route path="privacy" element={<PrivacyPolicyPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </CurrentUserProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
