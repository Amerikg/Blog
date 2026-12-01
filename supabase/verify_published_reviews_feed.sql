-- Comprueba la consulta pública sin conservar los datos de prueba.
begin;

select set_config('blog.test_published_slug', 'verificacion-publicada-' || replace(gen_random_uuid()::text, '-', ''), true);
select set_config('blog.test_draft_slug', 'verificacion-borrador-' || replace(gen_random_uuid()::text, '-', ''), true);
select set_config('blog.test_admin_id', (select user_id::text from blog_private.administrator), true);

insert into public.blog_reviews (slug, title, book_author, published, extra_frontmatter)
values
  (current_setting('blog.test_published_slug'), 'Reseña publicada de prueba', 'Autor de prueba', true,
    '{"context_images":[{"url":"https://example.com/image.jpg","alt":"Imagen de prueba"}],"original_source":"respaldo privado de prueba"}'::jsonb),
  (current_setting('blog.test_draft_slug'), 'Borrador de prueba', 'Autor de prueba', false, '{}'::jsonb);

select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '{}', true);
set local role anon;

do $$
declare
  review record;
begin
  select * into review from public.blog_published_reviews()
  where slug = current_setting('blog.test_published_slug');
  if not found or review.title is distinct from 'Reseña publicada de prueba'
    or (review.context_images -> 0 ->> 'alt') is distinct from 'Imagen de prueba' then
    raise exception 'La reseña publicada no aparece con sus datos esperados';
  end if;
  if exists (select 1 from public.blog_published_reviews()
    where slug = current_setting('blog.test_draft_slug')) then
    raise exception 'La consulta pública incluye un borrador';
  end if;
  if to_jsonb(review) ? 'extra_frontmatter' or to_jsonb(review) ? 'original_source' then
    raise exception 'La consulta pública expone el respaldo original';
  end if;
end $$;

reset role;
select set_config('request.jwt.claim.sub', current_setting('blog.test_admin_id'), true);
set local role authenticated;
do $$
begin
  if exists (select 1 from public.blog_published_reviews()
    where slug = current_setting('blog.test_draft_slug')) then
    raise exception 'La consulta de publicaciones incluye borradores para la administradora';
  end if;
end $$;
reset role;
select 'Verificación de reseñas publicadas superada' as resultado;
rollback;
