export type UserRole = 'user' | 'admin';

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  displayName?: string;
}

export type BookingStatus = 'pending' | 'approved' | 'rejected' | 'rescheduled' | 'cancelled';
export type PaymentStatus = 'unpaid' | 'pending_verification' | 'paid';

export interface Booking {
  id: string;
  userId: string;
  userName: string;
  pitchName: string;
  date: string;
  time: string;
  amount: number;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  receiptUrl?: string;
  adminNotes?: string;
  createdAt: any;
  updatedAt?: any;
}
