import React, { useState, useRef } from 'react';
import { useStore } from '../store';
import { User, Mail, Camera, Save, Heart, Star, CheckCircle, Loader2, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB

const UserProfile: React.FC = () => {
  const { user, updateUser, businesses, likedBusinesses } = useStore();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(user?.full_name || '');
  const [avatarPreview, setAvatarPreview] = useState(user?.avatar_url || '');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!user) return null;

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > MAX_FILE_SIZE) {
          alert("A imagem deve ter no máximo 2MB.");
          return;
      }
      // Create preview
      const objectUrl = URL.createObjectURL(file);
      setAvatarPreview(objectUrl);
      // Save file for upload
      setAvatarFile(file);
    }
  };

  const handleSave = async () => {
    if (!name.trim()) return;
    
    setIsSaving(true);
    setShowSuccess(false);
    setErrorMsg('');
    
    try {
        let finalAvatarUrl = user.avatar_url;

        // 1. Upload Avatar if changed
        if (avatarFile) {
            const fileExt = avatarFile.name.split('.').pop();
            // Path: avatars/{userId}/{timestamp}.ext
            const fileName = `${Date.now()}.${fileExt}`;
            const filePath = `${user.id}/${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from('avatars')
                .upload(filePath, avatarFile, {
                    cacheControl: '3600',
                    upsert: true
                });

            if (uploadError) throw uploadError;

            const { data: { publicUrl } } = supabase.storage
                .from('avatars')
                .getPublicUrl(filePath);

            finalAvatarUrl = publicUrl;
        }

        // 2. Update Profile Data with the URL
        await updateUser({ 
            full_name: name, 
            avatar_url: finalAvatarUrl 
        });

        setIsSaving(false);
        setShowSuccess(true);
        setAvatarFile(null); // Clear file input
        
        // Hide success message after 3 seconds
        setTimeout(() => setShowSuccess(false), 3000);

    } catch (error: any) {
        console.error("Erro ao salvar perfil:", error);
        setErrorMsg(error.message || 'Erro ao salvar as alterações. Tente novamente.');
        setIsSaving(false);
    }
  };

  // Get liked businesses details
  const myFavorites = businesses.filter(b => likedBusinesses.has(b.id));

  return (
    <div className="min-h-screen bg-slate-50 pt-24 pb-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden mb-8 relative">
            <div className="h-32 bg-gradient-to-r from-primary to-blue-600"></div>
            <div className="px-8 pb-8 relative">
                <div className="absolute -top-16 left-8">
                    <div className="relative group">
                        <div className="w-32 h-32 rounded-full border-4 border-white bg-slate-200 overflow-hidden flex items-center justify-center shadow-md">
                            {avatarPreview ? (
                                <img src={avatarPreview} alt="Profile" className="w-full h-full object-cover" />
                            ) : (
                                <span className="text-4xl font-bold text-slate-400">{name[0]?.toUpperCase()}</span>
                            )}
                        </div>
                        <button 
                            onClick={() => fileInputRef.current?.click()}
                            className="absolute bottom-1 right-1 bg-white text-slate-700 p-2 rounded-full shadow-lg border border-slate-200 hover:bg-slate-50 transition-colors"
                            title="Alterar foto"
                        >
                            <Camera className="w-4 h-4" />
                        </button>
                        <input 
                            type="file" 
                            ref={fileInputRef} 
                            onChange={handleFileChange} 
                            className="hidden" 
                            accept="image/*"
                        />
                    </div>
                </div>
                
                <div className="pt-20">
                    <h1 className="text-2xl font-bold text-slate-900 mb-1">{name || user.full_name}</h1>
                    <div className="flex items-center text-slate-500 text-sm">
                        <User className="w-4 h-4 mr-1" /> {user.role === 'business' ? 'Conta Empresarial' : 'Usuário Comum'}
                    </div>
                </div>
            </div>

            {/* Success Toast Notification */}
            {showSuccess && (
                <div className="absolute top-4 right-4 bg-green-500 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 animate-in fade-in slide-in-from-top-5 duration-300 z-10">
                    <CheckCircle className="w-5 h-5" />
                    <span className="font-bold text-sm">Perfil salvo com sucesso!</span>
                </div>
            )}
             {errorMsg && (
                <div className="absolute top-4 right-4 bg-red-500 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 animate-in fade-in slide-in-from-top-5 duration-300 z-10">
                    <AlertCircle className="w-5 h-5" />
                    <span className="font-bold text-sm">{errorMsg}</span>
                </div>
            )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Settings Column */}
            <div className="md:col-span-2 space-y-8">
                <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8">
                    <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                        <User className="w-5 h-5 text-primary" /> Dados Pessoais
                    </h2>
                    
                    <div className="space-y-6">
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2">Nome Completo</label>
                            <input 
                                type="text" 
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                                placeholder="Seu nome"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2">E-mail</label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-3.5 w-5 h-5 text-slate-400" />
                                <input 
                                    type="email" 
                                    value={user.email}
                                    disabled
                                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed"
                                />
                            </div>
                            <p className="text-xs text-slate-400 mt-2">O e-mail não pode ser alterado.</p>
                        </div>

                        <div className="pt-4 flex items-center justify-end gap-3">
                            {showSuccess && (
                                <span className="text-green-600 text-sm font-bold flex items-center animate-in fade-in">
                                    <CheckCircle className="w-4 h-4 mr-1" /> Salvo
                                </span>
                            )}
                            <button 
                                onClick={handleSave}
                                disabled={isSaving || !name.trim()}
                                className="bg-primary hover:bg-blue-600 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-primary/20 disabled:opacity-70 disabled:cursor-not-allowed disabled:shadow-none"
                            >
                                {isSaving ? (
                                    <><Loader2 className="w-4 h-4 animate-spin" /> Salvando...</>
                                ) : (
                                    <><Save className="w-4 h-4" /> Salvar Alterações</>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Favorites Column */}
            <div>
                <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 sticky top-24">
                    <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                        <Heart className="w-5 h-5 text-red-500 fill-current" /> Meus Favoritos
                    </h2>
                    
                    {myFavorites.length > 0 ? (
                        <div className="space-y-4">
                            {myFavorites.map(business => (
                                <div 
                                    key={business.id}
                                    onClick={() => navigate(`/business/${business.id}`)}
                                    className="flex gap-3 items-start p-3 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer group"
                                >
                                    <img src={business.image_url} alt={business.name} className="w-12 h-12 rounded-lg object-cover shadow-sm" />
                                    <div className="min-w-0">
                                        <h3 className="text-sm font-bold text-slate-800 truncate group-hover:text-primary transition-colors">{business.name}</h3>
                                        <div className="flex items-center text-xs text-slate-500 mb-1">
                                            <span className="bg-slate-100 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase mr-2">{business.category}</span>
                                            <Star className="w-3 h-3 text-amber-400 fill-current mr-0.5" /> {business.average_rating}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-8 text-slate-400">
                            <Heart className="w-12 h-12 mx-auto mb-2 opacity-20" />
                            <p className="text-sm">Você ainda não tem favoritos.</p>
                            <button onClick={() => navigate('/')} className="text-primary text-sm font-bold mt-2 hover:underline">Explorar locais</button>
                        </div>
                    )}
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default UserProfile;