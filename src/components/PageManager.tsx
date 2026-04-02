import React, { useState, useEffect } from 'react';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { Product } from './ProductCard';
import { Edit2, Trash2, Plus, X, Save, ArrowUp, ArrowDown, LayoutTemplate, Star, Grid, AlignLeft, Image as ImageIcon, Mail, MessageSquare, HelpCircle, GripVertical, CheckCircle, Copy } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';

export interface HomeSection {
  id: string;
  title: string;
  type: 'hero' | 'featured_products' | 'all_products' | 'text_block' | 'image_banner' | 'newsletter' | 'testimonials' | 'faq';
  order: number;
  productIds?: string[];
  category?: string;
  isActive: boolean;
  createdAt?: any;
  subtitle?: string;
  content?: string;
  buttonText?: string;
  buttonLink?: string;
  imageUrl?: string;
  posterEffect?: 'peel' | 'rotate' | 'ladder';
}

interface PageManagerProps {
  products: Product[];
}

export function PageManager({ products }: PageManagerProps) {
  const [sections, setSections] = useState<HomeSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<HomeSection>>({});
  const [isAdding, setIsAdding] = useState(false);
  const [sectionToDelete, setSectionToDelete] = useState<string | null>(null);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [dragEnabledRowId, setDragEnabledRowId] = useState<string | null>(null);

  useEffect(() => {
    fetchSections();
  }, []);

  const fetchSections = async () => {
    try {
      const q = query(collection(db, 'home_sections'), orderBy('order', 'asc'));
      const querySnapshot = await getDocs(q);
      const fetchedSections = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as HomeSection[];
      
      setSections(fetchedSections);
    } catch (error) {
      console.error("Error fetching sections:", error);
      toast.error("Failed to load page sections");
    } finally {
      setLoading(false);
    }
  };

  const initializeDefaultLayout = async () => {
    const toastId = toast.loading('Initializing default layout...');
    try {
      await Promise.all([
        addDoc(collection(db, 'home_sections'), {
          title: "THE CLOISONNÉ ENAMEL\nCOASTER COLLECTION",
          type: 'hero',
          order: 0,
          isActive: true,
          createdAt: serverTimestamp()
        }),
        addDoc(collection(db, 'home_sections'), {
          title: "Gallery",
          type: 'all_products',
          order: 1,
          isActive: true,
          createdAt: serverTimestamp()
        })
      ]);
      toast.success('Default layout imported!', { id: toastId });
      fetchSections();
    } catch (error) {
      console.error("Error initializing layout:", error);
      toast.error('Failed to initialize layout', { id: toastId });
    }
  };

  const handleAddSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editForm.title || !editForm.type) {
      toast.error("Please fill all required fields");
      return;
    }

    try {
      const newSection = {
        title: editForm.title,
        type: editForm.type,
        order: sections.length, // Add to end
        isActive: editForm.isActive ?? true,
        createdAt: serverTimestamp(),
        ...(editForm.productIds && { productIds: editForm.productIds }),
        ...(editForm.category && { category: editForm.category }),
        ...(editForm.subtitle !== undefined && { subtitle: editForm.subtitle }),
        ...(editForm.content !== undefined && { content: editForm.content }),
        ...(editForm.buttonText !== undefined && { buttonText: editForm.buttonText }),
        ...(editForm.buttonLink !== undefined && { buttonLink: editForm.buttonLink }),
        ...(editForm.imageUrl !== undefined && { imageUrl: editForm.imageUrl }),
        ...(editForm.posterEffect !== undefined && { posterEffect: editForm.posterEffect }),
      };

      await addDoc(collection(db, 'home_sections'), newSection);
      toast.success("Section added successfully");
      setIsAdding(false);
      setEditForm({});
      fetchSections();
    } catch (error) {
      console.error("Error adding section:", error);
      toast.error("Failed to add section");
    }
  };

  const handleUpdateSection = async (e: React.FormEvent, sectionId: string, originalCreatedAt: any) => {
    e.preventDefault();
    if (!editForm.title || !editForm.type) {
      toast.error("Please fill all required fields");
      return;
    }
    try {
      const sectionRef = doc(db, 'home_sections', sectionId);
      const updateData: any = {
        title: editForm.title,
        type: editForm.type,
        isActive: editForm.isActive ?? true
      };
      
      if (editForm.productIds !== undefined) updateData.productIds = editForm.productIds;
      if (editForm.category !== undefined) updateData.category = editForm.category;
      if (editForm.subtitle !== undefined) updateData.subtitle = editForm.subtitle;
      if (editForm.content !== undefined) updateData.content = editForm.content;
      if (editForm.buttonText !== undefined) updateData.buttonText = editForm.buttonText;
      if (editForm.buttonLink !== undefined) updateData.buttonLink = editForm.buttonLink;
      if (editForm.imageUrl !== undefined) updateData.imageUrl = editForm.imageUrl;
      if (editForm.posterEffect !== undefined) updateData.posterEffect = editForm.posterEffect;

      await updateDoc(sectionRef, updateData);
      toast.success("Section updated successfully");
      setIsEditing(null);
      setEditForm({});
      fetchSections();
    } catch (error) {
      console.error("Error updating section:", error);
      toast.error("Failed to update section");
    }
  };

  const handleToggleActive = async (sectionId: string, currentStatus: boolean, originalCreatedAt: any) => {
    const newStatus = !currentStatus;
    // Optimistic UI update for immediate feedback
    setSections(prev => prev.map(s => 
      s.id === sectionId ? { ...s, isActive: newStatus } : s
    ));

    try {
      const sectionRef = doc(db, 'home_sections', sectionId);
      await updateDoc(sectionRef, {
        isActive: newStatus
      });
      toast.success(`Section ${newStatus ? 'activated' : 'hidden'}`);
    } catch (error) {
      console.error("Error toggling section status:", error);
      toast.error("Failed to update status");
      // Revert on error
      setSections(prev => prev.map(s => 
        s.id === sectionId ? { ...s, isActive: currentStatus } : s
      ));
    }
  };

  const handleDuplicateSection = async (section: HomeSection) => {
    try {
      const { id, createdAt, order, ...rest } = section;
      const newSection = {
        ...rest,
        title: `${rest.title} (Copy)`,
        order: sections.length,
        createdAt: serverTimestamp()
      };
      await addDoc(collection(db, 'home_sections'), newSection);
      toast.success("Section duplicated successfully");
      fetchSections();
    } catch (error) {
      console.error("Error duplicating section:", error);
      toast.error("Failed to duplicate section");
    }
  };

  const confirmDelete = (sectionId: string) => {
    setSectionToDelete(sectionId);
  };

  const executeDelete = async () => {
    if (!sectionToDelete) return;
    try {
      await deleteDoc(doc(db, 'home_sections', sectionToDelete));
      toast.success("Section deleted successfully");
      fetchSections();
    } catch (error) {
      console.error("Error deleting section:", error);
      toast.error("Failed to delete section");
    } finally {
      setSectionToDelete(null);
    }
  };

  const cancelDelete = () => {
    setSectionToDelete(null);
  };

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnter = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    setDragOverIndex(index);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleDrop = async (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === targetIndex) {
      handleDragEnd();
      return;
    }

    const newSections = [...sections];
    const [draggedSection] = newSections.splice(draggedIndex, 1);
    newSections.splice(targetIndex, 0, draggedSection);

    // Update local state immediately
    setSections(newSections);
    handleDragEnd();

    // Update all affected orders in DB
    try {
      await Promise.all(
        newSections.map((section, idx) => 
          updateDoc(doc(db, 'home_sections', section.id), { order: idx })
        )
      );
    } catch (error) {
      console.error("Error reordering sections:", error);
      toast.error("Failed to save new order");
      fetchSections(); // Revert on failure
    }
  };

  const startEdit = (section: HomeSection) => {
    setIsEditing(section.id);
    setEditForm(section);
  };

  const cancelEdit = () => {
    setIsEditing(null);
    setIsAdding(false);
    setEditForm({});
  };

  const toggleAllProducts = () => {
    const currentIds = editForm.productIds || [];
    if (currentIds.length === products.length || currentIds.length === 100) {
      setEditForm({ ...editForm, productIds: [] });
    } else {
      setEditForm({ ...editForm, productIds: products.map(p => p.id).slice(0, 100) });
    }
  };

  const toggleProductSelection = (productId: string) => {
    const currentIds = editForm.productIds || [];
    if (currentIds.includes(productId)) {
      setEditForm({ ...editForm, productIds: currentIds.filter(id => id !== productId) });
    } else {
      if (currentIds.length >= 100) {
        toast.error("Maximum 100 products allowed per section");
        return;
      }
      setEditForm({ ...editForm, productIds: [...currentIds, productId] });
    }
  };

  const SECTION_TYPES = [
    { id: 'hero', label: 'Hero Banner', icon: LayoutTemplate, desc: 'Top banner with title' },
    { id: 'featured_products', label: 'Featured Products', icon: Star, desc: 'Hand-picked items' },
    { id: 'all_products', label: 'All Products', icon: Grid, desc: 'Filterable grid' },
    { id: 'text_block', label: 'Text Block', icon: AlignLeft, desc: 'Title & content' },
    { id: 'image_banner', label: 'Image Banner', icon: ImageIcon, desc: 'Full width image' },
    { id: 'newsletter', label: 'Newsletter', icon: Mail, desc: 'Email signup form' },
    { id: 'testimonials', label: 'Testimonials', icon: MessageSquare, desc: 'Customer reviews' },
    { id: 'faq', label: 'FAQ', icon: HelpCircle, desc: 'Common questions' }
  ] as const;

  if (loading) {
    return <div className="text-center py-8 text-gray-400">Loading sections...</div>;
  }

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-serif font-bold text-gray-100">Home Page Layout</h2>
        {!isAdding && (
          <button
            onClick={() => { setIsAdding(true); setEditForm({ type: 'featured_products', isActive: true, productIds: [] }); }}
            className="bg-gold-500 text-dark-900 px-4 py-2 rounded font-semibold flex items-center gap-2 hover:bg-gold-400 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Add Section
          </button>
        )}
      </div>

      {isAdding && (
        <div className="bg-dark-800 border border-bronze-800 rounded-xl p-6 shadow-xl">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-serif font-bold text-gold-500">Add New Section</h2>
            <button onClick={cancelEdit} className="text-gray-400 hover:text-gray-200">
              <X className="w-5 h-5" />
            </button>
          </div>
          <form onSubmit={handleAddSection} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-3">Select Section Type</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {SECTION_TYPES.map((type) => {
                  const Icon = type.icon;
                  const isSelected = editForm.type === type.id;
                  return (
                    <div
                      key={type.id}
                      onClick={() => setEditForm({ ...editForm, type: type.id as any })}
                      className={`cursor-pointer border rounded-lg p-4 flex flex-col items-center text-center transition-all ${
                        isSelected
                          ? 'border-gold-500 bg-gold-500/10 text-gold-500 shadow-[0_0_15px_rgba(226,201,146,0.15)]'
                          : 'border-bronze-800/50 bg-dark-900/50 text-gray-400 hover:border-gold-500/50 hover:bg-dark-900'
                      }`}
                    >
                      <Icon className={`w-6 h-6 mb-2 ${isSelected ? 'text-gold-500' : 'text-gray-500'}`} />
                      <span className="text-sm font-medium mb-1">{type.label}</span>
                      <span className="text-xs opacity-70">{type.desc}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Section Title</label>
              <input
                type="text"
                required
                value={editForm.title || ''}
                onChange={e => setEditForm({...editForm, title: e.target.value})}
                className="w-full bg-dark-900 border border-bronze-800 rounded px-4 py-2 text-gray-200 focus:outline-none focus:border-gold-500"
                placeholder="Enter a title for this section"
              />
            </div>

            {(editForm.type === 'hero' || editForm.type === 'featured_products') && (
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-sm font-medium text-gray-400">Select Products to Feature</label>
                  <button 
                    type="button" 
                    onClick={toggleAllProducts}
                    className="text-xs text-gold-500 hover:text-gold-400 transition-colors"
                  >
                    {(editForm.productIds || []).length >= products.length || (editForm.productIds || []).length === 100 ? 'Deselect All' : 'Select All'}
                  </button>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3 max-h-96 overflow-y-auto p-3 border border-bronze-800/50 rounded bg-dark-900/50">
                  {products.map(product => {
                    const isSelected = (editForm.productIds || []).includes(product.id);
                    return (
                      <div 
                        key={product.id}
                        onClick={() => toggleProductSelection(product.id)}
                        className={`cursor-pointer border rounded flex flex-col overflow-hidden transition-all select-none ${
                          isSelected 
                            ? 'border-gold-500 bg-gold-500/10 ring-1 ring-gold-500' 
                            : 'border-bronze-800 hover:border-bronze-600'
                        }`}
                      >
                        <div className="aspect-square w-full relative">
                          <img src={product.imageUrl} alt={product.title} className="w-full h-full object-cover" />
                          {isSelected && (
                            <div className="absolute inset-0 bg-gold-500/20 flex items-center justify-center">
                              <div className="bg-dark-900 rounded-full p-0.5">
                                <CheckCircle className="w-6 h-6 text-gold-500" />
                              </div>
                            </div>
                          )}
                        </div>
                        <div className="p-2 bg-dark-800/80 flex-1 flex items-center justify-center">
                          <span className="text-xs text-gray-300 line-clamp-2 text-center leading-tight">{product.title}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="text-xs text-gray-500 mt-2">Selected: {(editForm.productIds || []).length} / 100</p>
              </div>
            )}

            {editForm.type === 'hero' && (
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Poster Wall Animation Effect</label>
                <select
                  value={editForm.posterEffect || 'peel'}
                  onChange={e => setEditForm({...editForm, posterEffect: e.target.value as any})}
                  className="w-full bg-dark-900 border border-bronze-800 rounded px-4 py-2 text-gray-200 focus:outline-none focus:border-gold-500"
                >
                  <option value="peel">剥落 (Peel)</option>
                  <option value="rotate">旋转 (Rotate)</option>
                  <option value="ladder">爬梯 (Ladder)</option>
                </select>
              </div>
            )}

            {(editForm.type === 'text_block' || editForm.type === 'image_banner' || editForm.type === 'newsletter') && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1">Subtitle</label>
                  <input
                    type="text"
                    value={editForm.subtitle || ''}
                    onChange={e => setEditForm({...editForm, subtitle: e.target.value})}
                    className="w-full bg-dark-900 border border-bronze-800 rounded px-4 py-2 text-gray-200 focus:outline-none focus:border-gold-500"
                  />
                </div>
                {editForm.type === 'image_banner' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-1">Image URL</label>
                    <input
                      type="text"
                      value={editForm.imageUrl || ''}
                      onChange={e => setEditForm({...editForm, imageUrl: e.target.value})}
                      className="w-full bg-dark-900 border border-bronze-800 rounded px-4 py-2 text-gray-200 focus:outline-none focus:border-gold-500"
                    />
                  </div>
                )}
              </div>
            )}

            {(editForm.type === 'text_block' || editForm.type === 'image_banner') && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1">Button Text</label>
                  <input
                    type="text"
                    value={editForm.buttonText || ''}
                    onChange={e => setEditForm({...editForm, buttonText: e.target.value})}
                    className="w-full bg-dark-900 border border-bronze-800 rounded px-4 py-2 text-gray-200 focus:outline-none focus:border-gold-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1">Button Link</label>
                  <input
                    type="text"
                    value={editForm.buttonLink || ''}
                    onChange={e => setEditForm({...editForm, buttonLink: e.target.value})}
                    className="w-full bg-dark-900 border border-bronze-800 rounded px-4 py-2 text-gray-200 focus:outline-none focus:border-gold-500"
                  />
                </div>
              </div>
            )}

            {editForm.type === 'text_block' && (
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Content</label>
                <textarea
                  rows={4}
                  value={editForm.content || ''}
                  onChange={e => setEditForm({...editForm, content: e.target.value})}
                  className="w-full bg-dark-900 border border-bronze-800 rounded px-4 py-2 text-gray-200 focus:outline-none focus:border-gold-500"
                />
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="bg-gold-500 text-dark-900 px-6 py-2 rounded font-semibold flex items-center gap-2 hover:bg-gold-400 transition-colors"
              >
                <Save className="w-5 h-5" />
                Save Section
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-dark-800 border border-bronze-800 rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse table-fixed min-w-[800px]">
            <thead>
              <tr className="bg-dark-900 border-b border-bronze-800 text-gold-500 text-sm uppercase tracking-wider">
                <th className="p-4 font-semibold w-20">Order</th>
                <th className="p-4 font-semibold w-[35%]">Title</th>
                <th className="p-4 font-semibold w-[25%]">Type</th>
                <th className="p-4 font-semibold w-24">Status</th>
                <th className="p-4 font-semibold w-32 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {sections.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-12 text-center text-gray-400">
                    <p className="mb-6 text-lg">No page sections found.</p>
                    <p className="mb-8 text-sm text-gray-500">Your home page is currently using the fallback default layout. You can import it here to start editing, or add a new section from scratch.</p>
                    <button 
                      onClick={initializeDefaultLayout}
                      className="bg-gold-500 text-dark-900 px-6 py-3 rounded font-semibold hover:bg-gold-400 transition-colors inline-flex items-center gap-2"
                    >
                      <LayoutTemplate className="w-5 h-5" />
                      Import Default Layout to Edit
                    </button>
                  </td>
                </tr>
              ) : (
                sections.map((section, index) => (
                  <React.Fragment key={section.id}>
                    <tr 
                      className={`hover:bg-dark-900/50 transition-colors select-none ${
                        dragOverIndex === index 
                          ? (draggedIndex !== null && draggedIndex < index 
                              ? 'border-b-2 border-gold-500' 
                              : 'border-t-2 border-gold-500') 
                          : 'border-b border-bronze-800/50'
                      } ${draggedIndex === index ? 'opacity-50' : ''}`}
                      draggable={isEditing !== section.id && dragEnabledRowId === section.id}
                      onDragStart={(e) => handleDragStart(e, index)}
                      onDragOver={(e) => e.preventDefault()}
                      onDragEnter={(e) => handleDragEnter(e, index)}
                      onDragEnd={handleDragEnd}
                      onDrop={(e) => handleDrop(e, index)}
                    >
                      <td className="p-4">
                        <div 
                          className="flex items-center justify-center w-8 h-8 text-gray-500 hover:text-gold-500 cursor-grab active:cursor-grabbing"
                          onMouseEnter={() => setDragEnabledRowId(section.id)}
                          onMouseLeave={() => setDragEnabledRowId(null)}
                        >
                          <GripVertical className="w-5 h-5" />
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="font-medium text-gray-200">{section.title}</div>
                        {section.productIds && section.productIds.length > 0 && (
                          <div className="text-xs text-gray-500 mt-1">{section.productIds.length} products linked</div>
                        )}
                      </td>
                      <td className="p-4 text-gray-300">
                        <span className="bg-dark-900 px-2 py-1 rounded text-xs border border-bronze-800">
                          {section.type.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="p-4">
                        <button
                          onClick={() => handleToggleActive(section.id, section.isActive, section.createdAt)}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                            section.isActive ? 'bg-emerald-500' : 'bg-gray-600'
                          }`}
                          title={section.isActive ? 'Active' : 'Hidden'}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                              section.isActive ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </td>
                      <td className="p-4 text-right whitespace-nowrap">
                        <button 
                          onClick={() => isEditing === section.id ? cancelEdit() : startEdit(section)} 
                          className={`p-2 transition-colors rounded-full ${
                            isEditing === section.id 
                              ? 'bg-gold-500 text-dark-900 hover:bg-gold-400 shadow-[0_0_10px_rgba(226,201,146,0.3)]' 
                              : 'text-gray-400 hover:text-gold-500'
                          }`}
                          title={isEditing === section.id ? "Close Edit" : "Edit"}
                        >
                          {isEditing === section.id ? <X className="w-4 h-4" /> : <Edit2 className="w-4 h-4" />}
                        </button>
                        <button onClick={() => handleDuplicateSection(section)} className="p-2 text-gray-400 hover:text-gold-500 transition-colors ml-2" title="Duplicate">
                          <Copy className="w-4 h-4" />
                        </button>
                        <button onClick={() => confirmDelete(section.id)} className="p-2 text-gray-400 hover:text-red-500 transition-colors ml-2" title="Delete">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                    <AnimatePresence initial={false}>
                      {isEditing === section.id && (
                        <motion.tr
                          key={`edit-${section.id}`}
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
                              <form onSubmit={(e) => handleUpdateSection(e, section.id, section.createdAt)} className="space-y-6 bg-dark-800/50 p-6 m-4 rounded-lg border border-bronze-800/30">
                          <div>
                            <label className="block text-sm font-medium text-gray-400 mb-3">Select Section Type</label>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                              {SECTION_TYPES.map((type) => {
                                const Icon = type.icon;
                                const isSelected = editForm.type === type.id;
                                return (
                                  <div
                                    key={type.id}
                                    onClick={() => setEditForm({ ...editForm, type: type.id as any })}
                                    className={`cursor-pointer border rounded-lg p-3 flex flex-col items-center text-center transition-all ${
                                      isSelected
                                        ? 'border-gold-500 bg-gold-500/10 text-gold-500 shadow-[0_0_15px_rgba(226,201,146,0.15)]'
                                        : 'border-bronze-800/50 bg-dark-900/50 text-gray-400 hover:border-gold-500/50 hover:bg-dark-900'
                                    }`}
                                  >
                                    <Icon className={`w-5 h-5 mb-1 ${isSelected ? 'text-gold-500' : 'text-gray-500'}`} />
                                    <span className="text-xs font-medium">{type.label}</span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-400 mb-1">Section Title</label>
                            <input
                              type="text"
                              required
                              value={editForm.title || ''}
                              onChange={e => setEditForm({...editForm, title: e.target.value})}
                              className="w-full bg-dark-900 border border-bronze-800 rounded px-4 py-2 text-gray-200 focus:outline-none focus:border-gold-500"
                              placeholder="Enter a title for this section"
                            />
                          </div>

                          {(editForm.type === 'hero' || editForm.type === 'featured_products') && (
                            <div>
                              <div className="flex justify-between items-center mb-2">
                                <label className="block text-sm font-medium text-gray-400">Select Products to Feature</label>
                                <button 
                                  type="button" 
                                  onClick={toggleAllProducts}
                                  className="text-xs text-gold-500 hover:text-gold-400 transition-colors"
                                >
                                  {(editForm.productIds || []).length >= products.length || (editForm.productIds || []).length === 100 ? 'Deselect All' : 'Select All'}
                                </button>
                              </div>
                              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3 max-h-96 overflow-y-auto p-3 border border-bronze-800/50 rounded bg-dark-900/50">
                                {products.map(product => {
                                  const isSelected = (editForm.productIds || []).includes(product.id);
                                  return (
                                    <div 
                                      key={product.id}
                                      onClick={() => toggleProductSelection(product.id)}
                                      className={`cursor-pointer border rounded flex flex-col overflow-hidden transition-all select-none ${
                                        isSelected 
                                          ? 'border-gold-500 bg-gold-500/10 ring-1 ring-gold-500' 
                                          : 'border-bronze-800 hover:border-bronze-600'
                                      }`}
                                    >
                                      <div className="aspect-square w-full relative">
                                        <img src={product.imageUrl} alt={product.title} className="w-full h-full object-cover" />
                                        {isSelected && (
                                          <div className="absolute inset-0 bg-gold-500/20 flex items-center justify-center">
                                            <div className="bg-dark-900 rounded-full p-0.5">
                                              <CheckCircle className="w-6 h-6 text-gold-500" />
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                      <div className="p-2 bg-dark-800/80 flex-1 flex items-center justify-center">
                                        <span className="text-xs text-gray-300 line-clamp-2 text-center leading-tight">{product.title}</span>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                              <p className="text-xs text-gray-500 mt-2">Selected: {(editForm.productIds || []).length} / 100</p>
                            </div>
                          )}

                          {editForm.type === 'hero' && (
                            <div>
                              <label className="block text-sm font-medium text-gray-400 mb-2">Poster Wall Animation Effect</label>
                              <select
                                value={editForm.posterEffect || 'peel'}
                                onChange={e => setEditForm({...editForm, posterEffect: e.target.value as any})}
                                className="w-full bg-dark-900 border border-bronze-800 rounded px-4 py-2 text-gray-200 focus:outline-none focus:border-gold-500"
                              >
                                <option value="peel">剥落 (Peel)</option>
                                <option value="rotate">旋转 (Rotate)</option>
                                <option value="ladder">爬梯 (Ladder)</option>
                              </select>
                            </div>
                          )}

                          {(editForm.type === 'text_block' || editForm.type === 'image_banner' || editForm.type === 'newsletter') && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              <div>
                                <label className="block text-sm font-medium text-gray-400 mb-1">Subtitle</label>
                                <input
                                  type="text"
                                  value={editForm.subtitle || ''}
                                  onChange={e => setEditForm({...editForm, subtitle: e.target.value})}
                                  className="w-full bg-dark-900 border border-bronze-800 rounded px-4 py-2 text-gray-200 focus:outline-none focus:border-gold-500"
                                />
                              </div>
                              {editForm.type === 'image_banner' && (
                                <div>
                                  <label className="block text-sm font-medium text-gray-400 mb-1">Image URL</label>
                                  <input
                                    type="text"
                                    value={editForm.imageUrl || ''}
                                    onChange={e => setEditForm({...editForm, imageUrl: e.target.value})}
                                    className="w-full bg-dark-900 border border-bronze-800 rounded px-4 py-2 text-gray-200 focus:outline-none focus:border-gold-500"
                                  />
                                </div>
                              )}
                            </div>
                          )}

                          {(editForm.type === 'text_block' || editForm.type === 'image_banner') && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              <div>
                                <label className="block text-sm font-medium text-gray-400 mb-1">Button Text</label>
                                <input
                                  type="text"
                                  value={editForm.buttonText || ''}
                                  onChange={e => setEditForm({...editForm, buttonText: e.target.value})}
                                  className="w-full bg-dark-900 border border-bronze-800 rounded px-4 py-2 text-gray-200 focus:outline-none focus:border-gold-500"
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-medium text-gray-400 mb-1">Button Link</label>
                                <input
                                  type="text"
                                  value={editForm.buttonLink || ''}
                                  onChange={e => setEditForm({...editForm, buttonLink: e.target.value})}
                                  className="w-full bg-dark-900 border border-bronze-800 rounded px-4 py-2 text-gray-200 focus:outline-none focus:border-gold-500"
                                />
                              </div>
                            </div>
                          )}

                          {editForm.type === 'text_block' && (
                            <div>
                              <label className="block text-sm font-medium text-gray-400 mb-1">Content</label>
                              <textarea
                                rows={4}
                                value={editForm.content || ''}
                                onChange={e => setEditForm({...editForm, content: e.target.value})}
                                className="w-full bg-dark-900 border border-bronze-800 rounded px-4 py-2 text-gray-200 focus:outline-none focus:border-gold-500"
                              />
                            </div>
                          )}

                          <div className="flex justify-end pt-4 border-t border-bronze-800/50">
                            <div className="flex gap-3">
                              <button type="button" onClick={cancelEdit} className="px-6 py-2 rounded font-medium text-gray-400 hover:text-gray-200 border border-bronze-800">Cancel</button>
                              <button type="submit" className="px-6 py-2 rounded font-medium bg-gold-500 text-dark-900 hover:bg-gold-400">Save Changes</button>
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
      {/* Delete Confirmation Modal */}
      {sectionToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-dark-800 border border-bronze-800 rounded-xl p-6 max-w-sm w-full shadow-2xl">
            <h3 className="text-xl font-serif text-gold-500 mb-4">Confirm Deletion</h3>
            <p className="text-gray-300 mb-6">Are you sure you want to delete this section? This action cannot be undone.</p>
            <div className="flex justify-end gap-3">
              <button 
                onClick={cancelDelete}
                className="px-4 py-2 rounded text-sm font-medium text-gray-400 hover:text-gray-200 border border-bronze-800 hover:bg-dark-700 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={executeDelete}
                className="px-4 py-2 rounded text-sm font-medium bg-red-600 text-white hover:bg-red-700 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
