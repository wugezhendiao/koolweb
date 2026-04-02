import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart } from 'lucide-react';
import { useCart } from '../contexts/CartContext';

export function FloatingCart() {
  const { items } = useCart();
  const cartCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <Link
      to="/cart"
      className="fixed bottom-6 right-6 bg-gold-500 text-dark-900 p-4 rounded-full shadow-2xl hover:bg-gold-400 transition-transform hover:scale-105 z-50 flex items-center justify-center"
    >
      <ShoppingCart className="h-6 w-6" />
      {cartCount > 0 && (
        <span className="absolute top-0 right-0 -mt-1 -mr-1 bg-dark-900 text-gold-500 text-xs font-bold h-6 w-6 rounded-full flex items-center justify-center border-2 border-gold-500">
          {cartCount}
        </span>
      )}
    </Link>
  );
}
