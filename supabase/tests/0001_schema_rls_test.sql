begin;
create extension if not exists pgtap with schema extensions;

select plan(28);

-- Tables principales présentes
select has_table('public', 'profiles', 'profiles existe');
select has_table('public', 'candidate_documents', 'candidate_documents existe');
select has_table('public', 'sources', 'sources existe');
select has_table('public', 'jobs', 'jobs existe');
select has_table('public', 'applications', 'applications existe');
select has_table('public', 'approval_snapshots', 'approval_snapshots existe');
select has_table('public', 'application_events', 'application_events existe');
select has_table('public', 'audit_logs', 'audit_logs existe');

-- RLS activée
select ok(
  (select relrowsecurity from pg_class where oid = 'public.profiles'::regclass),
  'RLS activée sur profiles'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.candidate_documents'::regclass),
  'RLS activée sur candidate_documents'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.jobs'::regclass),
  'RLS activée sur jobs'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.applications'::regclass),
  'RLS activée sur applications'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.audit_logs'::regclass),
  'RLS activée sur audit_logs'
);

-- Contrainte de statut invalide refusée
select throws_ok(
  $$insert into public.workflow_runs (workflow_name, status)
    values ('wf-test', 'statut_invalide')$$,
  '23514',
  null,
  'workflow_runs refuse un statut invalide'
);

-- Bucket privé présent
select ok(
  exists(select 1 from storage.buckets where id = 'jobradar-documents' and public = false),
  'bucket jobradar-documents privé existe'
);

-- Préparation des utilisateurs de test
insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at
) values (
  '11111111-1111-4111-8111-111111111111',
  '00000000-0000-0000-0000-000000000000',
  'authenticated', 'authenticated', 'alice@example.com', 'x',
  now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Alice"}',
  now(), now()
), (
  '22222222-2222-4222-8222-222222222222',
  '00000000-0000-0000-0000-000000000000',
  'authenticated', 'authenticated', 'bob@example.com', 'x',
  now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Bob"}',
  now(), now()
);

-- Le trigger doit avoir créé les profils
select ok(
  exists(select 1 from public.profiles where user_id = '11111111-1111-4111-8111-111111111111'),
  'profil Alice créé automatiquement'
);
select ok(
  exists(select 1 from public.profiles where user_id = '22222222-2222-4222-8222-222222222222'),
  'profil Bob créé automatiquement'
);

-- Données de départ en tant que service_role (bypass RLS)
set local role service_role;
set local request.jwt.claim.role = 'service_role';

insert into public.candidate_documents (id, user_id, type, storage_path, file_name, label, mime_type)
values (
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  '11111111-1111-4111-8111-111111111111',
  'cv_original',
  '11111111-1111-4111-8111-111111111111/cv/original/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.pdf',
  'cv-alice.pdf',
  'CV Alice',
  'application/pdf'
);

insert into public.candidate_documents (id, user_id, type, storage_path, file_name, label, mime_type)
values (
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  '22222222-2222-4222-8222-222222222222',
  'cv_original',
  '22222222-2222-4222-8222-222222222222/cv/original/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb.pdf',
  'cv-bob.pdf',
  'CV Bob',
  'application/pdf'
);

insert into public.jobs (id, user_id, title, status)
values (
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  '11111111-1111-4111-8111-111111111111',
  'Développeur TypeScript',
  'nouvelle'
);

insert into public.applications (id, job_id, user_id, status)
values (
  'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  '11111111-1111-4111-8111-111111111111',
  'draft'
);

reset role;
reset request.jwt.claim.role;

-- Contexte Alice (utilisateur authentifié)
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}';

select is(
  (select count(*)::int from public.candidate_documents),
  1,
  'Alice ne voit que son document'
);

select is(
  (select count(*)::int from public.jobs),
  1,
  'Alice ne voit que ses offres'
);

-- Alice ne peut pas lire le document de Bob via RLS
select is(
  (select count(*)::int from public.candidate_documents where user_id = '22222222-2222-4222-8222-222222222222'),
  0,
  'Alice ne peut pas lire le document de Bob'
);

-- Alice ne peut pas insérer un document pour Bob
select throws_ok(
  $$insert into public.candidate_documents (user_id, type, storage_path, file_name, label, mime_type)
    values ('22222222-2222-4222-8222-222222222222', 'cv_original',
      '22222222-2222-4222-8222-222222222222/cv/original/hack.pdf', 'hack.pdf', 'Hack', 'application/pdf')$$,
  '42501',
  null,
  'RLS refuse l''insertion d''un document pour un autre utilisateur'
);

-- Contexte Bob
set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}';

select is(
  (select count(*)::int from public.candidate_documents),
  1,
  'Bob ne voit que son document'
);

select is(
  (select count(*)::int from public.applications),
  0,
  'Bob ne voit pas la candidature d''Alice'
);

reset role;
reset request.jwt.claim.sub;
reset request.jwt.claim.role;
reset request.jwt.claims;

-- Contrainte inter-utilisateurs : attacher le document de Bob à la candidature d'Alice doit échouer
set local role service_role;
set local request.jwt.claim.role = 'service_role';

select throws_ok(
  $$insert into public.application_documents (application_id, document_id, document_role)
    values ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'cv')$$,
  null,
  null,
  'association inter-utilisateur application/document refusée'
);

-- Statut invalide refusé sur jobs
select throws_ok(
  $$insert into public.jobs (user_id, title, status)
    values ('11111111-1111-4111-8111-111111111111', 'Test', 'mauvais_statut')$$,
  '23514',
  null,
  'jobs refuse un statut invalide'
);

-- Audit log immuable
insert into public.audit_logs (user_id, actor_type, action, entity_type, metadata)
values ('11111111-1111-4111-8111-111111111111', 'system', 'test', 'job', '{}');

select throws_ok(
  $$update public.audit_logs set action = 'modifié' where action = 'test'$$,
  null,
  null,
  'audit_logs est immuable en update'
);

select throws_ok(
  $$delete from public.audit_logs where action = 'test'$$,
  null,
  null,
  'audit_logs est immuable en delete'
);

-- Snapshot approuvé immuable
insert into public.approval_snapshots (id, application_id, user_id, payload_json, payload_hash, approved_by)
values (
  'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  '11111111-1111-4111-8111-111111111111',
  '{"cv":"v1"}'::jsonb,
  'hash-v1',
  '11111111-1111-4111-8111-111111111111'
);

select throws_ok(
  $$update public.approval_snapshots
      set payload_json = '{"cv":"v2"}'::jsonb
    where id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'$$,
  null,
  null,
  'approval_snapshot approuvé immuable'
);

select * from finish();
rollback;
