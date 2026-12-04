-- Importa únicamente libros Done del registro de 2025 que no tengan reseña.
-- Primero aplica migrations/20261202100000_half_star_ratings.sql.
begin;

lock table public.blog_reviews in share row exclusive mode;

with books(title, book_author, genre, read_start, read_end, page_count, rating) as (
  values
    ('Carry On', 'Rainbow Rowell', 'Ficción', '2025-01-01'::date, '2025-01-17'::date, 522, 4::numeric),
    ('Mis días en la librería Morisaki', 'Satoshi Yagisawa', 'Ficción', '2025-02-18', '2025-02-19', 160, 5),
    ('Wayward Son', 'Rainbow Rowell', 'Ficción', '2025-02-18', '2025-02-25', 368, 5),
    ('Anyway the wind blows', 'Rainbow Rowell', 'Ficción', '2025-02-26', '2025-03-09', 600, 4),
    ('El diablo tiene nombre', 'Francisco Asensi', 'Thriller', '2025-03-10', '2025-04-04', 320, 3),
    ('Hannibal: El origen del mal', 'Thomas Harris', 'Thriller', '2025-04-05', '2025-04-22', 320, 5),
    ('Amanecer en la cosecha', 'Suzanne Collins', 'Ficción', '2025-04-27', '2025-05-06', 491, 5),
    ('Hush Hush', 'Becca Fitzpatrick', 'Ficción', '2025-05-14', '2025-05-26', 368, 3.5),
    ('La otra chica negra', 'Zakiya Dalila Harris', 'Thriller', '2025-06-06', '2025-07-08', 384, 4),
    ('El jardín de las mariposas', 'Dot Hutchison', 'Thriller', '2025-07-10', '2025-07-14', 280, 5),
    ('The shining', 'Stephen King', 'Horror', '2025-07-15', '2025-08-03', 682, 4.5),
    ('Los Juegos del Hambre', 'Suzanne Collins', 'Ficción', '2025-08-04', '2025-08-07', 400, 5),
    ('Los Juegos del Hambre: En Llamas', 'Suzanne Collins', 'Ficción', '2025-08-07', '2025-08-11', 408, 5),
    ('Los Juegos del Hambre: El Sinsajo', 'Suzanne Collins', 'Ficción', '2025-08-11', '2025-08-15', 369, 5),
    ('Los Juegos del Hambre: Balada de Pájaros Cantores y Serpientes', 'Suzanne Collins', 'Ficción', '2025-08-18', '2025-09-01', 592, 4.5),
    ('Las rosas de mayo', 'Dot Hutchison', 'Thriller', '2025-09-02', '2025-09-09', 331, 5),
    ('Los niños del verano', 'Dot Hutchison', 'Thriller', '2025-09-10', '2025-09-15', 330, 4.5),
    ('La temporada de los niños perdidos', 'Dot Hutchison', 'Thriller', '2025-09-15', '2025-09-18', 295, 5),
    ('La Asistenta', 'Freida McFadden', 'Thriller', '2025-09-18', '2025-09-23', 352, 5),
    ('El secreto de la asistenta', 'Freida McFadden', 'Thriller', '2025-09-23', '2025-09-29', 336, 4),
    ('La asistenta te vigila', 'Freida McFadden', 'Thriller', '2025-10-01', '2025-10-02', 378, 3.5),
    ('Cadáver Exquisito', 'Agustina Bazterrica', 'Thriller', '2025-10-07', '2025-10-08', 249, 4),
    ('La mujer de arriba', 'Freida McFadden', 'Thriller', '2025-10-10', '2025-10-13', 352, 4),
    ('El recluso', 'Freida McFadden', 'Thriller', '2025-10-13', '2025-10-17', 344, 4),
    ('Novia', 'Ali Hazelwood', 'Romance', '2025-11-11', '2025-11-24', 432, 4),
    ('Alfa', 'Ali Hazelwood', 'Romance', '2025-11-25', '2025-12-20', 440, 4)
), inserted as (
  insert into public.blog_reviews
    (slug, title, book_author, genre, read_start, read_end, page_count, rating, published)
  select 'resena-' || gen_random_uuid()::text, b.title, b.book_author, b.genre,
    b.read_start, b.read_end, b.page_count, b.rating, false
  from books b
  where not exists (
    select 1 from public.blog_reviews r
    where lower(regexp_replace(btrim(r.title), '\s+', ' ', 'g')) = lower(regexp_replace(btrim(b.title), '\s+', ' ', 'g'))
      and lower(regexp_replace(btrim(r.book_author), '\s+', ' ', 'g')) = lower(regexp_replace(btrim(b.book_author), '\s+', ' ', 'g'))
  )
  returning title, book_author
)
select * from inserted order by title;

commit;
