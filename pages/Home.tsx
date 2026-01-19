
import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Star, Heart, MapPin, Coffee, Utensils, ShoppingCart, Briefcase, ChevronRight, ArrowRight, Tag, Dumbbell, Scissors, Car, Music } from 'lucide-react';
import { useStore } from '../store';
import { Business, normalizeCategory } from '../types';

// Helper to assign icons and colors based on category name
const getCategoryStyle = (category: string) => {
  const normalized = category.toLowerCase();
  
  if (normalized.includes('restaurante') || normalized.includes('comida') || normalized.includes('burger') || normalized.includes('pizza')) {
    return { icon: Utensils, color: 'bg-orange-500', lightColor: 'bg-orange-50 text-orange-600' };
  }
  if (normalized.includes('café') || normalized.includes('padaria') || normalized.includes('doceria')) {
    return { icon: Coffee, color: 'bg-amber-700', lightColor: 'bg-amber-50 text-amber-800' };
  }
  if (normalized.includes('mercado') || normalized.includes('loja') || normalized.includes('moda')) {
    return { icon: ShoppingCart, color: 'bg-green-600', lightColor: 'bg-green-50 text-green-600' };
  }
  if (normalized.includes('serviço') || normalized.includes('tech') || normalized.includes('consultoria')) {
    return { icon: Briefcase, color: 'bg-blue-600', lightColor: 'bg-blue-50 text-blue-600' };
  }
  if (normalized.includes('academia') || normalized.includes('esporte') || normalized.includes('saúde')) {
    return { icon: Dumbbell, color: 'bg-red-500', lightColor: 'bg-red-50 text-red-600' };
  }
  if (normalized.includes('beleza') || normalized.includes('cabelo') || normalized.includes('barbearia')) {
    return { icon: Scissors, color: 'bg-pink-500', lightColor: 'bg-pink-50 text-pink-600' };
  }
  if (normalized.includes('auto') || normalized.includes('mecanica') || normalized.includes('carro') || normalized.includes('borracharia')) {
    return { icon: Car, color: 'bg-slate-600', lightColor: 'bg-slate-50 text-slate-600' };
  }
  if (normalized.includes('festa') || normalized.includes('evento') || normalized.includes('show')) {
    return { icon: Music, color: 'bg-purple-600', lightColor: 'bg-purple-50 text-purple-600' };
  }

  // Default Fallback
  return { icon: Tag, color: 'bg-indigo-500', lightColor: 'bg-indigo-50 text-indigo-600' };
};

const BusinessCard: React.FC<{ business: Business }> = ({ business }) => {
  const navigate = useNavigate();
  const { toggleLike, likedBusinesses, isAuthenticated } = useStore();
  const isLiked = likedBusinesses.has(business.id);
  const isPremium = business.plan === 'premium';
  
  // Exibe a categoria normalizada no card também para consistência
  const displayCategory = normalizeCategory(business.category);

  return (
    <div 
      className={`group bg-white rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer overflow-hidden border border-slate-100 flex flex-col h-full transform hover:-translate-y-1 ${isPremium ? 'ring-1 ring-amber-400/30' : ''}`}
      onClick={() => navigate(`/business/${business.id}`)}
    >
      <div className="relative h-56 overflow-hidden">
        <img 
            src={business.image_url} 
            alt={business.name} 
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" 
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-60"></div>
        
        <div className="absolute top-3 left-3 flex gap-2">
            <span className="bg-white/95 backdrop-blur-sm px-2.5 py-1 rounded-md text-xs font-bold text-slate-800 uppercase tracking-wide shadow-sm">
                {displayCategory}
            </span>
            {isPremium && (
                <span className="bg-amber-500 text-white px-2.5 py-1 rounded-md text-xs font-bold shadow-sm flex items-center gap-1">
                <Star className="w-3 h-3 fill-current" /> Premium
                </span>
            )}
        </div>

        <button 
          className={`absolute top-3 right-3 p-2.5 rounded-full backdrop-blur-md shadow-sm transition-all duration-200 ${isLiked ? 'bg-white text-red-500 scale-110' : 'bg-black/20 text-white hover:bg-white hover:text-slate-900'}`}
          onClick={(e) => {
            e.stopPropagation();
            if(!isAuthenticated) {
                // Redirect to login preserving the current page
                navigate(`/login?redirect=${encodeURIComponent(window.location.pathname)}`);
                return;
            }
            toggleLike(business.id);
          }}
        >
          <Heart className={`w-5 h-5 ${isLiked ? 'fill-current' : ''}`} />
        </button>
        
        <div className="absolute bottom-3 left-3 text-white">
            <div className="flex items-center gap-1 text-xs font-medium bg-black/30 backdrop-blur-sm px-2 py-1 rounded-full border border-white/10">
                <MapPin className="w-3 h-3" />
                <span className="truncate max-w-[200px]">{business.city} - {business.state}</span>
            </div>
        </div>
      </div>

      <div className="p-5 flex flex-col flex-grow">
        <div className="flex justify-between items-start mb-2">
           <h3 className="font-bold text-lg text-slate-900 group-hover:text-primary transition-colors line-clamp-1">{business.name}</h3>
           <div className="flex items-center bg-green-50 border border-green-100 px-2 py-0.5 rounded text-green-700 font-bold text-sm shrink-0 ml-2">
              <span className="mr-1">{business.average_rating > 0 ? business.average_rating : '-'}</span>
              <Star className="w-3.5 h-3.5 fill-current" />
           </div>
        </div>
        
        <p className="text-slate-500 text-sm mb-4 line-clamp-2 leading-relaxed flex-grow">{business.description}</p>
        
        <div className="pt-4 border-t border-slate-50 mt-auto flex items-center justify-between">
            <span className="text-xs text-slate-400 font-medium">{business.total_views} visualizações</span>
            <span className="text-primary text-sm font-medium flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                Ver perfil <ChevronRight className="w-4 h-4" />
            </span>
        </div>
      </div>
    </div>
  );
};

