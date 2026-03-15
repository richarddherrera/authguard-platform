---
inclusion: auto
name: security
description: Segurança, RLS, autenticação e permissões. Usar ao criar tabelas, queries ou lógica de acesso.
---

# Políticas de Segurança

## RLS (Row Level Security)
- TODA tabela deve ter RLS ativado
- Nenhum dado pode ser acessado sem verificar o org_id do usuário
- Usar auth.uid() nas políticas para identificar o usuário logado

## Regras de negócio críticas
- Viewer nunca pode fazer INSERT, UPDATE ou DELETE
- Apenas owner e admin podem convidar membros
- Owner não pode ser removido da organização
- Tokens de convite expiram em 48h

## Variáveis de ambiente
- NUNCA expor SUPABASE_SERVICE_ROLE_KEY no front-end
- Usar apenas SUPABASE_ANON_KEY no cliente React
