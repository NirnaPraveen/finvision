import { Timestamp } from './firebase';

export interface UserProfile {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  currency: string;
  createdAt: Timestamp;
}

export interface Transaction {
  id?: string;
  uid: string;
  amount: number;
  category: string;
  type: 'income' | 'expense';
  description?: string;
  date: Timestamp;
  createdAt: Timestamp;
}

export interface Budget {
  id?: string;
  uid: string;
  category: string;
  limit: number;
  month: string; // YYYY-MM
  createdAt: Timestamp;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}
