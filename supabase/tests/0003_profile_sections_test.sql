begin;
create extension if not exists pgtap with schema extensions;

select plan(42);

-- Nouvelles tables et suppression de la disponibilité
select has_table('public', 'profile_educations', 'profile_educations existe');
select has_table('public', 'profile_projects', 'profile_projects existe');
select ok(
  not exists(
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'profiles'
      and column_name = 'availability'
  ),
  'la colonne profiles.availability est supprimée'
);

-- RLS activée
select ok(
  (select relrowsecurity from pg_class where oid = 'public.profile_educations'::regclass),
  'RLS activée sur profile_educations'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.profile_projects'::regclass),
  'RLS activée sur profile_projects'
);

-- Privilèges authenticated
select ok(has_table_privilege('authenticated', 'public.profile_educations', 'SELECT'), 'authenticated peut SELECT profile_educations');
select ok(has_table_privilege('authenticated', 'public.profile_educations', 'INSERT'), 'authenticated peut INSERT profile_educations');
select ok(has_table_privilege('authenticated', 'public.profile_educations', 'UPDATE'), 'authenticated peut UPDATE profile_educations');
select ok(has_table_privilege('authenticated', 'public.profile_educations', 'DELETE'), 'authenticated peut DELETE profile_educations');
select ok(has_table_privilege('authenticated', 'public.profile_projects', 'SELECT'), 'authenticated peut SELECT profile_projects');
select ok(has_table_privilege('authenticated', 'public.profile_projects', 'INSERT'), 'authenticated peut INSERT profile_projects');
select ok(has_table_privilege('authenticated', 'public.profile_projects', 'UPDATE'), 'authenticated peut UPDATE profile_projects');
select ok(has_table_privilege('authenticated', 'public.profile_projects', 'DELETE'), 'authenticated peut DELETE profile_projects');

-- Privilèges service_role
select ok(has_table_privilege('service_role', 'public.profile_educations', 'SELECT'), 'service_role peut SELECT profile_educations');
select ok(has_table_privilege('service_role', 'public.profile_educations', 'INSERT'), 'service_role peut INSERT profile_educations');
select ok(has_table_privilege('service_role', 'public.profile_educations', 'UPDATE'), 'service_role peut UPDATE profile_educations');
select ok(has_table_privilege('service_role', 'public.profile_educations', 'DELETE'), 'service_role peut DELETE profile_educations');
select ok(has_table_privilege('service_role', 'public.profile_projects', 'SELECT'), 'service_role peut SELECT profile_projects');
select ok(has_table_privilege('service_role', 'public.profile_projects', 'INSERT'), 'service_role peut INSERT profile_projects');
select ok(has_table_privilege('service_role', 'public.profile_projects', 'UPDATE'), 'service_role peut UPDATE profile_projects');
select ok(has_table_privilege('service_role', 'public.profile_projects', 'DELETE'), 'service_role peut DELETE profile_projects');

-- Aucun accès anon
select ok(not has_table_privilege('anon', 'public.profile_educations', 'SELECT'), 'anon ne peut pas SELECT profile_educations');
select ok(not has_table_privilege('anon', 'public.profile_educations', 'INSERT'), 'anon ne peut pas INSERT profile_educations');
select ok(not has_table_privilege('anon', 'public.profile_educations', 'UPDATE'), 'anon ne peut pas UPDATE profile_educations');
select ok(not has_table_privilege('anon', 'public.profile_educations', 'DELETE'), 'anon ne peut pas DELETE profile_educations');
select ok(not has_table_privilege('anon', 'public.profile_projects', 'SELECT'), 'anon ne peut pas SELECT profile_projects');
select ok(not has_table_privilege('anon', 'public.profile_projects', 'INSERT'), 'anon ne peut pas INSERT profile_projects');
select ok(not has_table_privilege('anon', 'public.profile_projects', 'UPDATE'), 'anon ne peut pas UPDATE profile_projects');
select ok(not has_table_privilege('anon', 'public.profile_projects', 'DELETE'), 'anon ne peut pas DELETE profile_projects');

