
import { create } from 'zustand';
import { UserProfile, Business, Review, AnalyticsData, BlogPost, normalizeCategory } from './types';
import { supabase } from './lib/supabase';

interface AppState {
  user: UserProfile | null;
  isAuthenticated: boolean;
  businesses: Business[];
  reviews: Review[];
  blogPosts: BlogPost[];
  isLoading: boolean;
  
  fetchBusinesses: () => Promise<void>;
  fetchReviews: (businessId: string) => Promise<void>;
  addReview: (businessId: string, rating: number, comment: string) => Promise<void>;
  replyToReview: (reviewId: string, response: string) => Promise<void>;
  deleteReview: (reviewId: string) => Promise<void>;
  incrementView: (businessId: string) => Promise<void>;
  
  fetchBlogPosts: () => Promise<void>;
  createBlogPost: (post: Omit<BlogPost, 'id' | 'created_at'>) => Promise<void>;
  updateBlogPost: (id: string, updates: Partial<BlogPost>) => Promise<void>;
  deleteBlogPost: (id: string) => Promise<void>;

  checkSession: () => Promise<void>;
  login: (user: UserProfile) => void;
  logout: () => Promise<void>;
  toggleLike: (businessId: string) => Promise<void>;
  addBusiness: (business: Partial<Business>) => Promise<void>;
  updateUser: (updates: Partial<UserProfile>) => Promise<void>;
  updateBusiness: (businessId: string, updates: Partial<Business>) => Promise<void>;
  upgradeBusinessPlan: (businessId: string, newPlan: string) => Promise<void>;
  
  toggleSubscriptionStatus: (businessId: string, currentStatus: string) => Promise<void>;
  deleteBusiness: (businessId: string) => Promise<void>;
  deleteUser: (userId: string) => Promise<void>;
  
  likedBusinesses: Set<string>;
}

