-- Importa como borradores los libros con estado Done del registro de 2026.
-- Primero ejecuta las migraciones de medias estrellas y series.
-- Se omiten reseñas existentes con el mismo título y autor, sin modificarlas.
-- Las portadas con enlaces web se copian de la exportación de Notion.
-- Las imágenes locales o embebidas requieren cargarse por separado.
begin;

do $check$
begin
  if not exists (
    select 1
    from pg_catalog.pg_attribute
    where attrelid = 'public.blog_reviews'::regclass
      and attname = 'rating'
      and atttypid = 'pg_catalog.numeric'::regtype
      and atttypmod = -1
      and not attisdropped
  ) then
    raise exception 'Ejecuta primero la migración de medias estrellas; de lo contrario se perderían las calificaciones decimales.';
  end if;
  if not exists (
    select 1 from pg_catalog.pg_attribute
    where attrelid = 'public.blog_reviews'::regclass
      and attname = 'series' and not attisdropped
  ) then
    raise exception 'Ejecuta primero la migración 20261202110000_review_series.sql.';
  end if;
end
$check$;

lock table public.blog_reviews in share row exclusive mode;

with books(title, book_author, genre, read_start, read_end, page_count, rating, series) as (
  values
    ('Elantris', 'Brandon Sanderson', 'Ficción', '2026-01-05'::date, '2026-01-26'::date, 800, 5::numeric, 'Cosmere'),
    ('La Paciente Silenciosa', 'Alex Michaelides', 'Thriller', '2026-01-27', '2026-02-06', 384, 4, null),
    ('El Elixir de Flor de Luna', 'Brigid Kemmerer', 'Fantasia', '2026-02-14', '2026-02-27', 480, 3.5, 'Defy the Nigth'),
    ('En Busca del Alba', 'Brigid Kemmerer', 'Fantasia', '2026-03-01', '2026-03-03', 480, 4, 'Defy the Nigth'),
    ('El ultimo dia', 'Brigid Kemmerer', 'Fantasia', '2026-03-03', '2026-03-06', 576, 5, 'Defy the Nigth'),
    ('Solitario', 'Alice Oseman', 'Drama', '2026-03-17', '2026-03-20', 304, 5, null),
    ('La Bruja Blanca', 'Shelby Mahurin', 'Fantasia', '2026-03-23', '2026-04-01', 409, 4, 'Asesino de Brujas'),
    ('Los Hijos del Rey', 'Shelby Mahurin', 'Fantasia', '2026-04-01', '2026-04-17', 512, 3, 'Asesino de Brujas'),
    ('Dioses y Monstruos', 'Shelby Mahurin', 'Fantasia', '2026-04-17', '2026-04-28', 597, 5, 'Asesino de Brujas'),
    ('El león, la bruja y el ropero', 'C. S. Lewis', 'Fantasia', '2026-04-30', '2026-05-08', 180, 3, 'Crónicas de Narnia'),
    ('El príncipe Caspian', 'C. S. Lewis', 'Fantasia', '2026-05-08', '2026-05-12', 280, 3.5, 'Crónicas de Narnia'),
    ('Alas de Sangre', 'Rebecca Yarros', 'Romantasy', '2026-05-10', '2026-05-17', 520, 5, 'Empíreo'),
    ('Alas de Hierro', 'Rebecca Yarros', 'Romantasy', '2026-05-17', '2026-05-29', 896, 5, 'Empíreo'),
    ('Alas de Ónix', 'Rebecca Yarros', 'Romantasy', '2026-05-29', '2026-06-09', 888, 5, 'Empíreo'),
    ('The eyes are the best part', 'Monika Kim', 'Body Horror', '2026-06-15', '2026-06-20', 324, 4, null),
    ('La vegetariana', 'Han Kang', 'Body Horror', '2026-06-25', '2026-06-28', 177, 5, null),
    ('Verity', 'Collen Hoover', 'Thriller', '2026-07-06', '2026-07-17', 336, 2.5, null),
    ('Tras la puerta', 'Freida McFadden', 'Thriller', '2026-07-02', '2026-07-06', 336, 3, null),
    ('La verdad sobre le caso Harry Quebert', 'Joël Dicker', 'Thriller', '2026-07-20', '2026-08-05', 672, 4, null),
    ('Binding 13', 'Chloe Walsh', 'Novela', '2026-08-07', '2026-08-25', 618, 2, 'Los chicos de Tommen'),
    ('Keeping 13', 'Chloe Walsh', 'Novela', '2026-08-25', '2026-09-14', 937, 3, 'Los chicos de Tommen'),
    ('Saving 6', 'Chloe Walsh', 'Novela', '2026-09-14', '2026-09-24', 469, 4, 'Los chicos de Tommen'),
    ('Redeeming 6', 'Chloe Walsh', 'Novela', '2026-09-25', '2026-10-02', 766, 4, 'Los chicos de Tommen'),
    ('Cosas pequeñas como esas', 'Claire Keegan', 'Novela', '2026-10-02', '2026-10-05', 118, 4, null),
    ('El Embrujo', 'Silvia Moreno-Garcia', 'Gothic Horror', '2026-10-06', '2026-10-21', 416, 5, null),
    ('El día de la Trilla', 'Rebecca Yarros', 'Fantasia', '2026-10-10', '2026-10-13', 304, 3, 'Empíreo'),
    ('Blood Over Bright Heaven', 'M. L.Wang', 'Fantasia', '2026-10-21', '2026-11-23', 428, 5, null)
), covers(title, url) as (
  values
    ('Elantris', 'https://th.bing.com/th/id/OIP.N7f_lxdI3jP6oMHXWfBarwHaKh?w=197&h=281&c=7&r=0&o=7&pid=1.7&rm=3'),
    ('La Paciente Silenciosa', 'https://m.media-amazon.com/images/I/918Kmy9oveL._SL1500_.jpg'),
    ('El Elixir de Flor de Luna', 'https://tse4.mm.bing.net/th/id/OIP.ITIkME1rkTgpC5Kn3t6pdQHaLA?w=123&h=182&c=7&r=0&o=7&pid=1.7&rm=3'),
    ('El ultimo dia', 'https://th.bing.com/th/id/OIP.0_ZxOsMraRZYPVjd1x41BQAAAA?w=186&h=293&c=7&r=0&o=7&pid=1.7&rm=3'),
    ('Solitario', 'https://th.bing.com/th/id/OIP.gA_suF97YqZPb7fLDY2XFAHaLN?w=198&h=299&c=7&r=0&o=7&pid=1.7&rm=3'),
    ('La Bruja Blanca', 'https://tse3.mm.bing.net/th/id/OIP.BLhYgw8lR9lrC910SFTXmAHaLa?w=115&h=180&c=7&r=0&o=7&pid=1.7&rm=3'),
    ('El león, la bruja y el ropero', 'https://tse4.mm.bing.net/th/id/OIP.kSyuJUOQAnPsQaWukcJPbgHaKW?rs=1&pid=ImgDetMain&o=7&rm=3'),
    ('El príncipe Caspian', 'https://tse4.mm.bing.net/th/id/OIP.Sk6zdHNpOZJ3qU9Z41aCjgHaLI?w=194&h=292&c=7&r=0&o=7&pid=1.7&rm=3'),
    ('Alas de Sangre', 'https://tse3.mm.bing.net/th/id/OIP.VLUi4GKIkdfAzGDjUpVUOAAAAA?w=270&h=416&rs=1&pid=ImgDetMain&o=7&rm=3'),
    ('Alas de Hierro', 'https://tse2.mm.bing.net/th/id/OIP.UMdDrBHIrtj-7ZkUWTedcQHaLW?w=115&h=180&c=7&r=0&o=7&pid=1.7&rm=3'),
    ('Alas de Ónix', 'https://thf.bing.com/th/id/OIP.TmAznBkSzKZ_9Pb_UGCgnAHaLW?cb=thfc1falcon&rs=1&pid=ImgDetMain&o=7&rm=3'),
    ('The eyes are the best part', 'https://m.media-amazon.com/images/I/71Ba7WXUS5L._SL1500_.jpg'),
    ('La vegetariana', 'https://tse1.mm.bing.net/th/id/OIP.ZYoEJLcdpR7jtFOdKw6VtwHaMe?rs=1&pid=ImgDetMain&o=7&rm=3'),
    ('Tras la puerta', 'https://thf.bing.com/th/id/OIP.H9cO_f3yH_4ENkj5MmaHrQHaLP?cb=thfc1falcon4&rs=1&pid=ImgDetMain&o=7&rm=3'),
    ('Binding 13', 'https://m.media-amazon.com/images/I/81qgQ2eFh3L.jpg'),
    ('Keeping 13', 'https://tse3.mm.bing.net/th/id/OIP.egJJpYQiWqnOP0lSdAPa1AHaLH?r=0&rs=1&pid=ImgDetMain&o=7&rm=3'),
    ('Saving 6', 'https://images.cdn2.buscalibre.com/fit-in/360x360/03/00/0300e1a3cfc9ef29136597d89d1d506f.jpg'),
    ('Redeeming 6', 'https://tse4.mm.bing.net/th/id/OIP.9HdzGKoLsezP-G91PeJrpAHaLH?r=0&rs=1&pid=ImgDetMain&o=7&rm=3'),
    ('Cosas pequeñas como esas', 'https://tse2.mm.bing.net/th/id/OIP.yhOoXl8XqkhSMINm4mcW8QHaKn?r=0&rs=1&pid=ImgDetMain&o=7&rm=3'),
    ('El Embrujo', 'https://m.media-amazon.com/images/I/51en8AM43uL._AC_.jpg'),
    ('El día de la Trilla', 'https://cdn.kobo.com/book-images/2e2c3f02-6082-4f3f-b1aa-cbf2baa25ad5/1200/1200/False/el-dia-de-la-trilla-empireo-edicion-espanola-1.jpg'),
    ('Blood Over Bright Heaven', 'https://m.media-amazon.com/images/I/81bMCTTxoZL.jpg')
), inserted as (
  insert into public.blog_reviews
    (slug, title, book_author, genre, read_start, read_end, page_count, rating, cover_url, cover_alt, series, published)
  select 'resena-' || gen_random_uuid()::text, b.title, b.book_author, b.genre,
    b.read_start, b.read_end, b.page_count, b.rating,
    c.url, case when c.url is null then '' else 'Portada de ' || b.title end,
    b.series,
    false
  from books b
  left join covers c on c.title = b.title
  where not exists (
    select 1 from public.blog_reviews r
    where lower(regexp_replace(btrim(r.title), '\s+', ' ', 'g')) = lower(regexp_replace(btrim(b.title), '\s+', ' ', 'g'))
      and lower(regexp_replace(btrim(r.book_author), '\s+', ' ', 'g')) = lower(regexp_replace(btrim(b.book_author), '\s+', ' ', 'g'))
  )
  returning title, book_author
)
select * from inserted order by title;

commit;
