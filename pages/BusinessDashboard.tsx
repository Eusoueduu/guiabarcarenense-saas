
import React, { useState, useRef, useEffect } from 'react';
import { useStore } from '../store';
// Fixed missing ImageIcon by aliasing Image to ImageIcon in the lucide-react imports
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

const PAYMENT_OPTIONS = [
    "Cartão de Crédito",
    "Cartão de Débito",
    "Pix",
    "Dinheiro",
    "Vale Refeição",
    "Vale Alimentação",
    "American Express"
];

const AMENITIES_OPTIONS = [
    { id: "Wi-Fi", icon: Wifi, label: "Wi-Fi Grátis" },
    { id: "Estacionamento", icon: Car, label: "Estacionamento" },
    { id: "Ar Condicionado", icon: Zap, label: "Ar Condicionado" },
    { id: "Acessibilidade", icon: Accessibility, label: "Acessibilidade" },
    { id: "Pet Friendly", icon: CheckCircle, label: "Pet Friendly" },
    { id: "Música ao Vivo", icon: Music, label: "Música ao Vivo" },
    { id: "Área Kids", icon: CheckCircle, label: "Área Kids" },
    { id: "Área Externa", icon: Coffee, label: "Área Externa" }
];

const DAYS_OF_WEEK = [
    { key: 'seg', label: 'Segunda-feira' },
    { key: 'ter', label: 'Terça-feira' },
    { key: 'qua', label: 'Quarta-feira' },
    { key: 'qui', label: 'Quinta-feira' },
    { key: 'sex', label: 'Sexta-feira' },
    { key: 'sab', label: 'Sábado' },
    { key: 'dom', label: 'Domingo' }
];

