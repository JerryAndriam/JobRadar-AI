begin;
create extension if not exists pgtap with schema extensions;

select plan(2);

select has_column('public', 'profiles', 'portfolio_url', 'profiles.portfolio_url existe');
select has_column('public', 'profiles', 'github_url', 'profiles.github_url existe');

select * from finish();
rollback;
