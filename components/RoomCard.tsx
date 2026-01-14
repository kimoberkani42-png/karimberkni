
import React, { useState } from 'react';
import { Room, Language, MealPlan, Review } from '../types';
import { translations } from '../translations';
import { MEAL_PRICES } from '../constants';

interface RoomCardProps {
  room: Room;
  language: Language;
  onAddReview: (roomId: string, review: Omit<Review, 'id' | 'date'>) => void;
}

const RoomCard: React.FC<RoomCardProps> = ({ room, language, onAddReview }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [reviewName, setReviewName] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const t = translations[language];

  const avgRating = room.reviews.length > 0
    ? (room.reviews.reduce((acc, r) => acc + r.rating, 0) / room.reviews.length).toFixed(1)
    : null;

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewName.trim() || !reviewComment.trim()) return;

    setIsSubmitting(true);
    // Simulate a small delay for better UX
    setTimeout(() => {
      onAddReview(room.id, {
        guestName: reviewName,
        rating: reviewRating,
        comment: reviewComment
      });
      setReviewName('');
      setReviewComment('');
      setReviewRating(5);
      setIsSubmitting(false);
    }, 600);
  };

  return (
    <>
      <div className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 border border-slate-100 group flex flex-col h-full">
        <div className="relative h-48 overflow-hidden">
          <img 
            src={room.image} 
            alt={room.name} 
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          <div className={`absolute top-3 ${t.dir === 'rtl' ? 'left-3' : 'right-3'} bg-white/95 backdrop-blur-sm px-2.5 py-1 rounded-full text-slate-900 font-bold text-xs shadow-sm border border-slate-100 flex items-center gap-1.5`}>
            {avgRating && (
              <span className="flex items-center text-amber-500">
                <i className="fa-solid fa-star text-[10px]"></i>
                <span className="ml-1 text-slate-900">{avgRating}</span>
              </span>
            )}
            <span className="text-slate-400">|</span>
            <span>{room.price} DZD</span>
          </div>
        </div>
        <div className="p-5 flex flex-col flex-1" dir={t.dir}>
          <div className="flex justify-between items-start mb-2">
            <h3 className="text-lg font-bold font-serif text-slate-800">{room.name}</h3>
            <div className="flex items-center text-slate-500 text-[10px] font-medium bg-slate-50 px-2 py-1 rounded">
              <i className={`fa-solid fa-user-group ${t.dir === 'rtl' ? 'ml-1.5' : 'mr-1.5'} text-emerald-600`}></i>
              {room.capacity}
            </div>
          </div>
          <p className="text-slate-500 text-xs mb-4 line-clamp-2 leading-relaxed">
            {room.description}
          </p>
          <div className="mt-auto">
            <button 
              onClick={() => setIsModalOpen(true)}
              className="w-full py-2.5 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-lg hover:bg-emerald-700 hover:text-white transition-all duration-200 border border-emerald-100"
            >
              {t.detailsAndBooking}
            </button>
          </div>
        </div>
      </div>

      {/* Detail Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300" 
            onClick={() => setIsModalOpen(false)}
          ></div>
          
          <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]" dir={t.dir}>
            <button 
              onClick={() => setIsModalOpen(false)}
              className={`absolute top-4 ${t.dir === 'rtl' ? 'left-4' : 'right-4'} z-10 w-8 h-8 flex items-center justify-center bg-white/80 hover:bg-white rounded-full text-slate-600 hover:text-slate-900 shadow-md transition-colors`}
            >
              <i className="fa-solid fa-xmark"></i>
            </button>

            <div className="flex-1 overflow-y-auto">
              <div className="h-64 sm:h-80 w-full overflow-hidden">
                <img src={room.image} alt={room.name} className="w-full h-full object-cover" />
              </div>

              <div className="p-6 sm:p-8">
                <div className="flex flex-wrap justify-between items-start gap-4 mb-6">
                  <div>
                    <h2 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 mb-1">{room.name}</h2>
                    <div className="flex items-center gap-3">
                      <p className="text-emerald-700 font-bold">{room.price} DZD <span className="text-slate-400 font-normal text-sm">{t.perNight}</span></p>
                      {avgRating && (
                        <div className="flex items-center gap-1.5 text-sm">
                          <div className="flex text-amber-400 text-xs">
                            {[...Array(5)].map((_, i) => (
                              <i key={i} className={`fa-solid fa-star ${i < Math.round(Number(avgRating)) ? 'text-amber-400' : 'text-slate-200'}`}></i>
                            ))}
                          </div>
                          <span className="font-bold text-slate-700">{avgRating}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-slate-500 bg-slate-50 px-4 py-2 rounded-xl">
                    <div className="flex items-center">
                      <i className={`fa-solid fa-user-group ${t.dir === 'rtl' ? 'ml-2' : 'mr-2'} text-emerald-600`}></i>
                      {room.capacity} {t.guests}
                    </div>
                  </div>
                </div>

                <div className="space-y-8">
                  <div>
                    <h4 className="text-[10px] uppercase tracking-widest font-bold text-slate-400 mb-2">{t.description}</h4>
                    <p className="text-slate-600 text-sm leading-relaxed">
                      {room.description}
                    </p>
                  </div>

                  <div>
                    <h4 className="text-[10px] uppercase tracking-widest font-bold text-slate-400 mb-3">{t.amenities}</h4>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-3">
                      {room.amenities.map((amenity, idx) => (
                        <div key={idx} className="flex items-center text-sm text-slate-600">
                          <i className={`fa-solid fa-check text-emerald-500 ${t.dir === 'rtl' ? 'ml-3' : 'mr-3'} text-[10px]`}></i>
                          {amenity}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Meal Options */}
                  <div className="bg-slate-50 rounded-xl p-5 border border-slate-100">
                    <h4 className="text-[10px] uppercase tracking-widest font-bold text-slate-400 mb-4">{t.selectMeals}</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {(['none', 'breakfast', 'half_board', 'full_board'] as MealPlan[]).map((plan) => (
                        <div key={plan} className="flex items-center justify-between p-3 bg-white rounded-lg border border-slate-200 text-xs shadow-sm">
                          <span className="text-slate-700 font-medium">{t[plan]}</span>
                          <span className="text-emerald-600 font-bold">+{MEAL_PRICES[plan]} DZD</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Booking Assistance Info */}
                  <div className="bg-emerald-50 rounded-xl p-5 border border-emerald-100">
                    <div className="flex gap-4 items-start">
                      <div className="w-10 h-10 rounded-full bg-emerald-700 text-white flex-shrink-0 flex items-center justify-center mt-1">
                        <i className="fa-solid fa-comment-dots text-sm"></i>
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-emerald-900 mb-1">{t.howToBook}</h4>
                        <p className="text-xs text-emerald-700 leading-relaxed">
                          {t.howToBookDesc}
                          <span className="italic block mt-1">"{t.bookPrompt} {room.name}"</span>
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Reviews Section */}
                  <div>
                    <div className="flex justify-between items-end mb-4 border-b border-slate-100 pb-2">
                      <h4 className="text-[10px] uppercase tracking-widest font-bold text-slate-400">{t.guestReviews}</h4>
                      {avgRating && (
                        <span className="text-[10px] text-slate-500">
                          {t.basedOn} {room.reviews.length} {t.reviews}
                        </span>
                      )}
                    </div>

                    {/* Add Review Form */}
                    <div className="mb-8 bg-slate-50 rounded-xl p-5 border border-slate-100">
                      <h5 className="text-xs font-bold text-slate-800 mb-4">{t.addReview}</h5>
                      <form onSubmit={handleSubmitReview} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 mb-1">{t.yourName}</label>
                            <input 
                              type="text" 
                              required
                              value={reviewName}
                              onChange={(e) => setReviewName(e.target.value)}
                              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 outline-none" 
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 mb-1">{t.rating}</label>
                            <div className="flex gap-2 py-1.5">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <button 
                                  key={star} 
                                  type="button"
                                  onClick={() => setReviewRating(star)}
                                  className={`text-lg transition-colors ${star <= reviewRating ? 'text-amber-400' : 'text-slate-200 hover:text-amber-200'}`}
                                >
                                  <i className="fa-solid fa-star"></i>
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 mb-1">{t.comment}</label>
                          <textarea 
                            required
                            rows={3}
                            value={reviewComment}
                            onChange={(e) => setReviewComment(e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 outline-none resize-none"
                          ></textarea>
                        </div>
                        <button 
                          type="submit"
                          disabled={isSubmitting}
                          className="px-6 py-2 bg-emerald-700 text-white text-xs font-bold rounded-lg hover:bg-emerald-800 transition-colors disabled:opacity-50"
                        >
                          {isSubmitting ? <i className="fa-solid fa-circle-notch animate-spin"></i> : t.submitReview}
                        </button>
                      </form>
                    </div>

                    {room.reviews.length === 0 ? (
                      <p className="text-slate-400 text-xs italic">{t.noReviews}</p>
                    ) : (
                      <div className="space-y-4">
                        {[...room.reviews].reverse().map((review) => (
                          <div key={review.id} className="bg-white rounded-xl border border-slate-100 p-4 shadow-sm">
                            <div className="flex justify-between items-start mb-2">
                              <div>
                                <h5 className="font-bold text-slate-800 text-sm">{review.guestName}</h5>
                                <p className="text-[10px] text-slate-400">{review.date}</p>
                              </div>
                              <div className="flex text-amber-400 text-[10px]">
                                {[...Array(5)].map((_, i) => (
                                  <i key={i} className={`fa-solid fa-star ${i < review.rating ? 'text-amber-400' : 'text-slate-200'}`}></i>
                                ))}
                              </div>
                            </div>
                            <p className="text-slate-600 text-sm italic leading-relaxed">
                              "{review.comment}"
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 bg-white border-t border-slate-100">
              <button 
                onClick={() => setIsModalOpen(false)}
                className="w-full py-3 bg-slate-900 text-white font-bold rounded-xl transition-colors text-sm hover:bg-slate-800"
              >
                {t.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default RoomCard;