-- Utilisateurs de test (les profils sont créés par le trigger)
insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at
) values (
  '33333333-3333-4333-8333-333333333333',
  '00000000-0000-0000-0000-000000000000',
  'authenticated', 'authenticated', 'alice-formations@example.com', 'x',
  now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Alice"}',
  now(), now()
), (
  '44444444-4444-4444-8444-444444444444',
  '00000000-0000-0000-0000-000000000000',
  'authenticated', 'authenticated', 'bob-formations@example.com', 'x',
  now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Bob"}',
  now(), now()
);

-- Contraintes de dates et de technologies
set local role service_role;
set local request.jwt.claim.role = 'service_role';

select throws_ok(
  $$insert into public.profile_educations (profile_id, institution, degree, start_date, end_date)
    values ('33333333-3333-4333-8333-333333333333', 'Université', 'Licence', '2024-06-01', '2023-06-01')$$,
  '23514',
  null,
  'profile_educations refuse une date de fin antérieure'
);

select throws_ok(
  $$insert into public.profile_projects (profile_id, name, start_date, end_date)
    values ('33333333-3333-4333-8333-333333333333', 'Projet', '2024-06-01', '2023-06-01')$$,
  '23514',
  null,
  'profile_projects refuse une date de fin antérieure'
);

select throws_ok(
  $$insert into public.profile_projects (profile_id, name, technologies)
    values ('33333333-3333-4333-8333-333333333333', 'Projet', '{"nuxt":true}'::jsonb)$$,
  '23514',
  null,
  'profile_projects exige un tableau de technologies'
);

insert into public.profile_educations (profile_id, institution, degree, start_date, end_date)
values (
  '33333333-3333-4333-8333-333333333333',
  'Université d’Antananarivo',
  'Licence Informatique',
  '2020-09-01',
  '2023-06-30'
);

insert into public.profile_projects (profile_id, name, role, url, technologies)
values (
  '33333333-3333-4333-8333-333333333333',
  'JobRadar AI',
  'Développeuse',
  'https://example.com/projet',
  '["Nuxt","TypeScript"]'::jsonb
);

reset role;
reset request.jwt.claim.role;

-- Contexte Alice
set local role authenticated;
set local request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claims = '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}';

select is(
  (select count(*)::int from public.profile_educations),
  1,
  'Alice voit sa formation'
);
select is(
  (select count(*)::int from public.profile_projects),
  1,
  'Alice voit son projet'
);

select throws_ok(
  $$insert into public.profile_educations (profile_id, institution, degree)
    values ('44444444-4444-4444-8444-444444444444', 'Hack', 'Diplôme')$$,
  '42501',
  null,
  'RLS refuse une formation pour un autre utilisateur'
);
select throws_ok(
  $$insert into public.profile_projects (profile_id, name)
    values ('44444444-4444-4444-8444-444444444444', 'Hack')$$,
  '42501',
  null,
  'RLS refuse un projet pour un autre utilisateur'
);

-- Contexte Bob
set local request.jwt.claim.sub = '44444444-4444-4444-8444-444444444444';
set local request.jwt.claims = '{"sub":"44444444-4444-4444-8444-444444444444","role":"authenticated"}';

select is(
  (select count(*)::int from public.profile_educations),
  0,
  'Bob ne voit pas la formation d’Alice'
);
select is(
  (select count(*)::int from public.profile_projects),
  0,
  'Bob ne voit pas le projet d’Alice'
);

-- Retour Alice pour modifier puis supprimer ses lignes
set local request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
set local request.jwt.claims = '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}';

select lives_ok(
  $$update public.profile_educations set degree = 'Master'$$,
  'Alice peut modifier sa formation'
);
select lives_ok(
  $$update public.profile_projects set name = 'JobRadar AI v2'$$,
  'Alice peut modifier son projet'
);
select lives_ok(
  $$delete from public.profile_educations$$,
  'Alice peut supprimer sa formation'
);
select lives_ok(
  $$delete from public.profile_projects$$,
  'Alice peut supprimer son projet'
);

select * from finish();
rollback;
