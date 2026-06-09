import React, { useState } from 'react';
import { categories } from '../data/menuData';
import { useCart } from '../hooks/useCart';
import { useMenu } from '../hooks/useMenu';
import MenuItem from './MenuItem';
import CartNotification from './CartNotification';

const MenuPage: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const { addToCart, notification } = useCart();
  const { menuItems } = useMenu();

  const filteredItems = selectedCategory === 'All' 
    ? menuItems 
    : menuItems.filter(item => item.category === selectedCategory);

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      {notification && (
        <CartNotification 
          message={notification} 
          onClose={() => {}} 
        />
      )}
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-textMain mb-2">Our Menu</h1>
          <p className="text-textSecondary">Delicious food made with love</p>
        </div>

        {/* Category Filter */}
        <div className="flex flex-wrap justify-center gap-2 mb-8">
          {categories.map(category => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`px-4 py-2 rounded-full font-medium transition-colors ${
                selectedCategory === category
                  ? 'bg-primary text-white'
                  : 'bg-white text-textSecondary hover:bg-orange-50 border border-gray-100 hover:border-orange-100'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Menu Items Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredItems.map(item => (
            <MenuItem
              key={item.id}
              item={item}
              onAddToCart={addToCart}
            />
          ))}
        </div>

        {filteredItems.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">No items found in this category.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default MenuPage;