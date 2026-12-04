-- Ejecutar después de 20261202100000_half_star_ratings.sql.
begin;

alter table public.blog_reviews
  add column series text check (series is null or length(btrim(series)) between 1 and 300);

-- Recupera las series del primer script de importación de 2026, si se ejecutó.
update public.blog_reviews
set series = btrim(extra_frontmatter ->> 'series'),
    extra_frontmatter = extra_frontmatter - 'series'
where jsonb_typeof(extra_frontmatter -> 'series') = 'string'
  and length(btrim(extra_frontmatter ->> 'series')) > 0;

drop function public.blog_published_reviews();

create function public.blog_published_reviews()
returns table (
  slug text, title text, book_author text, author text, description text, genre text,
  tags text[], rating numeric, tears smallint, spice smallint, published_on date,
  read_start date, read_end date, page_count integer, cover_url text, cover_path text,
  cover_alt text, body_markdown text, context_images jsonb, series text
)
language sql stable security definer
set search_path = ''
as $$
  select r.slug, r.title, r.book_author, r.author, r.description, r.genre,
    r.tags, r.rating, r.tears, r.spice, r.published_on, r.read_start, r.read_end,
    r.page_count, r.cover_url, r.cover_path, r.cover_alt, r.body_markdown,
    r.extra_frontmatter -> 'context_images', r.series
  from public.blog_reviews r
  where r.published = true
  order by r.published_on desc, r.slug;
$$;

revoke all on function public.blog_published_reviews() from public;
grant execute on function public.blog_published_reviews() to anon, authenticated;

commit;
