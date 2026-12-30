begin;
create extension if not exists pgtap with schema extensions;

select plan(15);

-- Colonne de lecture et index de liste inbox
select has_column('public', 'jobs', 'read_at', 'jobs.read_at existe');
select ok(
  (select is_nullable = 'YES'
   from information_schema.columns
   where table_schema = 'public' and table_name = 'jobs' and column_name = 'read_at'),
  'jobs.read_at est nullable'
);
select ok(
  to_regclass('public.jobs_user_status_created_idx') is not null,
  'index de liste inbox (user_id, status, created_at) existe'
);

-- Utilisateurs de test (les profils sont créés par le trigger)
insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at
) values (
  '77777777-7777-4777-8777-777777777777',
  '00000000-0000-0000-0000-000000000000',
  'authenticated', 'authenticated', 'alice-inbox@example.com', 'x',
  now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Alice"}',
  now(), now()
), (
  '88888888-8888-4888-8888-888888888888',
  '00000000-0000-0000-0000-000000000000',
  'authenticated', 'authenticated', 'bob-inbox@example.com', 'x',
  now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Bob"}',
  now(), now()
);

-- Données de test en service_role
set local role service_role;
set local request.jwt.claim.role = 'service_role';

insert into public.jobs (id, user_id, title, company, status) values
  (
    '11111111-1111-4111-8111-111111111111',
    '77777777-7777-4777-8777-777777777777',
    'Développeur TypeScript intermédiaire',
    'Acme',
    'analysée'
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    '77777777-7777-4777-8777-777777777777',
    'Ingénieur backend Node.js',
    'Globex',
    'pertinente'
  ),
  (
    '33333333-3333-4333-8333-333333333333',
    '88888888-8888-4888-8888-888888888888',
    'Offre confidentielle Bob',
    'Initech',
    'analysée'
  );

insert into public.job_analyses (job_id, summary, confidence) values
  ('11111111-1111-4111-8111-111111111111', 'Analyse Alice', 0.9),
  ('33333333-3333-4333-8333-333333333333', 'Analyse Bob', 0.8);

insert into public.job_matches (job_id, user_id, score) values
  ('11111111-1111-4111-8111-111111111111', '77777777-7777-4777-8777-777777777777', 82.5),
  ('33333333-3333-4333-8333-333333333333', '88888888-8888-4888-8888-888888888888', 95);

select is(
  (select read_at from public.jobs where id = '11111111-1111-4111-8111-111111111111'),
  null::timestamptz,
  'read_at est vide par défaut'
);

select throws_ok(
  $$update public.jobs
    set status = 'statut_invalide'
    where id = '11111111-1111-4111-8111-111111111111'$$,
  '23514',
  null,
  'un statut d’offre invalide est refusé'
);

reset role;
reset request.jwt.claim.role;

-- Contexte Alice
set local role authenticated;
set local request.jwt.claim.sub = '77777777-7777-4777-8777-777777777777';
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claims = '{"sub":"77777777-7777-4777-8777-777777777777","role":"authenticated"}';

select is(
  (select count(*)::int from public.jobs),
  2,
  'Alice voit ses deux offres'
);
select is(
  (select count(*)::int from public.jobs where user_id = '88888888-8888-4888-8888-888888888888'),
  0,
  'Alice ne voit pas l’offre de Bob'
);
select is(
  (select count(*)::int from public.job_analyses where job_id = '33333333-3333-4333-8333-333333333333'),
  0,
  'Alice ne voit pas l’analyse de l’offre de Bob'
);
select is(
  (select count(*)::int from public.job_matches where user_id = '88888888-8888-4888-8888-888888888888'),
  0,
  'Alice ne voit pas le match de Bob'
);
select lives_ok(
  $$update public.jobs
    set status = 'ignorée', read_at = now()
    where id = '11111111-1111-4111-8111-111111111111'$$,
  'Alice peut écarter et marquer comme lue sa propre offre'
);
select is(
  (select status from public.jobs where id = '11111111-1111-4111-8111-111111111111'),
  'ignorée',
  'le statut de l’offre est mis à jour'
);
select ok(
  (select read_at is not null from public.jobs where id = '11111111-1111-4111-8111-111111111111'),
  'read_at est enregistré'
);
with updated as (
  update public.jobs
  set read_at = now()
  where id = '33333333-3333-4333-8333-333333333333'
  returning id
)
select is(
  (select count(*)::int from updated),
  0,
  'Alice ne peut pas modifier l’offre de Bob'
);
select throws_ok(
  $$insert into public.jobs (user_id, title)
    values ('88888888-8888-4888-8888-888888888888', 'Offre injectée')$$,
  '42501',
  null,
  'RLS refuse une offre pour un autre utilisateur'
);

reset role;
reset request.jwt.claim.sub;
reset request.jwt.claim.role;
reset request.jwt.claims;

set local role service_role;
set local request.jwt.claim.role = 'service_role';

select is(
  (select read_at from public.jobs where id = '33333333-3333-4333-8333-333333333333'),
  null::timestamptz,
  'l’offre de Bob reste inchangée'
);

select * from finish();
rollback;
