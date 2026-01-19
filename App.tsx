
import React, { useState, useRef, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import BusinessProfile from './pages/BusinessProfile';
import Pricing from './pages/Pricing';
import BusinessDashboard from './pages/BusinessDashboard';
import AdminDashboard from './pages/AdminDashboard';
import UserProfile from './pages/UserProfile';
import Contact from './pages/Contact';
import Blog from './pages/Blog';
import BlogPost from './pages/BlogPost';
import Categories from './pages/Categories';
import { Terms, Privacy, LGPD } from './pages/Legal';
import { useStore } from './store';
import { PlanType } from './types';
import { MapPin, Mail, Lock, Loader2, AlertCircle, Building2, UserCircle, CreditCard } from 'lucide-react';
import { supabase } from './lib/supabase';

// Login Page Component
const Login: React.FC = () => {
  const { login } = useStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectUrl = searchParams.get('redirect');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (data.session && data.user) {
        const { data: profile } = await supabase.from('profiles').select('*').eq('id', data.user.id).single();
        if (profile) {
          login(profile);
          if (redirectUrl) navigate(redirectUrl);
          else {
            if (profile.role === 'admin') navigate('/admin');
            else if (profile.role === 'business') navigate('/dashboard');
            else navigate('/profile');
          }
        }
      }
    } catch (err: any) { setError(err.message || 'Falha ao fazer login'); } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="flex justify-center items-center gap-2 mb-6"><div className="bg-primary text-white p-2 rounded-lg"><MapPin className="h-6 w-6" /></div><span className="font-bold text-2xl text-slate-900">GuiaBarcarenense</span></div>
        <h2 className="text-3xl font-extrabold text-slate-900">Acesse sua conta</h2>
      </div>
      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-xl shadow-slate-200/50 sm:rounded-2xl sm:px-10 border border-slate-100">
            <form onSubmit={handleLogin} className="space-y-6">
                {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}
                <div><label className="block text-sm font-medium text-slate-700 mb-1">E-mail</label><div className="relative"><Mail className="absolute left-3 top-3 w-5 h-5 text-slate-400" /><input type="email" required className="appearance-none block w-full pl-10 px-3 py-3 border border-slate-300 rounded-xl shadow-sm placeholder-slate-400 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm bg-slate-50 focus:bg-white" value={email} onChange={e => setEmail(e.target.value)} placeholder="seu@email.com" /></div></div>
                <div><label className="block text-sm font-medium text-slate-700 mb-1">Senha</label><div className="relative"><Lock className="absolute left-3 top-3 w-5 h-5 text-slate-400" /><input type="password" required className="appearance-none block w-full pl-10 px-3 py-3 border border-slate-300 rounded-xl shadow-sm placeholder-slate-400 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm bg-slate-50 focus:bg-white" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" /></div></div>
                <button type="submit" disabled={loading} className="w-full flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-md text-sm font-bold text-white bg-primary hover:bg-blue-700 transition-all disabled:opacity-70">{loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Entrar'}</button>
            </form>
            <div className="mt-6 text-center"><p className="text-sm text-slate-500">Ainda não tem conta? <button onClick={() => navigate('/register')} className="font-bold text-primary hover:underline">Cadastre-se grátis</button></p></div>
        </div>
      </div>
    </div>
  );
};

