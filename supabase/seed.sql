-- Demo catalog only. Seed records have no auth identity and are public-facing fixtures.
insert into public.profiles (id, account_type, name, email, avatar_url) values
 ('10000000-0000-0000-0000-000000000001','organization','Instituto Patas Livres','contato@pataslivres.demo',null),
 ('10000000-0000-0000-0000-000000000002','organization','Lar Temporário Aurora','contato@aurora.demo',null),
 ('10000000-0000-0000-0000-000000000003','organization','Projeto Miados','contato@miados.demo',null),
 ('10000000-0000-0000-0000-000000000004','organization','Abrigo Vira-Lata','contato@viralata.demo',null),
 ('10000000-0000-0000-0000-000000000005','organization','Casa do Bicho','contato@casadobicho.demo',null)
on conflict do nothing;
insert into public.organizations (id,profile_id,cnpj,foundation_date,cep,city,state,address,description,is_verified) values
 ('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','11222333000181','2012-04-01','74000000','Goiânia','GO','Rua das Flores, 101','Resgatamos e reabilitamos animais desde 2012.',true),
 ('20000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000002','22333444000181','2015-06-10','74000000','Anápolis','GO','Av. Brasil, 220','Uma rede de lares temporários cheia de carinho.',true),
 ('20000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000003','33444555000181','2018-01-15','01000000','São Paulo','SP','Rua dos Gatos, 12','Especialistas em acolher felinos.',false),
 ('20000000-0000-0000-0000-000000000004','10000000-0000-0000-0000-000000000004','44555666000181','2010-09-01','30100000','Belo Horizonte','MG','Rua da Esperança, 55','Cuidado, castração e adoção responsável.',true),
 ('20000000-0000-0000-0000-000000000005','10000000-0000-0000-0000-000000000005','55666777000181','2019-03-20','80000000','Curitiba','PR','Rua do Sol, 90','Conectando animais a famílias amorosas.',false)
on conflict do nothing;
insert into public.animals (id,organization_id,name,species,breed,size,age,gender,description,history,city,state,status) values
 ('30000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','Luna','dog','Vira-lata','medium',2,'female','Luna é brincalhona, carinhosa e adora passeios.','Foi resgatada com seus irmãos e está pronta para um lar.','Goiânia','GO','available'),
 ('30000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000001','Theo','cat','Sem raça definida','small',1,'male','Theo é curioso e muito companheiro.','Chegou pequeno ao abrigo e cresceu cercado de carinho.','Goiânia','GO','available'),
 ('30000000-0000-0000-0000-000000000003','20000000-0000-0000-0000-000000000002','Amora','dog','Vira-lata','small',3,'female','Amora gosta de colo e se adapta bem a apartamentos.',null,'Anápolis','GO','available'),
 ('30000000-0000-0000-0000-000000000004','20000000-0000-0000-0000-000000000002','Bento','dog','Vira-lata','large',4,'male','Bento é leal, tranquilo e ama brincar com bolinhas.',null,'Anápolis','GO','in_process'),
 ('30000000-0000-0000-0000-000000000005','20000000-0000-0000-0000-000000000003','Nina','cat','Siamês','small',2,'female','Nina é doce e adora lugares ensolarados.',null,'São Paulo','SP','available'),
 ('30000000-0000-0000-0000-000000000006','20000000-0000-0000-0000-000000000003','Pingo','cat','Sem raça definida','small',1,'male','Pingo é divertido e cheio de energia.',null,'São Paulo','SP','available'),
 ('30000000-0000-0000-0000-000000000007','20000000-0000-0000-0000-000000000004','Mel','dog','Vira-lata','medium',5,'female','Mel é serena e gosta de companhia.',null,'Belo Horizonte','MG','available'),
 ('30000000-0000-0000-0000-000000000008','20000000-0000-0000-0000-000000000004','Zeca','dog','Vira-lata','large',3,'male','Zeca é ativo e muito afetuoso.',null,'Belo Horizonte','MG','adopted'),
 ('30000000-0000-0000-0000-000000000009','20000000-0000-0000-0000-000000000005','Jade','cat','Sem raça definida','small',4,'female','Jade é observadora e adora carinho suave.',null,'Curitiba','PR','available'),
 ('30000000-0000-0000-0000-000000000010','20000000-0000-0000-0000-000000000005','Tobias','dog','Vira-lata','medium',2,'male','Tobias é alegre e sociável.',null,'Curitiba','PR','available'),
 ('30000000-0000-0000-0000-000000000011','20000000-0000-0000-0000-000000000001','Sol','dog','Labrador','large',6,'male','Sol é calmo, gentil e ótimo com crianças.',null,'Goiânia','GO','available'),
 ('30000000-0000-0000-0000-000000000012','20000000-0000-0000-0000-000000000001','Frida','cat','Sem raça definida','small',2,'female','Frida é independente e muito carinhosa.',null,'Goiânia','GO','available'),
 ('30000000-0000-0000-0000-000000000013','20000000-0000-0000-0000-000000000002','Chico','dog','Vira-lata','medium',1,'male','Chico está aprendendo a confiar e ama petiscos.',null,'Anápolis','GO','available'),
 ('30000000-0000-0000-0000-000000000014','20000000-0000-0000-0000-000000000002','Pérola','cat','Persa','small',5,'female','Pérola é delicada e adora uma janela ensolarada.',null,'Anápolis','GO','available'),
 ('30000000-0000-0000-0000-000000000015','20000000-0000-0000-0000-000000000003','Fubá','cat','Sem raça definida','small',3,'male','Fubá é manso e se dá bem com outros gatos.',null,'São Paulo','SP','available'),
 ('30000000-0000-0000-0000-000000000016','20000000-0000-0000-0000-000000000003','Cacau','dog','Vira-lata','medium',4,'female','Cacau é esperta e adora brincar no quintal.',null,'São Paulo','SP','in_process'),
 ('30000000-0000-0000-0000-000000000017','20000000-0000-0000-0000-000000000004','Pipoca','cat','Sem raça definida','small',1,'female','Pipoca é jovem, curiosa e muito afetuosa.',null,'Belo Horizonte','MG','available'),
 ('30000000-0000-0000-0000-000000000018','20000000-0000-0000-0000-000000000004','Joca','dog','Vira-lata','large',7,'male','Joca é companheiro e aprecia caminhadas tranquilas.',null,'Belo Horizonte','MG','available'),
 ('30000000-0000-0000-0000-000000000019','20000000-0000-0000-0000-000000000005','Mimi','cat','Sem raça definida','small',2,'female','Mimi é tímida no começo e logo vira amiga.',null,'Curitiba','PR','available'),
 ('30000000-0000-0000-0000-000000000020','20000000-0000-0000-0000-000000000005','Rex','dog','Vira-lata','large',5,'male','Rex é protetor, dócil e busca uma família ativa.',null,'Curitiba','PR','adopted')
