
import React, { useState, useRef, useEffect } from 'react';
import { useStore } from '../store';
import { Settings, Image, MessageSquare, TrendingUp, Download, Shield, Star, AlertCircle, Eye, ThumbsUp, MapPin, Phone, Lock, ChevronRight, Upload, Clock, Globe, Map as MapIcon, CreditCard, CheckSquare, Square, LifeBuoy, Zap, Crown, Search, Send, Plus, Loader2, Save, CheckCircle, Trash2, ExternalLink, Wifi, Car, Music, Coffee, Accessibility, Mail, User, FileText, Menu, X, ArrowLeft } from 'lucide-react';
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
              city: myBusiness.city || 'São Paulo',
              state: myBusiness.state || 'SP',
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

  // CRITICAL: Refresh view count and metrics on mount/tab change
  useEffect(() => {
    const refreshMetrics = async () => {
        if (myBusiness?.id) {
            // Force fetch latest data from DB to ensure views are up to date
            const { data } = await supabase
                .from('businesses')
                .select('total_views, average_rating, total_likes, plan, subscription_status')
                .eq('id', myBusiness.id)
                .single();
            
            if (data) {
                // Sync the local store with fresh DB values (including plan status if webhook updated it)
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
        
        // Header Color
        doc.setFillColor(59, 130, 246); // Primary Color
        doc.rect(0, 0, pageWidth, 40, 'F');
        
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(22);
        doc.setFont('helvetica', 'bold');
        doc.text("Relatório de Desempenho", 14, 20);
        
        doc.setFontSize(10);
        doc.text(`Gerado em: ${new Date().toLocaleDateString()}`, 14, 30);
        doc.text("GuiaBarcarenense SaaS - Premium Analytics", pageWidth - 14, 30, { align: 'right' });

        // Business Info
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(16);
        doc.setFont('helvetica', 'bold');
        doc.text(myBusiness.name, 14, 55);
        
        doc.setFontSize(12);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 100, 100);
        doc.text(`${myBusiness.category} | ${myBusiness.city} - ${myBusiness.state}`, 14, 62);

        // Metrics Table
        autoTable(doc, {
            startY: 70,
            head: [['Métrica', 'Valor']],
            body: [
                ['Visualizações Totais', myBusiness.total_views.toString()],
                ['Avaliações Recebidas', reviews.length.toString()],
                ['Nota Média', myBusiness.average_rating.toString()],
                ['Fotos na Galeria', galleryPhotos.length.toString()],
                ['Plano Atual', 'Premium'],
            ],
            theme: 'grid',
            headStyles: { fillColor: [59, 130, 246] },
        });

        // Reviews Table
        const lastTablePos = (doc as any).lastAutoTable.finalY;
        
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(0, 0, 0);
        doc.text("Últimas Avaliações", 14, lastTablePos + 15);

        const reviewsData = reviews.map(r => [
            r.created_at,
            r.user_name,
            `${r.rating}/5`,
            r.comment,
            r.response ? 'Sim' : 'Não'
        ]);

        autoTable(doc, {
            startY: lastTablePos + 20,
            head: [['Data', 'Usuário', 'Nota', 'Comentário', 'Respondido']],
            body: reviewsData,
            theme: 'striped',
            headStyles: { fillColor: [71, 85, 105] },
            columnStyles: {
                3: { cellWidth: 70 } // Wider column for comment
            }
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
      if (!confirm("Tem certeza que deseja excluir esta avaliação? Esta ação não pode ser desfeita.")) return;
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
      if (file.size > MAX_FILE_SIZE) {
        alert("A imagem deve ter no máximo 2MB.");
        return;
      }
      setCoverImage(URL.createObjectURL(file));
      setImageFile(file);
    }
  };

  const handleGalleryUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file || !myBusiness) return;

      if (file.size > MAX_FILE_SIZE) {
          alert("A imagem deve ter no máximo 2MB.");
          return;
      }

      if (galleryPhotos.length >= maxGalleryPhotos) {
          alert(`Limite de ${maxGalleryPhotos} fotos atingido.`);
          return;
      }

      setIsUploadingGallery(true);
      try {
          const fileExt = file.name.split('.').pop();
          // Path: business-images/{businessId}/{timestamp}.ext
          const fileName = `${Date.now()}.${fileExt}`;
          const filePath = `${myBusiness.id}/${fileName}`;
          
          const { error: uploadError } = await supabase.storage
            .from('business-images')
            .upload(filePath, file);
            
          if (uploadError) throw uploadError;

          const { data: { publicUrl } } = supabase.storage
            .from('business-images')
            .getPublicUrl(filePath);

          await supabase.from('business_photos').insert({ 
            business_id: myBusiness.id, 
            url: publicUrl 
          });

          await fetchGalleryPhotos(myBusiness.id);
          fetchBusinesses();
      } catch (error: any) {
          console.error("Erro upload galeria", error);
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
              // Path: business-images/{businessId}/{timestamp}-cover.ext
              const fileName = `${Date.now()}-cover.${fileExt}`;
              const filePath = `${myBusiness.id}/${fileName}`;
              
              const { error: uploadError } = await supabase.storage
                .from('business-images')
                .upload(filePath, imageFile);
                
              if (uploadError) throw uploadError;
              
              const { data: { publicUrl } } = supabase.storage
                .from('business-images')
                .getPublicUrl(filePath);
                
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
  const [activeTab, setActiveTab] = useState<'overview' | 'analytics' | 'edit' | 'reviews' | 'support'>(
    shouldStart ? 'edit' : 'overview'
  );

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);
  const closeSidebar = () => setIsSidebarOpen(false);

  if (!myBusiness) return <div className="p-8 text-center pt-32">Carregando dados da empresa...</div>;

  return (
    <div className="flex min-h-screen bg-slate-50">
      
      {/* Payment Success Modal */}
      {showPaymentSuccess && (
        <div className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center backdrop-blur-sm p-4 animate-in fade-in">
             <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-slate-100 text-center relative">
                 <button onClick={() => setShowPaymentSuccess(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"><X className="w-6 h-6" /></button>
                 <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 text-green-600">
                     <CheckCircle className="w-10 h-10" />
                 </div>
                 <h2 className="text-2xl font-black text-slate-900 mb-2">Pagamento Confirmado!</h2>
                 <p className="text-slate-600 mb-6">
                     Parabéns! Seu upgrade foi realizado com sucesso. Todos os recursos do plano {isPremium ? 'Premium' : 'Profissional'} já estão liberados para você usar.
                 </p>
                 <button onClick={() => setShowPaymentSuccess(false)} className="w-full bg-primary hover:bg-blue-600 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-primary/20">
                     Começar a Usar
                 </button>
             </div>
        </div>
      )}

      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
          <div 
            className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-sm transition-opacity"
            onClick={closeSidebar}
          ></div>
      )}

      {/* Sidebar - Fixa e Completa */}
      <aside className={`
        fixed top-20 left-0 h-[calc(100vh-5rem)] w-72 bg-white border-r border-slate-200 z-40 overflow-y-auto transition-transform duration-300 ease-in-out pb-10
        lg:translate-x-0
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="p-6 border-b border-slate-100 relative bg-slate-50/50">
          <div className="flex items-start gap-3">
            <div className="w-14 h-14 rounded-xl bg-white border border-slate-200 overflow-hidden shrink-0 shadow-sm">
                {myBusiness.image_url ? (
                    <img src={myBusiness.image_url} alt="Logo" className="w-full h-full object-cover" />
                ) : (
                    <div className="w-full h-full flex items-center justify-center font-bold text-slate-400 bg-slate-100 text-lg">
                        {myBusiness.name[0]}
                    </div>
                )}
            </div>
            <div className="flex-1 min-w-0 flex flex-col justify-center">
                <h2 className="text-sm font-bold text-slate-900 truncate leading-tight" title={myBusiness.name}>{myBusiness.name}</h2>
                <span className="text-xs text-slate-500 truncate mb-1">{myBusiness.category}</span>
                <span className={`inline-flex self-start items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${
                    isPremium ? 'bg-amber-50 text-amber-700 border-amber-200' : 
                    isPro ? 'bg-blue-50 text-blue-700 border-blue-100' : 
                    'bg-slate-100 text-slate-500 border-slate-200'
                }`}>
                    {isPremium && <Crown className="w-3 h-3 fill-current" />}
                    {isBasic ? 'Gratuito' : isPro ? 'Pro' : 'Premium'}
                </span>
            </div>
          </div>
          <button onClick={closeSidebar} className="lg:hidden absolute top-4 right-4 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
          </button>
        </div>
        
        <nav className="p-4 space-y-1.5 mt-2">
          <p className="px-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 mt-2">Gestão do Negócio</p>
          
          <button 
            onClick={() => {setActiveTab('overview'); closeSidebar()}} 
            className={`w-full flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all ${
                activeTab === 'overview' 
                ? 'bg-primary text-white shadow-md shadow-primary/20' 
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <TrendingUp className="mr-3 h-5 w-5" /> Visão Geral
          </button>
          
          <button 
            onClick={() => {setActiveTab('edit'); closeSidebar()}} 
            className={`w-full flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all ${
                activeTab === 'edit' 
                ? 'bg-primary text-white shadow-md shadow-primary/20' 
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Settings className="mr-3 h-5 w-5" /> Editar Perfil
          </button>
          
          <p className="px-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 mt-8">Relacionamento</p>
          
          <button 
            onClick={() => {setActiveTab('reviews'); closeSidebar()}} 
            className={`w-full flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all ${
                activeTab === 'reviews' 
                ? 'bg-primary text-white shadow-md shadow-primary/20' 
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center flex-1"><MessageSquare className="mr-3 h-5 w-5" /> Avaliações</div>
            {reviews.length > 0 && <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold ml-2">{reviews.length}</span>}
          </button>
          
          <button 
            onClick={() => {setActiveTab('support'); closeSidebar()}} 
            className={`w-full flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all ${
                activeTab === 'support' 
                ? 'bg-primary text-white shadow-md shadow-primary/20' 
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <LifeBuoy className="mr-3 h-5 w-5" /> Suporte e Ajuda
          </button>
          
          <div className="pt-6 mt-6 border-t border-slate-100">
            <button 
                onClick={() => navigate(`/business/${myBusiness.id}`)} 
                className="w-full flex items-center px-4 py-3 text-sm font-bold rounded-xl text-slate-600 border border-slate-200 hover:border-primary hover:text-primary transition-all bg-white"
            >
                <Eye className="mr-3 h-5 w-5" /> Ver Perfil Público
            </button>
          </div>
        </nav>
      </aside>

      {/* Main Content Area - Ocupa o resto da tela e centraliza o formulário */}
      <main className="flex-1 w-full lg:pl-72 p-4 md:p-8 overflow-y-auto">
        
        {/* Mobile Header Toggle */}
        <div className="lg:hidden flex items-center justify-between mb-6 bg-white p-4 rounded-xl shadow-sm border border-slate-100">
             <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-slate-900">
                {activeTab === 'overview' && 'Visão Geral'}
                {activeTab === 'edit' && 'Editar Perfil'}
                {activeTab === 'reviews' && 'Avaliações'}
                {activeTab === 'support' && 'Suporte'}
                </h1>
             </div>
             <button onClick={toggleSidebar} className="p-2 bg-slate-50 rounded-lg border border-slate-200 text-slate-600 hover:text-primary">
                 <Menu className="w-6 h-6" />
             </button>
        </div>

        {/* Content Container - Centralizado na área disponível */}
        <div className="max-w-5xl mx-auto animate-in fade-in slide-in-from-bottom-2 duration-500">
            
            {activeTab === 'overview' && (
                <div className="space-y-8">
                    {/* Header da Seção */}
                    <div className="mb-8">
                        <h2 className="text-2xl font-bold text-slate-900">Visão Geral</h2>
                        <p className="text-slate-500">Acompanhe o desempenho do seu negócio em tempo real.</p>
                    </div>

                    {/* Stats Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
                            <div className="p-4 bg-blue-50 text-blue-600 rounded-2xl"><Eye className="w-6 h-6" /></div>
                            <div><p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Visualizações</p><h3 className="text-3xl font-black text-slate-900 mt-1">{myBusiness.total_views}</h3></div>
                        </div>
                        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
                            <div className="p-4 bg-amber-50 text-amber-600 rounded-2xl"><Star className="w-6 h-6" /></div>
                            <div><p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Nota Média</p><h3 className="text-3xl font-black text-slate-900 mt-1">{myBusiness.average_rating} <span className="text-sm font-medium text-slate-400">/ 5.0</span></h3></div>
                        </div>
                        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
                            <div className="p-4 bg-red-50 text-red-600 rounded-2xl"><ThumbsUp className="w-6 h-6" /></div>
                            <div><p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Curtidas</p><h3 className="text-3xl font-black text-slate-900 mt-1">{myBusiness.total_likes}</h3></div>
                        </div>
                    </div>

                    {/* Plan Info */}
                    <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white p-8 rounded-3xl relative overflow-hidden shadow-xl">
                        <div className="absolute top-0 right-0 w-80 h-80 bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
                        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-8">
                            <div>
                                <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 rounded-full text-xs font-bold uppercase mb-4 border border-white/10 backdrop-blur-sm">
                                    {isPremium && <Crown className="w-3 h-3 text-amber-400 fill-current" />}
                                    <span>Status da Assinatura</span>
                                </div>
                                <h2 className="text-3xl font-bold mb-3 flex items-center gap-3">
                                    {isPremium ? 'Plano Premium' : isPro ? 'Plano Profissional' : 'Plano Gratuito'}
                                </h2>
                                <p className="text-slate-300 max-w-lg leading-relaxed">
                                    {isPremium ? 'Você está maximizando seu potencial com todos os recursos desbloqueados.' : 'Desbloqueie todo o potencial do seu negócio com nossos planos avançados.'}
                                </p>
                            </div>
                            <div className="flex gap-4 shrink-0">
                                {isPremium ? (
                                    <button onClick={handleExportPDF} disabled={isGeneratingPdf} className="bg-white text-slate-900 px-6 py-3.5 rounded-xl font-bold hover:bg-slate-50 transition-all flex items-center gap-2 shadow-lg shadow-white/10">
                                        {isGeneratingPdf ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Download className="w-5 h-5" /> Relatório PDF</>}
                                    </button>
                                ) : (
                                    <button onClick={() => navigate('/pricing')} className="bg-primary hover:bg-blue-500 text-white px-8 py-3.5 rounded-xl font-bold transition-all shadow-lg shadow-primary/30 transform hover:-translate-y-1">
                                        Fazer Upgrade
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'edit' && (
                <div className="space-y-8">
                    <div className="mb-8">
                        <h2 className="text-2xl font-bold text-slate-900">Editar Perfil</h2>
                        <p className="text-slate-500">Mantenha as informações do seu negócio sempre atualizadas.</p>
                    </div>

                    {/* Basic Info */}
                    <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-slate-200">
                        <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2 pb-4 border-b border-slate-100">
                            <div className="p-2 bg-blue-50 text-primary rounded-lg"><Settings className="w-5 h-5" /></div>
                            Informações Básicas
                        </h3>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="md:col-span-2">
                                <label className="block text-sm font-bold text-slate-700 mb-2">Imagem de Capa</label>
                                <div 
                                    onClick={() => fileInputRef.current?.click()}
                                    className="w-full h-56 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center cursor-pointer hover:border-primary hover:bg-blue-50/50 transition-all group overflow-hidden relative"
                                >
                                    {coverImage ? (
                                        <img src={coverImage} className="w-full h-full object-cover transition-transform group-hover:scale-105 duration-700" />
                                    ) : (
                                        <div className="flex flex-col items-center">
                                            <div className="p-4 bg-white rounded-full shadow-sm mb-3 group-hover:scale-110 transition-transform text-slate-400 group-hover:text-primary">
                                                <Image className="w-8 h-8" />
                                            </div>
                                            <p className="text-sm text-slate-500 font-medium">Clique para enviar uma nova capa</p>
                                            <p className="text-xs text-slate-400 mt-1">Recomendado: 1200x500px (Max 2MB)</p>
                                        </div>
                                    )}
                                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm">
                                        <p className="text-white font-bold flex items-center gap-2 bg-white/20 px-4 py-2 rounded-full border border-white/30"><Upload className="w-4 h-4" /> Alterar Imagem</p>
                                    </div>
                                </div>
                                <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
                            </div>
                            
                            <div><label className="block text-sm font-bold text-slate-700 mb-2">Nome do Estabelecimento</label><input type="text" name="name" value={formData.name} onChange={handleInputChange} className="w-full p-3.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all bg-slate-50 focus:bg-white" /></div>
                            <div><label className="block text-sm font-bold text-slate-700 mb-2">Categoria</label><input type="text" name="category" value={formData.category} onChange={handleInputChange} className="w-full p-3.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all bg-slate-50 focus:bg-white" /></div>
                            <div className="md:col-span-2"><label className="block text-sm font-bold text-slate-700 mb-2">Descrição</label><textarea name="description" rows={4} value={formData.description} onChange={handleInputChange} className="w-full p-3.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all bg-slate-50 focus:bg-white resize-none"></textarea></div>
                            <div className="md:col-span-2"><label className="block text-sm font-bold text-slate-700 mb-2">Endereço Completo</label><input type="text" name="address_text" value={formData.address_text} onChange={handleInputChange} className="w-full p-3.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all bg-slate-50 focus:bg-white" placeholder="Rua, Número - Bairro" /></div>
                            <div><label className="block text-sm font-bold text-slate-700 mb-2">Cidade</label><input type="text" name="city" value={formData.city} onChange={handleInputChange} className="w-full p-3.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all bg-slate-50 focus:bg-white" /></div>
                            <div><label className="block text-sm font-bold text-slate-700 mb-2">Telefone de Contato</label><input type="text" name="phone" value={formData.phone} onChange={handleInputChange} className="w-full p-3.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all bg-slate-50 focus:bg-white" /></div>
                        </div>
                    </div>

                    {/* Advanced Info (Pro/Premium) */}
                    {(isPro || isPremium) && (
                        <>
                            <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-slate-200">
                                <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2 pb-4 border-b border-slate-100">
                                    <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><Globe className="w-5 h-5" /></div>
                                    Redes Sociais e Contato
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div><label className="block text-sm font-bold text-slate-700 mb-2">WhatsApp</label><input type="text" name="whatsapp" value={formData.whatsapp} onChange={handleInputChange} className="w-full p-3.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all bg-slate-50 focus:bg-white" placeholder="(00) 00000-0000" /></div>
                                    <div><label className="block text-sm font-bold text-slate-700 mb-2">Website</label><input type="text" name="website" value={formData.website} onChange={handleInputChange} className="w-full p-3.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all bg-slate-50 focus:bg-white" placeholder="www.seusite.com.br" /></div>
                                    <div><label className="block text-sm font-bold text-slate-700 mb-2">Instagram</label><input type="text" name="instagram" value={formData.instagram} onChange={handleInputChange} className="w-full p-3.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all bg-slate-50 focus:bg-white" placeholder="@seuusuario" /></div>
                                    <div><label className="block text-sm font-bold text-slate-700 mb-2">Facebook</label><input type="text" name="facebook" value={formData.facebook} onChange={handleInputChange} className="w-full p-3.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all bg-slate-50 focus:bg-white" placeholder="facebook.com/suapagina" /></div>
                                </div>
                            </div>

                            <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-slate-200">
                                <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2 pb-4 border-b border-slate-100">
                                    <div className="p-2 bg-amber-50 text-amber-600 rounded-lg"><Clock className="w-5 h-5" /></div>
                                    Horário de Funcionamento
                                </h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
                                    {DAYS_OF_WEEK.map(day => (
                                        <div key={day.key} className="flex items-center gap-4 group">
                                            <label className="w-24 text-sm font-bold text-slate-600 uppercase tracking-wide">{day.label.split('-')[0]}</label>
                                            <input 
                                                type="text" 
                                                value={businessHours[day.label] || ''} 
                                                onChange={(e) => handleHoursChange(day.label, e.target.value)}
                                                placeholder="08:00 - 18:00"
                                                className="flex-1 p-2.5 rounded-lg border border-slate-200 text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none bg-slate-50 focus:bg-white transition-all text-center"
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>
                            
                            <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-slate-200">
                                <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2 pb-4 border-b border-slate-100">
                                    <div className="p-2 bg-green-50 text-green-600 rounded-lg"><CreditCard className="w-5 h-5" /></div>
                                    Formas de Pagamento
                                </h3>
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                    {PAYMENT_OPTIONS.map(option => (
                                        <button 
                                            key={option} 
                                            onClick={() => togglePaymentMethod(option)}
                                            className={`p-3.5 rounded-xl text-sm font-medium border text-left flex items-center gap-3 transition-all ${
                                                selectedPayments.includes(option) 
                                                ? 'bg-green-50 border-green-500 text-green-700 ring-1 ring-green-500' 
                                                : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                                            }`}
                                        >
                                            <div className={`w-5 h-5 rounded border flex items-center justify-center ${selectedPayments.includes(option) ? 'bg-green-500 border-green-500 text-white' : 'border-slate-300 bg-white'}`}>
                                                {selectedPayments.includes(option) && <CheckCircle className="w-3.5 h-3.5" />}
                                            </div>
                                            {option}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-slate-200">
                                <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2 pb-4 border-b border-slate-100">
                                    <div className="p-2 bg-purple-50 text-purple-600 rounded-lg"><Zap className="w-5 h-5" /></div>
                                    Comodidades
                                </h3>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                    {AMENITIES_OPTIONS.map(item => (
                                        <button 
                                            key={item.id} 
                                            onClick={() => toggleAmenity(item.id)}
                                            className={`p-4 rounded-xl text-sm font-medium border flex flex-col items-center justify-center gap-3 text-center transition-all h-28 ${
                                                selectedAmenities.includes(item.id) 
                                                ? 'bg-purple-50 border-purple-500 text-purple-700 ring-1 ring-purple-500' 
                                                : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300 hover:bg-slate-50'
                                            }`}
                                        >
                                            <div className={`p-2 rounded-full ${selectedAmenities.includes(item.id) ? 'bg-purple-200 text-purple-800' : 'bg-slate-100 text-slate-400'}`}>
                                                <item.icon className="w-6 h-6" />
                                            </div>
                                            {item.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-slate-200">
                                <div className="flex justify-between items-center mb-6 pb-4 border-b border-slate-100">
                                    <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                                        <div className="p-2 bg-pink-50 text-pink-600 rounded-lg"><Image className="w-5 h-5" /></div>
                                        Galeria de Fotos
                                    </h3>
                                    <span className="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-full border border-slate-200">{galleryPhotos.length} / {maxGalleryPhotos}</span>
                                </div>
                                
                                <div className="grid grid-cols-3 sm:grid-cols-5 gap-4">
                                    {galleryPhotos.map(photo => (
                                        <div key={photo.id} className="relative aspect-square rounded-xl overflow-hidden group border border-slate-200 shadow-sm">
                                            <img src={photo.url} className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                <button onClick={() => handleDeletePhoto(photo.id, photo.url)} className="text-white hover:text-red-400 p-2 bg-white/20 rounded-full backdrop-blur-sm transition-colors">
                                                    <Trash2 className="w-5 h-5" />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                    {galleryPhotos.length < maxGalleryPhotos && (
                                        <button onClick={() => galleryInputRef.current?.click()} className="aspect-square rounded-xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400 hover:text-primary hover:border-primary hover:bg-blue-50 transition-all gap-2 group bg-slate-50">
                                            {isUploadingGallery ? <Loader2 className="w-8 h-8 animate-spin text-primary" /> : <Plus className="w-8 h-8 group-hover:scale-110 transition-transform" />}
                                            <span className="text-xs font-bold">Adicionar</span>
                                        </button>
                                    )}
                                </div>
                                <input type="file" ref={galleryInputRef} onChange={handleGalleryUpload} className="hidden" accept="image/*" />
                            </div>
                        </>
                    )}

                    {/* Save Button Bar */}
                    <div className="sticky bottom-4 z-30">
                        <div className="bg-slate-900 text-white p-4 rounded-xl shadow-2xl flex flex-col sm:flex-row justify-between items-center gap-4 border border-slate-700/50 backdrop-blur-md">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-white/10 rounded-full"><AlertCircle className="w-5 h-5 text-blue-300" /></div>
                                <span className="text-sm font-medium text-slate-300">Revise suas informações antes de salvar.</span>
                            </div>
                            <div className="flex gap-4 w-full sm:w-auto justify-end items-center">
                                {showSuccess && (
                                    <span className="flex items-center text-green-400 font-bold text-sm animate-in fade-in slide-in-from-right-5">
                                        <CheckCircle className="w-4 h-4 mr-2" /> Salvo!
                                    </span>
                                )}
                                <button 
                                    onClick={handleSave} 
                                    disabled={isSaving}
                                    className="w-full sm:w-auto bg-primary hover:bg-blue-500 text-white px-8 py-2.5 rounded-lg font-bold transition-all shadow-lg shadow-primary/20 flex items-center justify-center gap-2 disabled:opacity-50 hover:scale-105 active:scale-95"
                                >
                                    {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Salvar Alterações
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'reviews' && (
                <div className="space-y-8">
                    <div className="mb-8">
                        <h2 className="text-2xl font-bold text-slate-900">Gestão de Avaliações</h2>
                        <p className="text-slate-500">Responda aos seus clientes e gerencie sua reputação.</p>
                    </div>

                    {!isPro && !isPremium && (
                        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 p-8 rounded-3xl text-center shadow-sm">
                            <div className="w-16 h-16 bg-white text-primary rounded-full flex items-center justify-center mx-auto mb-6 shadow-md shadow-blue-100"><Lock className="w-8 h-8" /></div>
                            <h3 className="text-xl font-bold text-slate-900 mb-3">Recurso Exclusivo</h3>
                            <p className="text-slate-600 mb-8 max-w-md mx-auto">A leitura e resposta de avaliações está disponível apenas nos planos Profissional e Premium. Aumente sua nota interagindo com clientes.</p>
                            <button onClick={() => navigate('/pricing')} className="bg-primary text-white px-8 py-3 rounded-xl font-bold hover:bg-blue-600 transition shadow-lg shadow-primary/20 transform hover:-translate-y-1">Ver Planos de Upgrade</button>
                        </div>
                    )}
                    
                    {(isPro || isPremium) && (
                        <>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 text-center">
                                    <span className="text-4xl font-black text-slate-900 block mb-1">{myBusiness.average_rating}</span>
                                    <div className="flex justify-center gap-1 text-amber-400 mb-2">
                                        {[...Array(5)].map((_, i) => <Star key={i} className={`w-4 h-4 ${i < Math.round(myBusiness.average_rating) ? 'fill-current' : 'text-slate-200'}`} />)}
                                    </div>
                                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wide">Nota Geral</span>
                                </div>
                                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 text-center flex flex-col justify-center">
                                    <span className="text-3xl font-black text-slate-900 block mb-1">{reviews.length}</span>
                                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wide">Total de Avaliações</span>
                                </div>
                                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 text-center flex flex-col justify-center">
                                    <span className="text-3xl font-black text-slate-900 block mb-1">{reviews.filter(r => r.response).length}</span>
                                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wide">Respondidas</span>
                                </div>
                            </div>

                            {reviews.length === 0 ? (
                                <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 border-dashed">
                                    <div className="w-16 h-16 bg-slate-50 text-slate-300 rounded-full flex items-center justify-center mx-auto mb-4"><MessageSquare className="w-8 h-8" /></div>
                                    <h3 className="text-lg font-bold text-slate-900">Nenhuma avaliação ainda</h3>
                                    <p className="text-slate-500 mt-2">Compartilhe seu perfil para começar a receber feedbacks!</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {reviews.map(review => (
                                        <div key={review.id} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 transition-all hover:shadow-md">
                                            <div className="flex justify-between items-start mb-4">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center font-bold text-slate-500 text-lg border border-slate-200">
                                                        {review.user_name[0]}
                                                    </div>
                                                    <div>
                                                        <h4 className="font-bold text-slate-900">{review.user_name}</h4>
                                                        <div className="flex text-amber-400 text-xs mt-1 gap-0.5">
                                                            {[...Array(5)].map((_, i) => <Star key={i} className={`w-3.5 h-3.5 ${i < review.rating ? 'fill-current' : 'text-slate-200'}`} />)}
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-3">
                                                    <span className="text-xs font-bold text-slate-400 bg-slate-50 px-2 py-1 rounded-md">{review.created_at}</span>
                                                    <button onClick={() => handleDeleteReview(review.id)} className="text-slate-300 hover:text-red-500 p-1.5 hover:bg-red-50 rounded-lg transition-colors" title="Excluir"><Trash2 className="w-4 h-4" /></button>
                                                </div>
                                            </div>
                                            
                                            <div className="pl-16">
                                                <p className="text-slate-700 text-sm leading-relaxed bg-slate-50 p-4 rounded-xl rounded-tl-none border border-slate-100">{review.comment}</p>
                                                
                                                {review.response ? (
                                                    <div className="mt-4 flex gap-4">
                                                        <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center shrink-0 text-blue-600"><CornerDownRightIcon className="w-4 h-4" /></div>
                                                        <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100 w-full">
                                                            <p className="text-xs font-bold text-blue-800 mb-1 uppercase tracking-wide">Sua resposta</p>
                                                            <p className="text-sm text-slate-700">{review.response}</p>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="mt-4 pt-4">
                                                        <div className="flex gap-2">
                                                            <input 
                                                                type="text" 
                                                                placeholder="Escreva uma resposta pública agradecendo ou resolvendo..." 
                                                                className="flex-1 p-3.5 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all bg-slate-50 focus:bg-white"
                                                                value={replyText[review.id] || ''}
                                                                onChange={(e) => setReplyText({ ...replyText, [review.id]: e.target.value })}
                                                            />
                                                            <button onClick={() => handleReplySubmit(review.id)} className="px-4 bg-primary text-white rounded-xl hover:bg-blue-600 transition shadow-lg shadow-primary/20"><Send className="w-5 h-5" /></button>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </>
                    )}
                </div>
            )}

            {activeTab === 'support' && (
                <div className="max-w-2xl mx-auto space-y-8">
                    <div className="text-center mb-8">
                        <h2 className="text-2xl font-bold text-slate-900">Central de Ajuda</h2>
                        <p className="text-slate-500">Estamos aqui para garantir o sucesso do seu negócio.</p>
                    </div>

                    <div className="bg-white p-8 rounded-3xl shadow-lg border border-slate-100 text-center relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-primary to-blue-400"></div>
                        <div className="w-20 h-20 bg-blue-50 text-primary rounded-full flex items-center justify-center mx-auto mb-6"><LifeBuoy className="w-10 h-10" /></div>
                        
                        <h3 className="text-xl font-bold text-slate-900 mb-4">Precisa de suporte técnico?</h3>
                        <p className="text-slate-600 mb-8 leading-relaxed">
                            Nossa equipe de especialistas está disponível para ajudar com configurações, dúvidas sobre pagamentos ou dicas para melhorar seu perfil.
                        </p>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <a href="mailto:suporte@guiabarcarenense.com" className="p-4 rounded-xl border-2 border-slate-100 hover:border-primary hover:bg-blue-50 transition-all flex flex-col items-center gap-2 group bg-slate-50/50">
                                <Mail className="w-6 h-6 text-slate-400 group-hover:text-primary transition-colors" />
                                <span className="font-bold text-slate-700 group-hover:text-primary transition-colors">Enviar E-mail</span>
                            </a>
                            <a href="https://wa.me/5591985976958" target="_blank" rel="noreferrer" className="p-4 rounded-xl border-2 border-slate-100 hover:border-green-500 hover:bg-green-50 transition-all flex flex-col items-center gap-2 group bg-slate-50/50">
                                <Phone className="w-6 h-6 text-slate-400 group-hover:text-green-600 transition-colors" />
                                <span className="font-bold text-slate-700 group-hover:text-green-600 transition-colors">WhatsApp Suporte</span>
                            </a>
                        </div>
                    </div>
                    
                    <div className="text-center">
                        <button onClick={() => navigate('/contact')} className="text-sm font-bold text-slate-400 hover:text-primary transition-colors">
                            Ver perguntas frequentes (FAQ)
                        </button>
                    </div>
                </div>
            )}

        </div>
      </main>
    </div>
  );
};

// Helper Icon
const CornerDownRightIcon = ({className}: {className?: string}) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="15 10 20 15 15 20"/><path d="M4 4v7a4 4 0 0 0 4 4h12"/></svg>
);

export default BusinessDashboard;
