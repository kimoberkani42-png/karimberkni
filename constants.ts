
import { Room, HotelInfo } from './types';

export const HOTEL_INFO: HotelInfo = {
  name: "El Sindibad Hotel",
  location: "Boulevard de l'Indépendance, Oum El Bouaghi, Algeria",
  amenities: [
    "Authentic Algerian Cuisine",
    "Spacious Common Lounge",
    "Guided City Tours",
    "Secure Parking",
    "24/7 Front Desk",
    "High-Speed Wi-Fi",
    "Air Conditioning"
  ],
  contact: "0657770589"
};

export const MEAL_PRICES = {
  none: 0,
  breakfast: 500,
  half_board: 1800, // Breakfast + Dinner
  full_board: 3000  // Breakfast + Lunch + Dinner
};

export const ROOMS: Room[] = [
  {
    id: "standard-double",
    name: "Classic Double Room",
    description: "A tidy and comfortable space with a double bed. Features authentic decor and a quiet atmosphere for a restful night.",
    price: 4500,
    capacity: 2,
    image: "https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&q=80&w=1200",
    amenities: ["Double Bed", "Private Bathroom", "Television", "Wardrobe"],
    reviews: []
  },
  {
    id: "twin-executive",
    name: "Executive Twin Room",
    description: "Simple, clean, and professional. Features two separate beds and a workspace for guests visiting for business or leisure.",
    price: 4000,
    capacity: 2,
    image: "https://images.unsplash.com/photo-1560185007-cde436f6a4d0?auto=format&fit=crop&q=80&w=1200",
    amenities: ["Two Single Beds", "Work Desk", "Heater", "WiFi"],
    reviews: []
  },
  {
    id: "superior-double",
    name: "Superior Double Room",
    description: "A slightly more spacious room with warmer lighting and comfortable seating. Offers a pleasant view of the local city landscape.",
    price: 5200,
    capacity: 2,
    image: "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&q=80&w=1200",
    amenities: ["Large Double Bed", "Sitting Area", "City View", "Private Bath"],
    reviews: []
  },
  {
    id: "standard-triple",
    name: "Standard Triple Room",
    description: "Designed for families, this room is simple, practical, and focuses on providing a clean environment for everyone.",
    price: 5800,
    capacity: 3,
    image: "https://images.unsplash.com/photo-1595576508898-0ad5c879a061?auto=format&fit=crop&q=80&w=1200",
    amenities: ["Three Single Beds", "Storage", "Work Table", "Air Conditioning"],
    reviews: []
  },
  {
    id: "deluxe-single",
    name: "Deluxe Single Room",
    description: "A private sanctuary for the solo traveler. Cozy, clean, and equipped with everything needed for a short or long stay.",
    price: 4200,
    capacity: 1,
    image: "https://images.unsplash.com/photo-1505691938895-1758d7eaa511?auto=format&fit=crop&q=80&w=1200",
    amenities: ["Single Bed", "Private Shower", "Desk", "Quiet Room"],
    reviews: []
  },
  {
    id: "business-solo",
    name: "Business Solo Studio",
    description: "An efficient and modest layout focusing on the essentials. Great for workers and travelers on a budget.",
    price: 3500,
    capacity: 1,
    image: "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&q=80&w=1200",
    amenities: ["Single Bed", "High-Speed Internet", "Desk", "Shower"],
    reviews: []
  },
  {
    id: "budget-twin",
    name: "Budget Twin Room",
    description: "Our most humble and authentic room. Features simple furniture and tiled floors, perfect for a budget-friendly trip.",
    price: 3200,
    capacity: 2,
    image: "https://images.unsplash.com/photo-1555854816-802f1f26621f?auto=format&fit=crop&q=80&w=1200",
    amenities: ["Two Beds", "Clean Sheets", "WiFi", "Fan"],
    reviews: []
  }
];
