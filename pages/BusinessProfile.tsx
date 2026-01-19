import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import { MapPin, Phone, Globe, Instagram, MessageCircle, Star, Clock, AlertTriangle, CheckCircle, Share2, Facebook, Heart, Send, Loader2, Wifi, Car, Zap, Accessibility, Music, Coffee, X, ChevronLeft, ChevronRight, Eye } from 'lucide-react';

const AMENITY_ICONS: Record<string, any> = {
    "Wi-Fi": Wifi,
    "Estacionamento": Car,
    "Ar Condicionado": Zap,
    "Acessibilidade": Accessibility,
    "Pet Friendly": CheckCircle,
    "Música ao Vivo": Music,
    "Área Kids": CheckCircle,
    "Área Externa": Coffee
};

const WhatsAppIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} xmlns="http://www.w3.org/2000/svg">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
  </svg>
);

const BusinessProfile: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { businesses, isAuthenticated, user, toggleLike, likedBusinesses, reviews, fetchReviews, addReview, incrementView } = useStore();
  const business = businesses.find(b => b.id === id);
  
  const [isWritingReview, setIsWritingReview] = useState(false);
  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Lightbox State
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
      if (id) {
          fetchReviews(id);
          // Track real view
          incrementView(id);
      }
  }, [id]);

  // Keyboard navigation for Lightbox
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        if (lightboxIndex === null || !business?.gallery) return;
        
        if (e.key === 'Escape') setLightboxIndex(null);
        if (e.key === 'ArrowRight') navigateLightbox(1);
        if (e.key === 'ArrowLeft') navigateLightbox(-1);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex, business]);

  if (!business) return <div className="text-center py-40 text-slate-400">Estabelecimento não encontrado.</div>;

  const isLiked = likedBusinesses.has(business.id);
  const isPremium = business.plan === 'premium';
  
  // Features Access Control
  const showRichInfo = business.plan === 'professional' || business.plan === 'premium';
  const showReviews = business.plan === 'professional' || business.plan === 'premium';

  const handleWriteReviewClick = () => {
    if (!isAuthenticated) {
        navigate(`/login?redirect=${encodeURIComponent(window.location.pathname)}`);
        return;
    }
    setIsWritingReview(!isWritingReview);
  };

  const handleLikeClick = () => {
      if (!isAuthenticated) {
        navigate(`/login?redirect=${encodeURIComponent(window.location.pathname)}`);
        return;
      }
      toggleLike(business.id);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
      e.preventDefault();
      setIsSubmitting(true);
      try {
        await addReview(business.id, reviewRating, reviewText);
        setIsWritingReview(false);
        setReviewText('');
        alert("Comentário enviado!");
      } catch (error) {
        alert("Erro ao enviar avaliação.");
      } finally {
        setIsSubmitting(false);
      }
  };

  const getMapEmbedUrl = () => {
    const query = encodeURIComponent(`${business.address_text}, ${business.city} - ${business.state}`);
    return `https://maps.google.com/maps?q=${query}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
  };

  const getGoogleMapsLink = () => {
      const query = encodeURIComponent(`${business.address_text}, ${business.city} - ${business.state}`);
      return `https://www.google.com/maps/search/?api=1&query=${query}`;
  };

  // --- Helper Functions for Links ---
  const getWhatsAppLink = (number: string) => {
      const cleanNumber = number.replace(/\D/g, '');
      return `https://wa.me/55${cleanNumber}`; // Assumes Brazil country code if not present, adjust as needed
  };

  const getInstagramLink = (handle: string) => {
      const cleanHandle = handle.replace('@', '').replace('https://instagram.com/', '').replace('instagram.com/', '').replace(/\/$/, '');
      return `https://instagram.com/${cleanHandle}`;
  };

  const getFacebookLink = (url: string) => {
      if (url.includes('facebook.com')) return url;
      return `https://facebook.com/${url}`;
  };
  
  const getWebsiteLink = (url: string) => {
      if (!url.startsWith('http')) return `https://${url}`;
      return url;
  };

  // --- Lightbox Functions ---
  const navigateLightbox = (direction: number) => {
      if (!business.gallery) return;
      setLightboxIndex((prev) => {
          if (prev === null) return null;
          const newIndex = prev + direction;
          if (newIndex < 0) return business.gallery!.length - 1;
          if (newIndex >= business.gallery!.length) return 0;
          return newIndex;
      });
  };

  return (
    <div className="bg-slate-50 min-h-screen pb-12 font-sans">
      
      {/* Lightbox Modal */}
      {lightboxIndex !== null && business.gallery && (
        <div className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center backdrop-blur-sm animate-in fade-in duration-200">
            <button 
                onClick={() => setLightboxIndex(null)}
                className="absolute top-4 right-4 text-white/70 hover:text-white bg-black/20 p-2 rounded-full hover:bg-white/10 transition-all"
            >
                <X className="w-8 h-8" />
            </button>

            <button 
                onClick={(e) => { e.stopPropagation(); navigateLightbox(-1); }}
                className="absolute left-4 text-white/70 hover:text-white bg-black/20 p-2 rounded-full hover:bg-white/10 transition-all hidden md:block"
            >
                <ChevronLeft className="w-10 h-10" />
            </button>

            <div className="max-w-5xl max-h-[85vh] px-4">
                <img 
                    src={business.gallery[lightboxIndex]} 
                    alt={`Galeria ${lightboxIndex + 1}`} 
                    className="max-w-full max-h-[85vh] object-contain rounded shadow-2xl"
                />
                <p className="text-center text-white/50 mt-4 text-sm font-medium">
                    {lightboxIndex + 1} de {business.gallery.length}
                </p>
            </div>

            <button 
                onClick={(e) => { e.stopPropagation(); navigateLightbox(1); }}
                className="absolute right-4 text-white/70 hover:text-white bg-black/20 p-2 rounded-full hover:bg-white/10 transition-all hidden md:block"
            >
                <ChevronRight className="w-10 h-10" />
            </button>
        </div>
      )}

      {/* Hero Section - Increased height to 440px on mobile for better spacing */}
      <div className="h-[440px] md:h-[500px] w-full relative">
        <img src={business.image_url} alt={business.name} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent"></div>
        
        {/* Buttons pushed down to top-28 (approx 112px) to clear the header completely */}
        <div className="absolute top-28 md:top-36 right-4 md:right-8 flex gap-3 z-10">
            <button onClick={handleLikeClick} className={`backdrop-blur-md px-3 py-1.5 md:px-4 md:py-2 rounded-lg text-xs md:text-sm font-medium transition flex items-center gap-2 border shadow-sm ${isLiked ? 'bg-white text-red-500 border-white' : 'bg-black/30 hover:bg-black/50 text-white border-white/20'}`}>
                <Heart className={`w-3 h-3 md:w-4 md:h-4 ${isLiked ? 'fill-current' : ''}`} /> {isLiked ? 'Curtido' : 'Curtir'}
            </button>
            <button className="bg-black/30 hover:bg-black/50 backdrop-blur-md text-white px-3 py-1.5 md:px-4 md:py-2 rounded-lg text-xs md:text-sm font-medium border border-white/20 flex items-center gap-2 shadow-sm"><Share2 className="w-3 h-3 md:w-4 md:h-4" /> <span className="hidden md:inline">Compartilhar</span></button>
        </div>

        <div className="absolute bottom-0 left-0 w-full p-4 md:p-8 pb-8 md:pb-12 max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end gap-6 md:gap-8">
              {/* Avatar Image: Increased margin-bottom (mb-6) to separate from text tags */}
              <div className="w-24 h-24 md:w-40 md:h-40 bg-white rounded-2xl shadow-xl p-1 flex items-center justify-center shrink-0 mb-6 md:-mb-24 relative z-10">
                  <img src={business.image_url} className="w-full h-full object-cover rounded-xl" />
              </div>
              
              {/* Text Info */}
              <div className="flex-grow text-white mb-4 md:mb-6">
                <div className="flex flex-wrap items-center gap-2 md:gap-3 mb-3">
                    <span className="bg-primary/90 backdrop-blur-md px-3 py-1 rounded-full text-[10px] md:text-xs font-bold uppercase shadow-lg border border-white/10">{business.category}</span>
                    {isPremium && <span className="bg-amber-500 text-white px-3 py-1 rounded-full text-[10px] md:text-xs font-bold flex items-center gap-1 shadow-lg border border-white/10"><Star className="w-3 h-3 fill-current" /> Premium</span>}
                </div>
                <h1 className="text-3xl md:text-5xl font-bold mb-2 md:mb-3 tracking-tight leading-tight drop-shadow-md">{business.name}</h1>
                <div className="flex flex-wrap items-center gap-3 md:gap-4 text-slate-300 text-xs md:text-sm">
                    <div className="flex items-center gap-1"><MapPin className="w-3 h-3 md:w-4 md:h-4 text-primary" /><span>{business.address_text}, {business.city}</span></div>
                    {showReviews && (
                        <>
                            <div className="w-1 h-1 bg-slate-500 rounded-full hidden md:block"></div>
                            <div className="flex items-center gap-1 text-amber-400 font-bold"><Star className="w-3 h-3 md:w-4 md:h-4 fill-current" /><span>{business.average_rating}</span><span className="text-slate-400 font-normal ml-1">({reviews.length})</span></div>
                        </>
                    )}
                </div>
              </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 mt-8 md:mt-24 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6 md:space-y-8">
          <section className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-slate-100">
            <h2 className="text-lg md:text-xl font-bold text-slate-900 mb-4 border-b border-slate-100 pb-2">Sobre</h2>
            <p className="text-slate-600 leading-relaxed text-base md:text-lg">{business.description}</p>
            
            {business.amenities && business.amenities.length > 0 && (
                <div className="mt-6 flex flex-wrap gap-3">
                    {business.amenities.map((item, i) => {
                        const Icon = AMENITY_ICONS[item] || CheckCircle;
                        return (
                            <span key={i} className="px-3 py-1.5 bg-slate-50 text-slate-700 border border-slate-100 rounded-full text-xs md:text-sm font-medium flex items-center gap-2">
                                <Icon className="w-3 h-3 md:w-4 md:h-4 text-primary" /> {item}
                            </span>
                        );
                    })}
                </div>
            )}
          </section>

          {showRichInfo && business.gallery && business.gallery.length > 0 && (
            <section className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-slate-100">
              <h2 className="text-lg md:text-xl font-bold text-slate-900 mb-6 border-b border-slate-100 pb-2">Galeria de Fotos</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
                {business.gallery.map((img, idx) => (
                  <div 
                    key={idx} 
                    onClick={() => setLightboxIndex(idx)}
                    className="group overflow-hidden rounded-xl aspect-square cursor-pointer relative"
                  >
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 z-10 transition-colors flex items-center justify-center">
                        <Eye className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow-lg" />
                    </div>
                    <img src={img} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                  </div>
                ))}
              </div>
            </section>
          )}

          {showReviews && (
            <section className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-slate-100">
                <div className="flex items-center justify-between mb-8">
                <h2 className="text-lg md:text-xl font-bold text-slate-900">Avaliações</h2>
                <div className="text-right">
                    <div className="text-2xl md:text-3xl font-bold text-slate-900 flex items-center justify-end gap-2">{business.average_rating} <span className="text-xs md:text-sm text-slate-400 font-normal">/ 5.0</span></div>
                    <div className="flex text-amber-400 justify-end mt-1">{[...Array(5)].map((_,i) => <Star key={i} className="fill-current w-3 h-3 md:w-4 md:h-4" />)}</div>
                </div>
                </div>

                <button onClick={handleWriteReviewClick} className="w-full mb-8 py-4 border-2 border-dashed border-slate-200 rounded-xl text-slate-500 hover:border-primary hover:text-primary transition font-medium bg-slate-50 hover:bg-blue-50 flex justify-center items-center gap-2">
                    <MessageCircle className="w-5 h-5" /> Escrever uma avaliação
                </button>

                {isWritingReview && (
                    <form onSubmit={handleSubmitReview} className="mb-8 bg-slate-50 p-6 rounded-xl border border-slate-200 animate-in fade-in">
                        <div className="mb-4">
                            <label className="block text-sm font-bold text-slate-700 mb-2">Sua nota</label>
                            <div className="flex gap-1">
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <button key={star} type="button" onClick={() => setReviewRating(star)} className="focus:outline-none hover:scale-110 transition"><Star className={`w-6 h-6 ${star <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} /></button>
                                ))}
                            </div>
                        </div>
                        <textarea value={reviewText} onChange={(e) => setReviewText(e.target.value)} className="w-full p-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-primary outline-none mb-4" rows={3} placeholder="Conte sua experiência..." required></textarea>
                        <div className="flex justify-end gap-3">
                            <button type="button" onClick={() => setIsWritingReview(false)} className="px-4 py-2 text-slate-500 hover:text-slate-700 font-bold">Cancelar</button>
                            <button type="submit" disabled={isSubmitting} className="bg-primary text-white px-6 py-2 rounded-lg font-bold hover:bg-blue-600 disabled:opacity-50 flex items-center gap-2">
                                {isSubmitting ? <Loader2 className="animate-spin w-4 h-4" /> : 'Enviar'}
                            </button>
                        </div>
                    </form>
                )}

                <div className="space-y-6">
                    {reviews.map(review => (
                        <div key={review.id} className="border-b border-slate-100 pb-6 last:border-0">
                            <div className="flex justify-between items-start mb-2">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center font-bold text-slate-600 overflow-hidden">
                                        {review.user_avatar ? <img src={review.user_avatar} className="w-full h-full object-cover" /> : review.user_name[0]}
                                    </div>
                                    <div>
                                        <span className="font-bold text-slate-900 block text-sm">{review.user_name}</span>
                                        <div className="flex text-amber-400 text-xs">
                                            {[...Array(5)].map((_, i) => <Star key={i} className={`w-3 h-3 ${i < review.rating ? 'fill-current' : 'text-slate-200'}`} />)}
                                        </div>
                                    </div>
                                </div>
                                <span className="text-xs text-slate-400">{review.created_at}</span>
                            </div>
                            <p className="text-slate-600 text-sm mt-2">{review.comment}</p>
                            {review.response && (
                                <div className="mt-3 ml-12 bg-slate-50 p-3 rounded-lg border-l-4 border-primary text-sm text-slate-600">
                                    <span className="font-bold text-slate-900 block text-xs mb-1">Resposta do estabelecimento:</span>
                                    {review.response}
                                </div>
                            )}
                        </div>
                    ))}
                    {reviews.length === 0 && <p className="text-center text-slate-400 py-8">Seja o primeiro a avaliar!</p>}
                </div>
            </section>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <h3 className="font-bold text-slate-900 mb-4">Horários</h3>
                {business.business_hours && Object.keys(business.business_hours).length > 0 ? (
                    <ul className="space-y-2 text-sm text-slate-600">
                        {Object.entries(business.business_hours).map(([day, hours]) => (
                            <li key={day} className="flex justify-between">
                                <span className="capitalize">{day}</span>
                                <span className="font-medium">{hours as string}</span>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <div className="flex items-center gap-2 text-slate-500 text-sm">
                        <Clock className="w-4 h-4" /> Horários não informados
                    </div>
                )}
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <h3 className="font-bold text-slate-900 mb-4">Contato</h3>
                <div className="space-y-4">
                    {showRichInfo && business.phone && (
                        <a href={`tel:${business.phone}`} className="flex items-center gap-3 text-slate-600 hover:text-primary transition p-2 hover:bg-slate-50 rounded-lg">
                            <div className="bg-slate-100 p-2 rounded-lg text-slate-500"><Phone className="w-5 h-5" /></div>
                            <span className="text-sm font-medium">{business.phone}</span>
                        </a>
                    )}
                    
                    {showRichInfo && business.whatsapp && (
                        <a href={getWhatsAppLink(business.whatsapp)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-slate-600 hover:text-green-600 transition p-2 hover:bg-green-50 rounded-lg">
                            <div className="bg-green-100 p-2 rounded-lg text-green-600"><WhatsAppIcon className="w-5 h-5" /></div>
                            <span className="text-sm font-medium">WhatsApp</span>
                        </a>
                    )}

                    {showRichInfo && business.website && (
                         <a href={getWebsiteLink(business.website)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-slate-600 hover:text-blue-600 transition p-2 hover:bg-blue-50 rounded-lg">
                            <div className="bg-blue-100 p-2 rounded-lg text-blue-600"><Globe className="w-5 h-5" /></div>
                            <span className="text-sm font-medium">Website</span>
                        </a>
                    )}

                    {showRichInfo && (business.instagram || business.facebook) && (
                        <div className="pt-4 flex gap-2">
                             {business.instagram && (
                                <a href={getInstagramLink(business.instagram)} target="_blank" rel="noopener noreferrer" className="bg-pink-50 p-2.5 rounded-xl text-pink-600 hover:bg-pink-100 transition"><Instagram className="w-5 h-5" /></a>
                             )}
                             {business.facebook && (
                                <a href={getFacebookLink(business.facebook)} target="_blank" rel="noopener noreferrer" className="bg-blue-50 p-2.5 rounded-xl text-blue-600 hover:bg-blue-100 transition"><Facebook className="w-5 h-5" /></a>
                             )}
                        </div>
                    )}
                </div>
            </div>

            {showRichInfo && (
                <div className="bg-white p-2 rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                    <iframe 
                        width="100%" 
                        height="200" 
                        style={{border:0}} 
                        loading="lazy" 
                        allowFullScreen 
                        src={getMapEmbedUrl()}
                        className="rounded-xl"
                    ></iframe>
                    <a href={getGoogleMapsLink()} target="_blank" rel="noopener noreferrer" className="block text-center text-sm font-bold text-primary mt-2 mb-2 hover:underline">
                        Ver no Google Maps
                    </a>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default BusinessProfile;