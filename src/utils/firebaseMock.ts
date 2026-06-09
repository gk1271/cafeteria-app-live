import { Order, CartItem } from '../types';
import { db, storage } from './firebase';
import { 
  collection, 
  doc, 
  setDoc, 
  getDoc,
  getDocs,
  updateDoc, 
  onSnapshot as firestoreOnSnapshot,
  query, 
  orderBy,
  serverTimestamp 
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

type OrderListener = (order: Order | null) => void;

// Custom lightweight signature helper to simulate HMAC-SHA256
const SECRET_KEY = 'asiet_canteen_super_secret_hmac_key';

function computeHMAC(message: string): string {
  let hash = 0;
  const combined = message + SECRET_KEY;
  for (let i = 0; i < combined.length; i++) {
    const char = combined.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash).toString(16).toUpperCase();
}

/**
 * Generates an encrypted token string for the QR code.
 * Format: canteen-order:orderId:expiryTime:signature
 */
export const generateQRToken = (orderId: string, expiryMinutes = 5): string => {
  const expiryTime = Date.now() + expiryMinutes * 60 * 1000;
  const rawData = `${orderId}:${expiryTime}`;
  const signature = computeHMAC(rawData);
  return `canteen-order:${orderId}:${expiryTime}:${signature}`;
};

/**
 * Validates the QR code token's cryptographic signature and expiration.
 */
export const verifyQRToken = (token: string): { valid: boolean; orderId?: string; error?: string } => {
  if (!token.startsWith('canteen-order:')) {
    return { valid: false, error: 'Invalid QR format' };
  }

  const parts = token.split(':');
  if (parts.length !== 4) {
    return { valid: false, error: 'Malformed QR token' };
  }

  const [_, orderId, expiryTimeStr, signature] = parts;
  const expiryTime = parseInt(expiryTimeStr, 10);

  // Check Expiration
  if (isNaN(expiryTime) || Date.now() > expiryTime) {
    return { valid: false, error: 'QR Code has expired' };
  }

  // Verify Signature
  const expectedData = `${orderId}:${expiryTime}`;
  const expectedSignature = computeHMAC(expectedData);
  if (signature !== expectedSignature) {
    return { valid: false, error: 'Cryptographic signature mismatch (Spoofing detected)' };
  }

  return { valid: true, orderId };
};

/**
 * Subscribes to updates for a specific order strictly in Firestore (onSnapshot)
 */
export const onSnapshot = (orderId: string, callback: OrderListener): (() => void) => {
  const docRef = doc(db, 'orders', orderId);
  return firestoreOnSnapshot(docRef, (snapshot) => {
    if (snapshot.exists()) {
      const data = snapshot.data();
      let timestamp = new Date();
      if (data.timestamp && typeof data.timestamp.toDate === 'function') {
        timestamp = data.timestamp.toDate();
      } else if (data.timestamp) {
        timestamp = new Date(data.timestamp);
      }
      callback({
        ...data,
        id: snapshot.id,
        timestamp
      } as Order);
    } else {
      callback(null);
    }
  }, (error) => {
    console.error('Firestore subscription error:', error);
  });
};

/**
 * Creates an order strictly in Firestore
 */
export const createOrderInFirestore = async (orderData: Omit<Order, 'status' | 'isPaid' | 'timestamp'>): Promise<Order> => {
  try {
    const orderDocRef = doc(db, 'orders', orderData.id);
    const newOrder = {
      ...orderData,
      timestamp: serverTimestamp(),
      status: 'pending' as const,
      isPaid: false
    };
    await setDoc(orderDocRef, newOrder);
    return {
      ...orderData,
      timestamp: new Date(),
      status: 'pending' as const,
      isPaid: false
    };
  } catch (error) {
    console.error('Failed to create order in Firestore:', error);
    throw error;
  }
};

/**
 * Updates order status on the server strictly in Firestore
 */
export const updateOrderStatusServer = async (orderId: string, status: Order['status'], isPaid?: boolean): Promise<void> => {
  try {
    const docRef = doc(db, 'orders', orderId);
    const updatePayload: any = { status };
    if (isPaid !== undefined) {
      updatePayload.isPaid = isPaid;
    }
    await updateDoc(docRef, updatePayload);
    console.log(`[Firebase] Successfully updated order ${orderId} status to '${status}' in Firestore`);
  } catch (error) {
    console.error(`[Firebase] Error updating status for order ${orderId}:`, error);
    throw error;
  }
};

/**
 * Fetches all orders asynchronously strictly from Firestore
 */
export const getOrdersAsync = async (): Promise<Order[]> => {
  try {
    const q = query(collection(db, 'orders'), orderBy('timestamp', 'desc'));
    const querySnapshot = await getDocs(q);
    const list: Order[] = [];
    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      let timestamp = new Date();
      if (data.timestamp && typeof data.timestamp.toDate === 'function') {
        timestamp = data.timestamp.toDate();
      } else if (data.timestamp) {
        timestamp = new Date(data.timestamp);
      }
      list.push({
        ...data,
        id: docSnap.id,
        timestamp
      } as Order);
    });
    return list;
  } catch (error) {
    console.error('Failed to get orders from Firestore:', error);
    return [];
  }
};

/**
 * Simulates a server-to-server webhook callback from a Payment Gateway (Razorpay).
 */
export const simulatePaymentWebhook = (orderId: string): void => {
  console.log(`[Webhook Server] Received payment confirmation webhook for order ${orderId}`);
  setTimeout(async () => {
    await updateOrderStatusServer(orderId, 'paid', true);
    console.log(`[Webhook Server] Successfully processed payment webhook. Order ${orderId} marked as PAID.`);
  }, 1500);
};

/**
 * Simulates verification and handover logic on scan (strictly in Firestore)
 */
export const processScannerVerification = async (token: string): Promise<{ success: boolean; message: string; order?: Order }> => {
  const verification = verifyQRToken(token);
  if (!verification.valid || !verification.orderId) {
    return { success: false, message: verification.error || 'Verification failed' };
  }

  try {
    const docRef = doc(db, 'orders', verification.orderId);
    const docSnap = await getDoc(docRef);
    if (!docSnap.exists()) {
      return { success: false, message: 'Order not found in Firestore database' };
    }

    const orderData = docSnap.data();
    if (orderData.status === 'completed') {
      return { success: false, message: 'Food has already been claimed! (Double-claim warning)' };
    }

    if (!orderData.isPaid) {
      return { success: false, message: 'Order has not been paid yet' };
    }

    // Transition to completed in Firestore
    await updateDoc(docRef, { status: 'completed' });
    
    let timestamp = new Date();
    if (orderData.timestamp && typeof orderData.timestamp.toDate === 'function') {
      timestamp = orderData.timestamp.toDate();
    } else if (orderData.timestamp) {
      timestamp = new Date(orderData.timestamp);
    }

    const completedOrder = {
      ...orderData,
      id: docSnap.id,
      status: 'completed' as const,
      timestamp
    } as Order;

    return { success: true, message: 'Food Handover Verified Successfully!', order: completedOrder };
  } catch (error) {
    console.error('Failed verification in Firestore:', error);
    return { success: false, message: 'Database transaction error during verification' };
  }
};

/**
 * Uploads a menu image to Firebase Storage and returns the public download URL.
 */
export const uploadMenuImage = async (file: File): Promise<string> => {
  try {
    const storageRef = ref(storage, `menu_images/${Date.now()}_${file.name}`);
    await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(storageRef);
    return downloadURL;
  } catch (error) {
    console.error('Error uploading image to Firebase Storage:', error);
    throw error;
  }
};
