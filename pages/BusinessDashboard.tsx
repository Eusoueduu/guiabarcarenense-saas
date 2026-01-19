
import React, { useState, useRef, useEffect } from 'react';
import { useStore } from '../store';
import { Settings, Image as ImageIcon, MessageSquare, TrendingUp, Download, Shield, Star, AlertCircle, Eye, ThumbsUp, MapPin, Phone, Lock, ChevronRight, Upload, Clock, Globe, Map as MapIcon, CreditCard, CheckSquare, Square, LifeBuoy, Zap, Crown, Search, Send, Plus, Loader2, Save, CheckCircle, Trash2, ExternalLink, Wifi, Car, Music, Coffee, Accessibility, Mail, User, FileText, Menu, X, ArrowLeft } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

const WhatsAppIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} xmlns="http://www.w3.org/2000/svg">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
  </svg>
);

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB

const PAYMENT_OPTIONS = ["Cartão de Crédito", "Cartão de Débito", "Pix", "Dinheiro", "Vale Refeição", "Vale Alimentação"];
const AMENITIES_OPTIONS = [
    { id: "Wi-Fi", icon: Wifi, label: "Wi-Fi Grátis" },
    { id: "Estacionamento", icon: Car, label: "Estacionamento" },
    { id: "Ar Condicionado", icon: Zap, label: "Ar Condicionado" },
    { id: "Acessibilidade", icon: Accessibility, label: "Acessibilidade" },
    { id: "Pet Friendly", icon: CheckCircle, label: "Pet Friendly" },
    { id: "Música ao Vivo", icon: Music, label: "Música ao Vivo" },
    { id: "Área Externa", icon: Coffee, label: "Área Externa" }
];

