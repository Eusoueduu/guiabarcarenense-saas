import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Calendar, User, Clock, ChevronLeft, ChevronRight, Share2, Facebook, Twitter, Link as LinkIcon, Check, MessageCircle } from 'lucide-react';

interface FullPost {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  image_url: string;
  gallery?: string[];
  category: string;
  created_at: string;
  author_id: string;
}

const WhatsAppIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} xmlns="http://www.w3.org/2000/svg">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
  </svg>
);

const BlogPost: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [post, setPost] = useState<FullPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fetchPost = async () => {
      try {
        const { data, error } = await supabase
          .from('posts')
          .select('*')
          .eq('id', id)
          .single();

        if (error) throw error;
        setPost(data);
      } catch (err) {
        console.error("Erro ao buscar post", err);
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchPost();
  }, [id]);

  // --- SHARE FUNCTIONS ---
  const currentUrl = window.location.href;

  const handleNativeShare = () => {
    if (navigator.share && post) {
      navigator.share({
        title: post.title,
        text: post.excerpt,
        url: currentUrl,
      }).catch(console.error);
    } else {
      handleCopyLink();
    }
  };

  const handleCopyLink = () => {
      navigator.clipboard.writeText(currentUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
  };

  const handleWhatsApp = () => {
      if (!post) return;
      const text = encodeURIComponent(`Confira "${post.title}" no GuiaBarcarenense:`);
      const url = encodeURIComponent(currentUrl);
      window.open(`https://api.whatsapp.com/send?text=${text}%20${url}`, '_blank');
  };

  const handleFacebook = () => {
      const url = encodeURIComponent(currentUrl);
      window.open(`https://www.facebook.com/sharer/sharer.php?u=${url}`, '_blank');
  };

  const handleTwitter = () => {
      if (!post) return;
      const text = encodeURIComponent(post.title);
      const url = encodeURIComponent(currentUrl);
      window.open(`https://twitter.com/intent/tweet?text=${text}&url=${url}`, '_blank');
  };

  // --- CAROUSEL FUNCTIONS ---
  const nextImage = () => {
      if (!post || !post.gallery) return;
      const images = [post.image_url, ...(post.gallery || [])];
      setCurrentImageIndex((prev) => (prev + 1) % images.length);
  };

  const prevImage = () => {
      if (!post) return;
      const images = [post.image_url, ...(post.gallery || [])];
      setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
  };
  
  const selectImage = (index: number) => {
      setCurrentImageIndex(index);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white pt-24 flex justify-center">
        <div className="animate-pulse flex flex-col items-center gap-4 w-full max-w-3xl px-4">
           <div className="h-4 bg-slate-200 w-24 rounded"></div>
           <div className="h-10 bg-slate-200 w-3/4 rounded mt-4"></div>
           <div className="h-10 bg-slate-200 w-2/3 rounded"></div>
           <div className="h-96 bg-slate-200 w-full rounded-2xl mt-8"></div>
           <div className="h-4 bg-slate-200 w-full rounded mt-8"></div>
           <div className="h-4 bg-slate-200 w-full rounded"></div>
           <div className="h-4 bg-slate-200 w-full rounded"></div>
        </div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="min-h-screen bg-slate-50 pt-32 text-center px-4">
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Artigo não encontrado</h2>
        <p className="text-slate-500 mb-6">O conteúdo que você procura pode ter sido removido ou não existe.</p>
        <Link to="/blog" className="inline-flex items-center text-primary font-bold hover:underline">
          <ChevronLeft className="w-4 h-4 mr-1" /> Voltar para o Blog
        </Link>
      </div>
    );
  }

  // Combine images for the carousel
  const allImages = [post.image_url, ...(post.gallery || [])];
  const dateFormatted = new Date(post.created_at).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="bg-white min-h-screen pb-20">
      {/* Progress Bar (Visual Flair) */}
      <div className="fixed top-0 left-0 h-1 bg-gradient-to-r from-primary to-blue-400 z-50 w-full animate-in slide-in-from-left duration-1000"></div>

      {/* Header Section */}
      <header className="pt-28 pb-12 px-4 max-w-4xl mx-auto text-center relative">
        <div className="absolute top-24 left-0 md:-left-12 lg:-left-24">
            <Link to="/blog" className="hidden md:flex items-center justify-center w-10 h-10 rounded-full border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-primary transition-colors">
                <ChevronLeft className="w-5 h-5" />
            </Link>
        </div>

        <div className="inline-block px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold uppercase tracking-wider mb-6">
            {post.category}
        </div>
        
        <h1 className="text-3xl md:text-5xl lg:text-6xl font-extrabold text-slate-900 leading-tight mb-8 tracking-tight">
            {post.title}
        </h1>

        <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-slate-500 border-t border-b border-slate-100 py-6">
            <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-600">
                    <User className="w-4 h-4" />
                </div>
                <span className="font-medium text-slate-900">Equipe Editorial</span>
            </div>
            <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                <span>{dateFormatted}</span>
            </div>
            <div className="flex items-center gap-2">
                <Clock className="w-4 h-4" />
                <span>5 min de leitura</span>
            </div>
        </div>
      </header>

      {/* Hero Carousel */}
      <div className="max-w-5xl mx-auto px-4 mb-12 md:mb-16">
        <div className="relative rounded-3xl overflow-hidden shadow-2xl aspect-video md:aspect-[21/9] group">
            <img 
                src={allImages[currentImageIndex]} 
                alt={post.title} 
                className="w-full h-full object-cover transition-opacity duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent pointer-events-none"></div>

            {/* Carousel Controls */}
            {allImages.length > 1 && (
                <>
                    <button 
                        onClick={(e) => { e.preventDefault(); prevImage(); }}
                        className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/30 hover:bg-black/50 text-white p-2 rounded-full backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-all"
                    >
                        <ChevronLeft className="w-6 h-6" />
                    </button>
                    <button 
                        onClick={(e) => { e.preventDefault(); nextImage(); }}
                        className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/30 hover:bg-black/50 text-white p-2 rounded-full backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-all"
                    >
                        <ChevronRight className="w-6 h-6" />
                    </button>
                    
                    {/* Dots */}
                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                        {allImages.map((_, idx) => (
                            <button
                                key={idx}
                                onClick={() => selectImage(idx)}
                                className={`w-2 h-2 rounded-full transition-all ${currentImageIndex === idx ? 'bg-white w-4' : 'bg-white/50 hover:bg-white/80'}`}
                            />
                        ))}
                    </div>
                </>
            )}
        </div>
        
        {/* Thumbnails if gallery exists */}
        {allImages.length > 1 && (
             <div className="flex gap-2 mt-4 overflow-x-auto pb-2 justify-center">
                 {allImages.map((img, idx) => (
                     <button 
                        key={idx} 
                        onClick={() => selectImage(idx)}
                        className={`w-20 h-14 rounded-lg overflow-hidden border-2 transition-all flex-shrink-0 ${currentImageIndex === idx ? 'border-primary ring-2 ring-primary/20' : 'border-transparent opacity-60 hover:opacity-100'}`}
                     >
                         <img src={img} className="w-full h-full object-cover" />
                     </button>
                 ))}
             </div>
        )}
      </div>

      {/* Content Body */}
      <article className="max-w-3xl mx-auto px-4">
        {/* Excerpt / Lead Paragraph */}
        <p className="text-xl md:text-2xl text-slate-600 font-medium leading-relaxed mb-10 border-l-4 border-primary pl-6 italic">
            {post.excerpt}
        </p>

        {/* Main Text content with safe whitespace rendering */}
        <div className="prose prose-lg prose-slate max-w-none prose-headings:font-bold prose-headings:text-slate-900 prose-p:text-slate-700 prose-p:leading-8 prose-a:text-primary prose-a:font-bold prose-img:rounded-xl prose-img:shadow-lg">
            {post.content ? (
                post.content.split('\n').map((paragraph, index) => (
                    paragraph.trim() && <p key={index} className="mb-6">{paragraph}</p>
                ))
            ) : (
                <p className="text-slate-400 italic text-center py-10">Conteúdo em atualização...</p>
            )}
        </div>

        {/* Tags / Share Footer */}
        <div className="mt-16 pt-8 border-t border-slate-200">
            <div className="flex flex-col md:flex-row justify-between items-center gap-6">
                <div className="flex items-center gap-3">
                    <span className="text-slate-900 font-bold mr-2">Compartilhar:</span>
                    
                    {/* WhatsApp */}
                    <button 
                        onClick={handleWhatsApp}
                        className="p-2.5 rounded-full bg-green-50 text-green-600 hover:bg-green-100 hover:scale-110 transition-all shadow-sm"
                        title="Compartilhar no WhatsApp"
                    >
                        <WhatsAppIcon className="w-5 h-5" />
                    </button>

                    {/* Facebook */}
                    <button 
                        onClick={handleFacebook}
                        className="p-2.5 rounded-full bg-blue-50 text-blue-600 hover:bg-blue-100 hover:scale-110 transition-all shadow-sm"
                        title="Compartilhar no Facebook"
                    >
                        <Facebook className="w-5 h-5" />
                    </button>

                    {/* Twitter / X */}
                    <button 
                        onClick={handleTwitter}
                        className="p-2.5 rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 hover:scale-110 transition-all shadow-sm"
                        title="Compartilhar no Twitter"
                    >
                        <Twitter className="w-5 h-5" />
                    </button>

                    {/* Copy Link */}
                    <button 
                        onClick={handleCopyLink}
                        className={`p-2.5 rounded-full transition-all shadow-sm flex items-center gap-2 ${copied ? 'bg-green-500 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:scale-110'}`}
                        title="Copiar Link"
                    >
                        {copied ? <Check className="w-5 h-5" /> : <LinkIcon className="w-5 h-5" />}
                    </button>

                    {/* Native Share (Mobile) */}
                    {navigator.share && (
                        <button 
                            onClick={handleNativeShare}
                            className="p-2.5 rounded-full bg-primary/10 text-primary hover:bg-primary/20 hover:scale-110 transition-all shadow-sm md:hidden"
                        >
                            <Share2 className="w-5 h-5" />
                        </button>
                    )}
                </div>
                
                <Link to="/blog" className="text-primary font-bold hover:underline flex items-center gap-2">
                    <ChevronLeft className="w-4 h-4" /> Ver mais artigos
                </Link>
            </div>
        </div>
      </article>

      {/* Newsletter CTA */}
      <section className="mt-24 bg-slate-900 py-16">
          <div className="max-w-4xl mx-auto px-4 text-center">
              <h3 className="text-3xl font-bold text-white mb-4">Gostou desse artigo?</h3>
              <p className="text-slate-300 mb-8 max-w-xl mx-auto">Inscreva-se na nossa newsletter para receber as melhores dicas sobre Barcarena e região direto no seu e-mail.</p>
              <div className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
                  <input type="email" placeholder="Seu melhor e-mail" className="flex-1 px-5 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary transition-all" />
                  <button className="px-6 py-3 bg-primary hover:bg-blue-600 text-white font-bold rounded-xl transition-colors shadow-lg shadow-primary/25">
                      Inscrever-se
                  </button>
              </div>
          </div>
      </section>
    </div>
  );
};

export default BlogPost;