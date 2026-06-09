import React from 'react';
import { CheckCircle, X } from 'lucide-react';

interface CartNotificationProps {
  message: string;
  onClose: () => void;
}

const CartNotification: React.FC<CartNotificationProps> = ({ message, onClose }) => {
  return (
    <div className="fixed top-20 right-4 z-50 animate-slide-in">
      <div className="bg-white border border-green-200 rounded-lg shadow-lg p-4 max-w-sm">
        <div className="flex items-center space-x-3">
          <div className="flex-shrink-0">
            <CheckCircle className="h-6 w-6 text-green-500" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-900">{message}</p>
          </div>
          <button
            onClick={onClose}
            className="flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default CartNotification;