const Home: React.FC = () => {
  const navigate = useNavigate();
  const { businesses, fetchBusinesses, isLoading } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  useEffect(() => {
    fetchBusinesses();
  }, []);

  // Dynamically derive categories from registered businesses
  // FIX: Normaliza todas as categorias ANTES de agrupar para evitar duplicatas visuais
  const dynamicCategories = useMemo(() => {
    // 1. Get unique normalized category names
    const uniqueNames = Array.from(new Set(businesses.map(b => normalizeCategory(b.category)))) as string[];
    
    // 2. Map to style objects
    return uniqueNames.map(name => ({
      name,
      ...getCategoryStyle(name)
    })).sort((a, b) => a.name.localeCompare(b.name));
  }, [businesses]);

  const filteredBusinesses = useMemo(() => {
    let result = businesses.filter(b => {
      // Normaliza a categoria do negócio para comparação, garantindo que o filtro funcione
      // mesmo que o dado no banco esteja "padaria" e o filtro seja "Padarias"
      const normalizedBizCategory = normalizeCategory(b.category);

      const matchesSearch = b.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            b.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            normalizedBizCategory.toLowerCase().includes(searchTerm.toLowerCase());
                            
      const matchesCategory = selectedCategory ? normalizedBizCategory === selectedCategory : true;
      return matchesSearch && matchesCategory;
    });

    result.sort((a, b) => {
      const planWeight = { premium: 3, professional: 2, basic: 1 };
      return planWeight[b.plan] - planWeight[a.plan];
    });

    return result;
  }, [searchTerm, selectedCategory, businesses]);

  return (
    <div className="pb-12 bg-slate-50 min-h-screen">
      {/* Modern Hero Section */}
      <div className="relative pt-24 md:pt-32 pb-24 px-4 overflow-hidden">
        {/* Background Gradients */}
        <div className="absolute inset-0 bg-slate-900">
             <div className="absolute inset-0 bg-gradient-to-r from-blue-900 to-slate-900 opacity-90"></div>
             <div className="absolute top-0 right-0 w-full h-full bg-[url('https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?ixlib=rb-4.0.3&auto=format&fit=crop&w=2070&q=80')] bg-cover bg-center mix-blend-overlay opacity-20"></div>
        </div>
        
        <div className="relative max-w-5xl mx-auto text-center z-10">
          <span className="inline-block py-1 px-3 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs font-bold tracking-wider uppercase mb-6 backdrop-blur-sm">
            O seu guia definitivo
          </span>
          <h1 className="text-3xl md:text-6xl font-extrabold text-white mb-6 tracking-tight leading-tight">
            Descubra os melhores lugares <br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-teal-400">da sua cidade</span>
          </h1>
          <p className="text-base md:text-xl text-slate-300 mb-10 max-w-2xl mx-auto leading-relaxed">
            Encontre restaurantes, serviços e lojas avaliados pela comunidade. 
            Conecte-se com o que há de melhor ao seu redor.
          </p>
          
          <div className="bg-white p-2 rounded-2xl shadow-2xl shadow-blue-900/50 flex flex-col md:flex-row gap-2 max-w-2xl mx-auto border border-white/10 backdrop-blur-sm">
            <div className="flex-grow flex items-center px-4 bg-slate-50 rounded-xl border border-transparent focus-within:border-primary focus-within:bg-white transition-all">
              <Search className="text-slate-400 w-5 h-5 mr-3" />
              <input 
                type="text" 
                placeholder="Ex: Café, Mecânica, Sushi..." 
                className="w-full bg-transparent py-4 outline-none text-slate-800 placeholder-slate-400 text-base md:text-lg"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <button className="bg-primary hover:bg-blue-600 text-white font-bold py-4 px-8 rounded-xl transition-all shadow-lg hover:shadow-primary/30 active:scale-95 text-lg">
              Buscar
            </button>
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-4 text-sm text-slate-400">
             <span>Populares:</span>
             {dynamicCategories.slice(0, 4).map(cat => (
                 <button key={cat.name} onClick={() => setSearchTerm(cat.name)} className="hover:text-white underline decoration-slate-600 hover:decoration-white underline-offset-4">
                     {cat.name}
                 </button>
             ))}
          </div>
        </div>
      </div>

      {/* Dynamic Categories */}
      {dynamicCategories.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 -mt-10 relative z-20">
          <div className="bg-white rounded-2xl shadow-xl p-4 md:p-8 border border-slate-100">
              <div className="flex justify-between items-end mb-6">
                  <h2 className="text-xl font-bold text-slate-800">Categorias</h2>
                  {selectedCategory && (
                    <button onClick={() => setSelectedCategory(null)} className="text-sm text-primary font-medium hover:underline flex items-center gap-1">
                        Limpar filtro <XCircleIcon className="w-4 h-4" />
                    </button>
                  )}
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {dynamicCategories.map((cat) => (
                  <button 
                  key={cat.name}
                  onClick={() => setSelectedCategory(selectedCategory === cat.name ? null : cat.name)}
                  className={`group p-4 rounded-xl transition-all flex flex-col items-center gap-3 border text-center ${selectedCategory === cat.name ? 'border-primary bg-blue-50 ring-2 ring-primary/20' : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50'}`}
                  >
                  <div className={`p-3 rounded-lg ${selectedCategory === cat.name ? 'bg-primary text-white' : cat.lightColor} group-hover:scale-110 transition-transform`}>
                      <cat.icon className="w-6 h-6" />
                  </div>
                  <span className={`font-bold text-sm block truncate w-full ${selectedCategory === cat.name ? 'text-primary' : 'text-slate-700'}`}>
                      {cat.name}
                  </span>
                  </button>
              ))}
              </div>
          </div>
        </div>
      )}

      {/* Results */}
      <div className="max-w-7xl mx-auto px-4 mt-16">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-slate-900">
                {selectedCategory ? `${selectedCategory}` : 'Destaques e Recomendados'}
            </h2>
            <p className="text-sm md:text-base text-slate-500 mt-1">Os melhores estabelecimentos selecionados para você</p>
          </div>
          <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap ml-2">{filteredBusinesses.length} resultados</span>
        </div>

        {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {[1,2,3].map(i => (
                    <div key={i} className="bg-white rounded-2xl h-96 animate-pulse">
                        <div className="h-56 bg-slate-200 rounded-t-2xl"></div>
                        <div className="p-5 space-y-4">
                            <div className="h-4 bg-slate-200 rounded w-3/4"></div>
                            <div className="h-4 bg-slate-200 rounded w-full"></div>
                            <div className="h-4 bg-slate-200 rounded w-1/2"></div>
                        </div>
                    </div>
                ))}
            </div>
        ) : filteredBusinesses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredBusinesses.map((b) => (
              <BusinessCard key={b.id} business={b} />
            ))}
          </div>
        ) : (
          <div className="text-center py-24 bg-white rounded-2xl border-2 border-dashed border-slate-200">
             <div className="bg-slate-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Search className="w-8 h-8 text-slate-300" />
             </div>
             <h3 className="text-lg font-bold text-slate-900 mb-1">Nenhum resultado encontrado</h3>
             <p className="text-slate-500 mb-4">Tente buscar por outro termo ou categoria.</p>
             <button onClick={() => {setSearchTerm(''); setSelectedCategory(null)}} className="text-primary font-bold hover:underline">Limpar filtros</button>
          </div>
        )}
      </div>

      {/* CTA Section */}
      <div className="max-w-7xl mx-auto px-4 mt-24 mb-12">
        <div className="relative bg-slate-900 rounded-3xl p-8 md:p-16 overflow-hidden">
          <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-primary/20 to-transparent"></div>
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl"></div>
          
          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="max-w-xl">
               <span className="text-blue-400 font-bold tracking-wide uppercase text-sm mb-2 block">Para donos de negócios</span>
               <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">Aumente sua visibilidade na cidade</h2>
               <p className="text-slate-300 text-lg leading-relaxed mb-8">Cadastre sua empresa gratuitamente hoje, apareça para milhares de clientes locais e acompanhe suas métricas de sucesso em tempo real.</p>
               <div className="flex gap-4">
                   <button 
                    onClick={() => navigate('/pricing')}
                    className="bg-primary hover:bg-blue-600 text-white font-bold py-3 px-8 rounded-xl transition-all shadow-lg shadow-primary/30 flex items-center"
                   >
                    Começar Agora <ArrowRight className="ml-2 w-5 h-5" />
                   </button>
               </div>
            </div>
            
            {/* Visual Abstract representation of dashboard */}
            <div className="hidden md:block relative w-80 h-64 bg-slate-800 rounded-lg border border-slate-700 shadow-2xl transform rotate-3 hover:rotate-0 transition-transform duration-500">
                <div className="absolute top-4 left-4 right-4 h-32 bg-slate-700/50 rounded animate-pulse"></div>
                <div className="absolute bottom-4 left-4 w-32 h-20 bg-primary/20 rounded"></div>
                <div className="absolute bottom-4 right-4 w-32 h-20 bg-slate-700/50 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Helper for X icon since Lucide imports might vary slightly in versions
const XCircleIcon = ({className}: {className?: string}) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/></svg>
);

export default Home;
