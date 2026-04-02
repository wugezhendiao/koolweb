import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { Product } from '../components/ProductCard';
import { Edit2, Trash2, Plus, X, Save, LayoutTemplate, Package, ArrowUpRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { MOCK_PRODUCTS } from '../data/products';
import { PageManager } from '../components/PageManager';
import { AdminDashboard } from '../components/AdminDashboard';
import { BarChart3 } from 'lucide-react';

export function Admin() {
  const { isAdmin, loading: authLoading } = useAuth();
  const [products, setProducts] = useState<(Product & { createdAt?: any })[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Product>>({});
  const [isAdding, setIsAdding] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [productToDelete, setProductToDelete] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'products' | 'pages'>('dashboard');

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    fetchProducts();
  }, [isAdmin]);

  const fetchProducts = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, 'products'));
      const fetchedProducts = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as (Product & { createdAt?: any })[];
      setProducts(fetchedProducts);
    } catch (error) {
      console.error("Error fetching products:", error);
      toast.error("Failed to load products");
    } finally {
      setLoading(false);
    }
  };

  const handleSeedProducts = async () => {
    const toastId = toast.loading('Seeding products...');
    try {
      for (const product of MOCK_PRODUCTS) {
        const { id, ...productData } = product;
        await addDoc(collection(db, 'products'), {
          ...productData,
          createdAt: serverTimestamp()
        });
      }
      toast.success('Products seeded successfully!', { id: toastId });
      fetchProducts();
    } catch (error) {
      console.error("Error seeding products:", error);
      toast.error('Failed to seed products', { id: toastId });
    }
  };

  const handleResetProducts = async () => {
    setShowResetConfirm(false);
    const toastId = toast.loading('Resetting database...');
    try {
      // 1. Delete all existing products
      const querySnapshot = await getDocs(collection(db, 'products'));
      const deletePromises = querySnapshot.docs.map(docSnapshot => 
        deleteDoc(doc(db, 'products', docSnapshot.id))
      );
      await Promise.all(deletePromises);

      // 2. Seed new products
      for (const product of MOCK_PRODUCTS) {
        const { id, ...productData } = product;
        await addDoc(collection(db, 'products'), {
          ...productData,
          createdAt: serverTimestamp()
        });
      }
      
      toast.success('Database reset successfully!', { id: toastId });
      fetchProducts();
    } catch (error) {
      console.error("Error resetting products:", error);
      toast.error('Failed to reset database', { id: toastId });
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editForm.title || !editForm.description || editForm.price === undefined || !editForm.imageUrl || !editForm.category) {
      toast.error("Please fill all required fields");
      return;
    }

    try {
      const newProduct = {
        title: editForm.title,
        description: editForm.description,
        price: Number(editForm.price),
        imageUrl: editForm.imageUrl,
        category: editForm.category,
        isHot: editForm.isHot || false,
        createdAt: serverTimestamp()
      };

      await addDoc(collection(db, 'products'), newProduct);
      toast.success("Product added successfully");
      setIsAdding(false);
      setEditForm({});
      fetchProducts();
    } catch (error) {
      console.error("Error adding product:", error);
      toast.error("Failed to add product");
    }
  };

  const handleUpdateProduct = async (e: React.FormEvent, productId: string, originalCreatedAt: any) => {
    e.preventDefault();
    try {
      const productRef = doc(db, 'products', productId);
      await updateDoc(productRef, {
        title: editForm.title,
        description: editForm.description,
        price: Number(editForm.price),
        imageUrl: editForm.imageUrl,
        category: editForm.category,
        isHot: editForm.isHot || false,
        createdAt: originalCreatedAt
      });
      toast.success("Product updated successfully");
      setIsEditing(null);
      setEditForm({});
      fetchProducts();
    } catch (error) {
      console.error("Error updating product:", error);
      toast.error("Failed to update product");
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    setProductToDelete(null);
    try {
      await deleteDoc(doc(db, 'products', productId));
      toast.success("Product deleted successfully");
      fetchProducts();
    } catch (error) {
      console.error("Error deleting product:", error);
      toast.error("Failed to delete product");
    }
  };

  const startEdit = (product: Product) => {
    setIsEditing(product.id);
    setEditForm(product);
  };

  const cancelEdit = () => {
    setIsEditing(null);
    setIsAdding(false);
    setEditForm({});
  };

  if (authLoading || loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-gold-500"></div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] px-4 text-center">
        <h2 className="text-3xl font-serif font-bold text-gray-100 mb-4">Access Denied</h2>
        <p className="text-gray-400">You do not have permission to view this page.</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1600px] mx-auto px-7 sm:px-11 lg:px-14 py-12 pt-24">
      <svg style={{ display: 'none' }}>
        <filter id="glass-distortion" x="-50%" y="-50%" width="200%" height="200%" filterUnits="objectBoundingBox" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.01 0.01" numOctaves="1" seed="5" result="turbulence"></feTurbulence>
          <feComponentTransfer in="turbulence" result="mapped">
            <feFuncR type="gamma" amplitude="1" exponent="10" offset="0.5"></feFuncR>
            <feFuncG type="gamma" amplitude="0" exponent="1" offset="0"></feFuncG>
            <feFuncB type="gamma" amplitude="0" exponent="1" offset="0.5"></feFuncB>
          </feComponentTransfer>
          <feGaussianBlur in="turbulence" stdDeviation="5" result="softMap"></feGaussianBlur>
          <feSpecularLighting in="softMap" surfaceScale="5" specularConstant="1" specularExponent="100" lightingColor="white" result="specLight">
            <fePointLight x="-200" y="-200" z="300"></fePointLight>
          </feSpecularLighting>
          <feComposite in="specLight" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="litImage"></feComposite>
          <feDisplacementMap in="SourceGraphic" in2="softMap" scale="160" xChannelSelector="R" yChannelSelector="G" result="displaced1"></feDisplacementMap>
          <feColorMatrix in="displaced1" type="matrix" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="displacedR"></feColorMatrix>
          <feDisplacementMap in="SourceGraphic" in2="softMap" scale="150" xChannelSelector="R" yChannelSelector="G" result="displaced2"></feDisplacementMap>
          <feColorMatrix in="displaced2" type="matrix" values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0" result="displacedG"></feColorMatrix>
          <feDisplacementMap in="SourceGraphic" in2="softMap" scale="140" xChannelSelector="R" yChannelSelector="G" result="displaced3"></feDisplacementMap>
          <feColorMatrix in="displaced3" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0" result="displacedB"></feColorMatrix>
          <feBlend in="displacedR" in2="displacedG" mode="screen" result="blend1"></feBlend>
          <feBlend in="blend1" in2="displacedB" mode="screen"></feBlend>
        </filter>
      </svg>
      {/* SECTION 1 — NAVBAR (fixed) */}
      <div className="fixed top-4 left-0 w-full z-50 px-4 sm:px-6 lg:px-8 pointer-events-none">
        <div className="max-w-[1600px] mx-auto flex items-center justify-between pointer-events-auto">
          {/* Left: logo image */}
          <div className="flex-shrink-0">
            <Link to="/">
              <img src="/logo.png" alt="Logo" className="h-8 w-auto object-contain hover:opacity-80 transition-opacity" />
            </Link>
          </div>

          {/* Center: liquid-glass rounded-full pill */}
          <div className="relative overflow-hidden rounded-full shadow-[0_0_4px_rgba(0,0,0,0.07),0_0_16px_rgba(0,0,0,0.02)]">
            {/* Base blur layer */}
            <div 
              className="absolute inset-0 z-0 rounded-full overflow-hidden"
              style={{
                backdropFilter: 'blur(12px) brightness(1.2) saturate(1.2)',
                WebkitBackdropFilter: 'blur(12px) brightness(1.2) saturate(1.2)',
                backgroundColor: 'rgba(255, 255, 255, 0.03)'
              }}
            ></div>
            {/* Distortion layer (applied to a static gradient, not the backdrop) */}
            <div 
              className="absolute inset-0 z-0 rounded-full overflow-hidden opacity-40 mix-blend-overlay pointer-events-none"
              style={{
                filter: 'url(#glass-distortion)',
                background: 'linear-gradient(135deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0) 100%)'
              }}
            ></div>

            {/* The content layer with the gradient border */}
            <div className="relative z-10 rounded-full bg-black/10 flex items-center gap-1 px-2 py-1.5 overflow-hidden">
              {/* The gradient border pseudo-element equivalent */}
              <div 
                className="absolute inset-0 rounded-full pointer-events-none mix-blend-overlay"
                style={{
                  background: 'linear-gradient(12deg, rgba(255,255,255,0.1) 10%, rgba(255,255,255,0.2) 50%, rgba(255,255,255,0.1) 90%)',
                  padding: '2px',
                  WebkitMaskImage: 'linear-gradient(#fff 0 0), linear-gradient(#fff 0 0)',
                  WebkitMaskClip: 'content-box, padding-box',
                  WebkitMaskComposite: 'xor',
                  maskImage: 'linear-gradient(#fff 0 0), linear-gradient(#fff 0 0)',
                  maskClip: 'content-box, padding-box',
                  maskComposite: 'exclude',
                }}
              ></div>

              <button
                onClick={() => setActiveTab('dashboard')}
                className={`relative z-20 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                  activeTab === 'dashboard' 
                    ? 'bg-white/20 text-white shadow-sm' 
                    : 'text-gray-200 hover:text-white hover:bg-white/10'
                }`}
              >
                Data Analysis
              </button>
              <button
                onClick={() => setActiveTab('products')}
                className={`relative z-20 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                  activeTab === 'products' 
                    ? 'bg-white/20 text-white shadow-sm' 
                    : 'text-gray-200 hover:text-white hover:bg-white/10'
                }`}
              >
                Product Management
              </button>
              <button
                onClick={() => setActiveTab('pages')}
                className={`relative z-20 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                  activeTab === 'pages' 
                    ? 'bg-white/20 text-white shadow-sm' 
                    : 'text-gray-200 hover:text-white hover:bg-white/10'
                }`}
              >
                Page Management
              </button>
            </div>
          </div>

          {/* Right: solid white Get Started button */}
          <div className="flex-shrink-0">
            <Link to="/" className="flex items-center gap-2 bg-white text-black px-5 py-2.5 rounded-full text-sm font-bold hover:bg-gray-100 transition-colors shadow-lg">
              Get Started
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>

      {activeTab === 'dashboard' ? (
        <AdminDashboard />
      ) : activeTab === 'products' ? (
        <>
          <div className="flex justify-between items-center mb-8">
            <h1 className="text-[24px] leading-[30px] font-serif font-bold text-gray-100">Product Management</h1>
            <div className="flex gap-4">
              <button
                onClick={() => setShowResetConfirm(true)}
                className="bg-red-900/50 text-red-200 px-4 py-2 rounded font-semibold hover:bg-red-900/80 transition-colors border border-red-500/30"
              >
                Reset to Default Products
              </button>
              {!isAdding && (
                <button
                  onClick={() => { setIsAdding(true); setEditForm({ isHot: false }); }}
                  className="bg-gold-500 text-dark-900 px-4 py-2 rounded font-semibold flex items-center gap-2 hover:bg-gold-400 transition-colors"
                >
                  <Plus className="w-5 h-5" />
                  Add Product
                </button>
              )}
            </div>
          </div>

      {isAdding && (
        <div className="bg-dark-800 border border-bronze-800 rounded-xl p-6 mb-8 shadow-xl">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-serif font-bold text-gold-500">Add New Product</h2>
            <button onClick={cancelEdit} className="text-gray-400 hover:text-gray-200">
              <X className="w-5 h-5" />
            </button>
          </div>
          <form onSubmit={handleAddProduct} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={editForm.title || ''}
                  onChange={e => setEditForm({...editForm, title: e.target.value})}
                  className="w-full bg-dark-900 border border-bronze-800 rounded px-4 py-2 text-gray-200 focus:outline-none focus:border-gold-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Category</label>
                <input
                  type="text"
                  required
                  value={editForm.category || ''}
                  onChange={e => setEditForm({...editForm, category: e.target.value})}
                  className="w-full bg-dark-900 border border-bronze-800 rounded px-4 py-2 text-gray-200 focus:outline-none focus:border-gold-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Price ($)</label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={editForm.price || ''}
                  onChange={e => setEditForm({...editForm, price: parseFloat(e.target.value)})}
                  className="w-full bg-dark-900 border border-bronze-800 rounded px-4 py-2 text-gray-200 focus:outline-none focus:border-gold-500"
                />
              </div>
              <div className="flex items-center gap-2 mt-6">
                <input
                  type="checkbox"
                  id="isHot"
                  checked={editForm.isHot || false}
                  onChange={e => setEditForm({...editForm, isHot: e.target.checked})}
                  className="w-4 h-4 accent-gold-500"
                />
                <label htmlFor="isHot" className="text-sm font-medium text-gray-400">Hot Seller</label>
              </div>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Image URL</label>
                <input
                  type="url"
                  required
                  value={editForm.imageUrl || ''}
                  onChange={e => setEditForm({...editForm, imageUrl: e.target.value})}
                  className="w-full bg-dark-900 border border-bronze-800 rounded px-4 py-2 text-gray-200 focus:outline-none focus:border-gold-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Description</label>
                <textarea
                  required
                  rows={4}
                  value={editForm.description || ''}
                  onChange={e => setEditForm({...editForm, description: e.target.value})}
                  className="w-full bg-dark-900 border border-bronze-800 rounded px-4 py-2 text-gray-200 focus:outline-none focus:border-gold-500 resize-none"
                />
              </div>
              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="bg-gold-500 text-dark-900 px-6 py-2 rounded font-semibold flex items-center gap-2 hover:bg-gold-400 transition-colors"
                >
                  <Save className="w-5 h-5" />
                  Save Product
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      <div className="bg-dark-800 border border-bronze-800 rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse table-fixed min-w-[800px]">
            <thead>
              <tr className="bg-dark-900 border-b border-bronze-800 text-gold-500 text-sm uppercase tracking-wider">
                <th className="p-4 font-semibold w-24">Image</th>
                <th className="p-4 font-semibold w-[40%]">Details</th>
                <th className="p-4 font-semibold w-24">Price</th>
                <th className="p-4 font-semibold w-24">Status</th>
                <th className="p-4 font-semibold w-32 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-gray-400">
                    No products found in the database.
                  </td>
                </tr>
              ) : (
                products.map((product) => (
                  <React.Fragment key={product.id}>
                    <tr className={`border-b border-bronze-800/50 hover:bg-dark-900/50 transition-colors select-none ${isEditing === product.id ? 'bg-dark-900/50' : ''}`}>
                      <td className="p-4 w-24">
                        <img src={product.imageUrl} alt={product.title} className="w-16 h-16 object-cover rounded border border-bronze-800" referrerPolicy="no-referrer" />
                      </td>
                      <td className="p-4">
                        <div className="font-medium text-gray-200">{product.title}</div>
                        <div className="text-xs text-gray-500 mt-1">{product.category}</div>
                        <div className="text-xs text-gray-400 mt-1 line-clamp-1 max-w-md">{product.description}</div>
                      </td>
                      <td className="p-4 text-gray-300 whitespace-nowrap">
                        ${product.price.toFixed(2)}
                      </td>
                      <td className="p-4">
                        {product.isHot ? (
                          <span className="bg-gold-500/20 text-gold-500 text-xs px-2 py-1 rounded border border-gold-500/30">Hot</span>
                        ) : (
                          <span className="text-gray-500 text-xs">Standard</span>
                        )}
                      </td>
                      <td className="p-4 text-right whitespace-nowrap">
                        <button 
                          onClick={() => isEditing === product.id ? cancelEdit() : startEdit(product)} 
                          className={`p-2 transition-colors rounded-full ${
                            isEditing === product.id 
                              ? 'bg-gold-500 text-dark-900 hover:bg-gold-400 shadow-[0_0_10px_rgba(226,201,146,0.3)]' 
                              : 'text-gray-400 hover:text-gold-500'
                          }`}
                          title={isEditing === product.id ? "Close Edit" : "Edit"}
                        >
                          {isEditing === product.id ? <X className="w-4 h-4" /> : <Edit2 className="w-4 h-4" />}
                        </button>
                        <button onClick={() => setProductToDelete(product.id)} className="p-2 text-gray-400 hover:text-red-500 transition-colors ml-2" title="Delete">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                    <AnimatePresence initial={false}>
                      {isEditing === product.id && (
                        <motion.tr
                          key={`edit-${product.id}`}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.2 }}
                        >
                          <td colSpan={5} className="p-0 border-b border-bronze-800/50">
                            <motion.div
                              initial={{ height: 0 }}
                              animate={{ height: 'auto' }}
                              exit={{ height: 0 }}
                              transition={{ duration: 0.3, ease: 'easeInOut' }}
                              className="overflow-hidden"
                            >
                              <form onSubmit={(e) => handleUpdateProduct(e, product.id, product.createdAt)} className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-dark-800/50 p-6 m-4 rounded-lg border border-bronze-800/30">
                                <div className="space-y-4">
                                  <div>
                                    <label className="block text-xs text-gray-400 mb-1">Title</label>
                                    <input type="text" required value={editForm.title || ''} onChange={e => setEditForm({...editForm, title: e.target.value})} className="w-full bg-dark-900 border border-bronze-800 rounded px-3 py-1.5 text-sm text-gray-200 focus:outline-none focus:border-gold-500" />
                                  </div>
                                  <div>
                                    <label className="block text-xs text-gray-400 mb-1">Category</label>
                                    <input type="text" required value={editForm.category || ''} onChange={e => setEditForm({...editForm, category: e.target.value})} className="w-full bg-dark-900 border border-bronze-800 rounded px-3 py-1.5 text-sm text-gray-200 focus:outline-none focus:border-gold-500" />
                                  </div>
                                  <div className="flex gap-4">
                                    <div className="flex-1">
                                      <label className="block text-xs text-gray-400 mb-1">Price</label>
                                      <input type="number" required min="0" step="0.01" value={editForm.price || ''} onChange={e => setEditForm({...editForm, price: parseFloat(e.target.value)})} className="w-full bg-dark-900 border border-bronze-800 rounded px-3 py-1.5 text-sm text-gray-200 focus:outline-none focus:border-gold-500" />
                                    </div>
                                    <div className="flex items-end pb-2">
                                      <label className="flex items-center gap-2 cursor-pointer">
                                        <input type="checkbox" checked={editForm.isHot || false} onChange={e => setEditForm({...editForm, isHot: e.target.checked})} className="w-4 h-4 accent-gold-500" />
                                        <span className="text-sm text-gray-300">Hot Seller</span>
                                      </label>
                                    </div>
                                  </div>
                                </div>
                                <div className="space-y-4">
                                  <div>
                                    <label className="block text-xs text-gray-400 mb-1">Image URL</label>
                                    <input type="url" required value={editForm.imageUrl || ''} onChange={e => setEditForm({...editForm, imageUrl: e.target.value})} className="w-full bg-dark-900 border border-bronze-800 rounded px-3 py-1.5 text-sm text-gray-200 focus:outline-none focus:border-gold-500" />
                                  </div>
                                  <div>
                                    <label className="block text-xs text-gray-400 mb-1">Description</label>
                                    <textarea required rows={2} value={editForm.description || ''} onChange={e => setEditForm({...editForm, description: e.target.value})} className="w-full bg-dark-900 border border-bronze-800 rounded px-3 py-1.5 text-sm text-gray-200 focus:outline-none focus:border-gold-500 resize-none" />
                                  </div>
                                  <div className="flex justify-end gap-3 pt-2">
                                    <button type="button" onClick={cancelEdit} className="px-4 py-1.5 rounded text-sm font-medium text-gray-400 hover:text-gray-200 border border-bronze-800">Cancel</button>
                                    <button type="submit" className="px-4 py-1.5 rounded text-sm font-medium bg-gold-500 text-dark-900 hover:bg-gold-400">Save</button>
                                  </div>
                                </div>
                              </form>
                            </motion.div>
                          </td>
                        </motion.tr>
                      )}
                    </AnimatePresence>
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      </>
      ) : activeTab === 'pages' ? (
        <PageManager products={products} />
      ) : null}

      {/* Modals */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-dark-800 border border-red-900/50 rounded-xl p-6 max-w-md w-full shadow-2xl">
            <h3 className="text-xl font-serif font-bold text-red-400 mb-4">Reset Database?</h3>
            <p className="text-gray-300 mb-6">Are you sure you want to delete all current products and reset to the default Mesoamerican designs? This action cannot be undone.</p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowResetConfirm(false)} className="px-4 py-2 rounded font-medium text-gray-400 hover:text-gray-200 border border-bronze-800">Cancel</button>
              <button onClick={handleResetProducts} className="px-4 py-2 rounded font-medium bg-red-600 text-white hover:bg-red-500">Yes, Reset Database</button>
            </div>
          </div>
        </div>
      )}

      {productToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-dark-800 border border-red-900/50 rounded-xl p-6 max-w-sm w-full shadow-2xl">
            <h3 className="text-xl font-serif font-bold text-red-400 mb-4">Delete Product?</h3>
            <p className="text-gray-300 mb-6">Are you sure you want to delete this product? This action cannot be undone.</p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setProductToDelete(null)} className="px-4 py-2 rounded font-medium text-gray-400 hover:text-gray-200 border border-bronze-800">Cancel</button>
              <button onClick={() => handleDeleteProduct(productToDelete)} className="px-4 py-2 rounded font-medium bg-red-600 text-white hover:bg-red-500">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
