-- La descarga mediante Storage puede consultar primero los metadatos del objeto.
alter policy blog_covers_published_review_download on storage.objects
  using (
    bucket_id = 'blog-covers'
    and (
      storage.allow_only_operation('object.get_authenticated')
      or storage.allow_only_operation('object.get_authenticated_info')
    )
    and blog_private.is_published_review_cover(name)
  );
