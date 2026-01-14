
export type Language = 'en' | 'ar' | 'fr';
export type MealPlan = 'none' | 'breakfast' | 'half_board' | 'full_board';

export interface Review {
  id: string;
  guestName: string;
  rating: number;
  comment: string;
  date: string;
}

export interface Room {
  id: string;
  name: string;
  description: string;
  price: number;
  capacity: number;
  image: string;
  amenities: string[];
  reviews: Review[];
}

export interface Booking {
  id: string;
  roomName: string;
  guestName: string;
  idNumber: string;
  checkIn: string;
  checkOut: string;
  totalPrice: number;
  roomPricePerNight: number;
  mealPricePerNight: number;
  nights: number;
  status: 'confirmed' | 'pending';
  paymentStatus: 'paid' | 'pending' | 'on_arrival';
  paymentMethod?: 'card' | 'cash' | 'transfer';
  mealPlan: MealPlan;
}

export interface Message {
  role: 'user' | 'model';
  content: string;
  timestamp: Date;
}

export interface HotelInfo {
  name: string;
  location: string;
  amenities: string[];
  contact: string;
}
