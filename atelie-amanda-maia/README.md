# Ateliê Amanda Maia

Site do Ateliê Amanda Maia, de biscuit artesanal personalizado (topos de bolo, noivinhos, lembrancinhas), em Adamantina/SP.

**Produção:** https://atelieamandamaia.com (deploy automático na Vercel a cada push na `main`)

## Tecnologias

- React 19 + Vite 5
- Tailwind CSS 3
- Framer Motion (animações)
- Lucide React (ícones)

## Como rodar

```bash
npm install
npm run dev       # servidor de desenvolvimento
npm run lint      # checagem de código
npm run build     # build de produção (pasta dist/)
npm run preview   # visualizar o build localmente
```

> Na Vercel, o **Root Directory** do projeto é `atelie-amanda-maia/`, porque o site fica nessa subpasta do repositório.

## Estrutura

```
src/
├── components/
│   ├── Navbar.jsx          # Navegação fixa + menu mobile
│   ├── Hero.jsx            # Seção inicial com CTA e contadores
│   ├── Sobre.jsx           # História da Amanda
│   ├── Portfolio.jsx       # Galeria com filtro e carrossel por card
│   ├── ComoFunciona.jsx    # Etapas da encomenda
│   ├── Depoimentos.jsx     # Avaliações de clientes
│   ├── Encomendar.jsx      # Formulário que envia o pedido pelo WhatsApp
│   ├── Footer.jsx          # Rodapé
│   ├── WhatsAppButton.jsx  # Botão flutuante do WhatsApp
│   ├── SparkleButton.jsx   # Botão com efeito de brilho
│   ├── MouseTrail.jsx      # Rastro de glitter do mouse (só desktop)
│   └── AnimatedCounter.jsx # Contador animado do Hero
├── assets/                 # Imagens (WebP)
├── index.css               # Estilos globais + Tailwind
├── App.jsx
└── main.jsx
public/
├── favicon.svg
└── og-image.jpg            # Imagem de prévia ao compartilhar o link (1200x630)
```

## Onde editar

| O quê | Onde |
|---|---|
| Número do WhatsApp | `WhatsAppButton.jsx`, `Encomendar.jsx`, `Footer.jsx` e `index.html` (Schema) |
| Fotos do portfólio | `src/assets/` + lista `portfolioItems` em `Portfolio.jsx` |
| Depoimentos | lista `testimonials` em `Depoimentos.jsx` |
| Cores e fontes | `tailwind.config.js` |
| SEO (título, descrição, Open Graph) | `index.html` |

## Imagens

Use WebP, com no máximo ~1400px no maior lado para banners e ~1000px para fotos do portfólio. Fotos direto do celular (3–5 MB) deixam o site lento.
