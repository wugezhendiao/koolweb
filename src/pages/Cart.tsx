import React from 'react';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { Trash2, Plus, Minus, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Product } from '../components/ProductCard';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { MOCK_PRODUCTS } from '../data/products';

export function Cart() {
  const { items, updateQuantity, removeFromCart, clearCart } = useCart();
  const { user } = useAuth();
  const [products, setProducts] = React.useState<Record<string, Product>>({});
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const fetchProducts = async () => {
      if (items.length === 0) {
        setLoading(false);
        return;
      }
      
      const productData: Record<string, Product> = {};
      
      for (const item of items) {
        try {
          const docRef = doc(db, 'products', item.productId);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            productData[item.productId] = { id: docSnap.id, ...docSnap.data() } as Product;
          } else {
            const mock = MOCK_PRODUCTS.find(p => p.id === item.productId);
            if (mock) productData[item.productId] = mock;
          }
        } catch (error) {
          console.error("Error fetching product details", error);
        }
      }
      setProducts(productData);
      setLoading(false);
    };

    fetchProducts();
  }, [items]);

  if (!user) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4">
        <ShoppingBag className="h-16 w-16 text-bronze-800 mb-4" />
        <h2 className="text-2xl font-serif font-bold text-gray-100 mb-2">Your cart is empty</h2>
        <p className="text-gray-400 mb-6 text-center font-light">Please login to view your cart and start shopping.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-gold-500"></div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4">
        <ShoppingBag className="h-16 w-16 text-bronze-800 mb-4" />
        <h2 className="text-2xl font-serif font-bold text-gray-100 mb-2">Your cart is empty</h2>
        <p className="text-gray-400 mb-6 text-center font-light">Looks like you haven't added anything yet.</p>
        <Link to="/" className="bg-gold-500 text-dark-900 px-8 py-3 rounded font-semibold uppercase tracking-widest hover:bg-gold-400 transition-colors text-sm">
          Start Shopping
        </Link>
      </div>
    );
  }

  const subtotal = items.reduce((sum, item) => {
    const product = products[item.productId];
    return sum + (product?.price || 0) * item.quantity;
  }, 0);

  return (
    <div className="w-full mx-auto px-7 sm:px-11 lg:px-14 py-12">
      <h1 className="text-3xl font-serif font-bold text-gray-100 mb-8">Shopping Cart</h1>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => {
            const product = products[item.productId];
            if (!product) return null;
            
            return (
              <div key={item.productId} className="flex flex-col sm:flex-row items-center gap-6 bg-dark-800 p-6 rounded-xl shadow-sm border border-bronze-800">
                <img 
                  src={product.imageUrl} 
                  alt={product.title} 
                  className="w-24 h-24 object-cover rounded bg-dark-900"
                  referrerPolicy="no-referrer"
                />
                <div className="flex-1 text-center sm:text-left">
                  <h3 className="text-lg font-serif font-semibold text-gray-100">{product.title}</h3>
                  <p className="text-xs text-gold-500 uppercase tracking-widest mt-1 mb-2">{product.category}</p>
                  <div className="text-lg font-serif text-gray-300">
                    ${product.price.toFixed(2)}
                  </div>
                </div>
                
                <div className="flex items-center gap-6">
                  <div className="flex items-center border border-bronze-800 rounded overflow-hidden bg-dark-900">
                    <button 
                      onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                      className="p-2 hover:bg-bronze-800 text-gray-400 hover:text-gold-500 transition-colors"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-10 text-center font-medium text-gray-200">{item.quantity}</span>
                    <button 
                      onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                      className="p-2 hover:bg-bronze-800 text-gray-400 hover:text-gold-500 transition-colors"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                  
                  <button 
                    onClick={() => removeFromCart(item.productId)}
                    className="p-2 text-gray-500 hover:text-red-400 hover:bg-dark-900 rounded transition-colors"
                    title="Remove item"
                  >
                    <Trash2 className="h-5 w-5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        
        <div className="bg-dark-800 p-8 rounded-xl shadow-sm border border-bronze-800 h-fit sticky top-24">
          <h2 className="text-xl font-serif font-bold text-gray-100 mb-6">Order Summary</h2>
          
          <div className="space-y-4 text-sm text-gray-400 mb-8 font-light">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="font-medium text-gray-200">${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Shipping</span>
              <span className="font-medium text-gold-500">Complimentary</span>
            </div>
            <div className="flex justify-between">
              <span>Tax</span>
              <span className="font-medium text-gray-200">${(subtotal * 0.08).toFixed(2)}</span>
            </div>
            <div className="border-t border-bronze-800 pt-6 mt-6 flex justify-between text-xl font-serif font-bold text-gray-100">
              <span>Total</span>
              <span>${(subtotal * 1.08).toFixed(2)}</span>
            </div>
          </div>
          
          <button className="w-full bg-gold-500 text-dark-900 py-4 rounded font-semibold uppercase tracking-widest hover:bg-gold-400 transition-colors mb-4 text-sm">
            Proceed to Checkout
          </button>
          
          <button 
            onClick={clearCart}
            className="w-full bg-transparent text-gray-400 border border-bronze-800 py-4 rounded font-semibold uppercase tracking-widest hover:bg-dark-900 hover:text-gray-300 transition-colors text-sm"
          >
            Clear Cart
          </button>
        </div>
      </div>
    </div>
  );
}
