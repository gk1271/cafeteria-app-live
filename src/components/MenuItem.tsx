import React from 'react';
import { Plus } from 'lucide-react';
import { MenuItem as MenuItemType } from '../types';

interface MenuItemProps {
  item: MenuItemType;
  onAddToCart: (item: MenuItemType) => void;
}

const MenuItem: React.FC<MenuItemProps> = ({ item, onAddToCart }) => {
  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300">
      <div className="aspect-w-16 aspect-h-12">
        <img
          src={item.image}
          alt={item.name}
          className="w-full h-48 object-cover"
        />
      </div>
      
      <div className="p-4">
        <div className="flex justify-between items-start mb-2">
          <h3 className="text-lg font-semibold text-textMain line-clamp-1">
            {item.name}
          </h3>
          <span className="text-lg font-bold text-primary">
            ₹{item.price}
          </span>
        </div>
        
        <p className="text-textSecondary text-sm mb-4 line-clamp-2">
          {item.description}
        </p>
        
        <div className="flex justify-between items-center">
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
            item.available 
              ? 'bg-green-50 text-success border border-success/15' 
              : 'bg-red-50 text-red-700 border border-red-100'
          }`}>
            {item.available ? 'Available' : 'Out of Stock'}
          </span>
          
          <button
            onClick={() => onAddToCart(item)}
            disabled={!item.available}
            className={`flex items-center space-x-1 px-4 py-1.5 rounded-lg font-extrabold transition-all border ${
              item.available
                ? 'border-primary text-primary bg-white hover:bg-orange-50 active:scale-95 shadow-sm'
                : 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed'
            }`}
          >
            <Plus className="h-3.5 w-3.5 stroke-[3px]" />
            <span className="text-xs uppercase tracking-wider">ADD</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default MenuItem;