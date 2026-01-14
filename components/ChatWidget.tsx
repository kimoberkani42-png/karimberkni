
import React, { useState, useRef, useEffect } from 'react';
import { Message, Language } from '../types';
import { GeminiService } from '../services/geminiService';
import { translations } from '../translations';

interface ChatWidgetProps {
  language: Language;
  onNewBooking: (booking: any) => void;
  onBookAnother: () => void;
  isOpen: boolean;
  onToggle: () => void;
}

const ChatWidget: React.FC<ChatWidgetProps> = ({ language, onNewBooking, onBookAnother, isOpen, onToggle }) => {
  const [isVoiceEnabled, setIsVoiceEnabled] = useState(false);
  const [hasJustBooked, setHasJustBooked] = useState(false);
  const [sessionRating, setSessionRating] = useState<number | null>(null);
  const t = translations[language];
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const chatServiceRef = useRef<GeminiService | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Sync initial message and service with current language
  useEffect(() => {
    if (!chatServiceRef.current) {
      chatServiceRef.current = new GeminiService(language);
    } else {
      chatServiceRef.current.setLanguage(language);
    }

    // Reset messages to clear context when switching languages
    setMessages([
      { role: 'model', content: t.chatGreeting, timestamp: new Date() }
    ]);
    setHasJustBooked(false);
    setSessionRating(null);
  }, [language, t.chatGreeting]);

  // Robust auto-scroll logic that handles content changes inside messages
  const scrollToBottom = (instant = false) => {
    if (scrollRef.current) {
      const scrollContainer = scrollRef.current;
      // Using requestAnimationFrame ensures the scroll happens after the DOM has fully rendered the new content
      requestAnimationFrame(() => {
        scrollContainer.scrollTo({
          top: scrollContainer.scrollHeight,
          behavior: instant ? 'auto' : 'smooth'
        });
      });
    }
  };

  // Scroll on message updates (including streaming text)
  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Handle open state to ensure initial scroll
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => scrollToBottom(true), 50);
    }
  }, [isOpen]);

  const handleReset = () => {
    setMessages([{ role: 'model', content: t.chatGreeting, timestamp: new Date() }]);
    setSessionRating(null);
    setHasJustBooked(false);
    if (chatServiceRef.current) {
      chatServiceRef.current.stopSpeaking();
      chatServiceRef.current = new GeminiService(language);
    }
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userQuery = input.trim();
    setInput('');
    setHasJustBooked(false);
    
    const userMessage: Message = { role: 'user', content: userQuery, timestamp: new Date() };
    const modelMessagePlaceholder: Message = { role: 'model', content: "", timestamp: new Date() };
    
    setMessages(prev => [...prev, userMessage, modelMessagePlaceholder]);
    setIsLoading(true);

    if (chatServiceRef.current) {
      await chatServiceRef.current.sendMessageStream(
        userQuery, 
        (streamingText) => {
          setMessages(prev => {
            const updated = [...prev];
            if (updated.length > 0) {
              updated[updated.length - 1] = { 
                ...updated[updated.length - 1], 
                content: streamingText 
              };
            }
            return updated;
          });
        },
        (bookingData) => {
          onNewBooking(bookingData);
          setHasJustBooked(true);
        },
        isVoiceEnabled
      );
    }
    setIsLoading(false);
  };

  const handleToggleVoice = async () => {
    const nextVoiceState = !isVoiceEnabled;
    setIsVoiceEnabled(nextVoiceState);
    if (chatServiceRef.current) {
      if (!nextVoiceState) {
        chatServiceRef.current.stopSpeaking();
      } else {
        await chatServiceRef.current.ensureAudio();
        const voiceNote = language === 'ar' ? 'تم تفعيل الصوت' : (language === 'fr' ? 'Voix activée' : 'Voice enabled');
        chatServiceRef.current.speak(voiceNote);
      }
    }
  };

  return (
    <div className={`fixed bottom-6 ${language === 'ar' ? 'left-6' : 'right-6'} z-[60] flex flex-col items-end`}>
      {isOpen && (
        <div className="w-[calc(100vw-3rem)] sm:w-80 md:w-96 h-[550px] max-h-[80vh] bg-white rounded-3xl shadow-2xl border border-slate-200 mb-4 flex flex-col overflow-hidden animate-in slide-in-from-bottom-5">
          {/* Header */}
          <div className="bg-emerald-950 text-white p-5 flex justify-between items-center shrink-0" dir={t.dir}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                <i className="fa-solid fa-robot text-lg"></i>
              </div>
              <div>
                <h3 className="font-bold text-sm tracking-tight">{t.chatHeader}</h3>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span className="text-[10px] text-emerald-300 font-bold uppercase tracking-widest">{t.chatActive}</span>
                </div>
              </div>
            </div>
            <div className="flex gap-4 items-center">
              <button onClick={handleReset} className="text-slate-400 hover:text-white transition-colors" title="Reset Session">
                <i className="fa-solid fa-rotate-left text-sm"></i>
              </button>
              <button 
                onClick={handleToggleVoice} 
                className={`transition-colors ${isVoiceEnabled ? 'text-emerald-400' : 'text-slate-400 hover:text-white'}`}
              >
                <i className={`fa-solid ${isVoiceEnabled ? 'fa-volume-high' : 'fa-volume-xmark'} text-sm`}></i>
              </button>
              <button onClick={onToggle} className="hover:text-emerald-400 transition-colors">
                <i className="fa-solid fa-xmark text-lg"></i>
              </button>
            </div>
          </div>

          {/* Messages container - Scrollable */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-6 bg-slate-50/30 flex flex-col" dir={t.dir}>
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in duration-300`}>
                <div className={`max-w-[85%] p-4 rounded-2xl text-sm leading-relaxed shadow-sm whitespace-pre-wrap ${
                  msg.role === 'user' 
                    ? 'bg-emerald-800 text-white rounded-br-none rounded-tr-xl' 
                    : 'bg-white text-slate-700 border border-slate-100 rounded-bl-none rounded-tl-xl'
                }`}>
                  {msg.content || (
                    <div className="flex gap-1 py-1 px-2">
                      <span className="w-1 h-1 bg-slate-300 rounded-full animate-bounce"></span>
                      <span className="w-1 h-1 bg-slate-300 rounded-full animate-bounce delay-100"></span>
                      <span className="w-1 h-1 bg-slate-300 rounded-full animate-bounce delay-200"></span>
                    </div>
                  )}
                </div>
              </div>
            ))}
            
            {hasJustBooked && (
              <div className="flex justify-center animate-in zoom-in py-4">
                <button 
                  onClick={() => { onToggle(); onBookAnother(); }} 
                  className="bg-emerald-700 text-white px-8 py-3 rounded-full text-xs font-bold shadow-xl hover:bg-emerald-800 hover:scale-105 transition-all flex items-center gap-2"
                >
                  <i className="fa-solid fa-plus"></i>
                  {t.bookAnother}
                </button>
              </div>
            )}

            {!isLoading && messages.length > 1 && sessionRating === null && (
              <div className="text-center pt-8 opacity-60 hover:opacity-100 transition-opacity">
                <p className="text-[10px] text-slate-400 uppercase tracking-[0.2em] font-bold mb-3">{t.rateChat}</p>
                <div className="flex justify-center gap-3">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button 
                      key={star} 
                      onClick={() => setSessionRating(star)}
                      className="text-slate-200 hover:text-amber-400 transition-all text-xl"
                    >
                      <i className="fa-solid fa-star"></i>
                    </button>
                  ))}
                </div>
              </div>
            )}
            
            {sessionRating && (
              <div className="text-center animate-in fade-in py-4">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-emerald-50 text-emerald-700 rounded-full text-[10px] font-bold">
                  <i className="fa-solid fa-check-circle"></i>
                  {t.chatRatingThanks}
                </div>
              </div>
            )}
          </div>

          {/* Footer - Fixed at bottom */}
          <div className="p-5 bg-white border-t border-slate-100 shrink-0" dir={t.dir}>
            <div className="flex gap-3">
              <input 
                type="text" 
                value={input} 
                onChange={(e) => setInput(e.target.value)} 
                onKeyDown={(e) => e.key === 'Enter' && handleSend()} 
                placeholder={t.askAnything} 
                className={`flex-1 px-5 py-3 bg-slate-100 rounded-2xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none transition-all placeholder:text-slate-400 ${t.dir === 'rtl' ? 'text-right' : 'text-left'}`}
              />
              <button 
                onClick={handleSend} 
                disabled={isLoading || !input.trim()} 
                className="w-12 h-12 rounded-2xl bg-emerald-900 text-white flex items-center justify-center hover:bg-emerald-700 transition-all disabled:opacity-30 disabled:cursor-not-allowed shadow-lg active:scale-95"
              >
                <i className={`fa-solid fa-paper-plane text-sm ${t.dir === 'rtl' ? 'rotate-180' : ''}`}></i>
              </button>
            </div>
          </div>
        </div>
      )}

      <button 
        onClick={onToggle} 
        className={`w-16 h-16 rounded-full bg-emerald-700 text-white shadow-2xl flex items-center justify-center hover:scale-110 active:scale-90 transition-all ${isOpen ? 'rotate-180' : ''}`}
      >
        <i className={`fa-solid ${isOpen ? 'fa-xmark' : 'fa-comment-dots'} text-2xl`}></i>
      </button>
    </div>
  );
};

export default ChatWidget;
