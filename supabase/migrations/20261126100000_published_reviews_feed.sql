-- Ejecutar una sola vez después de 20261125140000_reading_details.sql.
-- No publica, modifica ni elimina reseñas.
begin;

create function public.blog_published_reviews()
returns table (
  slug text,
  title text,
  book_author text,
  author text,
  description text,
  genre text,
  tags text[],
  rating smallint,
  tears smallint,
  spice smallint,
  published_on date,
  read_start date,
  read_end date,
  page_count integer,
  cover_url text,
  cover_path text,
  cover_alt text,
  body_markdown text,
  context_images jsonb
)
language sql stable security definer
set search_path = ''
as $$
  select r.slug, r.title, r.book_author, r.author, r.description, r.genre,
    r.tags, r.rating, r.tears, r.spice, r.published_on, r.read_start, r.read_end,
    r.page_count, r.cover_url, r.cover_path, r.cover_alt, r.body_markdown,
    r.extra_frontmatter -> 'context_images'
  from public.blog_reviews r
  where r.published = true
  order by r.published_on desc, r.slug;
$$;

revoke all on function public.blog_published_reviews() from public;
grant execute on function public.blog_published_reviews() to anon, authenticated;

commit;
