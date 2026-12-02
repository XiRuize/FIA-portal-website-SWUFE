import { createHashRouter } from 'react-router-dom';
import SiteLayout from '@/layouts/SiteLayout';
import Home from '@/pages/Home';
import History from '@/pages/History';
import Resources from '@/pages/Resources';
import Productions from '@/pages/Productions';
import News from '@/pages/News';
import ArticleDetail from '@/pages/ArticleDetail';
import Admin from '@/pages/Admin';
import Login from '@/pages/Login';
import ProductionDetail from '@/pages/ProductionDetail';
import NotFound from '@/pages/NotFound';

export const router = createHashRouter([{ path: '/', element: <SiteLayout />, children: [
 { index: true, element: <Home /> },
 { path: 'history', element: <History /> }, { path: 'resources', element: <Resources /> },
 { path: 'news', element: <News /> }, { path: 'article/:id', element: <ArticleDetail /> },
 { path: 'account', element: <Login /> }, { path: 'login', element: <Login /> },
 { path: 'productions', element: <Productions /> },
 { path: 'production/:id', element: <ProductionDetail /> },
 { path: 'admin', element: <Admin /> }, { path: '*', element: <NotFound /> },
]}]);
