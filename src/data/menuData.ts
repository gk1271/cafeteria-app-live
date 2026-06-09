import { MenuItem } from '../types';

export const menuItems: MenuItem[] = [
  // Main Course
  {
    id: '1',
    name: 'Chicken Biryani',
    price: 180,
    category: 'Main Course',
    description: 'Aromatic basmati rice with tender chicken and authentic spices',
    image: 'https://images.pexels.com/photos/12737656/pexels-photo-12737656.jpeg?auto=compress&cs=tinysrgb&w=300',
    available: true
  },
  {
    id: '2',
    name: 'Paneer Butter Masala',
    price: 160,
    category: 'Main Course',
    description: 'Creamy tomato curry with soft paneer cubes',
    image: 'https://images.pexels.com/photos/2474661/pexels-photo-2474661.jpeg?auto=compress&cs=tinysrgb&w=300',
    available: true
  },
  {
    id: '3',
    name: 'Dal Tadka',
    price: 120,
    category: 'Main Course',
    description: 'Yellow lentils tempered with cumin and garlic',
    image: 'https://images.pexels.com/photos/5560763/pexels-photo-5560763.jpeg?auto=compress&cs=tinysrgb&w=300',
    available: true
  },
  {
    id: '4',
    name: 'Chicken Curry',
    price: 200,
    category: 'Main Course',
    description: 'Traditional chicken curry with aromatic spices',
    image: 'https://images.pexels.com/photos/2456435/pexels-photo-2456435.jpeg?auto=compress&cs=tinysrgb&w=300',
    available: true
  },

  // Snacks
  {
    id: '5',
    name: 'Samosa',
    price: 25,
    category: 'Snacks',
    description: 'Crispy triangular pastry with spiced potato filling',
    image: 'https://images.pexels.com/photos/14477873/pexels-photo-14477873.jpeg?auto=compress&cs=tinysrgb&w=300',
    available: true
  },
  {
    id: '6',
    name: 'Pakora',
    price: 35,
    category: 'Snacks',
    description: 'Mixed vegetable fritters with mint chutney',
    image: 'https://images.pexels.com/photos/5560763/pexels-photo-5560763.jpeg?auto=compress&cs=tinysrgb&w=300',
    available: true
  },
  {
    id: '7',
    name: 'Sandwich',
    price: 60,
    category: 'Snacks',
    description: 'Grilled vegetable sandwich with fresh ingredients',
    image: 'https://images.pexels.com/photos/1603901/pexels-photo-1603901.jpeg?auto=compress&cs=tinysrgb&w=300',
    available: true
  },

  // Beverages
  {
    id: '8',
    name: 'Masala Chai',
    price: 15,
    category: 'Beverages',
    description: 'Traditional Indian spiced tea',
    image: 'https://images.pexels.com/photos/1638280/pexels-photo-1638280.jpeg?auto=compress&cs=tinysrgb&w=300',
    available: true
  },
  {
    id: '9',
    name: 'Fresh Lime Soda',
    price: 30,
    category: 'Beverages',
    description: 'Refreshing lime soda with mint',
    image: 'https://images.pexels.com/photos/1233319/pexels-photo-1233319.jpeg?auto=compress&cs=tinysrgb&w=300',
    available: true
  },
  {
    id: '10',
    name: 'Lassi',
    price: 40,
    category: 'Beverages',
    description: 'Creamy yogurt drink - sweet or salty',
    image: 'https://images.pexels.com/photos/1080213/pexels-photo-1080213.jpeg?auto=compress&cs=tinysrgb&w=300',
    available: true
  },

  // Desserts
  {
    id: '11',
    name: 'Gulab Jamun',
    price: 50,
    category: 'Desserts',
    description: 'Soft milk dumplings in sugar syrup',
    image: 'https://images.pexels.com/photos/6659179/pexels-photo-6659179.jpeg?auto=compress&cs=tinysrgb&w=300',
    available: true
  },
  {
    id: '12',
    name: 'Ice Cream',
    price: 45,
    category: 'Desserts',
    description: 'Vanilla, chocolate, or strawberry flavors',
    image: 'https://images.pexels.com/photos/1362534/pexels-photo-1362534.jpeg?auto=compress&cs=tinysrgb&w=300',
    available: true
  }
];

export const categories = ['All', 'Main Course', 'Snacks', 'Beverages', 'Desserts'];