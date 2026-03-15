---
inclusion: always
---

# Estrutura do Projeto

## Pastas
src/
├── components/     → componentes React reutilizáveis
├── pages/          → telas da aplicação
├── hooks/          → hooks customizados do React
├── lib/            → configuração do Supabase e utilitários
├── types/          → tipos TypeScript globais
└── styles/         → estilos globais

## Convenções de nomenclatura
- Componentes: PascalCase (ex: UserCard.tsx)
- Hooks: camelCase começando com "use" (ex: useAuth.ts)
- Arquivos utilitários: camelCase (ex: supabaseClient.ts)
- Pastas: kebab-case (ex: auth-guard/)

## Padrão de importação
- Imports absolutos a partir de src/ (configurar tsconfig paths)
- Exemplo: import { supabase } from '@/lib/supabaseClient'
