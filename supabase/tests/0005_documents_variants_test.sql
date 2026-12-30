begin;
create extension if not exists pgtap with schema extensions;

select plan(23);

-- Colonnes et contraintes de variantes de documents
select has_column('public', 'candidate_documents', 'label', 'candidate_documents.label existe');
select has_column('public', 'candidate_documents', 'source', 'candidate_documents.source existe');
select ok(
  (select is_nullable = 'NO'
   from information_schema.columns
   where table_schema = 'public' and table_name = 'candidate_documents' and column_name = 'label'),
  'candidate_documents.label est obligatoire'
);
select ok(
  (select is_nullable = 'NO'
   from information_schema.columns
   where table_schema = 'public' and table_name = 'candidate_documents' and column_name = 'source'),
  'candidate_documents.source est obligatoire'
);
select ok(
  to_regclass('public.candidate_documents_one_primary_per_type_idx') is not null,
  'index unique de document principal actif par type existe'
);
select has_function(
  'public',
  'set_primary_document',
  array['uuid'],
  'fonction set_primary_document(uuid) existe'
);
select ok(
  has_function_privilege('authenticated', 'public.set_primary_document(uuid)', 'EXECUTE'),
  'authenticated peut exécuter set_primary_document'
);
select ok(
  not has_function_privilege('anon', 'public.set_primary_document(uuid)', 'EXECUTE'),
  'anon ne peut pas exécuter set_primary_document'
);
select ok(
  has_function_privilege('service_role', 'public.set_primary_document(uuid)', 'EXECUTE'),
  'service_role peut exécuter set_primary_document'
);

-- Utilisateurs de test (les profils sont créés par le trigger)
insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at
) values (
  '55555555-5555-4555-8555-555555555555',
  '00000000-0000-0000-0000-000000000000',
  'authenticated', 'authenticated', 'alice-documents@example.com', 'x',
  now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Alice"}',
  now(), now()
), (
  '66666666-6666-4666-8666-666666666666',
  '00000000-0000-0000-0000-000000000000',
  'authenticated', 'authenticated', 'bob-documents@example.com', 'x',
  now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Bob"}',
  now(), now()
);

-- Données de test en service_role
set local role service_role;
set local request.jwt.claim.role = 'service_role';

insert into public.candidate_documents (
  id, user_id, type, storage_path, file_name, label, mime_type, is_primary, source
) values (
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  '55555555-5555-4555-8555-555555555555',
  'cv_original',
  '55555555-5555-4555-8555-555555555555/cv/original/cccccccc-cccc-4ccc-8ccc-cccccccccccc.pdf',
  'cv-alice.pdf',
  'CV principal Alice',
  'application/pdf',
  true,
  default
), (
  'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  '55555555-5555-4555-8555-555555555555',
  'cv_original',
  '55555555-5555-4555-8555-555555555555/cv/original/dddddddd-dddd-4ddd-8ddd-dddddddddddd.pdf',
  'cv-variante.pdf',
  'CV variante Alice',
  'application/pdf',
  false,
  'upload'
), (
  'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  '66666666-6666-4666-8666-666666666666',
  'cv_original',
  '66666666-6666-4666-8666-666666666666/cv/original/eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee.pdf',
  'cv-bob.pdf',
  'CV principal Bob',
  'application/pdf',
  true,
  'upload'
);

select is(
  (select source from public.candidate_documents where id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'),
  'upload',
  'source vaut upload par défaut'
);
select is(
  (select label from public.candidate_documents where id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'),
  'CV principal Alice',
  'label est enregistré'
);

select throws_ok(
  $$insert into public.candidate_documents (
      user_id, type, storage_path, file_name, label, mime_type, is_primary
    ) values (
      '55555555-5555-4555-8555-555555555555',
      'cv_original',
      '55555555-5555-4555-8555-555555555555/cv/original/ffffffff-ffff-4fff-8fff-ffffffffffff.pdf',
      'cv-doublon.pdf',
      'CV doublon',
      'application/pdf',
      true
    )$$,
  '23505',
  null,
  'unique index refuse un second CV principal actif'
);

select throws_ok(
  $$insert into public.candidate_documents (
      user_id, type, storage_path, file_name, label, mime_type
    ) values (
      '55555555-5555-4555-8555-555555555555',
      'cv_original',
      '55555555-5555-4555-8555-555555555555/cv/original/12121212-1212-4121-8121-121212121212.pdf',
      'cv-vide.pdf',
      '   ',
      'application/pdf'
    )$$,
  '23514',
  null,
  'un libellé vide est refusé'
);

select throws_ok(
  $$insert into public.candidate_documents (
      user_id, type, storage_path, file_name, label, mime_type, source
    ) values (
      '55555555-5555-4555-8555-555555555555',
      'cv_original',
      '55555555-5555-4555-8555-555555555555/cv/original/13131313-1313-4131-8131-131313131313.pdf',
      'cv-source.pdf',
      'CV source invalide',
      'application/pdf',
      'inconnu'
    )$$,
  '23514',
  null,
  'une source invalide est refusée'
);

reset role;
reset request.jwt.claim.role;

-- Contexte Alice
set local role authenticated;
set local request.jwt.claim.sub = '55555555-5555-4555-8555-555555555555';
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claims = '{"sub":"55555555-5555-4555-8555-555555555555","role":"authenticated"}';

select is(
  (select count(*)::int from public.candidate_documents),
  2,
  'Alice voit ses deux CV'
);
select is(
  (select count(*)::int from public.candidate_documents where user_id = '66666666-6666-4666-8666-666666666666'),
  0,
  'Alice ne voit pas le CV de Bob'
);
select throws_ok(
  $$insert into public.candidate_documents (
      user_id, type, storage_path, file_name, label, mime_type
    ) values (
      '66666666-6666-4666-8666-666666666666',
      'cv_original',
      '66666666-6666-4666-8666-666666666666/cv/original/14141414-1414-4141-8141-141414141414.pdf',
      'hack.pdf',
      'Hack',
      'application/pdf'
    )$$,
  '42501',
  null,
  'RLS refuse un document pour un autre utilisateur'
);
select throws_ok(
  $$select public.set_primary_document('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee')$$,
  'P0002',
  null,
  'impossible de rendre principal le document d’un autre utilisateur'
);
select lives_ok(
  $$select public.set_primary_document('dddddddd-dddd-4ddd-8ddd-dddddddddddd')$$,
  'Alice peut définir sa variante comme CV principal'
);
select ok(
  (select is_primary from public.candidate_documents where id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'),
  'la variante choisie devient principale'
);
select ok(
  not (select is_primary from public.candidate_documents where id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'),
  'l’ancien CV principal est rétrogradé'
);

-- Contexte Bob
set local request.jwt.claim.sub = '66666666-6666-4666-8666-666666666666';
set local request.jwt.claims = '{"sub":"66666666-6666-4666-8666-666666666666","role":"authenticated"}';

select is(
  (select count(*)::int from public.candidate_documents),
  1,
  'Bob ne voit que son document'
);
select ok(
  (select is_primary from public.candidate_documents where id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'),
  'le document principal de Bob reste inchangé'
);

select * from finish();
rollback;
