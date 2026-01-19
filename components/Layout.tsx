import React, { useEffect, useState, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useStore } from '../store';
import { MapPin, User, Menu, X, LogOut, BarChart, ChevronDown, LayoutDashboard, UserCircle, Settings, Heart } from 'lucide-react';

interface NavLinkProps {
  to: string;
  children: React.ReactNode;
  mobile?: boolean;
}

const NavLink: React.FC<NavLinkProps> = ({ to, children, mobile = false }) => {
    const location = useLocation();
    const isActive = location.pathname === to;
    
    if (mobile) {
        return (
          <Link 
              to={to} 
              className={`block px-4 py-3 rounded-xl text-base font-medium transition-all duration-200 ${
                  isActive 
                  ? 'bg-primary/10 text-primary' 
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
          >
              {children}
          </Link>
        );
    }

    return (
      <Link 
          to={to} 
          className={`text-sm font-medium px-4 py-2 rounded-full transition-all duration-200 ${
              isActive 
              ? 'bg-slate-100 text-slate-900 font-semibold' 
              : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
          }`}
      >
          {children}
      </Link>
    );
};

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated, logout } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = React.useState(false); // Mobile Menu
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false); // Desktop User Dropdown
  const userMenuRef = useRef<HTMLDivElement>(null);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  // Close menus on route change
  useEffect(() => {
    setIsMenuOpen(false);
    setIsUserMenuOpen(false);
  }, [location]);

  // Click outside listener for user dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isDashboard = location.pathname === '/dashboard';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 font-sans text-slate-900">
      
      {/* Navbar Moderna - Glassmorphism Fixo */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200/60 transition-all duration-300 supports-[backdrop-filter]:bg-white/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16 md:h-20">
            
            {/* Logo */}
            <div className="flex-shrink-0 flex items-center">
              <Link to="/" className="flex items-center gap-2 group focus:outline-none">
                <div className="bg-gradient-to-br from-primary to-blue-600 text-white p-2 rounded-xl shadow-lg shadow-blue-500/20 transition-transform duration-300 group-hover:scale-105 group-active:scale-95">
                  <MapPin className="h-5 w-5 fill-white/20" />
                </div>
                <span className="font-bold text-xl tracking-tight text-slate-800 group-hover:text-primary transition-colors">
                  GuiaBarcarenense
                </span>
              </Link>
            </div>
            
            {/* Desktop Navigation - Centralizada */}
            <div className="hidden md:flex items-center space-x-1 absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2">
              <NavLink to="/">Início</NavLink>
              <NavLink to="/categories">Categorias</NavLink>
              <NavLink to="/pricing">Para Empresas</NavLink>
              <NavLink to="/blog">Blog</NavLink>
            </div>
            
            {/* Right Side Actions */}
            <div className="hidden md:flex items-center space-x-4">
              {isAuthenticated ? (
                <div className="relative" ref={userMenuRef}>
                  <button 
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    className={`flex items-center gap-3 pl-1 pr-2 py-1 rounded-full transition-all border ${isUserMenuOpen ? 'bg-slate-100 border-slate-200' : 'bg-transparent border-transparent hover:bg-slate-50 hover:border-slate-100'}`}
                  >
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-slate-200 to-slate-300 p-[2px] shadow-sm">
                        <div className="w-full h-full rounded-full bg-white overflow-hidden flex items-center justify-center">
                            {user?.avatar_url ? (
                                <img src={user.avatar_url} alt="Profile" className="w-full h-full object-cover" />
                            ) : (
                                <span className="font-bold text-slate-500 text-xs">{user?.full_name[0]}</span>
                            )}
                        </div>
                    </div>
                    <div className="flex flex-col items-start mr-1">
                        <span className="text-sm font-semibold text-slate-700 leading-none max-w-[100px] truncate">{user?.full_name.split(' ')[0]}</span>
                    </div>
                    <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${isUserMenuOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {/* Dropdown Menu */}
                  {isUserMenuOpen && (
                    <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 animate-in fade-in slide-in-from-top-2 z-50 overflow-hidden ring-1 ring-black/5">
                        <div className="px-5 py-4 border-b border-slate-50 bg-slate-50/50">
                            <p className="text-sm font-bold text-slate-900 truncate">{user?.full_name}</p>
                            <p className="text-xs text-slate-500 truncate font-medium">{user?.email}</p>
                            <div className="mt-2 inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide bg-blue-50 text-blue-700 border border-blue-100">
                                {user?.role === 'business' ? 'Conta Empresarial' : user?.role === 'admin' ? 'Administrador' : 'Usuário'}
                            </div>
                        </div>

                        <div className="py-2">
                            {(user?.role === 'business' || user?.role === 'admin') && (
                            <Link 
                                to={user.role === 'admin' ? '/admin' : '/dashboard'} 
                                className="flex items-center gap-3 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-primary transition-colors"
                            >
                                <LayoutDashboard className="w-4 h-4" /> 
                                {user.role === 'admin' ? 'Painel Admin' : 'Dashboard'}
                            </Link>
                            )}
                            
                            <Link 
                            to="/profile" 
                            className="flex items-center gap-3 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-primary transition-colors"
                            >
                            <UserCircle className="w-4 h-4" /> Meu Perfil
                            </Link>

                            <Link 
                            to="/profile" 
                            className="flex items-center gap-3 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-primary transition-colors"
                            >
                            <Heart className="w-4 h-4" /> Favoritos
                            </Link>
                        </div>

                        <div className="border-t border-slate-100 pt-2 pb-1 mt-1">
                          <button 
                            onClick={handleLogout}
                            className="flex w-full items-center gap-3 px-5 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
                          >
                             <LogOut className="w-4 h-4" /> Sair da conta
                          </button>
                        </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-4">
                  <Link to="/login" className="text-sm font-bold text-slate-600 hover:text-slate-900 transition-colors px-2">
                    Entrar
                  </Link>
                  <Link to="/register" className="group relative bg-slate-900 text-white px-5 py-2.5 rounded-full text-sm font-bold shadow-lg shadow-slate-900/20 hover:shadow-xl hover:-translate-y-0.5 transition-all overflow-hidden">
                    <span className="relative z-10">Criar Conta</span>
                    <div className="absolute inset-0 bg-gradient-to-r from-primary to-blue-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  </Link>
                </div>
              )}
            </div>

            {/* Mobile Menu Button */}
            <div className="flex items-center md:hidden">
              <button 
                onClick={() => setIsMenuOpen(!isMenuOpen)} 
                className="p-2.5 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors focus:outline-none focus:ring-2 focus:ring-slate-200"
              >
                {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>
            </div>
          </div>
        </div>
        
        {/* Mobile Menu Overlay */}
        {isMenuOpen && (
          <div className="md:hidden absolute top-full left-0 w-full bg-white border-t border-slate-100 shadow-2xl animate-in slide-in-from-top-5 z-40 max-h-[calc(100vh-80px)] overflow-y-auto">
            <div className="p-4 space-y-1">
              <NavLink to="/" mobile>Início</NavLink>
              <NavLink to="/categories" mobile>Categorias</NavLink>
              <NavLink to="/pricing" mobile>Para Empresas</NavLink>
              <NavLink to="/blog" mobile>Blog</NavLink>
              
              <div className="my-4 border-t border-slate-100"></div>

              {isAuthenticated ? (
                 <div className="space-y-2">
                    <div className="px-4 py-2 flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-500 overflow-hidden border border-slate-200">
                            {user?.avatar_url ? <img src={user.avatar_url} className="w-full h-full object-cover" /> : user?.full_name[0]}
                        </div>
                        <div className="overflow-hidden">
                            <span className="font-bold text-slate-900 block truncate">{user?.full_name}</span>
                            <span className="text-xs text-slate-500 block truncate">{user?.email}</span>
                        </div>
                    </div>

                   {(user?.role === 'business' || user?.role === 'admin') && (
                     <Link to={user.role === 'admin' ? '/admin' : '/dashboard'} className="flex items-center gap-3 w-full px-4 py-3 text-base font-bold text-primary bg-blue-50/50 rounded-xl">
                        <LayoutDashboard className="w-5 h-5" /> 
                        {user.role === 'admin' ? 'Painel Admin' : 'Dashboard'}
                     </Link>
                   )}
                   
                   <Link to="/profile" className="flex items-center gap-3 w-full px-4 py-3 text-base font-medium text-slate-700 hover:bg-slate-50 rounded-xl">
                      <UserCircle className="w-5 h-5" /> Meu Perfil
                   </Link>
                   
                   <button onClick={handleLogout} className="flex items-center gap-3 w-full px-4 py-3 text-base font-medium text-red-500 hover:bg-red-50 rounded-xl">
                      <LogOut className="w-5 h-5" /> Sair da conta
                   </button>
                 </div>
              ) : (
                 <div className="grid grid-cols-2 gap-4 mt-2">
                  <Link to="/login" className="flex justify-center px-4 py-3.5 text-base font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors">Entrar</Link>
                  <Link to="/register" className="flex justify-center px-4 py-3.5 text-base font-bold text-white bg-slate-900 hover:bg-black rounded-xl shadow-lg transition-all">Cadastrar</Link>
                 </div>
              )}
            </div>
          </div>
        )}
      </nav>
      
      {/* Main Content Spacer to avoid overlap with fixed header */}
      <main className="flex-grow pt-20">
        {children}
      </main>

      {/* Footer */}
      <footer className={`bg-slate-950 text-white pt-20 pb-10 border-t border-slate-800 transition-all duration-300 ${isDashboard ? 'lg:pl-72' : ''}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
            <div className="col-span-1 md:col-span-2">
              <div className="flex items-center gap-2 mb-6">
                <div className="bg-white text-slate-900 p-1.5 rounded-lg">
                  <MapPin className="h-5 w-5" />
                </div>
                <span className="font-bold text-2xl tracking-tight">GuiaBarcarenense</span>
              </div>
              <p className="text-slate-400 text-sm leading-relaxed max-w-sm mb-8">
                A plataforma definitiva para conectar pessoas aos melhores negócios locais. 
                Descubra, avalie e compartilhe experiências únicas na sua cidade.
              </p>
              <div className="flex gap-4">
                  <a href="#" className="w-10 h-10 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center hover:bg-primary hover:border-primary hover:text-white cursor-pointer transition-all text-slate-400">IG</a>
                  <a href="#" className="w-10 h-10 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center hover:bg-primary hover:border-primary hover:text-white cursor-pointer transition-all text-slate-400">FB</a>
                  <a href="#" className="w-10 h-10 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center hover:bg-primary hover:border-primary hover:text-white cursor-pointer transition-all text-slate-400">LN</a>
              </div>
            </div>
            
            <div>
              <h3 className="font-bold text-lg mb-6 text-white tracking-wide">Explorar</h3>
              <ul className="text-slate-400 text-sm space-y-4">
                <li><Link to="/" className="hover:text-primary transition-colors flex items-center gap-2"><span className="w-1 h-1 bg-slate-600 rounded-full"></span> Início</Link></li>
                <li><Link to="/categories" className="hover:text-primary transition-colors flex items-center gap-2"><span className="w-1 h-1 bg-slate-600 rounded-full"></span> Categorias</Link></li>
                <li><Link to="/pricing" className="hover:text-primary transition-colors flex items-center gap-2"><span className="w-1 h-1 bg-slate-600 rounded-full"></span> Planos</Link></li>
                <li><Link to="/blog" className="hover:text-primary transition-colors flex items-center gap-2"><span className="w-1 h-1 bg-slate-600 rounded-full"></span> Blog</Link></li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-bold text-lg mb-6 text-white tracking-wide">Institucional</h3>
              <ul className="text-slate-400 text-sm space-y-4">
                <li><Link to="/terms" className="hover:text-primary transition-colors flex items-center gap-2"><span className="w-1 h-1 bg-slate-600 rounded-full"></span> Termos de Uso</Link></li>
                <li><Link to="/privacy" className="hover:text-primary transition-colors flex items-center gap-2"><span className="w-1 h-1 bg-slate-600 rounded-full"></span> Privacidade</Link></li>
                <li><Link to="/lgpd" className="hover:text-primary transition-colors flex items-center gap-2"><span className="w-1 h-1 bg-slate-600 rounded-full"></span> LGPD</Link></li>
                <li><Link to="/contact" className="hover:text-primary transition-colors flex items-center gap-2"><span className="w-1 h-1 bg-slate-600 rounded-full"></span> Contato</Link></li>
              </ul>
            </div>
          </div>
          
          <div className="pt-8 border-t border-slate-900 flex flex-col md:flex-row justify-between items-center gap-4">
             <p className="text-slate-600 text-sm">© 2026 GuiaBarcarenense SaaS. Todos os direitos reservados.</p>
             <div className="flex items-center gap-2 text-sm text-slate-600 font-medium">
                <span>Desenvolvido com excelência</span>
             </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Layout;