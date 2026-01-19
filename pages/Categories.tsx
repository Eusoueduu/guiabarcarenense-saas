import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Utensils, Coffee, ShoppingCart, Briefcase, Dumbbell, Scissors, Car, Music, Search, ArrowRight } from 'lucide-react';

const CATEGORIES = [
    { id: 'restaurantes', name: 'Restaurantes', icon: Utensils, desc: 'Gastronomia e sabores', color: 'bg-orange-500', light: 'bg-orange-50 text-orange-600' },
    { id: 'cafeterias', name: 'Cafeterias', icon: Coffee, desc: 'Cafés e docerias', color: 'bg-amber-700', light: 'bg-amber-50 text-amber-800' },
    { id: 'mercados', name: 'Mercados', icon: ShoppingCart, desc: 'Compras do dia a dia', color: 'bg-green-600', light: 'bg-green-50 text-green-600' },
    { id: 'servicos', name: 'Serviços', icon: Briefcase, desc: 'Profissionais locais', color: 'bg-blue-600', light: 'bg-blue-50 text-blue-600' },
    { id: 'academias', name: 'Academias', icon: Dumbbell, desc: 'Saúde e esporte', color: 'bg-red-500', light: 'bg-red-50 text-red-600' },
    { id: 'beleza', name: 'Beleza', icon: Scissors, desc: 'Salões e estética', color: 'bg-pink-500', light: 'bg-pink-50 text-pink-600' },
    { id: 'automotivo', name: 'Automotivo', icon: Car, desc: 'Mecânica e estética', color: 'bg-slate-600', light: 'bg-slate-50 text-slate-600' },
    { id: 'lazer', name: 'Lazer & Eventos', icon: Music, desc: 'Diversão garantida', color: 'bg-purple-600', light: 'bg-purple-50 text-purple-600' },
];

const Categories: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="bg-slate-50 min-h-screen pt-24 pb-12 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
            <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 mb-4">Explore por Categorias</h1>
            <p className="text-slate-600">Encontre exatamente o que você procura navegando pelas nossas seções especializadas.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {CATEGORIES.map(cat => (
                <div 
                    key={cat.id} 
                    onClick={() => navigate(`/?category=${cat.name}`)} // Note: Home would need to read this URL param for full integration
                    className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 hover:shadow-lg hover:border-slate-200 transition-all cursor-pointer group"
                >
                    <div className={`w-14 h-14 ${cat.light} rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                        <cat.icon className="w-7 h-7" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-1 group-hover:text-primary transition-colors">{cat.name}</h3>
                    <p className="text-slate-500 text-sm mb-4">{cat.desc}</p>
                    <div className="flex items-center text-sm font-bold text-slate-400 group-hover:text-primary transition-colors">
                        Ver locais <ArrowRight className="w-4 h-4 ml-1" />
                    </div>
                </div>
            ))}
        </div>

        <div className="mt-12 text-center p-8 bg-white rounded-2xl border border-slate-100 shadow-sm">
            <h3 className="font-bold text-lg text-slate-900 mb-2">Não encontrou o que procurava?</h3>
            <p className="text-slate-500 mb-6">Utilize nossa busca inteligente para encontrar qualquer estabelecimento.</p>
            <button onClick={() => navigate('/')} className="bg-slate-900 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 mx-auto hover:bg-black transition-colors">
                <Search className="w-4 h-4" /> Ir para a Busca
            </button>
        </div>
      </div>
    </div>
  );
};

export default Categories;