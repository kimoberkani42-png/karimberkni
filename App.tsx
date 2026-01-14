
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ROOMS as INITIAL_ROOMS, HOTEL_INFO, MEAL_PRICES } from './constants';
import { Booking, Language, MealPlan, Room, Review } from './types';
import RoomCard from './components/RoomCard';
import ChatWidget from './components/ChatWidget';
import { translations } from './translations';

const STORAGE_KEY = 'el_sindibad_bookings';

const FOOD_ITEMS = [
  {
    name: "Traditional Couscous",
    image: "https://images.unsplash.com/photo-1541518763669-27fef04b14ea?auto=format&fit=crop&q=80&w=800",
    desc: "Authentic steamed semolina with seasonal vegetables and tender lamb."
  },
  {
    name: "Fragrant Chorba",
    image: "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&q=80&w=800",
    desc: "A rich, spicy tomato-based soup with vermicelli and fresh mountain herbs."
  },
  {
    name: "Crispy Bourek",
    image: "https://images.unsplash.com/photo-1606331107771-e3b940b16c2e?auto=format&fit=crop&q=80&w=800",
    desc: "Golden-fried delicate pastry filled with spiced minced meat and cheese."
  },
  {
    name: "Algerian Mint Tea",
    image: "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&q=80&w=800",
    desc: "Freshly brewed mint tea served with traditional honey-soaked almond sweets."
  }
];

