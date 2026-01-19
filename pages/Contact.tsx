import React, { useState } from 'react';
import { Mail, MapPin, Phone, Send, Loader2, CheckCircle } from 'lucide-react';

const WhatsAppIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} xmlns="http://www.w3.org/2000/svg">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
  </svg>
);

const Contact: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: 'Suporte Técnico',
    message: ''
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
        // Using FormSubmit.co for serverless email sending
        const response = await fetch("https://formsubmit.co/ajax/p-eduardo2015@hotmail.com", {
            method: "POST",
            headers: { 
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({
                _subject: `Novo contato GuiaBarcarenense: ${formData.subject}`,
                name: formData.name,
                email: formData.email,
                message: formData.message,
                _captcha: "false" // Disable captcha for cleaner UX (optional)
            })
        });

        if (response.ok) {
            setSuccess(true);
            setFormData({ name: '', email: '', subject: 'Suporte Técnico', message: '' });
        } else {
            alert("Houve um erro ao enviar sua mensagem. Tente novamente.");
        }
    } catch (error) {
        console.error("Erro no envio:", error);
        alert("Erro de conexão. Verifique sua internet.");
    } finally {
        setLoading(false);
    }
  };

  return (
    <div className="bg-slate-50 min-h-screen pt-24 pb-12 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-12">
            <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 mb-4">Entre em Contato</h1>
            <p className="text-slate-600 max-w-2xl mx-auto">
                Tem alguma dúvida, sugestão ou precisa de ajuda com sua conta empresarial? 
                Nossa equipe está pronta para atender você.
            </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Info Cards */}
            <div className="space-y-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-start gap-4">
                    <div className="bg-blue-50 p-3 rounded-xl text-blue-600">
                        <Mail className="w-6 h-6" />
                    </div>
                    <div>
                        <h3 className="font-bold text-slate-900">E-mail</h3>
                        <p className="text-slate-500 text-sm mb-2">Para suporte geral</p>
                        <a href="mailto:p-eduardo2015@hotmail.com" className="text-primary font-medium hover:underline break-all">p-eduardo2015@hotmail.com</a>
                    </div>
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-start gap-4">
                    <div className="bg-green-50 p-3 rounded-xl text-green-600">
                        <WhatsAppIcon className="w-6 h-6" />
                    </div>
                    <div>
                        <h3 className="font-bold text-slate-900">WhatsApp / Telefone</h3>
                        <p className="text-slate-500 text-sm mb-2">Seg-Sex, 9h às 18h</p>
                        <a href="https://wa.me/5591985976958" target="_blank" rel="noopener noreferrer" className="text-primary font-medium hover:underline">(91) 98597-6958</a>
                    </div>
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-start gap-4">
                    <div className="bg-purple-50 p-3 rounded-xl text-purple-600">
                        <MapPin className="w-6 h-6" />
                    </div>
                    <div>
                        <h3 className="font-bold text-slate-900">Endereço</h3>
                        <p className="text-slate-500 text-sm">
                            Rua São Tomé<br/>
                            Barcarena - Pará
                        </p>
                    </div>
                </div>
            </div>

            {/* Form */}
            <div className="md:col-span-2 bg-white p-8 rounded-2xl shadow-lg border border-slate-100">
                {success ? (
                    <div className="h-full flex flex-col items-center justify-center text-center py-12">
                        <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-4">
                            <CheckCircle className="w-8 h-8" />
                        </div>
                        <h3 className="text-2xl font-bold text-slate-900 mb-2">Mensagem Enviada!</h3>
                        <p className="text-slate-600 mb-6">Recebemos seu contato no e-mail p-eduardo2015@hotmail.com e retornaremos em breve.</p>
                        <button onClick={() => setSuccess(false)} className="text-primary font-bold hover:underline">Enviar outra mensagem</button>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-2">Seu Nome</label>
                                <input 
                                    type="text" 
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    required 
                                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary focus:border-transparent outline-none bg-slate-50 focus:bg-white transition-all" 
                                    placeholder="João Silva" 
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-2">Seu E-mail</label>
                                <input 
                                    type="email" 
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    required 
                                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary focus:border-transparent outline-none bg-slate-50 focus:bg-white transition-all" 
                                    placeholder="joao@exemplo.com" 
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2">Assunto</label>
                            <select 
                                name="subject"
                                value={formData.subject}
                                onChange={handleChange}
                                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary focus:border-transparent outline-none bg-slate-50 focus:bg-white transition-all"
                            >
                                <option value="Suporte Técnico">Suporte Técnico</option>
                                <option value="Comercial / Planos">Comercial / Planos</option>
                                <option value="Denúncia">Denúncia</option>
                                <option value="Outros">Outros</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2">Mensagem</label>
                            <textarea 
                                name="message"
                                value={formData.message}
                                onChange={handleChange}
                                required 
                                rows={5} 
                                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary focus:border-transparent outline-none bg-slate-50 focus:bg-white transition-all" 
                                placeholder="Como podemos ajudar?"
                            ></textarea>
                        </div>

                        <button 
                            type="submit" 
                            disabled={loading}
                            className="w-full bg-primary hover:bg-blue-600 text-white font-bold py-4 rounded-xl shadow-lg shadow-primary/25 transition-all flex items-center justify-center gap-2 disabled:opacity-70"
                        >
                            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Send className="w-5 h-5" /> Enviar Mensagem</>}
                        </button>
                        
                        <p className="text-xs text-center text-slate-400 mt-4">
                            Ao clicar em enviar, você concorda com nossos termos de uso.
                        </p>
                    </form>
                )}
            </div>
        </div>
      </div>
    </div>
  );
};

export default Contact;