export interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: string;
  description: string;
  image: string;
  available: boolean;
}

export interface CartItem extends MenuItem {
  quantity: number;
}

export interface Order {
  id: string;
  items: CartItem[];
  total: number;
  customerName: string;
  phone: string;
  upiId: string;
  timestamp: Date;
  status: 'pending' | 'paid' | 'preparing' | 'ready' | 'completed';
  isPaid: boolean;
}

export interface OrderFormData {
  customerName: string;
  phone: string;
  upiId: string;
}