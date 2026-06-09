import { useState, useEffect } from 'react';
import { MenuItem } from '../types';
import { getMenuItems, saveMenuItems, addMenuItem, updateMenuItem, deleteMenuItem } from '../utils/storage';
import { menuItems as defaultMenuItems } from '../data/menuData';

export const useMenu = () => {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);

  useEffect(() => {
    const storedItems = getMenuItems();
    if (storedItems.length === 0) {
      // Initialize with default menu items if none exist
      saveMenuItems(defaultMenuItems);
      setMenuItems(defaultMenuItems);
    } else {
      setMenuItems(storedItems);
    }
  }, []);

  const addItem = (item: Omit<MenuItem, 'id'>) => {
    const newItem: MenuItem = {
      ...item,
      id: Date.now().toString()
    };
    addMenuItem(newItem);
    setMenuItems(prev => [...prev, newItem]);
  };

  const updateItem = (updatedItem: MenuItem) => {
    updateMenuItem(updatedItem);
    setMenuItems(prev => prev.map(item => 
      item.id === updatedItem.id ? updatedItem : item
    ));
  };

  const deleteItem = (itemId: string) => {
    deleteMenuItem(itemId);
    setMenuItems(prev => prev.filter(item => item.id !== itemId));
  };

  const toggleAvailability = (itemId: string) => {
    const item = menuItems.find(item => item.id === itemId);
    if (item) {
      const updatedItem = { ...item, available: !item.available };
      updateItem(updatedItem);
    }
  };

  return {
    menuItems,
    addItem,
    updateItem,
    deleteItem,
    toggleAvailability
  };
};