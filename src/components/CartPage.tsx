import React, { useState, useEffect } from 'react';
import { Minus, Plus, Trash2, ShoppingBag, CreditCard, Clock, CheckCircle2, AlertTriangle, RefreshCw } from 'lucide-react';
import { useCart } from '../hooks/useCart';
import { OrderFormData, Order } from '../types';
import { onSnapshot, createOrderInFirestore, simulatePaymentWebhook, generateQRToken } from '../utils/firebaseMock';

const CartPage: React.FC = () => {
  const { cart, updateQuantity, removeFromCart, getTotal, clearCart } = useCart();
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [orderData, setOrderData] = useState<OrderFormData>({
    customerName: '',
    phone: '',
    upiId: ''
  });
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // New features states
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [currentOrder, setCurrentOrder] = useState<Order | null>(null);
  const [qrToken, setQrToken] = useState<string>('');
  const [qrExpiryRemaining, setQrExpiryRemaining] = useState<number>(300); // 5 minutes in seconds
  const [paymentStep, setPaymentStep] = useState<'selecting' | 'paying' | 'verifying'>('selecting');

  // Subscribe to real-time order updates in Firestore
  useEffect(() => {
    if (!currentOrder) return;

    const unsubscribe = onSnapshot(currentOrder.id, (updatedOrder) => {
      if (updatedOrder) {
        setCurrentOrder(updatedOrder);
        
        // When server-to-server webhook marks order as PAID
        if (updatedOrder.isPaid && updatedOrder.status === 'paid') {
          clearCart();
          setShowPaymentModal(false);
          setOrderPlaced(true);
          
          // Generate tokenized QR
          const token = generateQRToken(updatedOrder.id);
          setQrToken(token);
          setQrExpiryRemaining(300); // Reset timer to 5 minutes
        }
      }
    });

    return () => unsubscribe();
  }, [currentOrder]);

  // QR Code validity timer
  useEffect(() => {
    if (!orderPlaced || !currentOrder || !qrToken) return;

    const timer = setInterval(() => {
      setQrExpiryRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [orderPlaced, currentOrder, qrToken]);

  const handleRefreshQR = () => {
    if (!currentOrder) return;
    const newToken = generateQRToken(currentOrder.id);
    setQrToken(newToken);
    setQrExpiryRemaining(300); // Reset timer
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setOrderData({
      ...orderData,
      [e.target.name]: e.target.value
    });
  };

  const validateForm = () => {
    const { customerName, phone, upiId } = orderData;
    return customerName.trim() && 
           phone.trim().length === 10 && 
           upiId.trim().includes('@');
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      alert('Please fill all fields correctly');
      return;
    }



    setIsSubmitting(true);

    const baseTotal = getTotal();
    const markup = Math.round(baseTotal * 0.02); // ~2% gateway markup built in
    const finalTotal = baseTotal + markup;

    const orderPayload = {
      id: Date.now().toString(),
      items: cart,
      total: finalTotal,
      customerName: orderData.customerName,
      phone: orderData.phone,
      upiId: orderData.upiId
    };

    try {
      // Create initial order in simulated Firestore (status: 'pending', isPaid: false)
      const order = await createOrderInFirestore(orderPayload);
      setCurrentOrder(order);
      setShowOrderForm(false);
      
      // Initialize native Razorpay script options
      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_dummy_key_asiet_canteen',
        amount: orderPayload.total * 100, // Amount in paise (e.g. 1000 paise = Rs 10)
        currency: 'INR',
        name: 'ASIET Smart Canteen',
        description: `Order Pre-Booking - ID ${order.id}`,
        image: 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=100',
        handler: function (response: any) {
          console.log('[Razorpay Success Callback]', response);
          
          // Step 1: Open the glassmorphic webhook verification overlay
          setPaymentStep('verifying');
          setShowPaymentModal(true);
          
          // Step 2: Trigger simulated webhook server update
          simulatePaymentWebhook(order.id);
        },
        prefill: {
          name: orderPayload.customerName,
          contact: orderPayload.phone,
          email: 'student@asiet.edu.in',
          method: 'upi',
          upi: orderPayload.upiId,
        },
        theme: {
          color: '#FC8019', // Main Swiggy Orange
        },
      };

      const isDummyKey = !import.meta.env.VITE_RAZORPAY_KEY_ID || 
                         import.meta.env.VITE_RAZORPAY_KEY_ID.startsWith('rzp_test_dummy') || 
                         import.meta.env.VITE_RAZORPAY_KEY_ID === 'YOUR_RAZORPAY_KEY';

      if (isDummyKey) {
        console.log('[Razorpay] Dummy or unconfigured key detected. Running simulated checkout...');
        
        // Open the glassmorphic webhook verification overlay immediately
        setPaymentStep('verifying');
        setShowPaymentModal(true);
        
        // Simulate payment success callback after 1.5s delay
        setTimeout(() => {
          console.log('[Razorpay Simulator] Triggering success handler');
          options.handler({
            razorpay_payment_id: 'pay_simulated_' + Date.now(),
            razorpay_order_id: 'order_simulated_' + Date.now(),
            razorpay_signature: 'sig_simulated_' + Date.now()
          });
        }, 1500);
      } else {
        const rzp = new (window as any).Razorpay(options);
        
        rzp.on('payment.failed', function (response: any) {
          console.error('[Razorpay Failure Callback]', response.error);
          alert(`Payment transaction failed: ${response.error.description}`);
        });

        rzp.open();
      }
    } catch (error) {
      console.error('Error placing order:', error);
      alert('Error placing order. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Success QR code and receipt view
  if (orderPlaced && currentOrder) {
    const isExpired = qrExpiryRemaining === 0;
    const minutes = Math.floor(qrExpiryRemaining / 60);
    const seconds = qrExpiryRemaining % 60;
    const formattedTimer = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;

    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100">
            {/* Success Header banner */}
            <div className="bg-success text-white py-6 px-8 text-center relative">
              <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-3 shadow-inner">
                <CheckCircle2 className="h-6 w-6 text-white" />
              </div>
              <h2 className="text-2xl font-black mb-1">Pre-Booking Secured!</h2>
              <p className="text-xs text-white/95">Order #{currentOrder.id} • Verified Paid</p>
            </div>

            <div className="p-8 text-center">
              <p className="text-sm text-textSecondary max-w-sm mx-auto mb-6">
                Your order is reserved and sent to preparation. Show this QR code to the canteen staff at pickup.
              </p>

              {/* QR Code display with looping background animation for anti-spoofing */}
              <div className="relative w-64 h-64 mx-auto p-4 rounded-3xl shadow-md border border-orange-500/10 flex items-center justify-center overflow-hidden mb-6 animate-anti-spoof">
                {isExpired ? (
                  <div className="absolute inset-0 bg-white/90 backdrop-blur-sm flex flex-col items-center justify-center p-4 z-10">
                    <AlertTriangle className="h-8 w-8 text-red-500 mb-2" />
                    <p className="text-sm font-bold text-textMain">QR Code Expired</p>
                    <p className="text-xs text-textSecondary mb-4">For security, QR tokens rotate every 5 minutes.</p>
                    <button
                      onClick={handleRefreshQR}
                      className="flex items-center space-x-1.5 bg-primary hover:bg-primaryHover text-white text-xs font-bold py-2.5 px-4 rounded-xl transition-all shadow active:scale-95"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>REFRESH QR</span>
                    </button>
                  </div>
                ) : (
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(qrToken)}`}
                    alt="Pickup QR Code"
                    className="w-full h-full object-contain rounded-2xl bg-white p-2 shadow-inner z-10"
                  />
                )}
              </div>

              {/* Countdown Timer */}
              {!isExpired && (
                <div className="mb-8">
                  <div className="inline-flex items-center space-x-1.5 text-xs font-extrabold text-primary bg-orange-50 border border-orange-100 px-3.5 py-1.5 rounded-full">
                    <Clock className="h-3.5 w-3.5 animate-pulse" />
                    <span>SECURE QR EXPIRES IN: {formattedTimer}</span>
                  </div>
                </div>
              )}

              {/* Order Receipt */}
              <div className="bg-surface rounded-xl p-4 text-left max-w-md mx-auto mb-8 border border-gray-100">
                <h3 className="text-xs font-black text-textMain uppercase tracking-wider mb-2">Order Summary</h3>
                <div className="space-y-1.5">
                  {currentOrder.items.map(item => (
                    <div key={item.id} className="flex justify-between text-xs text-textSecondary">
                      <span>{item.name} × {item.quantity}</span>
                      <span>₹{item.price * item.quantity}</span>
                    </div>
                  ))}
                  <hr className="border-gray-200/60 my-2" />
                  <div className="flex justify-between text-sm font-bold text-textMain">
                    <span>Total Paid (inc. markup):</span>
                    <span>₹{currentOrder.total}</span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => {
                  setOrderPlaced(false);
                  setCurrentOrder(null);
                  setOrderData({ customerName: '', phone: '', upiId: '' });
                }}
                className="text-primary hover:text-primaryHover font-bold text-sm transition-colors border-b border-primary hover:border-primaryHover"
              >
                Order More / Go Back
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-lg shadow-md p-8 text-center">
            <ShoppingBag className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-textMain mb-2">Your cart is empty</h2>
            <p className="text-textSecondary">Add some delicious items from our menu!</p>
          </div>
        </div>
      </div>
    );
  }

  const baseTotal = getTotal();
  const markupAmount = Math.round(baseTotal * 0.02);
  const checkoutTotal = baseTotal + markupAmount;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-textMain mb-8">Your Cart</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-md">
              {cart.map(item => (
                <div key={item.id} className="p-6 border-b border-gray-200 last:border-b-0">
                  <div className="flex items-center space-x-4">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-16 h-16 rounded-lg object-cover"
                    />
                    
                    <div className="flex-1">
                      <h3 className="font-semibold text-textMain">{item.name}</h3>
                      <p className="text-textSecondary text-sm">₹{item.price}</p>
                    </div>

                    <div className="flex items-center space-x-3">
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="p-1 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      
                      <span className="font-medium w-8 text-center">{item.quantity}</span>
                      
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="p-1 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                      
                      <button
                        onClick={() => removeFromCart(item.id)}
                        className="p-2 text-red-500 hover:bg-red-50 rounded-full transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="font-semibold text-textMain">
                      ₹{item.price * item.quantity}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-md p-6 sticky top-24">
              <h2 className="text-xl font-bold text-textMain mb-4">Order Summary</h2>
              
              <div className="space-y-3 mb-6">
                {cart.map(item => (
                  <div key={item.id} className="flex justify-between text-sm text-textSecondary">
                    <span>{item.name} × {item.quantity}</span>
                    <span>₹{item.price * item.quantity}</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-gray-200 pt-4 mb-6">
                <div className="flex justify-between text-sm text-textSecondary mb-1.5">
                  <span>Subtotal</span>
                  <span>₹{baseTotal}</span>
                </div>
                <div className="flex justify-between text-xs text-textSecondary mb-3">
                  <span>Convenience Markup (~2%)</span>
                  <span>₹{markupAmount}</span>
                </div>
                <hr className="border-gray-100 my-2" />
                <div className="flex justify-between font-bold text-lg text-textMain">
                  <span>Total Amount</span>
                  <span>₹{checkoutTotal}</span>
                </div>
              </div>

              <button
                onClick={() => setShowOrderForm(true)}
                className="w-full bg-primary hover:bg-primaryHover text-white font-medium py-3 rounded-lg transition-colors"
              >
                Place Order
              </button>
            </div>
          </div>
        </div>

        {/* Order Details Form Modal */}
        {showOrderForm && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
            <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
              <h2 className="text-xl font-bold text-textMain mb-4">Order Details</h2>
              
              <form onSubmit={handlePlaceOrder} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-textSecondary mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    name="customerName"
                    value={orderData.customerName}
                    onChange={handleInputChange}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-textSecondary mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={orderData.phone}
                    onChange={handleInputChange}
                    pattern="[0-9]{10}"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
                    placeholder="10-digit phone number"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-textSecondary mb-1">
                    UPI ID
                  </label>
                  <input
                    type="text"
                    name="upiId"
                    value={orderData.upiId}
                    onChange={handleInputChange}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
                    placeholder="yourname@upi"
                    required
                  />
                </div>

                <div className="border-t border-gray-200 pt-4">
                  <div className="flex justify-between font-bold text-lg mb-4 text-textMain">
                    <span>Total Amount</span>
                    <span>₹{checkoutTotal}</span>
                  </div>
                </div>

                <div className="flex space-x-3">
                  <button
                    type="button"
                    onClick={() => setShowOrderForm(false)}
                    disabled={isSubmitting}
                    className="flex-1 bg-gray-200 hover:bg-gray-300 text-textSecondary font-medium py-3 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`flex-1 font-medium py-3 rounded-lg transition-colors ${
                      isSubmitting 
                        ? 'bg-gray-400 cursor-not-allowed' 
                        : 'bg-primary hover:bg-primaryHover'
                    } text-white`}
                  >
                    {isSubmitting ? 'Placing Order...' : 'Confirm Order'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Glassmorphic Razorpay Webhook Verification Overlay */}
        {showPaymentModal && currentOrder && paymentStep === 'verifying' && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
            <div className="bg-white/85 backdrop-blur-md border border-primary/20 rounded-2xl shadow-2xl p-6 w-full max-w-md relative overflow-hidden text-center">
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-primary to-primaryHover animate-pulse" />
              
              <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <h2 className="text-lg font-black text-textMain mb-1">Verifying Transaction...</h2>
              <p className="text-xs text-textSecondary px-4 leading-relaxed mb-4">
                Razorpay payment successful. Waiting for secure server-to-server webhook confirmation to register your order.
              </p>
              <div className="bg-surface rounded-xl p-3 border border-gray-250/20 text-left max-w-xs mx-auto">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-textSecondary">Order ID:</span>
                  <span className="font-semibold text-textMain">#{currentOrder.id}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-textSecondary">Amount Paid:</span>
                  <span className="font-bold text-primary">₹{currentOrder.total}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CartPage;