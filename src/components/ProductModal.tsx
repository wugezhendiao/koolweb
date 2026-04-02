import React from 'react';
import { Link } from 'react-router-dom';
import { X, ShoppingCart } from 'lucide-react';
import { Product } from './ProductCard';
import { motion, AnimatePresence } from 'framer-motion';

interface ProductModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
  onAddToCart: (product: Product) => void;
}

export function ProductModal({ product, isOpen, onClose, onAddToCart }: ProductModalProps) {
  if (!product) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-4xl bg-dark-800 border border-bronze-800 rounded-xl shadow-2xl overflow-hidden flex flex-col md:flex-row max-h-[90vh]"
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 z-10 p-2 bg-dark-900/80 hover:bg-dark-900 rounded-full text-gray-400 hover:text-gold-500 transition-colors border border-bronze-800"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-full md:w-1/2 bg-dark-900 relative">
              <img
                src={product.imageUrl}
                alt={product.title}
                className="w-full h-full object-cover aspect-square md:aspect-auto"
                referrerPolicy="no-referrer"
              />
              {product.isHot && (
                <span className="absolute top-4 left-4 bg-gold-500 text-dark-900 text-xs font-bold px-3 py-1.5 rounded uppercase tracking-wider shadow-md">
                  Hot Seller
                </span>
              )}
            </div>

            <div className="w-full md:w-1/2 p-6 md:p-10 flex flex-col overflow-y-auto">
              <div className="text-xs text-gold-500 font-semibold mb-2 uppercase tracking-[0.2em]">
                {product.category}
              </div>
              <h2 className="text-2xl md:text-3xl font-serif font-bold text-gray-100 mb-4">
                {product.title}
              </h2>
              <div className="text-2xl font-serif text-gray-300 mb-6">
                ${product.price.toFixed(2)}
              </div>
              <div className="prose prose-sm text-gray-400 mb-8 flex-grow">
                <p className="text-base leading-relaxed font-light">{product.description}</p>
                <ul className="mt-6 space-y-3 border-t border-bronze-800 pt-6">
                  <li className="flex items-center text-sm text-gray-400 font-light">
                    <span className="w-5 h-5 rounded-full bg-bronze-800 text-gold-500 flex items-center justify-center mr-3 border border-gold-600/30">✓</span>
                    Complimentary worldwide shipping
                  </li>
                  <li className="flex items-center text-sm text-gray-400 font-light">
                    <span className="w-5 h-5 rounded-full bg-bronze-800 text-gold-500 flex items-center justify-center mr-3 border border-gold-600/30">✓</span>
                    Authenticity certificate included
                  </li>
                  <li className="flex items-center text-sm text-gray-400 font-light">
                    <span className="w-5 h-5 rounded-full bg-bronze-800 text-gold-500 flex items-center justify-center mr-3 border border-gold-600/30">✓</span>
                    Premium gift packaging
                  </li>
                </ul>
              </div>

              <div className="flex flex-col gap-3 mt-auto">
                <button
                  onClick={() => {
                    onAddToCart(product);
                    onClose();
                  }}
                  className="w-full bg-gold-500 text-dark-900 py-4 rounded font-semibold text-sm uppercase tracking-widest hover:bg-gold-400 transition-colors flex items-center justify-center gap-2"
                >
                  <ShoppingCart className="w-5 h-5" />
                  Add to Cart
                </button>
                <Link
                  to={`/product/${product.id}`}
                  onClick={onClose}
                  className="w-full border border-gold-500 text-gold-500 py-4 rounded font-semibold text-sm uppercase tracking-widest hover:bg-gold-500 hover:text-dark-900 transition-colors flex items-center justify-center"
                >
                  View Full Details
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
