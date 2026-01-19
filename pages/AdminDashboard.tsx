
import React, { useEffect, useState, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { Users, Building2, DollarSign, TrendingUp, Shield, PieChart, Activity, Search, MapPin, User, AlertCircle, CheckCircle, CreditCard, Power, Lock, Unlock, Filter, Trash2, FileText, Plus, Image as ImageIcon, Layout, Edit, X, RefreshCw, Layers, BarChart as BarChartIcon } from 'lucide-react';
import { PieChart as RePieChart, Pie, Cell, ResponsiveContainer, Tooltip as ReTooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { useStore } from '../store';
import { useNavigate } from 'react-router-dom';
import { BlogPost } from '../types';

const COLORS = ['#94a3b8', '#3b82f6', '#f59e0b']; // Slate, Blue, Amber

const AdminDashboard: React.FC = () => {
  const { user, toggleSubscriptionStatus, deleteBusiness, deleteUser, createBlogPost, updateBlogPost, fetchBlogPosts, blogPosts, deleteBlogPost } = useStore();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'blog'>('overview');
  
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalBusinesses: 0,
    planBasic: 0,
    planPro: 0,
    planPremium: 0,
    activeSubscriptions: 0,
    delinquentSubscriptions: 0,
    mrr: 0,
  });
  const [allBusinesses, setAllBusinesses] = useState<any[]>([]); 
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'frozen'>('all');

  const [blogForm, setBlogForm] = useState({ title: '', excerpt: '', category: '', content: '' });
  const [editingPostId, setEditingPostId] = useState<string | null>(null); 
  const [blogImage, setBlogImage] = useState<File | null>(null);
  const [blogImagePreview, setBlogImagePreview] = useState('');
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [isUploadingGallery, setIsUploadingGallery] = useState(false);
  const [isSubmittingBlog, setIsSubmittingBlog] = useState(false);

  const blogFileInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const blogFormRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (user && user.role !== 'admin') navigate('/');
    fetchData();
    fetchBlogPosts();
  }, [user]);

  const fetchData = async () => {
    setLoading(true);
    try {
        const { count: usersCount } = await supabase.from('profiles').select('*', { count: 'exact', head: true });
        const { data: bData } = await supabase.from('businesses').select('*');

        if (bData) {
            const activePro = bData.filter(b => b.plan === 'professional' && b.subscription_status === 'active').length;
            const activePremium = bData.filter(b => b.plan === 'premium' && b.subscription_status === 'active').length;
            
            setStats({
                totalUsers: usersCount || 0,
                totalBusinesses: bData.length,
                planBasic: bData.filter(b => b.plan === 'basic').length,
                planPro: bData.filter(b => b.plan === 'professional').length,
                planPremium: bData.filter(b => b.plan === 'premium').length,
                activeSubscriptions: bData.filter(b => b.subscription_status === 'active').length,
                delinquentSubscriptions: bData.filter(b => b.subscription_status !== 'active').length,
                mrr: (activePro * 49.90) + (activePremium * 69.90)
            });
            setAllBusinesses(bData);
        }
    } catch (error) { console.error(error); } finally { setLoading(false); }
  };

  const handleToggleStatus = async (id: string, currentStatus: string) => {
      const action = currentStatus === 'active' ? 'congelar' : 'reativar';
      if(!confirm(`Deseja realmente ${action} esta empresa?`)) return;
      try {
          await toggleSubscriptionStatus(id, currentStatus);
          await fetchData();
      } catch (error: any) { 
          alert(`ERRO: ${error.message || 'Falha ao alterar status.'}\nVerifique se você rodou o script 'supabase_admin_emergency.sql' no banco.`); 
      }
  };

  const handleDeleteBiz = async (id: string, name: string) => {
      if(!confirm(`Excluir DEFINITIVAMENTE "${name}"?`)) return;
      try { 
          await deleteBusiness(id); 
          await fetchData(); 
      } catch (error: any) { 
          alert(`ERRO: ${error.message || 'Falha ao excluir.'}\nVerifique se você rodou o script 'supabase_admin_emergency.sql' no banco.`); 
      }
  };

  const handleBlogFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          setBlogImage(file);
          setBlogImagePreview(URL.createObjectURL(file));
      }
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files) return;
      setIsUploadingGallery(true);
      try {
          const urls = [...galleryUrls];
          for (let i = 0; i < files.length; i++) {
              const file = files[i];
              const name = `blog/${Date.now()}-${i}`;
              const { error } = await supabase.storage.from('blog-images').upload(name, file);
              if (!error) {
                  const { data } = supabase.storage.from('blog-images').getPublicUrl(name);
                  urls.push(data.publicUrl);
              }
          }
          setGalleryUrls(urls);
      } finally { setIsUploadingGallery(false); }
  };

  const handleEditPost = (post: BlogPost) => {
      setEditingPostId(post.id);
      setBlogForm({ title: post.title, excerpt: post.excerpt, category: post.category, content: post.content || '' });
      setBlogImagePreview(post.image_url);
      setGalleryUrls(post.gallery || []);
      blogFormRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSavePost = async (e: React.FormEvent) => {
      e.preventDefault();
      setIsSubmittingBlog(true);
      try {
          let imageUrl = blogImagePreview;
          if (blogImage) {
              const name = `blog/cover-${Date.now()}`;
              await supabase.storage.from('blog-images').upload(name, blogImage);
              imageUrl = supabase.storage.from('blog-images').getPublicUrl(name).data.publicUrl;
          }
          const data = { ...blogForm, image_url: imageUrl, gallery: galleryUrls, author_id: user?.id };
          editingPostId ? await updateBlogPost(editingPostId, data) : await createBlogPost(data);
          setEditingPostId(null);
          setBlogForm({ title: '', excerpt: '', category: '', content: '' });
          setBlogImagePreview('');
          setGalleryUrls([]);
          alert("Sucesso!");
          fetchBlogPosts();
      } finally { setIsSubmittingBlog(false); }
  };

  const chartData = [
    { name: 'Basic', value: stats.planBasic },
    { name: 'Pro', value: stats.planPro },
    { name: 'Premium', value: stats.planPremium },
  ];

  const filteredBusinesses = allBusinesses.filter(b => {
    const matchesSearch = b.name.toLowerCase().includes(searchTerm.toLowerCase());
    if (statusFilter === 'active') return matchesSearch && b.subscription_status === 'active';
    if (statusFilter === 'frozen') return matchesSearch && b.subscription_status !== 'active';
    return matchesSearch;
  });

  if (loading) return <div className="pt-32 text-center"><Activity className="animate-spin mx-auto text-primary" /></div>;

  return (
    <div className="min-h-screen bg-slate-50 pt-20 pb-12 px-2 sm:px-4 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header Tabs */}
        <div className="bg-slate-900 text-white rounded-2xl shadow-xl overflow-hidden">
            <div className="p-6 pb-4">
                <div className="flex items-center gap-2 mb-1">
                    <Shield className="w-4 h-4 text-red-500" />
                    <span className="text-[10px] font-bold uppercase tracking-widest text-red-400">Admin Control</span>
                </div>
                <h1 className="text-xl sm:text-2xl font-black">Painel de Controle</h1>
            </div>
            <div className="flex bg-slate-800/50 px-4">
                <button onClick={() => setActiveTab('overview')} className={`flex-1 sm:flex-none py-4 px-6 text-xs font-bold border-b-2 transition-all ${activeTab === 'overview' ? 'border-primary text-white' : 'border-transparent text-slate-500'}`}>OVERVIEW</button>
                <button onClick={() => setActiveTab('blog')} className={`flex-1 sm:flex-none py-4 px-6 text-xs font-bold border-b-2 transition-all ${activeTab === 'blog' ? 'border-primary text-white' : 'border-transparent text-slate-500'}`}>BLOG</button>
            </div>
        </div>

        {activeTab === 'overview' && (
            <div className="space-y-6 animate-in fade-in">
                {/* 1. Metric Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
                    <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-slate-100">
                        <div className="flex items-center gap-2 mb-2">
                            <DollarSign className="w-4 h-4 text-green-500" />
                            <p className="text-[10px] font-bold text-slate-400 uppercase">MRR</p>
                        </div>
                        <h3 className="text-lg sm:text-2xl font-black text-slate-900">R$ {stats.mrr.toFixed(2)}</h3>
                    </div>
                    <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-slate-100">
                        <div className="flex items-center gap-2 mb-2">
                            <Building2 className="w-4 h-4 text-blue-500" />
                            <p className="text-[10px] font-bold text-slate-400 uppercase">Empresas</p>
                        </div>
                        <h3 className="text-lg sm:text-2xl font-black text-slate-900">{stats.totalBusinesses}</h3>
                    </div>
                    <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-slate-100">
                        <div className="flex items-center gap-2 mb-2">
                            <AlertCircle className="w-4 h-4 text-red-500" />
                            <p className="text-[10px] font-bold text-slate-400 uppercase">Inativas</p>
                        </div>
                        <h3 className="text-lg sm:text-2xl font-black text-slate-900">{stats.delinquentSubscriptions}</h3>
                    </div>
                    <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-slate-100">
                        <div className="flex items-center gap-2 mb-2">
                            <Users className="w-4 h-4 text-amber-500" />
                            <p className="text-[10px] font-bold text-slate-400 uppercase">Usuários</p>
                        </div>
                        <h3 className="text-lg sm:text-2xl font-black text-slate-900">{stats.totalUsers}</h3>
                    </div>
                </div>

                {/* 2. Charts Section */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                        <h3 className="text-sm font-black mb-4 flex items-center gap-2 uppercase tracking-widest text-slate-400"><PieChart className="w-4 h-4" /> Distribuição de Planos</h3>
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <RePieChart>
                                    <Pie data={chartData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                                        {chartData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                                    </Pie>
                                    <ReTooltip />
                                </RePieChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                         <h3 className="text-sm font-black mb-4 flex items-center gap-2 uppercase tracking-widest text-slate-400"><BarChartIcon className="w-4 h-4" /> Performance de Planos</h3>
                         <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={chartData}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                    <XAxis dataKey="name" />
                                    <YAxis />
                                    <ReTooltip />
                                    <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                         </div>
                    </div>
                </div>

                {/* 3. Business Management */}
                <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-slate-100">
                    <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
                        <h3 className="text-lg font-black text-slate-900">Gestão de Empresas</h3>
                        <div className="flex w-full sm:w-auto gap-2">
                            <div className="relative flex-1">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                <input 
                                    type="text" 
                                    placeholder="Buscar empresa..." 
                                    className="pl-10 pr-4 py-2 w-full rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-primary"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                            <select 
                                value={statusFilter} 
                                onChange={(e) => setStatusFilter(e.target.value as any)}
                                className="border rounded-xl px-3 py-2 text-xs font-bold outline-none bg-slate-50"
                            >
                                <option value="all">TODOS</option>
                                <option value="active">ATIVOS</option>
                                <option value="frozen">INATIVOS</option>
                            </select>
                        </div>
                    </div>

                    {/* Table View (Desktop) */}
                    <div className="overflow-x-auto hidden md:block">
                        <table className="w-full text-left">
                            <thead className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                <tr>
                                    <th className="px-4 py-3">Empresa</th>
                                    <th className="px-4 py-3">Plano</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3">Visualizações</th>
                                    <th className="px-4 py-3 text-right">Ações</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filteredBusinesses.map(biz => (
                                    <tr key={biz.id} className="hover:bg-slate-50/50 transition-colors">
                                        <td className="px-4 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded bg-slate-100 overflow-hidden"><img src={biz.image_url} className="w-full h-full object-cover" /></div>
                                                <div className="flex flex-col">
                                                    <span className="text-sm font-bold text-slate-900 truncate max-w-[150px]">{biz.name}</span>
                                                    <span className="text-[10px] text-slate-500">{biz.city}</span>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-4">
                                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${biz.plan === 'premium' ? 'bg-amber-100 text-amber-700' : biz.plan === 'professional' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600'}`}>{biz.plan}</span>
                                        </td>
                                        <td className="px-4 py-4">
                                            <div className="flex items-center gap-1.5">
                                                <div className={`w-2 h-2 rounded-full ${biz.subscription_status === 'active' ? 'bg-green-500' : 'bg-red-500'}`}></div>
                                                <span className="text-xs font-medium text-slate-700 capitalize">{biz.subscription_status}</span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-4 text-sm font-bold text-slate-900">{biz.total_views}</td>
                                        <td className="px-4 py-4 text-right">
                                            <div className="flex justify-end gap-1">
                                                <button onClick={() => handleToggleStatus(biz.id, biz.subscription_status)} className={`p-1.5 rounded-lg transition-colors ${biz.subscription_status === 'active' ? 'text-amber-600 hover:bg-amber-50' : 'text-green-600 hover:bg-green-50'}`} title={biz.subscription_status === 'active' ? 'Congelar' : 'Ativar'}>
                                                    {biz.subscription_status === 'active' ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                                                </button>
                                                <button onClick={() => handleDeleteBiz(biz.id, biz.name)} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 className="w-4 h-4" /></button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Card View (Mobile) */}
                    <div className="grid grid-cols-1 gap-4 md:hidden">
                        {filteredBusinesses.map(biz => (
                            <div key={biz.id} className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-3">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded bg-white overflow-hidden shadow-sm border border-slate-200"><img src={biz.image_url} className="w-full h-full object-cover" /></div>
                                        <div>
                                            <h4 className="font-bold text-slate-900 text-sm truncate max-w-[140px]">{biz.name}</h4>
                                            <span className="text-[10px] text-slate-500">{biz.city}</span>
                                        </div>
                                    </div>
                                    <span className={`text-[10px] font-black px-2 py-0.5 rounded uppercase ${biz.plan === 'premium' ? 'bg-amber-100 text-amber-700' : biz.plan === 'professional' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600'}`}>{biz.plan}</span>
                                </div>
                                
                                <div className="flex justify-between items-center text-xs">
                                    <div className="flex items-center gap-1.5">
                                        <div className={`w-2 h-2 rounded-full ${biz.subscription_status === 'active' ? 'bg-green-500' : 'bg-red-500'}`}></div>
                                        <span className="font-bold text-slate-700 capitalize">{biz.subscription_status}</span>
                                    </div>
                                    <span className="text-slate-500 font-bold">{biz.total_views} views</span>
                                </div>

                                <div className="flex gap-2 pt-2 border-t border-slate-200">
                                    <button onClick={() => handleToggleStatus(biz.id, biz.subscription_status)} className={`flex-1 flex justify-center items-center gap-2 py-2 rounded-lg text-xs font-bold transition-all ${biz.subscription_status === 'active' ? 'bg-amber-50 text-amber-600' : 'bg-green-50 text-green-600'}`}>
                                        {biz.subscription_status === 'active' ? <><Lock className="w-3.5 h-3.5" /> CONGELAR</> : <><Unlock className="w-3.5 h-3.5" /> ATIVAR</>}
                                    </button>
                                    <button onClick={() => handleDeleteBiz(biz.id, biz.name)} className="px-3 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-all"><Trash2 className="w-4 h-4" /></button>
                                </div>
                            </div>
                        ))}
                    </div>
                    {filteredBusinesses.length === 0 && <div className="text-center py-10 text-slate-400 text-sm">Nenhuma empresa encontrada com esses critérios.</div>}
                </div>
            </div>
        )}

        {activeTab === 'blog' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                {/* Form Blog */}
                <div ref={blogFormRef} className="lg:col-span-1 bg-white p-5 rounded-2xl shadow-sm border border-slate-200 lg:sticky lg:top-24">
                    <h3 className="text-lg font-black mb-6 flex items-center gap-2 text-slate-900">
                        {editingPostId ? <Edit className="w-5 h-5 text-amber-500" /> : <Plus className="w-5 h-5 text-primary" />}
                        {editingPostId ? 'Editar Postagem' : 'Nova Postagem'}
                    </h3>
                    
                    <form onSubmit={handleSavePost} className="space-y-4">
                        <div className="space-y-4">
                            <input type="text" required placeholder="Título do Post" value={blogForm.title} onChange={e => setBlogForm({...blogForm, title: e.target.value})} className="w-full p-3 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-primary outline-none transition-all" />
                            <input type="text" required placeholder="Categoria (ex: Gastronomia)" value={blogForm.category} onChange={e => setBlogForm({...blogForm, category: e.target.value})} className="w-full p-3 rounded-xl border border-slate-200 text-sm outline-none" />
                            <textarea placeholder="Resumo curto para o card..." rows={2} required value={blogForm.excerpt} onChange={e => setBlogForm({...blogForm, excerpt: e.target.value})} className="w-full p-3 rounded-xl border border-slate-200 text-sm outline-none"></textarea>
                            <textarea placeholder="Escreva o conteúdo completo aqui..." rows={6} required value={blogForm.content} onChange={e => setBlogForm({...blogForm, content: e.target.value})} className="w-full p-3 rounded-xl border border-slate-200 text-sm outline-none"></textarea>
                        </div>

                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Capa Principal</label>
                            <div onClick={() => blogFileInputRef.current?.click()} className="aspect-video w-full rounded-xl border-2 border-dashed border-slate-200 overflow-hidden flex items-center justify-center cursor-pointer hover:border-primary transition-colors bg-slate-50">
                                {blogImagePreview ? <img src={blogImagePreview} className="w-full h-full object-cover" /> : <ImageIcon className="text-slate-300 w-8 h-8" />}
                                <input type="file" ref={blogFileInputRef} className="hidden" onChange={handleBlogFileChange} />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <div className="flex justify-between items-center">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Galeria Adicional</label>
                                <span className="text-[10px] text-slate-400 font-bold">{galleryUrls.length} fotos</span>
                            </div>
                            <div className="grid grid-cols-4 gap-2">
                                {galleryUrls.map((url, i) => (
                                    <div key={i} className="relative aspect-square rounded-lg overflow-hidden border border-slate-100 group">
                                        <img src={url} className="w-full h-full object-cover" />
                                        <button type="button" onClick={() => setGalleryUrls(prev => prev.filter(u => u !== url))} className="absolute inset-0 bg-red-500/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                ))}
                                <button type="button" onClick={() => galleryInputRef.current?.click()} className="aspect-square rounded-lg border-2 border-dashed border-slate-200 flex items-center justify-center hover:border-primary text-slate-300 hover:text-primary transition-colors">
                                    {isUploadingGallery ? <Activity className="w-4 h-4 animate-spin text-primary" /> : <Plus className="w-5 h-5" />}
                                </button>
                                <input type="file" ref={galleryInputRef} multiple className="hidden" onChange={handleGalleryUpload} />
                            </div>
                        </div>

                        <button disabled={isSubmittingBlog} className="w-full bg-primary hover:bg-blue-600 text-white font-black py-4 rounded-xl shadow-lg shadow-primary/20 transition-all disabled:opacity-50 active:scale-95">
                            {isSubmittingBlog ? 'PUBLICANDO...' : editingPostId ? 'SALVAR ALTERAÇÕES' : 'POSTAR AGORA'}
                        </button>
                        {editingPostId && <button type="button" onClick={() => setEditingPostId(null)} className="w-full text-slate-400 text-xs font-bold hover:text-slate-600">Cancelar edição</button>}
                    </form>
                </div>

                {/* Lista de Posts */}
                <div className="lg:col-span-2 space-y-4">
                    <div className="flex justify-between items-center px-2">
                        <h3 className="font-black text-slate-900 flex items-center gap-2">Artigos Publicados <span className="text-xs bg-slate-100 px-2 py-0.5 rounded-full text-slate-500">{blogPosts.length}</span></h3>
                        <button onClick={() => fetchBlogPosts()} className="p-2 bg-white rounded-lg border shadow-sm hover:bg-slate-50"><RefreshCw className="w-4 h-4 text-slate-400" /></button>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                        {blogPosts.map(post => (
                            <div key={post.id} className="bg-white p-3 rounded-2xl shadow-sm border border-slate-100 flex gap-4 items-center group">
                                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                                    <img src={post.image_url} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex justify-between items-start">
                                        <span className="text-[10px] font-bold text-primary px-2 py-0.5 bg-blue-50 rounded-md uppercase mb-1">{post.category}</span>
                                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button onClick={() => handleEditPost(post)} className="p-1.5 text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg"><Edit className="w-4 h-4" /></button>
                                            <button onClick={() => deleteBlogPost(post.id)} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                                        </div>
                                    </div>
                                    <h4 className="font-bold text-slate-900 text-sm sm:text-base leading-tight truncate mb-1">{post.title}</h4>
                                    <p className="text-slate-500 text-xs line-clamp-1">{post.excerpt}</p>
                                    <div className="flex items-center gap-3 mt-2 text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                                        <span className="flex items-center gap-1"><Layers className="w-3 h-3" /> {post.gallery?.length || 0} fotos</span>
                                        <span>{new Date(post.created_at).toLocaleDateString()}</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                        {blogPosts.length === 0 && <div className="text-center py-20 bg-white rounded-3xl border-2 border-dashed border-slate-100 text-slate-400 font-bold">Nenhum artigo publicado ainda.</div>}
                    </div>
                </div>
            </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