const App: React.FC = () => {
  const [language, setLanguage] = useState<Language>('en');
  const [rooms, setRooms] = useState<Room[]>(INITIAL_ROOMS);
  const [isChatOpen, setIsChatOpen] = useState(false);
  
  const [bookings, setBookings] = useState<Booking[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.error("Storage error:", e);
      return [];
    }
  });

  const [showBookings, setShowBookings] = useState(false);
  const [activePaymentBooking, setActivePaymentBooking] = useState<Booking | null>(null);
  const [isPaying, setIsPaying] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'cash' | 'transfer'>('card');
  
  const heroRef = useRef<HTMLElement>(null);
  const diningRef = useRef<HTMLElement>(null);
  const roomsSectionRef = useRef<HTMLElement>(null);
  const footerRef = useRef<HTMLElement>(null);

  const t = translations[language];

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
    } catch (e) {
      console.error("Save error:", e);
    }
  }, [bookings]);

  useEffect(() => {
    document.documentElement.dir = t.dir;
    document.documentElement.lang = language;
  }, [language, t.dir]);

  const { activeBookings, pastBookings } = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    return bookings.reduce(
      (acc, b) => {
        const checkOutDate = new Date(b.checkOut);
        if (checkOutDate < now) {
          acc.pastBookings.push(b);
        } else {
          acc.activeBookings.push(b);
        }
        return acc;
      },
      { activeBookings: [] as Booking[], pastBookings: [] as Booking[] }
    );
  }, [bookings]);

  const handleScrollTo = (ref: React.RefObject<HTMLElement | null>) => {
    if (ref.current) {
      ref.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleClearHistory = () => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    setBookings(prev => prev.filter(b => new Date(b.checkOut) >= now));
  };

  const handleAddReview = (roomId: string, reviewData: Omit<Review, 'id' | 'date'>) => {
    setRooms(prevRooms => prevRooms.map(room => {
      if (room.id === roomId) {
        const newReview: Review = {
          ...reviewData,
          id: Math.random().toString(36).substr(2, 9),
          date: new Date().toISOString().split('T')[0]
        };
        return {
          ...room,
          reviews: [...room.reviews, newReview]
        };
      }
      return room;
    }));
  };

  const handleNewBooking = (data: any) => {
    const requestedName = (data.roomType || "").toLowerCase();
    
    const room = rooms.find(r => r.name.toLowerCase() === requestedName) || 
                 rooms.find(r => r.id.toLowerCase() === requestedName) ||
                 rooms.find(r => r.name.toLowerCase().includes(requestedName)) ||
                 rooms.find(r => requestedName.includes(r.name.toLowerCase())) ||
                 rooms[0];
                 
    const checkIn = new Date(data.checkIn);
    const checkOut = new Date(data.checkOut);
    
    let calculatedNights = 1;
    if (!isNaN(checkIn.getTime()) && !isNaN(checkOut.getTime())) {
      const diffTime = checkOut.getTime() - checkIn.getTime();
      calculatedNights = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
    }

    const mealPlan: MealPlan = (data.mealPlan as MealPlan) || 'none';
    const mealAddon = MEAL_PRICES[mealPlan] || 0;
    
    const newBooking: Booking = {
      id: Math.random().toString(36).substr(2, 9),
      roomName: room.name,
      guestName: data.guestName,
      idNumber: data.idNumber || 'TBD at arrival',
      checkIn: data.checkIn,
      checkOut: data.checkOut,
      roomPricePerNight: room.price,
      mealPricePerNight: mealAddon,
      nights: calculatedNights,
      totalPrice: (room.price + mealAddon) * calculatedNights,
      status: 'confirmed',
      paymentStatus: 'pending',
      mealPlan
    };
    
    setBookings(prev => [newBooking, ...prev]);
    setShowBookings(true);
  };

  const handlePaymentSubmit = () => {
    if (!activePaymentBooking) return;
    setIsPaying(true);
    setTimeout(() => {
      setBookings(prev => prev.map(b => 
        b.id === activePaymentBooking.id 
          ? { ...b, paymentStatus: paymentMethod === 'cash' ? 'on_arrival' : 'paid', paymentMethod } 
          : b
      ));
      setIsPaying(false);
      setActivePaymentBooking(null);
    }, 1200);
  };

  return (
    <div className={`min-h-screen flex flex-col bg-slate-50`} dir={t.dir}>
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-100 px-6 py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => handleScrollTo(heroRef)}>
            <div className="w-10 h-10 bg-emerald-700 rounded-lg flex items-center justify-center text-white">
              <i className="fa-solid fa-hotel text-xl"></i>
            </div>
            <div className={t.dir === 'rtl' ? 'text-right' : 'text-left'}>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 uppercase">EL SINDIBAD</h1>
              <p className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-medium">Hotel • Oum El Bouaghi</p>
            </div>
          </div>
          
          <nav className="hidden md:flex gap-8 text-sm font-medium text-slate-600">
            <button onClick={() => handleScrollTo(heroRef)} className="hover:text-emerald-700 transition-colors uppercase tracking-wider text-[11px] font-bold">{t.welcome}</button>
            <button onClick={() => handleScrollTo(roomsSectionRef)} className="hover:text-emerald-700 transition-colors uppercase tracking-wider text-[11px] font-bold">{t.rooms}</button>
            <button onClick={() => handleScrollTo(diningRef)} className="hover:text-emerald-700 transition-colors uppercase tracking-wider text-[11px] font-bold">{t.dining}</button>
            <button onClick={() => handleScrollTo(footerRef)} className="hover:text-emerald-700 transition-colors uppercase tracking-wider text-[11px] font-bold">{t.contact}</button>
          </nav>

          <div className="flex gap-4 items-center">
            <div className="flex items-center bg-slate-100 p-1 rounded-full gap-1 border border-slate-200">
              {(['en', 'ar', 'fr'] as Language[]).map((lang) => (
                <button
                  key={lang}
                  onClick={() => setLanguage(lang)}
                  className={`px-2.5 py-1 text-[10px] font-bold rounded-full transition-all uppercase ${
                    language === lang ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>

            <button 
              onClick={() => setShowBookings(!showBookings)}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors relative"
              aria-label="View reservations"
            >
              <i className="fa-solid fa-suitcase"></i>
              {bookings.length > 0 && (
                <span className={`absolute -top-1 ${t.dir === 'rtl' ? '-left-1' : '-right-1'} w-4 h-4 bg-emerald-500 text-white text-[10px] flex items-center justify-center rounded-full border-2 border-white`}>
                  {bookings.length}
                </span>
              )}
            </button>
            <button 
              onClick={() => setIsChatOpen(true)}
              className="bg-emerald-700 text-white px-6 py-2.5 rounded-full text-sm font-semibold hover:bg-emerald-800 transition-all shadow-md hidden sm:block"
            >
              {t.bookNow}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section ref={heroRef} className="relative h-[85vh] overflow-hidden">
          <img 
            src="https://images.unsplash.com/photo-1551882547-ff43c639f675?auto=format&fit=crop&q=80&w=2000" 
            onError={(e) => { e.currentTarget.src = "https://images.unsplash.com/photo-1445019980597-93fa8acb246c?auto=format&fit=crop&q=80&w=2000"; }}
            className="w-full h-full object-cover brightness-[0.5] scale-100 transition-transform duration-[10s]"
            alt="El Sindibad Hotel Building"
          />
          <div className="absolute inset-0 bg-slate-900/10 flex items-center justify-center p-6 text-center">
            <div className="max-w-4xl text-white space-y-8">
              <div className="inline-block px-4 py-1.5 border border-white/30 rounded-full backdrop-blur-md mb-4 animate-in fade-in slide-in-from-top-4 duration-1000">
                <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-emerald-300">ESTABLISHED 2005</p>
              </div>
              <h2 className="text-5xl md:text-8xl font-bold font-serif leading-tight drop-shadow-2xl animate-in fade-in slide-in-from-bottom-6 duration-1000 delay-200">{t.heroTitle}</h2>
              <p className="text-lg md:text-2xl font-light opacity-90 drop-shadow-lg max-w-2xl mx-auto italic animate-in fade-in duration-1000 delay-500">{t.heroSub}</p>
              <div className="pt-10 flex flex-col sm:flex-row gap-4 justify-center items-center animate-in fade-in zoom-in-95 duration-1000 delay-700">
                <button onClick={() => setIsChatOpen(true)} className="px-12 py-4 bg-emerald-700 text-white rounded-full font-bold hover:bg-emerald-800 transition-all shadow-2xl hover:scale-105 active:scale-95">{t.bookNow}</button>
                <button onClick={() => handleScrollTo(diningRef)} className="px-12 py-4 bg-white/10 backdrop-blur-xl border border-white/20 text-white rounded-full font-bold hover:bg-white/20 transition-all shadow-xl">{t.diningTitle}</button>
              </div>
            </div>
          </div>
        </section>

        <section ref={roomsSectionRef} id="rooms" className="max-w-7xl mx-auto px-6 py-24 scroll-mt-20">
          <div className="text-center mb-16">
            <h3 className="text-sm font-bold uppercase tracking-[0.3em] text-emerald-700 mb-3">{t.ourAccommodations}</h3>
            <h2 className="text-4xl md:text-5xl font-serif text-slate-900 leading-tight">{t.affordableComfort}</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {rooms.map(room => (
              <RoomCard key={room.id} room={room} language={language} onAddReview={handleAddReview} />
            ))}
          </div>
        </section>

        <section ref={diningRef} className="bg-white py-24 px-6 scroll-mt-20 border-y border-slate-100">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-16">
              <h3 className="text-sm font-bold uppercase tracking-[0.3em] text-emerald-700 mb-3">{t.diningSub}</h3>
              <h2 className="text-4xl md:text-6xl font-serif text-slate-900">{t.diningTitle}</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
              {FOOD_ITEMS.map((food, idx) => (
                <div key={idx} className="group cursor-default">
                  <div className="relative h-72 rounded-3xl overflow-hidden mb-6 shadow-lg border border-slate-100 bg-slate-200">
                    <img src={food.image} alt={food.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-[1.5s]" loading="lazy" />
                    <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/80 via-slate-900/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-end p-8">
                      <p className="text-white text-sm leading-relaxed italic font-light drop-shadow-md">{food.desc}</p>
                    </div>
                  </div>
                  <h4 className="font-bold text-slate-900 text-xl mb-2 group-hover:text-emerald-700 transition-colors">{food.name}</h4>
                  <div className="w-10 h-1 bg-emerald-700 rounded-full transition-all group-hover:w-24"></div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Bookings Drawer */}
      {showBookings && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in" onClick={() => setShowBookings(false)}></div>
          <div className={`relative h-full w-full max-w-md bg-white shadow-2xl flex flex-col animate-in slide-in-from-right`}>
            <div className="p-8 flex justify-between items-center border-b border-slate-100">
              <h2 className="text-2xl font-serif font-bold text-slate-900">{t.hotelReservations}</h2>
              <button onClick={() => setShowBookings(false)} className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-900 transition-all">
                <i className="fa-solid fa-xmark text-xl"></i>
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-8 space-y-10 pb-24">
              {bookings.length === 0 ? (
                <div className="text-center text-slate-400 py-24">
                  <i className="fa-solid fa-calendar-xmark text-6xl mb-6 opacity-10"></i>
                  <p className="text-lg font-medium opacity-50">{t.noBookings}</p>
                </div>
              ) : (
                <>
                  {activeBookings.length > 0 && (
                    <div className="space-y-6">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
                        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-[0.2em]">{t.currentBookings}</h3>
                      </div>
                      {activeBookings.map(b => (
                        <BookingCard 
                          key={b.id} 
                          booking={b} 
                          t={t} 
                          onPay={() => setActivePaymentBooking(b)} 
                          isPast={false}
                        />
                      ))}
                    </div>
                  )}

                  {pastBookings.length > 0 && (
                    <div className="space-y-6">
                      <div className="flex justify-between items-center mb-2">
                        <div className="flex items-center gap-3">
                          <div className="w-2 h-2 rounded-full bg-slate-300"></div>
                          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em]">{t.pastBookings}</h3>
                        </div>
                        <button 
                          onClick={handleClearHistory}
                          className="text-[10px] font-bold text-rose-500 hover:text-rose-700 transition-colors uppercase tracking-widest border border-rose-100 px-3 py-1 rounded-full hover:bg-rose-50"
                        >
                          {t.clearHistory}
                        </button>
                      </div>
                      {pastBookings.map(b => (
                        <BookingCard 
                          key={b.id} 
                          booking={b} 
                          t={t} 
                          onPay={() => {}} 
                          isPast={true}
                        />
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {activePaymentBooking && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/70 backdrop-blur-md" onClick={() => !isPaying && setActivePaymentBooking(null)}></div>
          <div className="relative w-full max-w-md bg-white rounded-3xl p-8 shadow-2xl animate-in zoom-in-95">
            <h3 className="text-2xl font-serif font-bold mb-8 text-slate-900">{t.selectPayment}</h3>
            <div className="space-y-4 mb-10">
              {(['card', 'cash', 'transfer'] as const).map(m => (
                <button 
                  key={m} 
                  onClick={() => setPaymentMethod(m)} 
                  className={`w-full flex items-center justify-between p-5 rounded-2xl border-2 transition-all duration-200 ${
                    paymentMethod === m ? 'border-emerald-600 bg-emerald-50/50 shadow-sm' : 'border-slate-100 hover:border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-5">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${paymentMethod === m ? 'bg-emerald-600 text-white shadow-lg' : 'bg-slate-100 text-slate-400'}`}>
                      <i className={`fa-solid ${m === 'card' ? 'fa-credit-card' : m === 'cash' ? 'fa-money-bill-wave' : 'fa-building-columns'} text-lg`}></i>
                    </div>
                    <span className="font-bold text-slate-800 text-base">{(t as any)[m]}</span>
                  </div>
                  {paymentMethod === m && <i className="fa-solid fa-circle-check text-emerald-600 text-xl"></i>}
                </button>
              ))}
            </div>
            
            <div className="flex flex-col gap-4">
              <button 
                onClick={handlePaymentSubmit} 
                disabled={isPaying} 
                className="w-full py-5 bg-emerald-700 text-white rounded-2xl font-bold flex items-center justify-center gap-3 hover:bg-emerald-800 transition-all shadow-xl hover:translate-y-[-2px] disabled:translate-y-0 disabled:opacity-70"
              >
                {isPaying ? <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin"></div> : t.confirmPayment}
              </button>
              <p className="text-[11px] text-slate-400 text-center flex items-center justify-center gap-2 opacity-60">
                <i className="fa-solid fa-shield-halved text-emerald-600"></i>
                {t.paymentSecure}
              </p>
            </div>
          </div>
        </div>
      )}

      <ChatWidget 
        language={language} 
        onNewBooking={handleNewBooking} 
        onBookAnother={() => setIsChatOpen(true)} 
        isOpen={isChatOpen}
        onToggle={() => setIsChatOpen(!isChatOpen)}
      />
      <footer ref={footerRef} className="bg-slate-950 text-slate-400 py-24 px-8 scroll-mt-20">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-16">
          <div className="space-y-8">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-emerald-700 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-emerald-900/20">
                <i className="fa-solid fa-hotel text-2xl"></i>
              </div>
              <h2 className="text-3xl font-bold font-serif text-white tracking-tight">EL SINDIBAD</h2>
            </div>
            <p className="text-base leading-relaxed opacity-60 font-light">
              Elevating the standard of authentic Algerian hospitality in Oum El Bouaghi. A sanctuary of comfort, heritage, and modern service since 2005.
            </p>
            <div className="flex gap-4">
              {[ 'facebook', 'instagram', 'twitter' ].map(social => (
                <a key={social} href="#" className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center hover:bg-emerald-700 hover:text-white transition-all">
                  <i className={`fa-brands fa-${social}`}></i>
                </a>
              ))}
            </div>
          </div>
          
          <div className="space-y-8">
            <h3 className="text-white font-bold uppercase text-xs tracking-[0.3em]">{t.contact}</h3>
            <div className="space-y-6">
              <div className="flex items-start gap-4 group">
                <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center text-emerald-500 group-hover:bg-emerald-500 group-hover:text-white transition-all">
                  <i className="fa-solid fa-phone"></i>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-500 tracking-widest mb-1">Call Us</p>
                  <span className="font-bold text-white text-xl block">{HOTEL_INFO.contact}</span>
                </div>
              </div>
              <div className="flex items-start gap-4 group">
                <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center text-emerald-500 group-hover:bg-emerald-500 group-hover:text-white transition-all">
                  <i className="fa-solid fa-location-dot"></i>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-500 tracking-widest mb-1">Our Location</p>
                  <span className="text-sm opacity-80 leading-relaxed block">{HOTEL_INFO.location}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-8">
            <h3 className="text-white font-bold uppercase text-xs tracking-[0.3em]">Newsletter</h3>
            <p className="text-sm opacity-60">Subscribe for exclusive offers and cultural updates.</p>
            <div className="flex gap-2">
              <input type="email" placeholder="Email Address" className="flex-1 bg-slate-900 border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-600 transition-all outline-none" />
              <button className="bg-emerald-700 text-white px-4 py-3 rounded-xl hover:bg-emerald-800 transition-colors"><i className="fa-solid fa-paper-plane"></i></button>
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto mt-24 pt-10 border-t border-slate-900 text-center">
          <p className="text-[10px] uppercase tracking-[0.4em] opacity-30">
            © {new Date().getFullYear()} El Sindibad Hotel. Excellence in Hospitality.
          </p>
        </div>
      </footer>
    </div>
  );
};

