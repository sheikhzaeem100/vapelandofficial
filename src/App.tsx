import { Route, Routes } from 'react-router-dom';
import { SiteLayout } from './components/SiteLayout';
import { SiteProvider } from './lib/site';
import About from './pages/About';
import Brands from './pages/Brands';
import Contact from './pages/Contact';
import Faqs from './pages/Faqs';
import Home from './pages/Home';
import Legal from './pages/Legal';
import NotFound from './pages/NotFound';
import ProductDetail from './pages/ProductDetail';
import Products from './pages/Products';
import Stores from './pages/Stores';
import { AdminApp } from './admin/AdminApp';

export default function App() {
  return (
    <SiteProvider>
      <Routes>
        <Route element={<SiteLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/products" element={<Products />} />
          <Route path="/products/:slug" element={<ProductDetail />} />
          <Route path="/brands" element={<Brands />} />
          <Route path="/stores" element={<Stores />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/faqs" element={<Faqs />} />
          <Route path="/privacy" element={<Legal slug="privacy" />} />
          <Route path="/terms" element={<Legal slug="terms" />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="/admin/*" element={<AdminApp />} />
      </Routes>
    </SiteProvider>
  );
}