const BusinessDashboard: React.FC = () => {
  const { user, businesses, updateBusiness, reviews, fetchReviews, replyToReview, deleteReview, fetchBusinesses } = useStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  
  const paymentStatus = searchParams.get('payment');
  const [showPaymentSuccess, setShowPaymentSuccess] = useState(paymentStatus === 'success');
  
  const myBusiness = businesses.find(b => b.owner_id === user?.id);
  const isBasic = myBusiness?.plan === 'basic';
  const isPro = myBusiness?.plan === 'professional';
  const isPremium = myBusiness?.plan === 'premium';
  
  // Gallery limits based on plan
  const maxGalleryPhotos = isPremium ? 15 : (isPro ? 10 : 0);

  const [coverImage, setCoverImage] = useState(myBusiness?.image_url || '');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [selectedPayments, setSelectedPayments] = useState<string[]>(myBusiness?.payment_methods || []);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>(myBusiness?.amenities || []);
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [galleryPhotos, setGalleryPhotos] = useState<{id: string, url: string}[]>([]);
  const [isUploadingGallery, setIsUploadingGallery] = useState(false);
  const [businessHours, setBusinessHours] = useState<Record<string, string>>(myBusiness?.business_hours || {});
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  
  // Mobile Sidebar State
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const [formData, setFormData] = useState({
      name: '',
      category: '',
      description: '',
      address_text: '',
      city: '',
      state: '',
      phone: '',
      whatsapp: '',
      instagram: '',
      facebook: '',
      website: '',
  });
  
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // Initialize form data when myBusiness loads
  useEffect(() => {
      if (myBusiness) {
          setFormData({
              name: myBusiness.name || '',
              category: myBusiness.category || '',
              description: myBusiness.description || '',
              address_text: myBusiness.address_text || '',
              city: myBusiness.city || 'Barcarena',
              state: myBusiness.state || 'PA',
              phone: myBusiness.phone || '',
              whatsapp: myBusiness.whatsapp || '',
              instagram: myBusiness.instagram || '',
              facebook: myBusiness.facebook || '',
              website: myBusiness.website || '',
          });
          setCoverImage(myBusiness.image_url || '');
          setSelectedPayments(myBusiness.payment_methods || []);
          setSelectedAmenities(myBusiness.amenities || []);
          setBusinessHours(myBusiness.business_hours || {});
          
          fetchReviews(myBusiness.id);
          fetchGalleryPhotos(myBusiness.id);
      }
  }, [myBusiness]);

  useEffect(() => {
    const refreshMetrics = async () => {
        if (myBusiness?.id) {
            const { data } = await supabase
                .from('businesses')
                .select('total_views, average_rating, total_likes, plan, subscription_status')
                .eq('id', myBusiness.id)
                .single();
            
            if (data) {
                updateBusiness(myBusiness.id, {
                    total_views: data.total_views,
                    average_rating: data.average_rating,
                    total_likes: data.total_likes,
                    plan: data.plan,
                    subscription_status: data.subscription_status
                });
            }
        }
    };
    refreshMetrics();
  }, [user, myBusiness?.id, paymentStatus]); 

  const fetchGalleryPhotos = async (businessId: string) => {
      const { data } = await supabase.from('business_photos').select('id, url').eq('business_id', businessId);
      if (data) setGalleryPhotos(data);
  };

  const handleExportPDF = async () => {
    if (!myBusiness) return;
    setIsGeneratingPdf(true);

    try {
        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.getWidth();
        doc.setFillColor(59, 130, 246);
        doc.rect(0, 0, pageWidth, 40, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(22);
        doc.setFont('helvetica', 'bold');
        doc.text("Relatório de Desempenho", 14, 20);
        doc.setFontSize(10);
        doc.text(`Gerado em: ${new Date().toLocaleDateString()}`, 14, 30);
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(16);
        doc.text(myBusiness.name, 14, 55);
        
        autoTable(doc, {
            startY: 70,
            head: [['Métrica', 'Valor']],
            body: [
                ['Visualizações Totais', myBusiness.total_views.toString()],
                ['Avaliações Recebidas', reviews.length.toString()],
                ['Nota Média', myBusiness.average_rating.toString()],
                ['Plano Atual', myBusiness.plan.toUpperCase()],
            ],
            theme: 'grid',
            headStyles: { fillColor: [59, 130, 246] },
        });

        doc.save(`relatorio-${myBusiness.name.toLowerCase().replace(/\s+/g, '-')}.pdf`);
    } catch (error) {
        console.error("Erro ao gerar PDF", error);
        alert("Erro ao gerar relatório PDF.");
    } finally {
        setIsGeneratingPdf(false);
    }
  };

  const togglePaymentMethod = (method: string) => {
      setSelectedPayments(prev => prev.includes(method) ? prev.filter(p => p !== method) : [...prev, method]);
  };

  const toggleAmenity = (amenity: string) => {
      setSelectedAmenities(prev => prev.includes(amenity) ? prev.filter(a => a !== amenity) : [...prev, amenity]);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      const { name, value } = e.target;
      setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleHoursChange = (dayKey: string, value: string) => {
      setBusinessHours(prev => ({ ...prev, [dayKey]: value }));
  };

  const handleReplySubmit = async (reviewId: string) => {
      if (!replyText[reviewId]?.trim()) return;
      try {
          await replyToReview(reviewId, replyText[reviewId]);
          setReplyText(prev => ({ ...prev, [reviewId]: '' }));
          alert("Resposta enviada com sucesso!");
      } catch (error) {
          alert("Erro ao enviar resposta.");
      }
  };
  
  const handleDeleteReview = async (reviewId: string) => {
      if (!confirm("Tem certeza que deseja excluir esta avaliação?")) return;
      try {
          await deleteReview(reviewId);
          alert("Avaliação removida.");
      } catch (error) {
          alert("Erro ao remover avaliação.");
      }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > MAX_FILE_SIZE) { alert("A imagem deve ter no máximo 2MB."); return; }
      setCoverImage(URL.createObjectURL(file));
      setImageFile(file);
    }
  };

  const handleGalleryUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file || !myBusiness) return;
      if (file.size > MAX_FILE_SIZE) { alert("A imagem deve ter no máximo 2MB."); return; }
      if (galleryPhotos.length >= maxGalleryPhotos) { alert(`Limite de ${maxGalleryPhotos} fotos atingido.`); return; }

      setIsUploadingGallery(true);
      try {
          const fileExt = file.name.split('.').pop();
          const fileName = `${Date.now()}.${fileExt}`;
          const filePath = `${myBusiness.id}/${fileName}`;
          
          const { error: uploadError } = await supabase.storage.from('business-images').upload(filePath, file);
          if (uploadError) throw uploadError;

          const { data: { publicUrl } } = supabase.storage.from('business-images').getPublicUrl(filePath);
          await supabase.from('business_photos').insert({ business_id: myBusiness.id, url: publicUrl });
          await fetchGalleryPhotos(myBusiness.id);
          fetchBusinesses();
      } catch (error: any) {
          alert(`Erro ao enviar foto: ${error.message}`);
      } finally {
          setIsUploadingGallery(false);
      }
  };

  const handleDeletePhoto = async (photoId: string, photoUrl: string) => {
      if (!confirm("Excluir esta foto?")) return;
      try {
          await supabase.from('business_photos').delete().eq('id', photoId);
          setGalleryPhotos(prev => prev.filter(p => p.id !== photoId));
          fetchBusinesses();
      } catch (error) {
          alert("Erro ao excluir foto.");
      }
  };

  const handleSave = async () => {
      if (!myBusiness) return;
      setIsSaving(true);
      setShowSuccess(false);

      try {
          let finalImageUrl = myBusiness.image_url;
          if (imageFile) {
              const fileExt = imageFile.name.split('.').pop();
              const fileName = `${Date.now()}-cover.${fileExt}`;
              const filePath = `${myBusiness.id}/${fileName}`;
              const { error: uploadError } = await supabase.storage.from('business-images').upload(filePath, imageFile);
              if (uploadError) throw uploadError;
              const { data: { publicUrl } } = supabase.storage.from('business-images').getPublicUrl(filePath);
              finalImageUrl = publicUrl;
          }

          const updates: any = {
              name: formData.name,
              category: formData.category,
              description: formData.description,
              address_text: formData.address_text,
              phone: formData.phone,
              city: formData.city,
              state: formData.state,
              image_url: finalImageUrl,
          };

          if (isPro || isPremium) {
              updates.whatsapp = formData.whatsapp;
              updates.instagram = formData.instagram;
              updates.facebook = formData.facebook;
              updates.website = formData.website;
              updates.payment_methods = selectedPayments;
              updates.business_hours = businessHours;
              updates.amenities = selectedAmenities;
          }
          
          await updateBusiness(myBusiness.id, updates);
          setImageFile(null);
          setShowSuccess(true);
          setTimeout(() => setShowSuccess(false), 3000);
      } catch (error: any) {
          alert(`Erro ao salvar: ${error.message}`);
      } finally {
          setIsSaving(false);
      }
  };

  const shouldStart = isBasic || (myBusiness?.total_views === 0);
  const [activeTab, setActiveTab] = useState<'overview' | 'edit' | 'reviews' | 'support'>(
    shouldStart ? 'edit' : 'overview'
  );

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);
  const closeSidebar = () => setIsSidebarOpen(false);

  if (!myBusiness) return <div className="p-8 text-center pt-32 font-bold text-slate-400">Carregando dados da empresa...</div>;

  return (
    <div className="flex min-h-screen bg-white relative overflow-x-hidden">
      
      {/* Sidebar - Fixa e Moderna */}
      <aside className={`
        fixed top-16 md:top-20 left-0 h-[calc(100vh-4rem)] md:h-[calc(100vh-5rem)] w-72 bg-slate-50 border-r border-slate-200 z-50 transition-transform duration-300 ease-in-out pb-20 shadow-none
        lg:translate-x-0
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="p-6 border-b border-slate-200 bg-white/50">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 overflow-hidden shrink-0 shadow-sm p-0.5">
                <img src={myBusiness.image_url} alt="Logo" className="w-full h-full object-cover rounded-[14px]" />
            </div>
            <div className="flex-1 min-w-0">
                <h2 className="text-sm font-black text-slate-900 truncate leading-tight uppercase tracking-tight">{myBusiness.name}</h2>
                <div className="flex items-center gap-1.5 mt-1">
                    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border ${
                        isPremium ? 'bg-amber-100 text-amber-700 border-amber-200' : 
                        isPro ? 'bg-blue-100 text-blue-700 border-blue-200' : 
                        'bg-slate-200 text-slate-600 border-slate-300'
                    }`}>
                        {isPremium && <Crown className="w-2.5 h-2.5 fill-current" />}
                        {isBasic ? 'FREE' : isPro ? 'PRO' : 'PREMIUM'}
                    </span>
                </div>
            </div>
          </div>
          <button onClick={closeSidebar} className="lg:hidden absolute top-4 right-4 text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>
        
        <nav className="p-4 space-y-1 mt-4">
          <p className="px-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Gestão</p>
          
          <button onClick={() => {setActiveTab('overview'); closeSidebar()}} className={`w-full flex items-center px-4 py-3 text-sm font-bold rounded-xl transition-all ${activeTab === 'overview' ? 'bg-white text-primary shadow-sm border border-slate-200 ring-1 ring-black/5' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'}`}>
            <TrendingUp className="mr-3 h-5 w-5" /> Painel Geral
          </button>
          
          <button onClick={() => {setActiveTab('edit'); closeSidebar()}} className={`w-full flex items-center px-4 py-3 text-sm font-bold rounded-xl transition-all ${activeTab === 'edit' ? 'bg-white text-primary shadow-sm border border-slate-200 ring-1 ring-black/5' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'}`}>
            <Settings className="mr-3 h-5 w-5" /> Configurações
          </button>
          
          <p className="px-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 mt-8">Social</p>
          
          <button onClick={() => {setActiveTab('reviews'); closeSidebar()}} className={`w-full flex items-center px-4 py-3 text-sm font-bold rounded-xl transition-all ${activeTab === 'reviews' ? 'bg-white text-primary shadow-sm border border-slate-200 ring-1 ring-black/5' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'}`}>
            <div className="flex items-center flex-1"><MessageSquare className="mr-3 h-5 w-5" /> Feedback</div>
            {reviews.length > 0 && <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-lg font-black ml-2 shadow-lg shadow-red-500/20">{reviews.length}</span>}
          </button>
          
          <button onClick={() => {setActiveTab('support'); closeSidebar()}} className={`w-full flex items-center px-4 py-3 text-sm font-bold rounded-xl transition-all ${activeTab === 'support' ? 'bg-white text-primary shadow-sm border border-slate-200 ring-1 ring-black/5' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'}`}>
            <LifeBuoy className="mr-3 h-5 w-5" /> Help Center
          </button>
          
          <div className="pt-6 mt-6 border-t border-slate-200">
            <button onClick={() => navigate(`/business/${myBusiness.id}`)} className="w-full flex items-center px-4 py-3 text-xs font-black rounded-xl text-slate-400 border border-slate-200 hover:border-primary hover:text-primary transition-all bg-white uppercase tracking-wider">
                <Eye className="mr-3 h-4 w-4" /> Live Preview
            </button>
          </div>
        </nav>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 w-full lg:pl-72 min-h-screen">
        
        {/* Top Header Mobile */}
        <div className="lg:hidden flex items-center justify-between p-4 border-b border-slate-100 bg-white sticky top-16 z-30">
             <h1 className="text-sm font-black uppercase tracking-widest text-slate-900">{activeTab}</h1>
             <button onClick={toggleSidebar} className="p-2 bg-slate-100 rounded-lg text-slate-600"><Menu className="w-5 h-5" /></button>
        </div>

        {/* Content Container */}
        <div className="max-w-5xl mx-auto p-4 md:p-10 animate-in fade-in slide-in-from-bottom-2 duration-500 pb-32">
            
            {activeTab === 'overview' && (
                <div className="space-y-10">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="bg-slate-900 p-8 rounded-3xl text-white shadow-2xl shadow-slate-900/20">
                            <div className="p-3 bg-white/10 w-fit rounded-2xl mb-4"><Eye className="w-6 h-6 text-blue-400" /></div>
                            <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Total Views</p>
                            <h3 className="text-4xl font-black mt-2">{myBusiness.total_views}</h3>
                        </div>
                        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
                            <div className="p-3 bg-amber-50 w-fit rounded-2xl mb-4"><Star className="w-6 h-6 text-amber-500" /></div>
                            <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Rating Avg</p>
                            <h3 className="text-4xl font-black mt-2 text-slate-900">{myBusiness.average_rating}</h3>
                        </div>
                        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
                            <div className="p-3 bg-red-50 w-fit rounded-2xl mb-4"><ThumbsUp className="w-6 h-6 text-red-500" /></div>
                            <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Total Likes</p>
                            <h3 className="text-4xl font-black mt-2 text-slate-900">{myBusiness.total_likes}</h3>
                        </div>
                    </div>

                    <div className="bg-gradient-to-br from-primary to-blue-700 p-10 rounded-[2.5rem] text-white relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
                        <div className="relative z-10">
                            <h2 className="text-3xl font-black mb-4">Seu plano é o {myBusiness.plan.toUpperCase()}</h2>
                            <p className="text-blue-100 max-w-lg mb-8 font-medium">Continue crescendo e utilizando nossas ferramentas avançadas para dominar o market local.</p>
                            <div className="flex gap-4">
                                {isPremium && (
                                    <button onClick={handleExportPDF} disabled={isGeneratingPdf} className="bg-white text-primary px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-50 transition-all flex items-center gap-2">
                                        {isGeneratingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Download className="w-4 h-4" /> Download Report</>}
                                    </button>
                                )}
                                {!isPremium && <button onClick={() => navigate('/pricing')} className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-black transition-all">Fazer Upgrade</button>}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'edit' && (
                <div className="space-y-8">
                    <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
                        <h3 className="text-lg font-black text-slate-900 mb-8 flex items-center gap-3 uppercase tracking-tighter"><Settings className="w-6 h-6 text-primary" /> Informações Básicas</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="md:col-span-2">
                                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Capa do Perfil</label>
                                <div onClick={() => fileInputRef.current?.click()} className="w-full h-64 rounded-[2rem] border-2 border-dashed border-slate-200 bg-slate-50 flex items-center justify-center cursor-pointer hover:border-primary hover:bg-blue-50/50 transition-all group overflow-hidden relative">
                                    {coverImage ? <img src={coverImage} className="w-full h-full object-cover transition-transform group-hover:scale-105 duration-700" /> : <div className="text-center"><ImageIcon className="w-10 h-10 text-slate-300 mx-auto mb-2" /><p className="text-xs font-bold text-slate-400">Clique para enviar imagem</p></div>}
                                </div>
                                <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
                            </div>
                            <div><label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Nome Comercial</label><input type="text" name="name" value={formData.name} onChange={handleInputChange} className="w-full p-4 rounded-2xl border border-slate-200 bg-slate-50 font-bold outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white" /></div>
                            <div><label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Categoria</label><input type="text" name="category" value={formData.category} onChange={handleInputChange} className="w-full p-4 rounded-2xl border border-slate-200 bg-slate-50 font-bold outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white" /></div>
                            <div className="md:col-span-2"><label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Descrição</label><textarea name="description" rows={4} value={formData.description} onChange={handleInputChange} className="w-full p-4 rounded-2xl border border-slate-200 bg-slate-50 font-bold outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white resize-none"></textarea></div>
                            <div className="md:col-span-2"><label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Endereço Público</label><input type="text" name="address_text" value={formData.address_text} onChange={handleInputChange} className="w-full p-4 rounded-2xl border border-slate-200 bg-slate-50 font-bold outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white" /></div>
                        </div>
                    </div>

                    {/* Botão Salvar Flutuante */}
                    <div className="sticky bottom-6 z-40">
                        <div className="bg-slate-900/95 backdrop-blur-md p-4 rounded-[1.5rem] shadow-2xl flex justify-between items-center border border-white/10">
                            <p className="text-slate-400 text-xs font-bold px-4">Revise antes de aplicar.</p>
                            <div className="flex gap-4 items-center">
                                {showSuccess && <span className="text-green-400 text-xs font-black animate-in fade-in">SALVO COM SUCESSO!</span>}
                                <button onClick={handleSave} disabled={isSaving} className="bg-primary text-white px-10 py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-blue-600 transition-all flex items-center gap-2">
                                    {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Salvar Mudanças
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'reviews' && (
                <div className="space-y-8">
                    {!isPro && !isPremium ? (
                        <div className="bg-slate-900 p-12 rounded-[2.5rem] text-center text-white border border-white/5">
                            <Lock className="w-12 h-12 mx-auto mb-6 text-primary" />
                            <h3 className="text-2xl font-black mb-2">Painel de Feedback</h3>
                            <p className="text-slate-400 mb-8 max-w-sm mx-auto font-medium">Interaja com seus clientes e gerencie sua reputação com os planos Pro ou Premium.</p>
                            <button onClick={() => navigate('/pricing')} className="bg-primary px-10 py-4 rounded-2xl font-black text-xs uppercase tracking-widest">Ver Planos</button>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {reviews.map(review => (
                                <div key={review.id} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm group">
                                    <div className="flex justify-between mb-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center font-black text-slate-500">{review.user_name[0]}</div>
                                            <div><h4 className="font-bold text-slate-900 text-sm">{review.user_name}</h4><div className="flex text-amber-400 text-[10px]">{[...Array(5)].map((_, i) => <Star key={i} className={`w-3 h-3 ${i < review.rating ? 'fill-current' : 'text-slate-200'}`} />)}</div></div>
                                        </div>
                                        <button onClick={() => handleDeleteReview(review.id)} className="text-slate-300 hover:text-red-500 p-1 transition-colors"><Trash2 className="w-4 h-4" /></button>
                                    </div>
                                    <p className="text-slate-600 text-sm bg-slate-50 p-4 rounded-2xl border border-slate-100 mb-4">{review.comment}</p>
                                    {review.response ? (
                                        <div className="ml-6 p-4 bg-blue-50 rounded-2xl border border-blue-100"><p className="text-[10px] font-black text-blue-600 uppercase mb-1">Sua Resposta:</p><p className="text-sm text-blue-900 font-medium">{review.response}</p></div>
                                    ) : (
                                        <div className="flex gap-2"><input type="text" placeholder="Escreva uma resposta pública..." className="flex-1 p-3 rounded-xl border border-slate-200 text-sm outline-none" value={replyText[review.id] || ''} onChange={e => setReplyText({...replyText, [review.id]: e.target.value})} /><button onClick={() => handleReplySubmit(review.id)} className="bg-primary text-white p-3 rounded-xl"><Send className="w-4 h-4" /></button></div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
      </main>
    </div>
  );
};

const CornerDownRightIcon = ({className}: {className?: string}) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="15 10 20 15 15 20"/><path d="M4 4v7a4 4 0 0 0 4 4h12"/></svg>
);

export default BusinessDashboard;
