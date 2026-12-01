-- Comprueba publicación administrativa sin conservar los datos de prueba.
begin;

select set_config('blog.test_review_slug',
  'verificacion-publicacion-' || replace(gen_random_uuid()::text, '-', ''), true);
insert into public.blog_reviews (slug, title, book_author, published)
select current_setting('blog.test_review_slug'), 'Reseña temporal', 'Autor temporal', false;
select set_config('blog.test_review_id',
  (select id::text from public.blog_reviews where slug = current_setting('blog.test_review_slug')),
  true);
select set_config('blog.test_admin_id', (select user_id::text from blog_private.administrator), true);

select set_config('request.jwt.claim.sub', current_setting('blog.test_admin_id'), true);
select set_config('request.jwt.claims', '{}', true);
set local role authenticated;

do $$
begin
  if not public.blog_set_review_published(current_setting('blog.test_review_id')::uuid, true) then
    raise exception 'La publicación no cambió a verdadera';
  end if;
end $$;

reset role;
select set_config('request.jwt.claim.sub', '', true);
set local role anon;

do $$
begin
  if not exists (
    select 1 from public.blog_published_reviews()
    where slug like 'verificacion-publicacion-%'
  ) then
    raise exception 'La reseña publicada no aparece en la fuente pública';
  end if;
end $$;

reset role;
select set_config('request.jwt.claim.sub', current_setting('blog.test_admin_id'), true);
set local role authenticated;
do $$
begin
  if public.blog_set_review_published(current_setting('blog.test_review_id')::uuid, false) then
    raise exception 'La retirada no cambió a falsa';
  end if;
end $$;

reset role;
select 'Verificación de publicación y retirada superada' as resultado;
rollback;
