---
inclusion: always
---

# Technology Stack

## Front-end
- React com TypeScript
- Roteamento: React Router v6

## Estilização e UI/UX

### Base
- **Tailwind CSS** — utilitários de estilo, base de tudo
- **Shadcn/UI** — componentes prontos (botões, modais, formulários) que você copia e
  controla o código. Melhor opção para customização total [principal]

### Animações e efeitos visuais
- **Aceternity UI** — componentes com animações modernas e elegantes,
  ideal para telas de login e landing pages
- **Framer Motion** — animações de transição entre páginas e micro-interações

### Ícones
- **Lucide React** — ícones limpos e modernos, já integrado ao Shadcn/UI

### Gráficos e dashboards (para a tela de audit logs)
- **Tremor** — componentes prontos para dashboards e métricas,
  construído sobre Tailwind CSS

### Utilitários de estilo
- **clsx** — para combinar classes Tailwind de forma condicional
- **tailwind-merge** — evita conflito de classes Tailwind duplicadas
- **class-variance-authority (CVA)** — para criar variantes de componentes
  (ex: botão primário, secundário, destrutivo)

## Client Supabase
- @supabase/supabase-js

## Deploy
- Front-end: Vercel
- Back-end: Supabase Cloud

## Regras de código
- Sempre usar TypeScript, nunca JavaScript puro
- Sempre tipar os retornos de funções
- Nunca expor chaves de API no front-end — usar variáveis de ambiente (.env)
- Usar clsx + tailwind-merge para manipulação de classes, nunca concatenar strings
- Preferir componentes do Shadcn/UI antes de criar do zero
