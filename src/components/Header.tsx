import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShoppingCart, Coffee, Shield } from 'lucide-react';
import { useCart } from '../hooks/useCart';

const Header: React.FC = () => {
  const location = useLocation();
  const { cart } = useCart();
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="bg-white shadow-lg sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-4">
            <Link to="/" className="flex items-center space-x-2">
              <Coffee className="h-8 w-8 text-primary" />
              <span className="text-xl font-bold text-textMain">ASIET Smart Canteen</span>
            </Link>
          </div>

          <nav className="hidden md:flex items-center space-x-8">
            <Link
              to="/"
              className={`font-medium transition-colors ${
                isActive('/') 
                  ? 'text-primary border-b-2 border-primary pb-1' 
                  : 'text-gray-700 hover:text-primary'
              }`}
            >
              Menu
            </Link>
            <Link
              to="/cart"
              className={`font-medium transition-colors relative ${
                isActive('/cart') 
                  ? 'text-primary border-b-2 border-primary pb-1' 
                  : 'text-gray-700 hover:text-primary'
              }`}
            >
              <div className="flex items-center space-x-1">
                <ShoppingCart className="h-5 w-5" />
                <span>Cart</span>
                {itemCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-primary text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                    {itemCount}
                  </span>
                )}
              </div>
            </Link>
            <Link
              to="/admin"
              className={`font-medium transition-colors ${
                isActive('/admin') 
                  ? 'text-primary border-b-2 border-primary pb-1' 
                  : 'text-gray-700 hover:text-primary'
              }`}
            >
              <div className="flex items-center space-x-1">
                <Shield className="h-5 w-5" />
                <span>Admin</span>
              </div>
            </Link>
          </nav>

          {/* Mobile Navigation */}
          <div className="md:hidden flex items-center space-x-4">
            <Link to="/cart" className="relative">
              <ShoppingCart className="h-6 w-6 text-gray-700" />
              {itemCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-primary text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                  {itemCount}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* Mobile Menu */}
        <div className="md:hidden border-t border-gray-200">
          <div className="flex justify-around py-2">
            <Link
              to="/"
              className={`py-2 px-3 text-sm font-medium ${
                isActive('/') ? 'text-primary' : 'text-gray-700'
              }`}
            >
              Menu
            </Link>
            <Link
              to="/cart"
              className={`py-2 px-3 text-sm font-medium ${
                isActive('/cart') ? 'text-primary' : 'text-gray-700'
              }`}
            >
              Cart
            </Link>
            <Link
              to="/admin"
              className={`py-2 px-3 text-sm font-medium ${
                isActive('/admin') ? 'text-primary' : 'text-gray-700'
              }`}
            >
              Admin
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;