export interface ProductView {
  _id: string;
  name: string;
  price: number;
  originalPrice: number;
  image: string;
  images?: string[];
  description?: string;
  category: string;
  badge: string;
  rating: number;
  reviews: number;
  stock?: number | null;
}
export interface ReviewView {
  _id: string;
  customerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}
export interface CartItem {
  id: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
}
export interface Quote {
  items: CartItem[];
  subtotal: number;
  shipping: number;
  tax: number;
  discount: number;
  total: number;
  couponCode: string;
  coupon?: {
    discountType: "percent" | "flat";
    discountValue: number;
    minOrder: number;
  } | null;
}
export interface OrderView {
  orderId: string;
  userName: string;
  userEmail: string;
  address: string;
  items: CartItem[];
  total: number;
  subtotal?: number;
  shipping?: number;
  couponDiscount?: number;
  currency?: string;
  createdAt: string;
  status: string;
  paymentStatus?: string;
  paymentReconciliation?: string;
  deliveredAt?: string;
  trackingUrl?: string;
  refundStatus?: string;
  returnType?: string;
  history?: { status: string; at: string; note?: string }[];
}