const BusinessDashboard: React.FC = () => {
  const { user, businesses, updateBusiness, reviews, fetchReviews, replyToReview, deleteReview, fetchBusinesses } = useStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const myBusiness = businesses.find(b => b.owner_id === user?.id);

  const [activeTab, setActiveTab] = useState<'overview' | 'edit' | 'reviews' | 'support'>('overview');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [coverImage, setCoverImage] = useState(myBusiness?.image_url || '');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [selectedPayments, setSelectedPayments] = useState<string[]>(myBusiness?.payment_methods || []);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>(myBusiness?.amenities || []);
  const [businessHours, setBusinessHours] = useState<Record<string, string>>(myBusiness?.business_hours || {});
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [galleryPhotos, setGalleryPhotos] = useState<{id: string, url: string}[]>([]);
  const [formData, setFormData] = useState({ name: '', category: '', description: '', address_text: '', city: 'Barcarena', state: 'PA', phone: '', whatsapp: '', instagram: '', facebook: '', website: '' });

  useEffect(() => {
    if (myBusiness) {
      setFormData({
        name: myBusiness.name || '', category: myBusiness.category || '', description: myBusiness.description || '',
        address_text: myBusiness.address_text || '', city: myBusiness.city || 'Barcarena', state: myBusiness.state || 'PA',
        phone: myBusiness.phone || '', whatsapp: myBusiness.whatsapp || '', instagram: myBusiness.instagram || '',
        facebook: myBusiness.facebook || '', website: myBusiness.website || ''
      });
      setCoverImage(myBusiness.image_url || '');
      setSelectedPayments(myBusiness.payment_methods || []);
      setSelectedAmenities(myBusiness.amenities || []);
      setBusinessHours(myBusiness.business_hours || {});
      fetchReviews(myBusiness.id);
      fetchGalleryPhotos(myBusiness.id);
    }
  }, [myBusiness]);

  const fetchGalleryPhotos = async (businessId: string) => {
    const { data } = await supabase.from('business_photos').select('id, url').eq('business_id', businessId);
    if (data) setGalleryPhotos(data);
  };

  const handleSave = async () => {
    if (!myBusiness) return;
    setIsSaving(true);
    try {
      let finalImageUrl = myBusiness.image_url;
      if (imageFile) {
        const name = `${Date.now()}-cover`;
        const { error } = await supabase.storage.from('business-images').upload(`${myBusiness.id}/${name}`, imageFile);
        if (!error) finalImageUrl = supabase.storage.from('business-images').getPublicUrl(`${myBusiness.id}/${name}`).data.publicUrl;
      }
      const updates = { ...formData, image_url: finalImageUrl, payment_methods: selectedPayments, amenities: selectedAmenities, business_hours: businessHours };
      await updateBusiness(myBusiness.id, updates);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } finally { setIsSaving(false); }
  };

  const isPro = myBusiness?.plan === 'professional' || myBusiness?.plan === 'premium';
  const isPremium = myBusiness?.plan === 'premium';

  if (!myBusiness) return <div className="pt-40 text-center font-bold text-slate-400">Carregando painel...</div>;

  return (
    <div className="flex min-h-screen bg-slate-50 relative">
      
      {/* Sidebar - Visual SaaS Moderno */}
      <aside className={`
        fixed top-16 md:top-20 left-0 h-[calc(100vh-4rem)] md:h-[calc(100vh-5rem)] w-72 bg-white border-r border-slate-200 z-40 transition-all duration-300
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <div className="p-6 border-b border-slate-100 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center font-black shadow-lg shadow-primary/20">
                {myBusiness.name[0].toUpperCase()}
            </div>
            <div className="min-w-0">
                <h2 className="text-sm font-black text-slate-900 truncate uppercase tracking-tight">{myBusiness.name}</h2>
                <span className={`text-[10px] font-black px-1.5 py-0.5 rounded border ${isPremium ? 'bg-amber-50 text-amber-600 border-amber-200' : isPro ? 'bg-blue-50 text-blue-600 border-blue-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                    {myBusiness.plan.toUpperCase()}
                </span>
            </div>
        </div>

        <nav className="p-4 space-y-1 mt-4">
            <p className="px-4 text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Gerenciamento</p>
            <button onClick={() => {setActiveTab('overview'); setIsSidebarOpen(false)}} className={`w-full flex items-center px-4 py-3 text-sm font-bold rounded-xl transition-all ${activeTab === 'overview' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-slate-500 hover:bg-slate-50'}`}>
                <TrendingUp className="mr-3 h-5 w-5" /> Analytics
            </button>
            <button onClick={() => {setActiveTab('edit'); setIsSidebarOpen(false)}} className={`w-full flex items-center px-4 py-3 text-sm font-bold rounded-xl transition-all ${activeTab === 'edit' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-slate-500 hover:bg-slate-50'}`}>
                <Settings className="mr-3 h-5 w-5" /> Perfil Comercial
            </button>
            <p className="px-4 text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 mt-8">Comunidade</p>
            <button onClick={() => {setActiveTab('reviews'); setIsSidebarOpen(false)}} className={`w-full flex items-center px-4 py-3 text-sm font-bold rounded-xl transition-all ${activeTab === 'reviews' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-slate-500 hover:bg-slate-50'}`}>
                <div className="flex items-center flex-1"><MessageSquare className="mr-3 h-5 w-5" /> Avaliações</div>
                {reviews.length > 0 && <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-black">{reviews.length}</span>}
            </button>
            <button onClick={() => {setActiveTab('support'); setIsSidebarOpen(false)}} className={`w-full flex items-center px-4 py-3 text-sm font-bold rounded-xl transition-all ${activeTab === 'support' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-slate-500 hover:bg-slate-50'}`}>
                <LifeBuoy className="mr-3 h-5 w-5" /> Suporte
            </button>
        </nav>
        
        <div className="absolute bottom-8 left-0 w-full px-4">
            <button onClick={() => navigate(`/business/${myBusiness.id}`)} className="w-full py-3 rounded-xl border border-slate-200 text-xs font-black uppercase text-slate-400 hover:text-primary hover:border-primary transition-all flex items-center justify-center gap-2">
                <ExternalLink className="w-4 h-4" /> Visualizar Página
            </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 lg:pl-72 p-4 md:p-10">
        
        {/* Header Mobile */}
        <div className="lg:hidden flex items-center justify-between mb-6 bg-white p-4 rounded-2xl shadow-sm">
            <h1 className="font-black text-slate-900 uppercase tracking-widest">{activeTab}</h1>
            <button onClick={() => setIsSidebarOpen(true)} className="p-2 bg-slate-100 rounded-xl text-slate-600"><Menu className="w-5 h-5" /></button>
        </div>

        <div className="max-w-5xl mx-auto animate-in fade-in slide-in-from-bottom-2 duration-500 pb-20">
            {activeTab === 'overview' && (
                <div className="space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="bg-slate-900 p-8 rounded-3xl text-white shadow-xl shadow-slate-900/20">
                            <Eye className="w-6 h-6 text-blue-400 mb-4" />
                            <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Total Views</p>
                            <h3 className="text-4xl font-black mt-1">{myBusiness.total_views}</h3>
                        </div>
                        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
                            <Star className="w-6 h-6 text-amber-500 mb-4" />
                            <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Média Notas</p>
                            <h3 className="text-4xl font-black mt-1">{myBusiness.average_rating}</h3>
                        </div>
                        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
                            <ThumbsUp className="w-6 h-6 text-red-500 mb-4" />
                            <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Curtidas</p>
                            <h3 className="text-4xl font-black mt-1">{myBusiness.total_likes || 0}</h3>
                        </div>
                    </div>
                    
                    <div className="bg-gradient-to-br from-primary to-blue-700 p-10 rounded-[2.5rem] text-white relative overflow-hidden">
                        <div className="relative z-10">
                            <h2 className="text-3xl font-black mb-2">Plano {myBusiness.plan.toUpperCase()}</h2>
                            <p className="text-blue-100 font-medium mb-8">Obrigado por confiar no GuiaBarcarenense para crescer seu negócio.</p>
                            <button onClick={() => navigate('/pricing')} className="bg-white text-primary px-8 py-3 rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-105 transition-transform">Alterar Plano</button>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'edit' && (
                <div className="space-y-8">
                    <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
                        <h3 className="text-lg font-black text-slate-900 mb-8 border-b pb-4 flex items-center gap-2">
                            <Settings className="w-5 h-5 text-primary" /> INFORMAÇÕES DO NEGÓCIO
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="md:col-span-2">
                                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Foto de Capa</label>
                                <div onClick={() => fileInputRef.current?.click()} className="h-48 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 flex items-center justify-center cursor-pointer overflow-hidden group">
                                    {coverImage ? <img src={coverImage} className="w-full h-full object-cover" /> : <div className="text-center text-slate-400"><ImageIcon className="w-8 h-8 mx-auto mb-1" /><span className="text-xs font-bold">Trocar Foto</span></div>}
                                </div>
                                <input type="file" ref={fileInputRef} className="hidden" onChange={e => {
                                    const file = e.target.files?.[0];
                                    if(file) { setCoverImage(URL.createObjectURL(file)); setImageFile(file); }
                                }} />
                            </div>
                            <div><label className="block text-[10px] font-black text-slate-400 mb-2 uppercase">Nome Fantasia</label><input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 font-bold outline-none focus:ring-2 focus:ring-primary/20" /></div>
                            <div><label className="block text-[10px] font-black text-slate-400 mb-2 uppercase">Categoria</label><input type="text" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 font-bold outline-none" /></div>
                            <div className="md:col-span-2"><label className="block text-[10px] font-black text-slate-400 mb-2 uppercase">Descrição Curta</label><textarea value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} rows={3} className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 font-bold outline-none resize-none"></textarea></div>
                            <div className="md:col-span-2"><label className="block text-[10px] font-black text-slate-400 mb-2 uppercase">Endereço Público</label><input type="text" value={formData.address_text} onChange={e => setFormData({...formData, address_text: e.target.value})} className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 font-bold outline-none" /></div>
                        </div>
                    </div>

                    {isPro && (
                        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
                            <h3 className="text-lg font-black text-slate-900 mb-8 border-b pb-4 flex items-center gap-2">
                                <CreditCard className="w-5 h-5 text-primary" /> RECURSOS PROFISSIONAIS
                            </h3>
                            <div className="space-y-8">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div><label className="block text-[10px] font-black text-slate-400 mb-2 uppercase">WhatsApp</label><input type="text" value={formData.whatsapp} onChange={e => setFormData({...formData, whatsapp: e.target.value})} className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 font-bold" placeholder="(91) 90000-0000" /></div>
                                    <div><label className="block text-[10px] font-black text-slate-400 mb-2 uppercase">Instagram (@)</label><input type="text" value={formData.instagram} onChange={e => setFormData({...formData, instagram: e.target.value})} className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 font-bold" /></div>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-400 mb-4 uppercase">Comodidades</label>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                        {AMENITIES_OPTIONS.map(item => (
                                            <button key={item.id} onClick={() => setSelectedAmenities(prev => prev.includes(item.id) ? prev.filter(x => x !== item.id) : [...prev, item.id])} className={`p-4 rounded-2xl border text-center transition-all ${selectedAmenities.includes(item.id) ? 'bg-primary border-primary text-white' : 'bg-slate-50 border-slate-100 text-slate-400'}`}>
                                                <item.icon className="mx-auto mb-2 w-6 h-6" />
                                                <span className="text-[10px] font-black uppercase tracking-tighter">{item.label}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="sticky bottom-6 z-30">
                        <div className="bg-slate-900/95 backdrop-blur-md p-4 rounded-3xl shadow-2xl flex items-center justify-between border border-white/10">
                            <p className="text-slate-400 text-xs font-bold px-4 hidden sm:block">Não esqueça de salvar suas alterações.</p>
                            <div className="flex items-center gap-4 w-full sm:w-auto">
                                {showSuccess && <span className="text-green-400 text-xs font-black animate-in fade-in">SALVO!</span>}
                                <button onClick={handleSave} disabled={isSaving} className="flex-1 sm:flex-none bg-primary text-white px-12 py-3 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-blue-600 disabled:opacity-50">
                                    {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Salvar Perfil
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            
            {activeTab === 'reviews' && (
                <div className="space-y-6">
                    {reviews.length === 0 ? (
                        <div className="text-center py-20 bg-white rounded-[2.5rem] border-2 border-dashed border-slate-200">
                            <MessageSquare className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                            <h3 className="text-lg font-black text-slate-900 uppercase">Nenhuma avaliação</h3>
                            <p className="text-slate-400 text-sm">Convide seus clientes para avaliar seu negócio!</p>
                        </div>
                    ) : (
                        reviews.map(review => (
                            <div key={review.id} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                                <div className="flex justify-between mb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center font-black text-slate-500 uppercase">{review.user_name[0]}</div>
                                        <div><h4 className="font-bold text-slate-900 text-sm">{review.user_name}</h4><div className="flex text-amber-400">{[...Array(5)].map((_, i) => <Star key={i} className={`w-3 h-3 ${i < review.rating ? 'fill-current' : 'text-slate-200'}`} />)}</div></div>
                                    </div>
                                    <span className="text-[10px] font-bold text-slate-400">{review.created_at}</span>
                                </div>
                                <p className="text-slate-600 text-sm bg-slate-50 p-4 rounded-2xl border border-slate-100 mb-4">{review.comment}</p>
                                {review.response ? (
                                    <div className="ml-6 p-4 bg-blue-50 rounded-2xl border border-blue-100"><p className="text-[10px] font-black text-blue-600 uppercase mb-1">Sua Resposta:</p><p className="text-sm text-blue-900 font-medium">{review.response}</p></div>
                                ) : (
                                    <div className="flex gap-2"><input type="text" placeholder="Agradecer avaliação..." className="flex-1 p-3 rounded-xl border border-slate-200 text-sm outline-none" value={replyText[review.id] || ''} onChange={e => setReplyText({...replyText, [review.id]: e.target.value})} /><button onClick={async () => {
                                        if(!replyText[review.id]) return;
                                        await replyToReview(review.id, replyText[review.id]);
                                        setReplyText({...replyText, [review.id]: ''});
                                        alert("Resposta enviada!");
                                    }} className="bg-primary text-white p-3 rounded-xl"><Send className="w-4 h-4" /></button></div>
                                )}
                            </div>
                        ))
                    )}
                </div>
            )}

            {activeTab === 'support' && (
                <div className="max-w-xl mx-auto space-y-6 pt-10">
                    <div className="bg-white p-10 rounded-[2.5rem] border border-slate-200 shadow-xl shadow-slate-200/50 text-center">
                        <div className="w-20 h-20 bg-blue-50 text-primary rounded-3xl flex items-center justify-center mx-auto mb-6"><LifeBuoy className="w-10 h-10" /></div>
                        <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tight mb-4">Precisa de ajuda?</h2>
                        <p className="text-slate-500 font-medium mb-8">Nossa equipe de suporte está online para ajudar com seu perfil ou dúvidas sobre faturamento.</p>
                        <div className="grid grid-cols-1 gap-4">
                            <a href="https://wa.me/5591985976958" target="_blank" className="flex items-center justify-center gap-3 bg-green-500 text-white py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-green-600 transition-all shadow-lg shadow-green-500/20">
                                <WhatsAppIcon className="w-5 h-5" /> Suporte via WhatsApp
                            </a>
                            <a href="mailto:p-eduardo2015@hotmail.com" className="flex items-center justify-center gap-3 bg-slate-900 text-white py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-black transition-all">
                                <Mail className="w-5 h-5" /> Enviar E-mail
                            </a>
                        </div>
                    </div>
                </div>
            )}
        </div>
      </main>
    </div>
  );
};

export default BusinessDashboard;
