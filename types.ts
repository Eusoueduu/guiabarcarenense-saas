
export type Role = 'user' | 'business' | 'admin';
export type PlanType = 'basic' | 'professional' | 'premium';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string;
  role: Role;
}

export interface Business {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  plan: PlanType;
  subscription_status: 'active' | 'canceled' | 'past_due' | 'trial';
  
  // Address
  address_text: string;
  city: string;
  state: string;
  lat?: number;
  lng?: number;

  // Contact (Pro/Premium only)
  phone?: string;
  whatsapp?: string;
  email_contact?: string; 
  website?: string;
  instagram?: string;
  facebook?: string;

  // Features
  payment_methods?: string[]; // Pro/Premium
  business_hours?: Record<string, string>; // Pro/Premium
  amenities?: string[]; // Pro/Premium (Wifi, Parking, etc)

  // Meta
  total_views: number;
  total_likes: number;
  average_rating: number;
  image_url: string; 
  gallery?: string[]; 
}

export interface Review {
  id: string;
  user_name: string;
  user_avatar?: string; // New field
  rating: number;
  comment: string;
  created_at: string; 
  response?: string; 
}

export interface BlogPost {
  id: string;
  title: string;
  excerpt: string;
  content?: string; 
  image_url: string;
  gallery?: string[]; // Added gallery field
  category: string;
  created_at: string;
  author_id?: string;
}

export interface AnalyticsData {
  date: string;
  views: number;
  likes: number;
}

/**
 * Função Inteligente de Normalização de Categorias
 * Transforma "Padarias", "padaria", "PADARIA" em "Padarias"
 * Também agrupa sinônimos comuns nas categorias principais do app.
 */
export const normalizeCategory = (input: string): string => {
  if (!input) return 'Outros';

  const lower = input.trim().toLowerCase();

  // 1. Mapeamento para Categorias Canônicas (Melhora a UX e Icones)
  if (lower.includes('restaurante') || lower.includes('comida') || lower.includes('almoço') || lower.includes('jantar')) return 'Restaurantes';
  if (lower.includes('café') || lower.includes('cafe') || lower.includes('cafeteria')) return 'Cafeterias';
  if (lower.includes('mercado') || lower.includes('supermercado') || lower.includes('mercearia')) return 'Mercados';
  if (lower.includes('academia') || lower.includes('crossfit') || lower.includes('fitness') || lower.includes('esporte')) return 'Academias';
  if (lower.includes('beleza') || lower.includes('cabeleireiro') || lower.includes('manicure') || lower.includes('barbearia') || lower.includes('estética')) return 'Beleza';
  if (lower.includes('auto') || lower.includes('mecânica') || lower.includes('mecanica') || lower.includes('oficina') || lower.includes('borracharia')) return 'Automotivo';
  if (lower.includes('lazer') || lower.includes('festa') || lower.includes('evento')) return 'Lazer';
  if (lower.includes('serviço') || lower.includes('consultoria') || lower.includes('advoga')) return 'Serviços';
  
  // Adicionados para consistência (Plural)
  if (lower.includes('padaria') || lower.includes('panificadora') || lower.includes('pão')) return 'Padarias';
  if (lower.includes('doceria') || lower.includes('doce') || lower.includes('bolo') || lower.includes('confeitaria')) return 'Docerias';
  if (lower.includes('farmácia') || lower.includes('drogaria')) return 'Farmácias';

  // 2. Padronização Genérica (Title Case + Remoção de Plural Simples)
  // Ex: "Sapatarias" -> "Sapataria" (para casos não mapeados acima)
  
  let normalized = lower.charAt(0).toUpperCase() + lower.slice(1);

  // Remove 's' final se a palavra tiver mais de 3 letras e não terminar em 'ss'
  if (normalized.endsWith('s') && normalized.length > 3 && !normalized.endsWith('ss') && !normalized.endsWith('is')) {
     normalized = normalized.slice(0, -1);
  }
  
  return normalized;
};