const BookingCard: React.FC<{ 
  booking: Booking; 
  t: any; 
  onPay: () => void;
  isPast: boolean;
}> = ({ booking: b, t, onPay, isPast }) => {
  return (
    <div className={`p-6 border border-slate-100 rounded-3xl bg-white shadow-sm transition-all duration-300 ${isPast ? 'opacity-50 grayscale hover:opacity-100 hover:grayscale-0' : 'hover:shadow-md hover:translate-y-[-2px]'}`}>
      <div className="flex justify-between items-start mb-6">
        <div>
          <h4 className="font-bold text-slate-900 text-lg mb-1">{b.roomName}</h4>
          <p className="text-[10px] text-emerald-600 font-bold uppercase tracking-widest">ID: {b.id.toUpperCase()}</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <span className={`text-[9px] px-3 py-1 rounded-full font-bold uppercase tracking-wider ${
            isPast ? 'bg-slate-100 text-slate-400' : 'bg-emerald-50 text-emerald-700'
          }`}>
            {isPast ? t.statusCompleted : t.statusUpcoming}
          </span>
          <span className={`text-[9px] px-3 py-1 rounded-full font-bold uppercase tracking-wider ${
            b.paymentStatus === 'paid' ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700'
          }`}>
            {b.paymentStatus === 'paid' ? t.paid : t.pending}
          </span>
        </div>
      </div>
      
      <div className="text-sm text-slate-600 space-y-3 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400">
            <i className="fa-solid fa-user text-xs"></i>
          </div>
          <span className="font-bold text-slate-800">{b.guestName}</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400">
            <i className="fa-solid fa-calendar text-xs"></i>
          </div>
          <span className="font-medium">{b.checkIn} — {b.checkOut}</span>
        </div>
      </div>

      <div className="bg-slate-50 rounded-2xl p-5 space-y-3 border border-slate-100 mb-6">
        <div className="flex justify-between text-xs text-slate-500">
          <span>{t.roomPrice} ({b.nights} {t.nightsCount})</span>
          <span className="font-bold text-slate-800">{b.roomPricePerNight * b.nights} DZD</span>
        </div>
        {b.mealPricePerNight > 0 && (
          <div className="flex justify-between text-xs text-slate-500">
            <span>{t.mealPrice} ({t[b.mealPlan]})</span>
            <span className="font-bold text-slate-800">{b.mealPricePerNight * b.nights} DZD</span>
          </div>
        )}
        <div className="flex justify-between pt-4 border-t border-slate-200 mt-2">
          <span className="text-sm font-bold text-slate-900">{t.totalPrice}</span>
          <span className="text-lg font-black text-emerald-800">{b.totalPrice} DZD</span>
        </div>
      </div>

      {!isPast && b.paymentStatus === 'pending' && (
        <button 
          onClick={onPay} 
          className="w-full bg-emerald-700 text-white py-4 rounded-2xl text-sm font-bold hover:bg-emerald-800 transition-all shadow-lg active:scale-95 flex items-center justify-center gap-3"
        >
          <i className="fa-solid fa-credit-card"></i>
          {t.payNow}
        </button>
      )}
    </div>
  );
};

export default App;