// Register Page Component
const Register: React.FC = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const { login, isAuthenticated, user, fetchBusinesses } = useStore();

    useEffect(() => {
        if (isAuthenticated) {
            if (user?.role === 'business') navigate('/dashboard');
            else if (user?.role === 'admin') navigate('/admin');
            else navigate('/profile');
        }
    }, [isAuthenticated, user, navigate]);

    const urlPlan = searchParams.get('plan') as PlanType | null;
    const [accountType, setAccountType] = useState<'user' | 'business'>(urlPlan ? 'business' : 'user');
    const [selectedPlan, setSelectedPlan] = useState<PlanType>(urlPlan || 'basic');
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [businessName, setBusinessName] = useState('');
    const [category, setCategory] = useState('');
    const [address, setAddress] = useState('');
    const [phone, setPhone] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => { if (urlPlan) { setAccountType('business'); setSelectedPlan(urlPlan); } }, [urlPlan]);

    const handleRegister = async () => {
        if (!name || !email || !password) { setError("Preencha todos os campos."); return; }
        if (accountType === 'business' && (!businessName || !category || !address || !phone)) { setError("Preencha os dados da empresa."); return; }
        setLoading(true); setError('');
        
        try {
            // 1. Criar usuário no Auth
            const { data: authData, error: authError } = await supabase.auth.signUp({
                email, password, options: { data: { full_name: name, role: accountType } }
            });
            if (authError) throw authError;
            
            if (authData.user) {
                const userId = authData.user.id;
                const isPaid = selectedPlan !== 'basic';

                // 2. Criar registro da empresa
                // SEGURANÇA: Independente do que o usuário escolher no front,
                // salvamos como 'basic' e status 'past_due' (se for pago) para impedir fraude.
                if (accountType === 'business') {
                    const { data: newBiz, error: bizError } = await supabase.from('businesses').insert({
                        owner_id: userId, 
                        name: businessName, 
                        slug: businessName.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Math.floor(Math.random() * 1000),
                        category: category.charAt(0).toUpperCase() + category.slice(1), 
                        description: `Bem-vindo ao ${businessName}.`,
                        plan: 'basic', 
                        subscription_status: isPaid ? 'past_due' : 'active', 
                        address_text: address, 
                        city: 'Barcarena', 
                        state: 'PA', 
                        phone: phone,
                        image_url: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80',
                    }).select().single();

                    if (bizError) throw bizError;
                    await fetchBusinesses();

                    // 3. Tentar iniciar Checkout do Stripe se o plano for pago
                    if (isPaid) {
                        try {
                            const { data: sessionData, error: sessionError } = await supabase.functions.invoke('create-checkout-session', {
                                body: { plan: selectedPlan, businessId: newBiz.id, email }
                            });
                            
                            if (!sessionError && sessionData?.url) {
                                window.location.href = sessionData.url;
                                return; 
                            }
                        } catch (fError) {
                            console.warn("Falha ao chamar checkout, redirecionando para planos...", fError);
                        }
                        
                        // Fallback: Se a Edge Function falhar, redireciona para Pricing para ele pagar manualmente
                        alert("Sua conta foi criada! Agora você precisa escolher o plano e realizar o pagamento para ativar seu perfil profissional.");
                        login({ id: userId, email: email, full_name: name, role: accountType });
                        navigate('/pricing');
                        return;
                    }
                }

                login({ id: userId, email: email, full_name: name, role: accountType });
                navigate(accountType === 'business' ? '/dashboard' : '/profile');
            }
        } catch (err: any) { 
            setError(err.message || "Erro ao criar conta."); 
            setLoading(false); 
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
            <div className="sm:mx-auto sm:w-full sm:max-w-md text-center px-4">
                <h2 className="text-3xl font-black text-slate-900 tracking-tight">Criar sua Conta</h2>
                <p className="mt-2 text-sm text-slate-600 font-medium">Junte-se ao maior guia da região de Barcarena.</p>
            </div>
            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-lg">
                <div className="bg-white shadow-2xl shadow-slate-200/60 sm:rounded-3xl border border-slate-100 overflow-hidden mx-4 sm:mx-0">
                    <div className="grid grid-cols-2 p-2 bg-slate-50 border-b border-slate-100">
                        <button onClick={() => setAccountType('user')} className={`flex items-center justify-center gap-2 py-3 text-sm font-bold rounded-2xl transition-all ${accountType === 'user' ? 'bg-white text-primary shadow-sm ring-1 ring-slate-200' : 'text-slate-500'}`}><UserCircle className="w-5 h-5" /> Sou Cliente</button>
                        <button onClick={() => setAccountType('business')} className={`flex items-center justify-center gap-2 py-3 text-sm font-bold rounded-2xl transition-all ${accountType === 'business' ? 'bg-white text-primary shadow-sm ring-1 ring-slate-200' : 'text-slate-500'}`}><Building2 className="w-5 h-5" /> Sou Empresa</button>
                    </div>
                    <div className="py-8 px-4 sm:px-10">
                        <div className="space-y-5">
                            {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm flex items-center gap-2 font-medium"><AlertCircle className="w-4 h-4 shrink-0" /> {error}</div>}
                            
                            {accountType === 'business' && (
                                <div className="mb-6 p-4 bg-blue-50/50 border border-blue-100 rounded-2xl">
                                    <div className="flex items-center gap-2 text-primary mb-2">
                                        <CreditCard className="w-4 h-4" />
                                        <span className="text-xs font-bold uppercase tracking-wider">Selecione o Plano</span>
                                    </div>
                                    <select value={selectedPlan} onChange={(e) => setSelectedPlan(e.target.value as PlanType)} className="block w-full px-3 py-3 border border-blue-200 rounded-xl bg-white font-bold text-slate-800 outline-none focus:ring-2 focus:ring-primary/20">
                                        <option value="basic">Plano Grátis (R$ 0,00)</option>
                                        <option value="professional">Profissional (R$ 49,90/mês)</option>
                                        <option value="premium">Premium (R$ 69,90/mês)</option>
                                    </select>
                                    <p className="text-[10px] text-blue-600 font-bold mt-3 leading-tight italic">
                                        * Planos pagos exigem pagamento imediato após o cadastro.
                                    </p>
                                </div>
                            )}

                            <div className="grid grid-cols-1 gap-5">
                                <div><label className="block text-sm font-bold text-slate-700 mb-1.5">Nome Completo</label><input type="text" className="appearance-none block w-full px-4 py-3 border border-slate-300 rounded-xl sm:text-sm bg-slate-50 focus:bg-white outline-none focus:ring-2 focus:ring-primary/20 transition-all" value={name} onChange={e => setName(e.target.value)} placeholder="Seu nome" /></div>
                                <div><label className="block text-sm font-bold text-slate-700 mb-1.5">E-mail</label><div className="relative"><Mail className="absolute left-3 top-3.5 w-5 h-5 text-slate-400" /><input type="email" className="appearance-none block w-full pl-10 px-4 py-3 border border-slate-300 rounded-xl sm:text-sm bg-slate-50 focus:bg-white outline-none focus:ring-2 focus:ring-primary/20 transition-all" value={email} onChange={e => setEmail(e.target.value)} placeholder="seu@email.com" /></div></div>
                                <div><label className="block text-sm font-bold text-slate-700 mb-1.5">Senha</label><div className="relative"><Lock className="absolute left-3 top-3.5 w-5 h-5 text-slate-400" /><input type="password" title="Mínimo 6 caracteres" className="appearance-none block w-full pl-10 px-4 py-3 border border-slate-300 rounded-xl sm:text-sm bg-slate-50 focus:bg-white outline-none focus:ring-2 focus:ring-primary/20 transition-all" value={password} onChange={e => setPassword(e.target.value)} placeholder="Mínimo 6 caracteres" /></div></div>
                            </div>

                            {accountType === 'business' && (
                                <div className="pt-6 border-t border-slate-100 animate-in fade-in slide-in-from-top-2">
                                    <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">Dados da Empresa</h3>
                                    <div className="space-y-5">
                                        <div><label className="block text-sm font-bold text-slate-700 mb-1.5">Nome Fantasia</label><input type="text" className="appearance-none block w-full px-4 py-3 border border-slate-300 rounded-xl bg-slate-50 focus:bg-white outline-none" value={businessName} onChange={e => setBusinessName(e.target.value)} placeholder="Ex: Panificadora Alfa" /></div>
                                        <div><label className="block text-sm font-bold text-slate-700 mb-1.5">Categoria</label><input list="categories" className="block w-full px-4 py-3 border border-slate-300 rounded-xl bg-slate-50 focus:bg-white outline-none" value={category} onChange={e => setCategory(e.target.value)} placeholder="Selecione..." /><datalist id="categories"><option value="Restaurantes" /><option value="Cafeterias" /><option value="Mercados" /></datalist></div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div><label className="block text-sm font-bold text-slate-700 mb-1.5">WhatsApp</label><input type="text" className="appearance-none block w-full px-4 py-3 border border-slate-300 rounded-xl bg-slate-50 focus:bg-white outline-none" value={phone} onChange={e => setPhone(e.target.value)} placeholder="(91) 90000-0000" /></div>
                                            <div><label className="block text-sm font-bold text-slate-700 mb-1.5">Endereço</label><input type="text" className="appearance-none block w-full px-4 py-3 border border-slate-300 rounded-xl bg-slate-50 focus:bg-white outline-none" value={address} onChange={e => setAddress(e.target.value)} placeholder="Rua, Número - Bairro" /></div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <button onClick={handleRegister} disabled={loading} className={`w-full flex justify-center py-4 px-4 border border-transparent rounded-2xl shadow-xl text-sm font-black text-white transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-70 disabled:hover:scale-100 ${accountType === 'user' ? 'bg-slate-900' : 'bg-primary shadow-primary/20'}`}>
                                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (accountType === 'user' ? 'CRIAR CONTA GRÁTIS' : (selectedPlan === 'basic' ? 'CADASTRAR EMPRESA GRÁTIS' : 'PAGAR E ATIVAR AGORA'))}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

const ProtectedRoute: React.FC<{ children: React.ReactNode; roles?: string[] }> = ({ children, roles }) => {
  const { user, isAuthenticated, businesses } = useStore();
  const myBusiness = businesses.find(b => b.owner_id === user?.id);

  if (!isAuthenticated) return <Navigate to="/login" />;
  
  // Se for empresa e o pagamento estiver bloqueado, manda para os planos
  if (user?.role === 'business' && myBusiness?.subscription_status === 'past_due') {
      return <Navigate to="/pricing" />;
  }

  if (roles && user && !roles.includes(user.role)) return <Navigate to="/" />;
  return <>{children}</>;
};

const App: React.FC = () => {
  const { checkSession } = useStore();
  useEffect(() => { checkSession(); }, []);
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} /><Route path="/business/:id" element={<BusinessProfile />} /><Route path="/pricing" element={<Pricing />} /><Route path="/login" element={<Login />} /><Route path="/register" element={<Register />} />
          <Route path="/categories" element={<Categories />} /><Route path="/blog" element={<Blog />} /><Route path="/blog/:id" element={<BlogPost />} /><Route path="/contact" element={<Contact />} /><Route path="/terms" element={<Terms />} /><Route path="/privacy" element={<Privacy />} /><Route path="/lgpd" element={<LGPD />} />
          <Route path="/dashboard" element={<ProtectedRoute roles={['business', 'admin']}><BusinessDashboard /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute roles={['user', 'business', 'admin']}><UserProfile /></ProtectedRoute>} />
        </Routes>
      </Layout>
    </Router>
  );
};
export default App;
