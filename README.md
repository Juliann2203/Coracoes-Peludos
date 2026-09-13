# PetAdoption

MVP de uma plataforma de adoção responsável de cães e gatos, feito com React, TypeScript, Tailwind e Supabase.

## Executar localmente

1. Instale as dependências com `npm install` e inicie com `npm run dev`.

## Contas e papéis

O cadastro usa Supabase Auth. O trigger cria `profiles` automaticamente; a Edge Function `complete-profile` cria o registro complementar em `adopters` ou `organizations` usando a sessão autenticada, com validação no servidor. Nunca coloque credenciais de demonstração no repositório.

Para criar um administrador, use o SQL Editor, após criar o usuário em Auth:

```sql
insert into public.user_roles(user_id, role) values ('UUID_DO_USUARIO', 'admin');
```

## Segurança incluída

- RLS para perfis, interesses, mensagens, visitas, doações e conteúdo.
- Funções de autorização para participantes de interesse e donos de ONG.
- Projeção pública que não inclui dados pessoais ou Pix; estatísticas retornam somente totais agregados.
- Bucket de imagens com políticas por pasta do perfil.
- Validações Zod para cadastro, interesse e doação no cliente; replique-as nas server functions.

## Próximos endpoints/server functions

As operações de cadastro de detalhes, interesse, mudança de status, configuração Pix e confirmação de doações devem ser expostas como server functions usando a chave de serviço somente no ambiente servidor. Elas nunca devem receber um `profile_id` confiado ao navegador: obtenha `auth.uid()` da sessão e aplique as políticas desta migração.
