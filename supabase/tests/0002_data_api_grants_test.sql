begin;
create extension if not exists pgtap with schema extensions;

select plan(27);

-- Le rôle authenticated peut lire et écrire les tables du profil (RLS filtre les lignes)
select ok(has_table_privilege('authenticated', 'public.profiles', 'SELECT'), 'authenticated peut SELECT profiles');
select ok(has_table_privilege('authenticated', 'public.profiles', 'INSERT'), 'authenticated peut INSERT profiles');
select ok(has_table_privilege('authenticated', 'public.profiles', 'UPDATE'), 'authenticated peut UPDATE profiles');
select ok(has_table_privilege('authenticated', 'public.profiles', 'DELETE'), 'authenticated peut DELETE profiles');

select ok(has_table_privilege('authenticated', 'public.profile_skills', 'SELECT'), 'authenticated peut SELECT profile_skills');
select ok(has_table_privilege('authenticated', 'public.profile_skills', 'INSERT'), 'authenticated peut INSERT profile_skills');
select ok(has_table_privilege('authenticated', 'public.profile_skills', 'UPDATE'), 'authenticated peut UPDATE profile_skills');
select ok(has_table_privilege('authenticated', 'public.profile_skills', 'DELETE'), 'authenticated peut DELETE profile_skills');

select ok(has_table_privilege('authenticated', 'public.work_experiences', 'SELECT'), 'authenticated peut SELECT work_experiences');
select ok(has_table_privilege('authenticated', 'public.work_experiences', 'INSERT'), 'authenticated peut INSERT work_experiences');
select ok(has_table_privilege('authenticated', 'public.work_experiences', 'UPDATE'), 'authenticated peut UPDATE work_experiences');
select ok(has_table_privilege('authenticated', 'public.work_experiences', 'DELETE'), 'authenticated peut DELETE work_experiences');

-- Le rôle anon n'a aucun accès DML aux tables métier
select ok(not has_table_privilege('anon', 'public.profiles', 'SELECT'), 'anon ne peut pas SELECT profiles');
select ok(not has_table_privilege('anon', 'public.profiles', 'INSERT'), 'anon ne peut pas INSERT profiles');
select ok(not has_table_privilege('anon', 'public.profiles', 'UPDATE'), 'anon ne peut pas UPDATE profiles');
select ok(not has_table_privilege('anon', 'public.profiles', 'DELETE'), 'anon ne peut pas DELETE profiles');

select ok(not has_table_privilege('anon', 'public.profile_skills', 'SELECT'), 'anon ne peut pas SELECT profile_skills');
select ok(not has_table_privilege('anon', 'public.profile_skills', 'INSERT'), 'anon ne peut pas INSERT profile_skills');
select ok(not has_table_privilege('anon', 'public.profile_skills', 'UPDATE'), 'anon ne peut pas UPDATE profile_skills');
select ok(not has_table_privilege('anon', 'public.profile_skills', 'DELETE'), 'anon ne peut pas DELETE profile_skills');

select ok(not has_table_privilege('anon', 'public.work_experiences', 'SELECT'), 'anon ne peut pas SELECT work_experiences');
select ok(not has_table_privilege('anon', 'public.work_experiences', 'INSERT'), 'anon ne peut pas INSERT work_experiences');
select ok(not has_table_privilege('anon', 'public.work_experiences', 'UPDATE'), 'anon ne peut pas UPDATE work_experiences');
select ok(not has_table_privilege('anon', 'public.work_experiences', 'DELETE'), 'anon ne peut pas DELETE work_experiences');

-- Le rôle service_role conserve l'accès complet
select ok(has_table_privilege('service_role', 'public.profiles', 'SELECT'), 'service_role peut SELECT profiles');
select ok(has_table_privilege('service_role', 'public.profile_skills', 'SELECT'), 'service_role peut SELECT profile_skills');
select ok(has_table_privilege('service_role', 'public.work_experiences', 'SELECT'), 'service_role peut SELECT work_experiences');

select * from finish();
