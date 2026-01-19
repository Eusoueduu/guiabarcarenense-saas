
import React, { useState } from 'react';
import { Check, X, Shield, Zap, Star, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import { supabase } from '../lib/supabase';

const Pricing: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user, businesses, upgradeBusinessPlan } = useStore();
  const [upgrading, setUpgrading] = useState<string | null>(null);

  // Find the business owned by the current user
  const myBusiness = businesses.find(b => b.owner_id === user?.id);

  const handleSelectPlan = async (plan: string) => {
    // 1. If not logged in, go to registration
    if (!isAuthenticated) {
      navigate(`/register?plan=${plan}`);
      return;
    }

    // 2. If logged in but not a business owner
    if (user?.role !== 'business' && user?.role !== 'admin') {
      alert("Sua conta é de cliente. Para cadastrar uma empresa, saia e crie uma conta empresarial.");
      return;
    }

    // 3. If already has a business
    if (myBusiness) {
        if (myBusiness.plan === plan) {
            alert("Você já está neste plano!");
            return;
        }

        setUpgrading(plan);

        try {
            // Se for Downgrade para Basic (Gratuito), faz direto
            if (plan === 'basic') {
                if (confirm("Tem certeza que deseja voltar para o plano Grátis? Seus recursos premium serão desativados.")) {
                    await upgradeBusinessPlan(myBusiness.id, 'basic');
                    alert("Plano alterado para Básico.");
                    navigate('/dashboard');
                }
                setUpgrading(null);
                return;
            }

            // Se for Upgrade (Pago), chama o Stripe via Edge Function
            const { data, error } = await supabase.functions.invoke('create-checkout-session', {
                body: { 
                    plan, 
                    businessId: myBusiness.id,
                    email: user.email 
                }
            });

            if (error) throw error;

            if (data?.url) {
                // Redireciona para o Checkout do Stripe
                window.location.href = data.url;
            } else {
                throw new Error("URL de pagamento não retornada.");
            }

        } catch (error: any) {
            console.error("Erro no upgrade:", error);
            alert(`Erro ao iniciar pagamento: ${error.message || 'Tente novamente.'}`);
            setUpgrading(null);
        }
    }
  };

  const getButtonText = (plan: string) => {
    if (upgrading === plan) return "PROCESSANDO...";
    if (!isAuthenticated) return "Começar Agora";
    if (myBusiness?.plan === plan) return "Plano Atual";
    return "Fazer Upgrade";
  };

  return (
    <div className="py-24 px-4 max-w-7xl mx-auto min-h-screen bg-slate-50">
      <div className="text-center max-w-3xl mx-auto mb-20 pt-10">
        <h2 className="text-primary font-bold tracking-wide uppercase text-sm mb-3">Planos e Preços</h2>
        <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 mb-6 tracking-tight">
            Impulsione o seu negócio <br className="hidden md:block" /> com a ferramenta certa
        </h1>
        <p className="text-xl text-slate-500 leading-relaxed">
            Escolha o plano ideal para aumentar sua visibilidade, atrair mais clientes e gerenciar sua reputação online.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-8 items-start">
        {/* Basic Plan */}
        <div className="bg-white rounded-2xl p-8 border border-slate-200 hover:border-slate-300 transition-colors shadow-sm hover:shadow-lg relative group">
          <div className="mb-6">
            <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center text-slate-600 mb-4 group-hover:scale-110 transition-transform">
                <Shield className="w-6 h-6" />
            </div>
            <h3 className="text-2xl font-bold text-slate-900">Básico</h3>
            <p className="text-slate-500 mt-2 text-sm">Ideal para quem está começando e quer marcar presença.</p>
          </div>
          <div className="mb-8">
            <span className="text-4xl font-extrabold text-slate-900">Grátis</span>
          </div>
          <button 
            disabled={myBusiness?.plan === 'basic' || !!upgrading}
            onClick={() => handleSelectPlan('basic')}
            className={`w-full py-4 px-4 font-bold rounded-xl transition-all mb-8 flex justify-center items-center ${myBusiness?.plan === 'basic' ? 'bg-slate-50 text-slate-400 cursor-not-allowed border' : 'bg-slate-100 hover:bg-slate-200 text-slate-900'}`}
          >
            {getButtonText('basic')}
          </button>
          <div className="space-y-4">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Recursos Inclusos:</p>
            <ul className="space-y-3 text-sm text-slate-600">
                <li className="flex items-start"><Check className="w-5 h-5 text-green-500 mr-3 shrink-0" /> Cadastro no guia</li>
                <li className="flex items-start"><Check className="w-5 h-5 text-green-500 mr-3 shrink-0" /> 1 Foto de perfil</li>
                <li className="flex items-start"><Check className="w-5 h-5 text-green-500 mr-3 shrink-0" /> Endereço e Telefone</li>
                <li className="flex items-start text-slate-400"><X className="w-5 h-5 mr-3 shrink-0" /> Sem sistema de avaliações</li>
                <li className="flex items-start text-slate-400"><X className="w-5 h-5 mr-3 shrink-0" /> Sem mapa interativo</li>
            </ul>
          </div>
        </div>

        {/* Professional Plan */}
        <div className="bg-white rounded-3xl p-8 border-2 border-primary shadow-xl shadow-primary/10 relative transform md:-translate-y-4 z-10">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-gradient-to-r from-primary to-blue-600 text-white px-6 py-1.5 rounded-full text-sm font-bold shadow-lg">
            Recomendado
          </div>
          <div className="mb-6">
            <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary mb-4">
                <Zap className="w-6 h-6" />
            </div>
            <h3 className="text-2xl font-bold text-slate-900">Profissional</h3>
            <p className="text-slate-500 mt-2 text-sm">Para negócios que querem crescer e profissionalizar a imagem.</p>
          </div>
          <div className="mb-8 flex items-baseline gap-1">
            <span className="text-5xl font-extrabold text-slate-900">R$ 49</span>
            <span className="text-xl font-bold text-slate-900">,90</span>
            <span className="text-slate-400 ml-2">/mês</span>
          </div>
          <button 
            disabled={myBusiness?.plan === 'professional' || !!upgrading}
            onClick={() => handleSelectPlan('professional')}
            className={`w-full py-4 px-4 font-bold rounded-xl transition-all shadow-lg transform hover:-translate-y-1 mb-8 flex justify-center items-center ${myBusiness?.plan === 'professional' ? 'bg-slate-50 text-slate-400 cursor-not-allowed border' : 'bg-primary hover:bg-blue-600 text-white shadow-primary/25 hover:shadow-primary/40'}`}
          >
            {upgrading === 'professional' && <Loader2 className="w-5 h-5 animate-spin mr-2" />}
            {getButtonText('professional')}
          </button>
          <div className="space-y-4">
            <p className="text-xs font-bold text-primary uppercase tracking-wider">Tudo do Básico, mais:</p>
            <ul className="space-y-3 text-sm text-slate-700">
                <li className="flex items-start"><Check className="w-5 h-5 text-primary mr-3 shrink-0" /> RECEBA AVALIAÇÕES</li>
                <li className="flex items-start"><Check className="w-5 h-5 text-primary mr-3 shrink-0" /> Galeria de até 10 fotos</li>
                <li className="flex items-start"><Check className="w-5 h-5 text-primary mr-3 shrink-0" /> Mapa Interativo (Google)</li>
                <li className="flex items-start"><Check className="w-5 h-5 text-primary mr-3 shrink-0" /> WhatsApp e Redes Sociais</li>
                <li className="flex items-start"><Check className="w-5 h-5 text-primary mr-3 shrink-0" /> Analytics Básicos</li>
            </ul>
          </div>
        </div>

        {/* Premium Plan */}
        <div className="bg-white rounded-2xl p-8 border border-slate-200 hover:border-amber-300 transition-colors shadow-sm hover:shadow-lg relative">
          <div className="mb-6">
            <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center text-amber-500 mb-4">
                <Star className="w-6 h-6 fill-current" />
            </div>
            <h3 className="text-2xl font-bold text-slate-900">Premium</h3>
            <p className="text-slate-500 mt-2 text-sm">Domine sua categoria e tenha máxima visibilidade.</p>
          </div>
          <div className="mb-8 flex items-baseline gap-1">
            <span className="text-4xl font-extrabold text-slate-900">R$ 69</span>
            <span className="text-lg font-bold text-slate-900">,90</span>
            <span className="text-slate-400 ml-2">/mês</span>
          </div>
          <button 
            disabled={myBusiness?.plan === 'premium' || !!upgrading}
            onClick={() => handleSelectPlan('premium')}
            className={`w-full py-4 px-4 font-bold rounded-xl transition-all mb-8 shadow-lg flex justify-center items-center ${myBusiness?.plan === 'premium' ? 'bg-slate-50 text-slate-400 cursor-not-allowed border' : 'bg-slate-900 hover:bg-black text-white hover:shadow-xl'}`}
          >
            {upgrading === 'premium' && <Loader2 className="w-5 h-5 animate-spin mr-2" />}
            {getButtonText('premium')}
          </button>
          <div className="space-y-4">
            <p className="text-xs font-bold text-amber-500 uppercase tracking-wider">Tudo do Profissional, mais:</p>
            <ul className="space-y-3 text-sm text-slate-600">
                <li className="flex items-start"><Check className="w-5 h-5 text-amber-500 mr-3 shrink-0" /> <strong>Destaque no topo</strong></li>
                <li className="flex items-start"><Check className="w-5 h-5 text-amber-500 mr-3 shrink-0" /> Selo de Verificado Premium</li>
                <li className="flex items-start"><Check className="w-5 h-5 text-amber-500 mr-3 shrink-0" /> Analytics Avançados + PDF</li>
                <li className="flex items-start"><Check className="w-5 h-5 text-amber-500 mr-3 shrink-0" /> Gerenciar Avaliações</li>
                <li className="flex items-start"><Check className="w-5 h-5 text-amber-500 mr-3 shrink-0" /> Galeria de até 15 fotos</li>
                <li className="flex items-start"><Check className="w-5 h-5 text-amber-500 mr-3 shrink-0" /> Suporte Prioritário</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Pricing;
