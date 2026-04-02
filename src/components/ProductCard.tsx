import React, { useState } from 'react';
import { ShoppingCart, ArrowUpRight } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { ProductModal } from './ProductModal';

export interface Product {
  id: string;
  title: string;
  description: string;
  price: number;
  imageUrl: string;
  category: string;
  isHot: boolean;
}

export const ProductCard: React.FC<{ product: Product; hidePrice?: boolean }> = React.memo(({ product, hidePrice }) => {
  const { user, loginWithGoogle } = useAuth();
  const { addToCart } = useCart();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleAddToCart = async (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!user) {
      await loginWithGoogle();
      return;
    }
    await addToCart(product.id);
  };

  return (
    <>
      <div 
        onClick={() => setIsModalOpen(true)}
        className="group relative cursor-pointer flex flex-col gap-4 select-none break-inside-avoid mb-12"
      >
        <div className="relative aspect-square w-full transform group-hover:scale-95 group-hover:rotate-[1.5deg] transition-transform duration-1000 ease-out">
          <div className="relative w-full h-full overflow-hidden bg-dark-800 rounded-md">
            <img 
              src={product.imageUrl} 
              alt={product.title} 
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
            {product.isHot && (
              <span className="absolute top-4 left-4 bg-white text-black text-[10px] font-bold px-3 py-1 uppercase tracking-[0.2em] z-20">
                Hot
              </span>
            )}
            
            {/* Subtle overlay for hover effect */}
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-500 z-10" />
            
            {/* Glare effect */}
            <div className="absolute top-0 -left-[150%] w-full h-full bg-gradient-to-r from-transparent via-white/30 to-transparent -skew-x-[30deg] group-hover:left-[150%] transition-all duration-1000 ease-in-out z-20 pointer-events-none" />
            
            {/* Add to cart button overlay */}
            <div className="absolute bottom-4 right-4 z-20 translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500">
              <button 
                onClick={handleAddToCart}
                className="bg-white text-black p-3 rounded-full hover:bg-gray-200 transition-colors shadow-xl flex items-center justify-center"
                aria-label="Add to cart"
              >
                <ShoppingCart className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col px-1 items-center text-center">
          <span className="text-[27px] text-gray-500 uppercase tracking-[0.2em] font-bold mb-2">{product.category}</span>
          <h3 className="text-[42px] leading-tight font-[Verdana] font-bold tracking-tight text-white group-hover:text-[#9c38fd] transition-colors duration-500 mb-1">
            {product.title}
          </h3>
          {!hidePrice && (
            <span className="text-sm text-gray-400 font-medium">${product.price.toFixed(2)}</span>
          )}
        </div>
      </div>

      {isModalOpen && (
        <ProductModal 
          product={product}
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onAddToCart={() => handleAddToCart()}
        />
      )}
    </>
  );
});
