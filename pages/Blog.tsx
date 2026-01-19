import React, { useEffect } from 'react';
import { Calendar, User, ArrowRight, Activity } from 'lucide-react';
import { useStore } from '../store';
import { Link } from 'react-router-dom';

const Blog: React.FC = () => {
  const { blogPosts, fetchBlogPosts, isLoading } = useStore();

  useEffect(() => {
      fetchBlogPosts();
  }, []);

  return (
    <div className="bg-slate-50 min-h-screen pt-24 pb-12 px-3 sm:px-4 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
            <span className="text-primary font-black tracking-widest uppercase text-[10px]">News & Articles</span>
            <h1 className="text-3xl sm:text-5xl font-black text-slate-900 mt-2 mb-4 tracking-tighter">Nosso Blog</h1>
            <p className="text-slate-500 max-w-xl mx-auto text-sm sm:text-base">
                As últimas novidades de Barcarena e dicas para o seu negócio.
            </p>
        </div>

        {isLoading ? (
             <div className="flex justify-center py-20"><Activity className="w-8 h-8 animate-spin text-primary" /></div>
        ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-8">
                {blogPosts.map(post => (
                    <Link to={`/blog/${post.id}`} key={post.id} className="block h-full transform transition-all hover:-translate-y-1">
                        <article className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden hover:shadow-xl transition-all h-full flex flex-col">
                            <div className="aspect-video overflow-hidden relative flex-shrink-0">
                                <img src={post.image_url} alt={post.title} className="w-full h-full object-cover" />
                                <div className="absolute top-3 left-3 bg-primary text-white px-2 py-1 rounded-md text-[10px] font-black uppercase shadow-lg">
                                    {post.category}
                                </div>
                            </div>
                            <div className="p-5 flex flex-col flex-grow">
                                <h2 className="text-lg font-black text-slate-900 mb-2 leading-tight line-clamp-2">
                                    {post.title}
                                </h2>
                                <p className="text-slate-500 text-xs sm:text-sm mb-4 line-clamp-3 leading-relaxed flex-grow">
                                    {post.excerpt}
                                </p>
                                <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 mt-auto pt-4 border-t border-slate-50 uppercase tracking-widest">
                                    <span>{new Date(post.created_at).toLocaleDateString()}</span>
                                    <span className="text-primary flex items-center gap-1">LEIA MAIS <ArrowRight className="w-3 h-3" /></span>
                                </div>
                            </div>
                        </article>
                    </Link>
                ))}
            </div>
        )}
      </div>
    </div>
  );
};

export default Blog;