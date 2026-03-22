# 🛡️ AuthGuard Platform

<div align="center">

**Sistema de autenticação e controle de permissões multi-tenant**

[![React](https://img.shields.io/badge/React-18.3-61DAFB?style=flat&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Latest-3ECF8E?style=flat&logo=supabase&logoColor=white)](https://supabase.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-06B6D4?style=flat&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

*Projeto desenvolvido como demanda técnica para estudo e prática de arquitetura SaaS com Row Level Security (RLS)*

</div>

---

## 📋 Sobre o Projeto

O **AuthGuard Platform** é uma plataforma B2B que permite gerenciar organizações, membros e permissões de acesso de forma segura e escalável. Cada organização é completamente isolada das demais através de políticas RLS no banco de dados — nenhum usuário consegue ver ou modificar dados de outra organização.

### 🎯 Casos de Uso

- Empresas que precisam gerenciar múltiplos usuários com diferentes níveis de acesso
- Plataformas SaaS que precisam de isolamento total entre clientes (multi-tenancy)
- Sistemas que exigem auditoria completa de ações dos usuários

---

## ✨ Funcionalidades

### Autenticação e Segurança
- 🔐 **Login/Logout** com Supabase Auth
- 🔑 **Cadastro de usuários** com confirmação por email
- 🛡️ **Row Level Security (RLS)** garantindo isolamento total entre organizações

### Gestão de Organizações
- 🏢 **Multi-tenant** — Suporte a múltiplas organizações isoladas
- ➕ **Criação de organização** no primeiro acesso
- 👥 **Gestão de membros** — Adicionar, visualizar e remover membros
- ✉️ **Sistema de convites** com expiração de 48h

### Controle de Acesso
- 🎭 **4 níveis de permissão**:
  - `owner` — Controle total da organização
  - `admin` — Gerencia membros e convites
  - `member` — Acesso padrão aos recursos
  - `viewer` — Apenas leitura
- 🔄 **Alteração de cargo** — Owner e admin podem alterar roles de outros membros

### Auditoria
- 📋 **Logs de auditoria** — Histórico completo de ações críticas
- 🔍 **Rastreabilidade** — Quem fez o quê e quando
- 🗑️ **Gestão de logs** — Owner pode deletar logs antigos

---

## 🛠️ Stack Tecnológica

### Frontend
| Tecnologia | Versão | Uso |
|-----------|--------|-----|
| [React](https://react.dev/) | 18.3 | Interface do usuário |
| [TypeScript](https://www.typescriptlang.org/) | 5.6 | Tipagem estática |
| [Vite](https://vitejs.dev/) | 6.0 | Build tool e dev server |
| [React Router](https://reactrouter.com/) | 7.1 | Roteamento |
| [Tailwind CSS](https://tailwindcss.com/) | 3.4 | Estilização |

### Backend
| Tecnologia | Uso |
|-----------|-----|
| [Supabase](https://supabase.com/) | Backend as a Service |
| [PostgreSQL](https://www.postgresql.org/) | Banco de dados relacional |
| [Row Level Security](https://www.postgresql.org/docs/current/ddl-rowsecurity.html) | Políticas de segurança |

---

## 🗂️ Estrutura do Banco de Dados

```mermaid
erDiagram
    organizations ||--o{ organization_members : contains
    organization_members }o--|| profiles : references
    organizations ||--o{ audit_logs : tracks
    organizations ||--o{ invitations : sends
    
    organizations {
        uuid id PK
        text name
        text slug UK
        timestamp created_at
    }
    
    profiles {
        uuid id PK
        text first_name
        text last_name
        text email
        text avatar_url
        timestamp created_at
    }
    
    organization_members {
        uuid id PK
        uuid org_id FK
        uuid user_id FK
        enum role
        uuid invited_by FK
        timestamp joined_at
    }
    
    audit_logs {
        uuid id PK
        uuid org_id FK
        uuid user_id FK
        text action
        jsonb metadata
        timestamp created_at
    }
    
    invitations {
        uuid id PK
        uuid org_id FK
        text email
        enum role
        uuid token
        timestamp expires_at
        timestamp created_at
    }
```

### Tabelas

- **organizations** — Organizações cadastradas
- **profiles** — Dados de perfil dos usuários (sincronizado com auth.users)
- **organization_members** — Vínculo usuário ↔ organização com role
- **audit_logs** — Histórico de ações críticas
- **invitations** — Convites pendentes para novos membros

---

## 🔒 Segurança (RLS)

Todas as tabelas possuem **Row Level Security** habilitado. As políticas garantem:

### Políticas de `organization_members`

✅ **SELECT** — Usuário só visualiza membros da sua própria organização
```sql
CREATE POLICY "Membro vê membros da sua org" ON organization_members
FOR SELECT USING (
  org_id IN (
    SELECT org_id FROM organization_members
    WHERE user_id = auth.uid()
  )
);
```

✅ **INSERT** — Apenas `owner` e `admin` podem adicionar membros
```sql
CREATE POLICY "Admin ou owner pode inserir membro" ON organization_members
FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM organization_members om
    WHERE om.org_id = organization_members.org_id
      AND om.user_id = auth.uid()
      AND om.role IN ('owner', 'admin')
  )
);
```

✅ **UPDATE** — Apenas `owner` e `admin` podem alterar roles
```sql
CREATE POLICY "Admin ou owner pode alterar role de membro" ON organization_members
FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM organization_members om
    WHERE om.org_id = organization_members.org_id
      AND om.user_id = auth.uid()
      AND om.role IN ('owner', 'admin')
  )
);
```

✅ **DELETE** — Apenas `owner` e `admin` podem remover membros (exceto owner)
```sql
CREATE POLICY "Admin ou owner pode remover membro" ON organization_members
FOR DELETE USING (
  EXISTS (
    SELECT 1 FROM organization_members om
    WHERE om.org_id = organization_members.org_id
      AND om.user_id = auth.uid()
      AND om.role IN ('owner', 'admin')
  )
  AND role != 'owner'
);
```

### Políticas de `audit_logs`

✅ **SELECT** — Usuário só vê logs da sua organização
✅ **DELETE** — Apenas `owner` pode deletar logs

---

## 🚀 Como Rodar Localmente

### Pré-requisitos

- Node.js 18+ instalado
- Conta no [Supabase](https://supabase.com/)
- Git instalado

### Passo a passo

```bash
# 1. Clone o repositório
git clone https://github.com/seu-usuario/authguard-platform.git
cd authguard-platform

# 2. Instale as dependências
npm install

# 3. Configure as variáveis de ambiente
cp .env.example .env
# Edite o arquivo .env e preencha com suas credenciais do Supabase

# 4. Execute as migrations no Supabase
# Acesse o SQL Editor no dashboard do Supabase e execute os scripts em supabase/migrations/

# 5. Rode o projeto
npm run dev
```

Acesse: **http://localhost:5173**

---

## ⚙️ Variáveis de Ambiente

Crie um arquivo `.env` na raiz do projeto:

```env
VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=sua_anon_key_aqui
```



---

## 📁 Estrutura de Pastas

```
authguard-platform/
├── src/
│   ├── components/       # Componentes React reutilizáveis
│   ├── pages/            # Páginas da aplicação
│   │   ├── auth/         # Login, cadastro
│   │   └── dashboard/    # Dashboard, convites, logs
│   ├── hooks/            # Hooks customizados (useAuth)
│   ├── lib/              # Configuração do Supabase e contextos
│   ├── types/            # Tipagens TypeScript
│   └── styles/           # Estilos globais
├── supabase/
│   └── migrations/       # Scripts SQL de migração do banco
├── public/               # Assets estáticos
└── ...
```

---

## 🧪 Scripts Disponíveis

```bash
npm run dev          # Inicia o servidor de desenvolvimento
npm run build        # Gera build de produção
npm run preview      # Preview do build de produção
npm run lint         # Executa o linter
```

---


## 🤝 Contribuindo

Contribuições são bem-vindas! Sinta-se à vontade para:

1. Fazer um fork do projeto
2. Criar uma branch para sua feature (`git checkout -b feature/MinhaFeature`)
3. Commit suas mudanças (`git commit -m 'Adiciona MinhaFeature'`)
4. Push para a branch (`git push origin feature/MinhaFeature`)
5. Abrir um Pull Request

---

## 📝 Licença

Este projeto foi desenvolvido para fins de estudo e prática técnica.

---

## 👨‍💻 Autor

**Richard Herrera**


---

<div align="center">

**Desenvolvido com ❤️ usando React e Supabase**

</div>
