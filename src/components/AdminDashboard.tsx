import React, { useState, useEffect } from 'react';
import { Clock, Phone, CreditCard, Package, CheckCircle, XCircle, Menu, BarChart3, LogOut, Timer, ShieldCheck, AlertCircle } from 'lucide-react';
import { Order } from '../types';
import { processScannerVerification, getOrdersAsync, updateOrderStatusServer } from '../utils/firebaseMock';
import MenuManagement from './MenuManagement';
import { useAuth } from '../hooks/useAuth';

// Helper to play beeps/buzzes using browser Web Audio API
const playAudioNotification = (type: 'success' | 'failure') => {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    if (type === 'success') {
      // High-pitched D5-A5 double beep
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      osc.start();
      setTimeout(() => {
        osc.frequency.setValueAtTime(880.00, ctx.currentTime);
      }, 90);
      setTimeout(() => {
        osc.stop();
        ctx.close();
      }, 220);
    } else {
      // Low buzzy fail tone
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(130.00, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      osc.start();
      setTimeout(() => {
        osc.stop();
        ctx.close();
      }, 350);
    }
  } catch (err) {
    console.error('AudioContext error:', err);
  }
};

const AdminDashboard: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'orders' | 'menu'>('orders');
  const { logout, getRemainingTime } = useAuth();
  const [remainingTime, setRemainingTime] = useState(getRemainingTime());
  
  // Scanner state
  const [scanResult, setScanResult] = useState<{ success: boolean; message: string; order?: Order } | null>(null);
  const [developerScanInput, setDeveloperScanInput] = useState<string>('');

  // Keyboard wedge listener for handheld USB scanner inputs
  useEffect(() => {
    let buffer = '';
    let lastKeyTime = Date.now();

    const handleKeyDown = async (e: KeyboardEvent) => {
      const currentTime = Date.now();
      
      // Scanners type key codes sequentially and rapidly. If delay is too long, we reset buffer
      if (currentTime - lastKeyTime > 1500) {
        buffer = '';
      }
      lastKeyTime = currentTime;

      if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt') {
        return;
      }

      if (e.key === 'Enter') {
        if (buffer.startsWith('canteen-order:')) {
          e.preventDefault();
          const result = await processScannerVerification(buffer);
          
          if (result.success) {
            playAudioNotification('success');
            setScanResult({ success: true, message: result.message, order: result.order });
            loadOrders();
          } else {
            playAudioNotification('failure');
            setScanResult({ success: false, message: result.message });
          }
          
          // Clear notification overlay automatically after 4 seconds
          setTimeout(() => {
            setScanResult(null);
          }, 4000);

          buffer = '';
        } else {
          buffer = '';
        }
      } else if (e.key.length === 1) {
        buffer += e.key;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    // Update remaining time every minute
    const interval = setInterval(() => {
      const remaining = getRemainingTime();
      setRemainingTime(remaining);
      
      // Auto logout when session expires
      if (remaining <= 0) {
        logout();
      }
    }, 60000); // Update every minute

    return () => clearInterval(interval);
  }, [getRemainingTime, logout]);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    const list = await getOrdersAsync();
    setOrders(list);
  };

  const handleStatusUpdate = async (orderId: string, newStatus: Order['status']) => {
    await updateOrderStatusServer(orderId, newStatus);
    loadOrders();
  };

  const handleSimulatedScanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!developerScanInput.trim()) return;

    const result = await processScannerVerification(developerScanInput);
    if (result.success) {
      playAudioNotification('success');
      setScanResult({ success: true, message: result.message, order: result.order });
      loadOrders();
    } else {
      playAudioNotification('failure');
      setScanResult({ success: false, message: result.message });
    }
    
    setDeveloperScanInput('');
    
    // Clear notification overlay automatically after 4 seconds
    setTimeout(() => {
      setScanResult(null);
    }, 4000);
  };

  const filteredOrders = selectedStatus === 'all' 
    ? orders 
    : orders.filter(order => order.status === selectedStatus);

  const getStatusColor = (status: Order['status']) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'paid': return 'bg-purple-100 text-purple-800';
      case 'preparing': return 'bg-blue-100 text-blue-800';
      case 'ready': return 'bg-green-100 text-green-800';
      case 'completed': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: Order['status']) => {
    switch (status) {
      case 'pending': return <Clock className="h-4 w-4" />;
      case 'paid': return <CheckCircle className="h-4 w-4" />;
      case 'preparing': return <Package className="h-4 w-4" />;
      case 'ready': return <CheckCircle className="h-4 w-4" />;
      case 'completed': return <XCircle className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const formatTime = (milliseconds: number): string => {
    const hours = Math.floor(milliseconds / (1000 * 60 * 60));
    const minutes = Math.floor((milliseconds % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  };

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      logout();
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Admin Dashboard</h1>
            <p className="text-gray-600">Manage and track all orders</p>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 text-sm text-gray-600 bg-white px-3 py-2 rounded-lg shadow-sm">
              <Timer className="h-4 w-4" />
              <span>Session: {formatTime(remainingTime)}</span>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center space-x-2 bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg transition-colors"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="bg-white rounded-lg shadow-md mb-8">
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => setActiveTab('orders')}
              className={`flex items-center space-x-2 px-6 py-4 font-medium transition-colors ${
                activeTab === 'orders'
                  ? 'text-primary border-b-2 border-primary'
                  : 'text-gray-700 hover:text-primary'
              }`}
            >
              <BarChart3 className="h-5 w-5" />
              <span>Orders</span>
            </button>
            <button
              onClick={() => setActiveTab('menu')}
              className={`flex items-center space-x-2 px-6 py-4 font-medium transition-colors ${
                activeTab === 'menu'
                  ? 'text-primary border-b-2 border-primary'
                  : 'text-gray-700 hover:text-primary'
              }`}
            >
              <Menu className="h-5 w-5" />
              <span>Menu Management</span>
            </button>
          </div>
        </div>

        {activeTab === 'menu' ? (
          <MenuManagement />
        ) : (
          <>
            {/* Developer Scanner Simulator */}
            <div className="bg-white rounded-xl shadow-md p-6 mb-8 border border-dashed border-primary/40">
              <div className="flex items-center space-x-2 mb-3">
                <ShieldCheck className="h-5 w-5 text-primary" />
                <h3 className="text-sm font-black text-textMain uppercase tracking-wider">
                  USB QR Scanner Simulator (Developer Mode)
                </h3>
              </div>
              <p className="text-xs text-textSecondary mb-4">
                Since this is running in a browser environment, copy the encrypted QR token from the student success screen and paste it below to simulate a physical scanner keyboard wedge input.
              </p>
              <form onSubmit={handleSimulatedScanSubmit} className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={developerScanInput}
                  onChange={(e) => setDeveloperScanInput(e.target.value)}
                  placeholder="Paste token here (canteen-order:OrderID:ExpiryTimestamp:Signature)"
                  className="flex-grow p-3 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-primary focus:border-transparent outline-none font-mono"
                />
                <button
                  type="submit"
                  className="bg-primary hover:bg-primaryHover text-white px-6 py-3 rounded-lg font-bold text-xs tracking-wider uppercase transition-all active:scale-95 shadow"
                >
                  Simulate Scanner Input
                </button>
              </form>
            </div>

            {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center">
              <Clock className="h-8 w-8 text-yellow-500" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Pending</p>
                <p className="text-2xl font-bold text-gray-900">
                  {orders.filter(o => o.status === 'pending').length}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center">
              <Package className="h-8 w-8 text-blue-500" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Preparing</p>
                <p className="text-2xl font-bold text-gray-900">
                  {orders.filter(o => o.status === 'preparing').length}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center">
              <CheckCircle className="h-8 w-8 text-green-500" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Ready</p>
                <p className="text-2xl font-bold text-gray-900">
                  {orders.filter(o => o.status === 'ready').length}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center">
              <XCircle className="h-8 w-8 text-gray-500" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Completed</p>
                <p className="text-2xl font-bold text-gray-900">
                  {orders.filter(o => o.status === 'completed').length}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Filter */}
        <div className="bg-white rounded-lg shadow-md p-4 mb-6">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setSelectedStatus('all')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                selectedStatus === 'all'
                  ? 'bg-primary text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              All Orders ({orders.length})
            </button>
            {['pending', 'paid', 'preparing', 'ready', 'completed'].map(status => (
              <button
                key={status}
                onClick={() => setSelectedStatus(status)}
                className={`px-4 py-2 rounded-lg font-medium transition-colors capitalize ${
                  selectedStatus === status
                    ? 'bg-primary text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {status} ({orders.filter(o => o.status === status).length})
              </button>
            ))}
          </div>
        </div>

        {/* Orders List */}
        <div className="space-y-4">
          {filteredOrders.length === 0 ? (
            <div className="bg-white rounded-lg shadow-md p-8 text-center">
              <p className="text-gray-500 text-lg">No orders found</p>
            </div>
          ) : (
            filteredOrders.map(order => (
              <div key={order.id} className="bg-white rounded-lg shadow-md p-6">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-4">
                  <div className="flex items-center space-x-4 mb-4 lg:mb-0">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">
                        Order #{order.id}
                      </h3>
                      <p className="text-sm text-gray-600">
                        {order.timestamp.toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-4">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium flex items-center space-x-1 ${getStatusColor(order.status)}`}>
                      {getStatusIcon(order.status)}
                      <span className="capitalize">{order.status}</span>
                    </span>
                    <span className="text-lg font-bold text-gray-900">
                      ₹{order.total}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div className="flex items-center space-x-2">
                    <span className="font-medium text-gray-700">Customer:</span>
                    <span>{order.customerName}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Phone className="h-4 w-4 text-gray-400" />
                    <span>{order.phone}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <CreditCard className="h-4 w-4 text-gray-400" />
                    <span>{order.upiId}</span>
                  </div>
                </div>

                <div className="mb-4">
                  <h4 className="font-medium text-gray-700 mb-2">Items:</h4>
                  <div className="space-y-1">
                    {order.items.map(item => (
                      <div key={item.id} className="flex justify-between text-sm">
                        <span>{item.name} × {item.quantity}</span>
                        <span>₹{item.price * item.quantity}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(order.status === 'pending' || order.status === 'paid') && (
                    <button
                      onClick={() => handleStatusUpdate(order.id, 'preparing')}
                      className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
                    >
                      Start Preparing
                    </button>
                  )}
                  {order.status === 'preparing' && (
                    <button
                      onClick={() => handleStatusUpdate(order.id, 'ready')}
                      className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg transition-colors"
                    >
                      Mark Ready
                    </button>
                  )}
                  {order.status === 'ready' && (
                    <button
                      onClick={() => handleStatusUpdate(order.id, 'completed')}
                      className="px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg transition-colors"
                    >
                      Mark Completed
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
          </>
        )}
      </div>

      {/* Large Full-Screen Scanning Verification overlay */}
      {scanResult && (
        <div className="fixed inset-0 flex items-center justify-center p-4 z-50 animate-fade-in bg-black/60 backdrop-blur-sm">
          <div className={`rounded-2xl shadow-2xl p-8 max-w-lg w-full text-center text-white relative border-4 border-white/20 ${
            scanResult.success 
              ? 'bg-success' 
              : 'bg-red-600'
          }`}>
            <button 
              onClick={() => setScanResult(null)}
              className="absolute top-4 right-4 text-white/80 hover:text-white text-xl font-bold bg-white/10 hover:bg-white/20 w-8 h-8 rounded-full flex items-center justify-center transition-all outline-none"
            >
              ×
            </button>

            {scanResult.success ? (
              <div>
                <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4 border-2 border-white/40 shadow-inner">
                  <CheckCircle className="h-12 w-12 text-white stroke-[3px]" />
                </div>
                <h2 className="text-3xl font-black mb-2 uppercase tracking-wide">Food Received</h2>
                <p className="text-sm text-white/95 font-bold mb-6 uppercase tracking-wider">Verification Success</p>
                
                {scanResult.order && (
                  <div className="bg-black/15 rounded-xl p-4 text-left border border-white/10">
                    <div className="flex justify-between font-bold text-sm mb-2 border-b border-white/15 pb-2">
                      <span>Order #{scanResult.order.id}</span>
                      <span>₹{scanResult.order.total}</span>
                    </div>
                    <div className="text-sm font-semibold mb-3">
                      Customer: {scanResult.order.customerName} ({scanResult.order.phone})
                    </div>
                    <div className="space-y-1">
                      {scanResult.order.items.map(item => (
                        <div key={item.id} className="text-xs flex justify-between">
                          <span>{item.name} × {item.quantity}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div>
                <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4 border-2 border-white/40 shadow-inner">
                  <AlertCircle className="h-12 w-12 text-white stroke-[3px]" />
                </div>
                <h2 className="text-3xl font-black mb-2 uppercase tracking-wide">Invalid Scan</h2>
                <p className="text-sm text-white/95 font-bold mb-6 uppercase tracking-wider">Verification Failed</p>
                <div className="bg-black/15 rounded-xl p-4 text-sm font-bold border border-white/10">
                  {scanResult.message}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;