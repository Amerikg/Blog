-- Ejecutar una sola vez después de 20261126100000_published_reviews_feed.sql.
begin;

create function public.blog_set_review_published(review_uuid uuid, should_publish boolean)
returns boolean
language plpgsql security definer
set search_path = ''
as $$
declare
  review_exists boolean;
begin
  if not blog_private.is_administrator() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  update public.blog_reviews
  set published = should_publish
  where id = review_uuid;
  get diagnostics review_exists = row_count;
  if not review_exists then
    raise exception 'Review not found' using errcode = 'P0002';
  end if;
  return should_publish;
end;
$$;

revoke all on function public.blog_set_review_published(uuid, boolean) from public;
grant execute on function public.blog_set_review_published(uuid, boolean) to authenticated;

create function blog_private.is_published_review_cover(object_name text)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.blog_reviews r
    where r.published
      and (
        r.cover_path = object_name
        or exists (
          select 1
          from jsonb_array_elements(coalesce(r.extra_frontmatter -> 'context_images', '[]'::jsonb)) image
          where image.value ->> 'path' = object_name
        )
      )
  );
$$;

revoke all on function blog_private.is_published_review_cover(text) from public;
grant execute on function blog_private.is_published_review_cover(text) to anon, authenticated;

create policy blog_covers_published_review_download on storage.objects
  for select to anon, authenticated
  using (
    bucket_id = 'blog-covers'
    and storage.allow_only_operation('object.get_authenticated')
    and blog_private.is_published_review_cover(name)
  );

commit;
