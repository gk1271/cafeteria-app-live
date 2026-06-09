import { Order, CartItem, MenuItem } from '../types';

const CART_KEY = 'cafeteria_cart';
const ORDERS_KEY = 'cafeteria_orders';

export const getCart = (): CartItem[] => {
  try {
    const cart = localStorage.getItem(CART_KEY);
    return cart ? JSON.parse(cart) : [];
  } catch {
    return [];
  }
};

export const saveCart = (cart: CartItem[]): void => {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
};

export const clearCart = (): void => {
  localStorage.removeItem(CART_KEY);
};

export const getOrders = (): Order[] => {
  try {
    const orders = localStorage.getItem(ORDERS_KEY);
    return orders ? JSON.parse(orders).map((order: any) => ({
      ...order,
      timestamp: new Date(order.timestamp)
    })) : [];
  } catch {
    return [];
  }
};

export const getOrdersAsync = async (): Promise<Order[]> => {
  return getOrders();
};

export const saveOrder = (order: Order): void => {
  const orders = getOrders();
  orders.unshift(order);
  localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
};

export const updateOrderStatus = (orderId: string, status: Order['status']): void => {
  const orders = getOrders();
  const orderIndex = orders.findIndex(order => order.id === orderId);
  if (orderIndex !== -1) {
    orders[orderIndex].status = status;
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  }
};

const MENU_KEY = 'cafeteria_menu';

export const getMenuItems = (): MenuItem[] => {
  try {
    const menu = localStorage.getItem(MENU_KEY);
    return menu ? JSON.parse(menu) : [];
  } catch {
    return [];
  }
};

export const saveMenuItems = (items: MenuItem[]): void => {
  localStorage.setItem(MENU_KEY, JSON.stringify(items));
};

export const addMenuItem = (item: MenuItem): void => {
  const items = getMenuItems();
  items.push(item);
  saveMenuItems(items);
};

export const updateMenuItem = (updatedItem: MenuItem): void => {
  const items = getMenuItems();
  const index = items.findIndex(item => item.id === updatedItem.id);
  if (index !== -1) {
    items[index] = updatedItem;
    saveMenuItems(items);
  }
};

export const deleteMenuItem = (itemId: string): void => {
  const items = getMenuItems();
  const filteredItems = items.filter(item => item.id !== itemId);
  saveMenuItems(filteredItems);
};