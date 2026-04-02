import React, { createContext, useContext, useEffect, useState } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import toast from 'react-hot-toast';
import { db } from '../firebase';
import { useAuth } from './AuthContext';

interface CartItem {
  productId: string;
  quantity: number;
}

interface CartContextType {
  items: CartItem[];
  addToCart: (productId: string) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  clearCart: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    if (!user) {
      setItems([]);
      return;
    }

    const unsubscribe = onSnapshot(doc(db, 'carts', user.uid), (doc) => {
      if (doc.exists()) {
        setItems(doc.data().items || []);
      } else {
        setItems([]);
      }
    });

    return unsubscribe;
  }, [user]);

  const updateCartInFirestore = async (newItems: CartItem[]) => {
    if (!user) return;
    await setDoc(doc(db, 'carts', user.uid), { items: newItems });
  };

  const addToCart = async (productId: string) => {
    if (!user) return;
    const existingItem = items.find(item => item.productId === productId);
    let newItems;
    if (existingItem) {
      newItems = items.map(item => 
        item.productId === productId ? { ...item, quantity: item.quantity + 1 } : item
      );
    } else {
      newItems = [...items, { productId, quantity: 1 }];
    }
    await updateCartInFirestore(newItems);
    toast.success('Added to cart!');
  };

  const removeFromCart = async (productId: string) => {
    if (!user) return;
    const newItems = items.filter(item => item.productId !== productId);
    await updateCartInFirestore(newItems);
  };

  const updateQuantity = async (productId: string, quantity: number) => {
    if (!user) return;
    if (quantity <= 0) {
      await removeFromCart(productId);
      return;
    }
    const newItems = items.map(item => 
      item.productId === productId ? { ...item, quantity } : item
    );
    await updateCartInFirestore(newItems);
  };

  const clearCart = async () => {
    if (!user) return;
    await updateCartInFirestore([]);
  };

  return (
    <CartContext.Provider value={{ items, addToCart, removeFromCart, updateQuantity, clearCart }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) throw new Error('useCart must be used within a CartProvider');
  return context;
};
