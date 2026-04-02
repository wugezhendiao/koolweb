import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ShoppingCart, ArrowLeft, ShieldCheck, Truck, Gift } from 'lucide-react';
import { Product } from '../components/ProductCard';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { MOCK_PRODUCTS } from '../data/products';

export function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const { addToCart } = useCart();
  const { user, loginWithGoogle } = useAuth();

  useEffect(() => {
    window.scrollTo(0, 0);
    const fetchProduct = async () => {
      if (!id) return;
      try {
        const docRef = doc(db, 'products', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setProduct({ id: docSnap.id, ...docSnap.data() } as Product);
        } else {
          const mock = MOCK_PRODUCTS.find(p => p.id === id);
          if (mock) setProduct(mock);
        }
      } catch (error) {
        console.error("Error fetching product details", error);
        const mock = MOCK_PRODUCTS.find(p => p.id === id);
        if (mock) setProduct(mock);
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  const handleAddToCart = async () => {
    if (!product) return;
    if (!user) {
      await loginWithGoogle();
      return;
    }
    await addToCart(product.id);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-gold-500"></div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4">
        <h2 className="text-2xl font-serif font-bold text-gray-100 mb-2">Product not found</h2>
        <Link to="/" className="text-gold-500 hover:text-gold-400 mt-4 flex items-center gap-2">
          <ArrowLeft className="w-4 h-4" /> Back to Gallery
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full mx-auto px-7 sm:px-11 lg:px-14 py-12">
      <Link to="/" className="inline-flex items-center text-gray-400 hover:text-gold-500 transition-colors mb-8">
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Gallery
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* Product Image */}
        <div className="relative rounded-2xl overflow-hidden border border-bronze-800 shadow-2xl bg-dark-800 aspect-square">
          <img 
            src={product.imageUrl} 
            alt={product.title}
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
          {product.isHot && (
            <span className="absolute top-6 left-6 bg-gold-500 text-dark-900 text-sm font-bold px-4 py-2 rounded uppercase tracking-wider shadow-md">
              Hot Seller
            </span>
          )}
        </div>

        {/* Product Info */}
        <div className="flex flex-col">
          <div className="text-sm text-gold-500 font-semibold mb-3 uppercase tracking-[0.2em]">
            {product.category}
          </div>
          <h1 className="text-4xl md:text-5xl font-serif font-bold text-gray-100 mb-6 leading-tight">
            {product.title}
          </h1>
          <div className="text-3xl font-serif text-gray-300 mb-8">
            ${product.price.toFixed(2)}
          </div>
          
          <div className="prose prose-lg text-gray-400 mb-10">
            <p className="font-light leading-relaxed">{product.description}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-12 border-y border-bronze-800 py-8">
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-full bg-dark-800 border border-bronze-800 flex items-center justify-center mb-3 text-gold-500">
                <Truck className="w-6 h-6" />
              </div>
              <span className="text-sm text-gray-300 font-medium">Free Global Shipping</span>
            </div>
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-full bg-dark-800 border border-bronze-800 flex items-center justify-center mb-3 text-gold-500">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <span className="text-sm text-gray-300 font-medium">Authenticity Guaranteed</span>
            </div>
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-full bg-dark-800 border border-bronze-800 flex items-center justify-center mb-3 text-gold-500">
                <Gift className="w-6 h-6" />
              </div>
              <span className="text-sm text-gray-300 font-medium">Premium Packaging</span>
            </div>
          </div>

          <div className="mt-auto">
            <button
              onClick={handleAddToCart}
              className="w-full bg-gold-500 text-dark-900 py-5 rounded-lg font-bold text-lg uppercase tracking-widest hover:bg-gold-400 transition-colors flex items-center justify-center gap-3 shadow-lg shadow-gold-500/20"
            >
              <ShoppingCart className="w-6 h-6" />
              Add to Cart
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
