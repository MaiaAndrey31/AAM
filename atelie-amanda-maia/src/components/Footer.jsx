import { Instagram, MessageCircle, Mail, MapPin, Phone } from 'lucide-react';
import logoRodape from '../assets/logo/logo-rodape.webp';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-on-surface py-16 px-margin-edge">
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-stack-lg max-w-container-max mx-auto">
        {/* Brand */}
        <div className="md:col-span-1 space-y-stack-md">
          <img
            src={logoRodape}
            alt="Ateliê Amanda Maia"
            width="560"
            height="584"
            loading="lazy"
            decoding="async"
            className="w-44 h-auto"
          />
          <p className="text-surface-variant/80 text-sm leading-relaxed">
            Transformando momentos em lembranças eternas. Especialista em biscuit personalizado para momentos únicos. "Modelando com amor, uma lembrança da sua vida"
          </p>
          <div className="flex gap-4">
            <a
              href="https://www.instagram.com/atelie_amandamaia"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram do Ateliê Amanda Maia"
              className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary-fixed hover:bg-primary transition-all"
            >
              <Instagram className="w-5 h-5" />
            </a>
            <a
              href="https://wa.me/5511975578672"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Conversar no WhatsApp"
              className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary-fixed hover:bg-primary transition-all"
            >
              <MessageCircle className="w-5 h-5" />
            </a>
          </div>
        </div>

        {/* Services */}
        <div className="space-y-stack-md">
          <h4 className="font-label-caps text-label-caps text-primary-fixed uppercase tracking-widest">Serviços</h4>
          <ul className="space-y-stack-sm">
            <li><a href="#portfolio" className="text-surface-variant/80 hover:text-surface transition-all text-sm">Casamento</a></li>
            <li><a href="#portfolio" className="text-surface-variant/80 hover:text-surface transition-all text-sm">Infantil</a></li>
            <li><a href="#portfolio" className="text-surface-variant/80 hover:text-surface transition-all text-sm">Personalizados</a></li>
            <li><a href="#orcamento" className="text-surface-variant/80 hover:text-surface transition-all text-sm">Contato</a></li>
          </ul>
        </div>

        {/* Contact */}
        <div className="space-y-stack-md">
          <h4 className="font-label-caps text-label-caps text-primary-fixed uppercase tracking-widest">Contato</h4>
          <div className="space-y-stack-sm text-sm text-surface-variant/80">
            <a href="https://wa.me/5511975578672" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-surface transition-all">
              <Phone className="w-[18px]" aria-hidden="true" /> (11) 97557-8672
            </a>
            <a href="mailto:contato@atelieamandamaia.com" className="flex items-center gap-2 hover:text-surface transition-all">
              <Mail className="w-[18px]" aria-hidden="true" /> contato@atelieamandamaia.com
            </a>
            <p className="flex items-center gap-2">
              <MapPin className="w-[18px]" aria-hidden="true" /> Adamantina, SP - Brasil
            </p>
          </div>
        </div>

        {/* Newsletter */}
        <div className="space-y-stack-md">
          <h4 className="font-label-caps text-label-caps text-primary-fixed uppercase tracking-widest">Acompanhe</h4>
          <p className="text-sm text-surface-variant/80">Acompanhe nosso trabalho e inspire-se para sua próxima peça especial.</p>
          <a
            href="https://www.instagram.com/atelie_amandamaia"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-primary text-on-primary px-5 py-2.5 rounded-full text-sm hover:bg-primary-container transition-all"
          >
            <Instagram className="w-4 h-4" aria-hidden="true" />
            Seguir no Instagram
          </a>
        </div>
      </div>

      <div className="max-w-container-max mx-auto pt-16 mt-16 border-t border-surface-variant/10 text-center text-[12px] text-surface-variant/50">
        <p>© {currentYear} Ateliê Amanda Maia. Todos os direitos reservados.</p>
        <div className="mt-6 inline-block border-l-2 border-[#FF6B1A]/60 pl-4 text-left text-sm leading-relaxed text-surface-variant/60">
          <p>
            Desenvolvido por{' '}
            <a
              href="https://freelings.com.br/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-surface-variant/90 hover:text-[#FF6B1A] transition-colors"
            >
              Freelings Company
            </a>
          </p>
          <p>
            Provérbios <span className="font-bold text-[#FF6B1A]">16:3</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
