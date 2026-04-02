import React from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { FloatingCart } from './components/FloatingCart';
import { Home } from './pages/Home';
import { Cart } from './pages/Cart';
import { ProductDetail } from './pages/ProductDetail';
import { Admin } from './pages/Admin';
import { OryzoEffect } from './pages/3d';
import { ProcessPage } from './pages/Process';

function AppContent() {
  const location = useLocation();
  const is3DPage = location.pathname === '/3d' || location.pathname === '/process';

  return (
    <div className="min-h-screen bg-dark-900 font-sans text-gray-200 flex flex-col">
      <Toaster 
        position="top-right" 
        toastOptions={{
          style: {
            background: '#2a2a2a',
            color: '#c5a059',
            border: '1px solid #c5a059',
          },
        }}
      />
      {!is3DPage && <Navbar />}
      <main className="flex-grow">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/3d" element={<OryzoEffect />} />
          <Route path="/process" element={<ProcessPage />} />
        </Routes>
      </main>
      {!is3DPage && <Footer />}
      {!is3DPage && <FloatingCart />}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <Router>
          <AppContent />
        </Router>
      </CartProvider>
    </AuthProvider>
  );
}