on conflict do nothing;
insert into public.animal_photos(animal_id,storage_path,url,is_primary) values
 ('30000000-0000-0000-0000-000000000001','seed/luna.jpg','https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=800&q=80',true),
 ('30000000-0000-0000-0000-000000000002','seed/theo.jpg','https://images.unsplash.com/photo-1518791841217-8f162f1e1131?auto=format&fit=crop&w=800&q=80',true),
 ('30000000-0000-0000-0000-000000000003','seed/amora.jpg','https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=800&q=80',true),
 ('30000000-0000-0000-0000-000000000005','seed/nina.jpg','https://images.unsplash.com/photo-1495360010541-f48722b34f7d?auto=format&fit=crop&w=800&q=80',true)
on conflict do nothing;
insert into public.forum_categories(slug,name,description) values ('cuidados','Cuidados','Rotina e bem-estar'),('saude','Saúde','Prevenção e saúde'),('curiosidades','Curiosidades','Histórias e descobertas'),('adocao','Adoção','Adoção responsável') on conflict do nothing;
insert into public.forum_topics(category_id,author_id,title,content) 
select v.category_id, v.author_id, v.title, v.content from (
select c.id as category_id,'10000000-0000-0000-0000-000000000001'::uuid as author_id,'Como preparar a casa para um novo amigo?'::text as title,'Compartilhe suas dicas para tornar a chegada de um animal mais tranquila.'::text as content from public.forum_categories c where c.slug='adocao'
union all select c.id as category_id,'10000000-0000-0000-0000-000000000002'::uuid as author_id,'Brinquedos caseiros seguros'::text as title,'Quais ideias simples funcionam para entreter cães e gatos?'::text as content from public.forum_categories c where c.slug='cuidados'
union all select c.id as category_id,'10000000-0000-0000-0000-000000000003'::uuid as author_id,'A importância da castração'::text as title,'Vamos conversar sobre saúde e guarda responsável.'::text as content from public.forum_categories c where c.slug='saude'
union all select c.id as category_id,'10000000-0000-0000-0000-000000000004'::uuid as author_id,'Meu adotado dormiu no sofá pela primeira vez'::text as title,'Uma pequena conquista que encheu nossa semana de alegria.'::text as content from public.forum_categories c where c.slug='curiosidades'
union all select c.id as category_id,'10000000-0000-0000-0000-000000000005'::uuid as author_id,'Como escolher o porte ideal?'::text as title,'O que considerar antes de adotar um cão de grande porte?'::text as content from public.forum_categories c where c.slug='adocao'
union all select c.id as category_id,'10000000-0000-0000-0000-000000000001'::uuid as author_id,'Rotina de passeios'::text as title,'Qual frequência de passeio funciona na sua casa?'::text as content from public.forum_categories c where c.slug='cuidados'
union all select c.id as category_id,'10000000-0000-0000-0000-000000000002'::uuid as author_id,'Vacinação em dia'::text as title,'Que cuidados preventivos não podem faltar?'::text as content from public.forum_categories c where c.slug='saude'
union all select c.id as category_id,'10000000-0000-0000-0000-000000000003'::uuid as author_id,'Gatos também aprendem truques'::text as title,'Conte uma curiosidade sobre o seu felino.'::text as content from public.forum_categories c where c.slug='curiosidades'
union all select c.id as category_id,'10000000-0000-0000-0000-000000000004'::uuid as author_id,'Adaptação com outros animais'::text as title,'Como foi a apresentação entre os animais da casa?'::text as content from public.forum_categories c where c.slug='adocao'
union all select c.id as category_id,'10000000-0000-0000-0000-000000000005'::uuid as author_id,'Enriquecimento ambiental'::text as title,'Ideias simples para melhorar o ambiente dos gatos.'::text as content from public.forum_categories c where c.slug='cuidados'
) v where not exists (select 1 from public.forum_topics t where t.title = v.title);
insert into public.posts(organization_id,title,content,published) 
select v.organization_id, v.title, v.content, v.published from (values

 ('20000000-0000-0000-0000-000000000001'::uuid,'Feira de adoção de setembro','Venha conhecer nossos resgatados na feira deste sábado.',true),
 ('20000000-0000-0000-0000-000000000003'::uuid,'Novos lares temporários','Estamos ampliando nossa rede de acolhimento felino.',true),
 ('20000000-0000-0000-0000-000000000004'::uuid,'Mutirão de castração','Inscrições abertas para o próximo mutirão comunitário.',true)
) as v(organization_id, title, content, published)
where not exists (select 1 from public.posts p where p.title = v.title);