export const useStore = create<AppState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  likedBusinesses: new Set(),
  businesses: [],
  reviews: [],
  blogPosts: [],
  isLoading: false,

  fetchBusinesses: async () => {
    set({ isLoading: true });
    try {
      const { data, error } = await supabase.from('businesses').select('*, business_photos (url)');
      if (error) throw error;
      if (data) {
        const formatted = data.map((b: any) => ({ ...b, gallery: b.business_photos?.map((p: any) => p.url) || [] }));
        set({ businesses: formatted });
      }
    } catch (error) {
      const { data } = await supabase.from('businesses').select('*');
      if (data) set({ businesses: data.map(b => ({ ...b, gallery: [] })) });
    } finally { set({ isLoading: false }); }
  },

  fetchReviews: async (businessId) => {
      try {
          const { data } = await supabase.from('reviews').select('*, profiles (full_name, avatar_url)').eq('business_id', businessId).order('created_at', { ascending: false });
          if (data) {
              set({ reviews: data.map((r: any) => ({
                  id: r.id, user_name: r.profiles?.full_name || 'Usuário', user_avatar: r.profiles?.avatar_url,
                  rating: r.rating, comment: r.comment, created_at: new Date(r.created_at).toLocaleDateString(), response: r.response
              })) });
          }
      } catch (error) { set({ reviews: [] }); }
  },

  addReview: async (businessId, rating, comment) => {
      const { user } = get();
      if (!user) return;
      await supabase.from('reviews').insert({ business_id: businessId, user_id: user.id, rating, comment });
      await get().fetchReviews(businessId);
      await get().fetchBusinesses(); 
  },

  replyToReview: async (reviewId, response) => {
      await supabase.from('reviews').update({ response }).eq('id', reviewId);
      set(state => ({ reviews: state.reviews.map(r => r.id === reviewId ? { ...r, response } : r) }));
  },

  deleteReview: async (reviewId) => {
      await supabase.from('reviews').delete().eq('id', reviewId);
      set(state => ({ reviews: state.reviews.filter(r => r.id !== reviewId) }));
  },

  incrementView: async (businessId) => {
      const { error } = await supabase.rpc('increment_views', { row_id: businessId });
      if (error) {
          const { data } = await supabase.from('businesses').select('total_views').eq('id', businessId).single();
          if (data) await supabase.from('businesses').update({ total_views: (data.total_views || 0) + 1 }).eq('id', businessId);
      }
  },

  fetchBlogPosts: async () => {
      const { data } = await supabase.from('posts').select('*').order('created_at', { ascending: false });
      if (data) set({ blogPosts: data });
  },

  createBlogPost: async (post) => {
      await supabase.from('posts').insert(post);
      await get().fetchBlogPosts();
  },

  updateBlogPost: async (id, updates) => {
      await supabase.from('posts').update(updates).eq('id', id);
      await get().fetchBlogPosts();
  },

  deleteBlogPost: async (id) => {
      await supabase.from('posts').delete().eq('id', id);
      await get().fetchBlogPosts();
  },
  
  checkSession: async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
          const { data: profile } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
          if (profile) {
              set({ user: profile, isAuthenticated: true });
              const { data: likes } = await supabase.from('likes').select('business_id').eq('user_id', profile.id);
              if (likes) set({ likedBusinesses: new Set(likes.map(l => l.business_id)) });
              
              if (profile.role === 'business') {
                  const { data: myBiz } = await supabase.from('businesses').select('*, business_photos(url)').eq('owner_id', profile.id);
                  if (myBiz) {
                      const formatted = myBiz.map((b: any) => ({ ...b, gallery: b.business_photos?.map((p: any) => p.url) || [] }));
                      set(state => ({ businesses: [...state.businesses.filter(x => !formatted.find(f => f.id === x.id)), ...formatted] }));
                  }
              }
          }
      }
  },

  login: (user) => set({ user, isAuthenticated: true }),
  logout: async () => { await supabase.auth.signOut(); set({ user: null, isAuthenticated: false, likedBusinesses: new Set(), reviews: [] }); },
  updateUser: async (updates) => {
    const currentUser = get().user;
    if (!currentUser) return;
    set(state => ({ user: state.user ? { ...state.user, ...updates } : null }));
    await supabase.from('profiles').update(updates).eq('id', currentUser.id);
  },
  
  toggleLike: async (businessId) => {
    const { user, likedBusinesses } = get();
    if (!user) return;
    const newLikes = new Set(likedBusinesses);
    const isLiked = newLikes.has(businessId);
    isLiked ? newLikes.delete(businessId) : newLikes.add(businessId);
    set({ likedBusinesses: newLikes });
    if (isLiked) await supabase.from('likes').delete().match({ user_id: user.id, business_id: businessId });
    else await supabase.from('likes').insert({ user_id: user.id, business_id: businessId });
  },

  addBusiness: async (business) => {
      // Normaliza a categoria antes de salvar (Remove plurais, padroniza maiúsculas)
      if (business.category) {
        business.category = normalizeCategory(business.category);
      }
      
      const { data } = await supabase.from('businesses').insert(business).select().single();
      if (data) set(state => ({ businesses: [...state.businesses, { ...data, gallery: [] }] }));
  },

  updateBusiness: async (businessId, updates) => {
      // Normaliza a categoria antes de atualizar
      if (updates.category) {
        updates.category = normalizeCategory(updates.category);
      }

      set(state => ({ businesses: state.businesses.map(b => b.id === businessId ? { ...b, ...updates } : b) }));
      await supabase.from('businesses').update(updates).eq('id', businessId);
  },

  upgradeBusinessPlan: async (businessId, newPlan) => {
      const updates = { 
          plan: newPlan as any, 
          subscription_status: 'active' as any 
      };

      // 1. Atualiza o estado local para UI instantânea (Optimistic Update)
      set(state => ({
          businesses: state.businesses.map(b => b.id === businessId ? { ...b, ...updates } : b)
      }));

      // 2. Persiste no banco de dados
      const { error } = await supabase.from('businesses').update(updates).eq('id', businessId);
      if (error) {
          console.error("Erro no upgrade persistido:", error);
          await get().fetchBusinesses();
          throw error;
      }
      
      // 3. Recarrega dados globais
      await get().fetchBusinesses(); 
  },

  toggleSubscriptionStatus: async (businessId, currentStatus) => {
      const newStatus = currentStatus === 'active' ? 'past_due' : 'active';
      
      // Optimistic update
      set(state => ({ businesses: state.businesses.map(b => b.id === businessId ? { ...b, subscription_status: newStatus as any } : b) }));
      
      const { error } = await supabase.from('businesses').update({ subscription_status: newStatus }).eq('id', businessId);
      
      if (error) {
          console.error("Erro ao alterar status:", error);
          // Rollback
          set(state => ({ businesses: state.businesses.map(b => b.id === businessId ? { ...b, subscription_status: currentStatus as any } : b) }));
          throw error;
      }
  },

  deleteBusiness: async (businessId) => {
      // Optimistic UI update not recommended for delete unless confident, but let's try standard approach
      const { error } = await supabase.from('businesses').delete().eq('id', businessId);
      
      if (error) {
          console.error("Erro ao deletar empresa:", error);
          throw error;
      }
      
      set(state => ({ businesses: state.businesses.filter(b => b.id !== businessId) }));
  },

  deleteUser: async (userId) => {
      await supabase.from('profiles').delete().eq('id', userId);
  }
}));
