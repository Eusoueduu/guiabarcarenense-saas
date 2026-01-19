import React from 'react';
import { Shield, FileText, Lock } from 'lucide-react';

const LegalLayout: React.FC<{ title: string; icon: any; children: React.ReactNode }> = ({ title, icon: Icon, children }) => (
    <div className="bg-slate-50 min-h-screen pt-24 pb-12 px-4">
        <div className="max-w-4xl mx-auto bg-white p-8 md:p-12 rounded-2xl shadow-sm border border-slate-100">
            <div className="flex items-center gap-4 mb-8 border-b border-slate-100 pb-6">
                <div className="bg-slate-100 p-3 rounded-xl text-slate-700">
                    <Icon className="w-8 h-8" />
                </div>
                <h1 className="text-3xl font-bold text-slate-900">{title}</h1>
            </div>
            <div className="prose prose-slate max-w-none text-slate-600">
                {children}
            </div>
        </div>
    </div>
);

export const Terms: React.FC = () => (
    <LegalLayout title="Termos de Uso" icon={FileText}>
        <p className="font-bold mb-4">Última atualização: 18 de Janeiro de 2026</p>
        <h3 className="text-xl font-bold text-slate-900 mt-6 mb-2">1. Aceitação dos Termos</h3>
        <p className="mb-4">Ao acessar e usar o GuiaBarcarenense, você aceita e concorda em estar vinculado aos termos e disposições deste acordo.</p>
        
        <h3 className="text-xl font-bold text-slate-900 mt-6 mb-2">2. Descrição do Serviço</h3>
        <p className="mb-4">O GuiaBarcarenense é uma plataforma SaaS que conecta usuários a estabelecimentos locais, permitindo avaliações, visualização de informações e contato.</p>
        
        <h3 className="text-xl font-bold text-slate-900 mt-6 mb-2">3. Contas de Usuário</h3>
        <p className="mb-4">Você é responsável por manter a confidencialidade de sua conta e senha. O GuiaBarcarenense não se responsabiliza por qualquer perda decorrente do uso não autorizado de sua conta.</p>
        
        <h3 className="text-xl font-bold text-slate-900 mt-6 mb-2">4. Conteúdo do Usuário</h3>
        <p className="mb-4">Ao postar avaliações ou fotos, você concede ao GuiaBarcarenense uma licença não exclusiva para usar, reproduzir e exibir esse conteúdo na plataforma.</p>
    </LegalLayout>
);

export const Privacy: React.FC = () => (
    <LegalLayout title="Política de Privacidade" icon={Lock}>
        <p className="font-bold mb-4">Sua privacidade é nossa prioridade.</p>
        
        <h3 className="text-xl font-bold text-slate-900 mt-6 mb-2">1. Coleta de Informações</h3>
        <p className="mb-4">Coletamos informações que você nos fornece diretamente (como nome, e-mail) e informações automáticas de uso (cookies, logs de acesso).</p>
        
        <h3 className="text-xl font-bold text-slate-900 mt-6 mb-2">2. Uso das Informações</h3>
        <p className="mb-4">Utilizamos seus dados para fornecer, manter e melhorar nossos serviços, além de comunicar novidades e ofertas relevantes.</p>
        
        <h3 className="text-xl font-bold text-slate-900 mt-6 mb-2">3. Compartilhamento</h3>
        <p className="mb-4">Não vendemos seus dados pessoais. Compartilhamos apenas com prestadores de serviço essenciais para a operação da plataforma (ex: processamento de pagamentos).</p>
    </LegalLayout>
);

export const LGPD: React.FC = () => (
    <LegalLayout title="Lei Geral de Proteção de Dados (LGPD)" icon={Shield}>
        <p className="mb-6 bg-blue-50 p-4 rounded-xl border border-blue-100 text-blue-800">
            O GuiaBarcarenense está comprometido com a conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).
        </p>
        
        <h3 className="text-xl font-bold text-slate-900 mt-6 mb-2">Seus Direitos</h3>
        <ul className="list-disc list-inside mb-4 space-y-2">
            <li><strong>Confirmação e Acesso:</strong> Você pode solicitar a confirmação da existência de tratamento e acesso aos seus dados.</li>
            <li><strong>Correção:</strong> Solicitar a correção de dados incompletos, inexatos ou desatualizados.</li>
            <li><strong>Anonimização ou Bloqueio:</strong> Solicitar anonimização de dados desnecessários.</li>
            <li><strong>Portabilidade:</strong> Solicitar a transferência de seus dados a outro fornecedor de serviço.</li>
            <li><strong>Eliminação:</strong> Solicitar a eliminação dos dados pessoais tratados com o seu consentimento.</li>
        </ul>
        
        <h3 className="text-xl font-bold text-slate-900 mt-6 mb-2">Encarregado de Dados (DPO)</h3>
        <p className="mb-4">Para exercer seus direitos ou tirar dúvidas sobre o tratamento de seus dados, entre em contato com nosso Encarregado pelo e-mail: <span className="font-bold text-primary">dpo@guiabarcarenense.com.br</span>.</p>
    </LegalLayout>
);