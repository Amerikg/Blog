# Base para el panel de lecturas

**Estado: el panel administra lecturas y reseñas; las vistas públicas consultan
las reseñas publicadas en cada visita.** La versión dinámica requiere un primer
despliegue en Netlify con las variables públicas configuradas.
La migración inicial se aplicó al proyecto de este blog y la usuaria
ejecutó `verify_foundation.sql` correctamente. No cambia, importa ni elimina
los Markdown o las lecturas locales existentes. Los nuevos scripts de Storage
requieren configuración y verificación por separado.

## Qué prepara la migración

`migrations/20261125100000_blog_foundation.sql` crea:

* `blog_private.administrator`, con una sola fila que identifica al administrador
  por su UUID de Auth; no concede acceso a todos los usuarios autenticados.
* `public.blog_readings`, privada para ese administrador, y
  `public.blog_reviews`, cuya política de lectura pública solo permite reseñas
  con `published = true`. El administrador también puede leer y editar borradores.
* `public.blog_finish_reading(reading_uuid, review_slug, finished_date)`, que
  bloquea la lectura y, en una misma transacción, crea una reseña en borrador y
  la marca terminada. Un slug duplicado, fecha inválida o segunda finalización
  revierte la operación. Publicar es una operación independiente.

Para configurar el administrador después de aplicar y verificar la migración,
un propietario del proyecto debe crear o identificar manualmente la cuenta en
Supabase Auth y ejecutar en el SQL Editor, reemplazando el marcador por su UUID:

```sql
insert into blog_private.administrator (user_id)
values ('UUID-DEL-USUARIO-ADMINISTRADOR'::uuid);
```

La tabla no se expone a los clientes. Para cambiar el administrador, un
propietario debe actualizar esa fila desde el SQL Editor. Sin ella nadie tiene
acceso administrativo. Deshabilitar el registro público en Auth es recomendable,
pero no sustituye a las políticas. La clave pública de Supabase puede usarse en
el navegador; **nunca** se debe incorporar la clave `service_role`, contraseñas
ni el token del deploy hook al código cliente o al repositorio.

## Portadas privadas

En Storage crea un bucket llamado `blog-covers` **privado**, con límite de 5 MiB
(5242880 bytes) y tipos MIME `image/jpeg`, `image/png` e `image/webp`. Crea y
configura el bucket mediante el panel o la API de Storage, no modificando sus
registros con SQL. Después ejecuta `migrations/20261125110000_cover_storage_policies.sql`
en SQL Editor y comprueba la configuración con `verify_cover_storage.sql`.
Revisa también que no existan otras políticas de Storage que concedan acceso
al bucket: las políticas permisivas se combinan.

Las políticas permiten únicamente a la administradora subir, consultar,
actualizar y borrar archivos de este bucket. El límite y el tipo declarado no
demuestran que el contenido sea realmente una imagen: la integración de subida
debe validar el contenido y gestionar archivos que ya no se utilicen. Verificar
la configuración SQL no sustituye las pruebas reales de subida y descarga con
sesiones anónimas, administradora y otra cuenta.

Las portadas subidas permanecen en un bucket privado. El sitio descarga con la
clave anónima únicamente imágenes asociadas a reseñas publicadas y vuelve a
comprobar esa asociación en cada solicitud.
Las portadas de lecturas actuales se pueden consultar públicamente mientras
estén asociadas a una lectura activa, mediante la política de la migración de
lecturas actuales. Una imagen ya descargada o almacenada en caché puede persistir
después de terminar la lectura. Las URL externas HTTP(S) siguen siendo una opción,
pero su privacidad depende del servidor externo y pueden desaparecer o rastrear
visitantes.

## Lecturas actuales

Ejecuta `migrations/20261125130000_current_readings.sql` y después
`verify_current_readings.sql` en SQL Editor. Después de iniciar sesión en `/admin`,
el panel redirige a `/admin/lecturas-actuales`. Allí puedes crear o editar lecturas,
vincular una portada o subir una imagen de hasta 5 MiB. Para terminar una lectura,
elige «Terminado», selecciona la fecha y confirma «Crear borrador»: la lectura se
marca terminada y el borrador se crea en una sola transacción. El borrador se
editará en una etapa posterior.

Para guardar los datos adicionales, ejecuta una sola vez
`migrations/20261125140000_reading_details.sql` y después
`verify_reading_details.sql` en SQL Editor. El formulario requiere título, autor,
portada, fecha de inicio, género, número de páginas y descripción, tanto al crear
como al editar. Las lecturas existentes no se borran ni se modifican; si les faltan
datos, tendrás que completarlos al editarlas. El género, las páginas y la descripción
se copian al borrador al terminar la lectura.

Para el carrusel del inicio, ejecuta una sola vez
`migrations/20261125150000_current_readings_hero.sql` y después
`verify_current_readings_hero.sql`. El inicio consulta las lecturas activas al
abrirse y permite recorrerlas con botones, de la más reciente a la más antigua.
Sus títulos, autores, descripciones y portadas son públicos; los borradores no lo son.
La función anterior se conserva para no romper consumidores existentes. Hasta
aplicar la nueva migración el carrusel mostrará un error de carga.
Las lecturas de `src/data/currently-reading.json` no se importan automáticamente:
añádelas desde el panel si todavía están en curso. Las portadas reemplazadas
pueden quedar sin uso en Storage y requieren limpieza manual tras comprobar
que no están asociadas a otras lecturas o reseñas.

## Acceso al panel

Ejecuta `migrations/20261125120000_admin_access.sql` una sola vez en el SQL Editor.
Después ejecuta `verify_admin_access.sql` para comprobar los roles sin conservar
cambios.
Después inicia el sitio con `npm run dev` y abre `/admin`. Usa la cuenta creada en
Supabase Auth; el formulario no permite crear cuentas. El panel verifica la sesión
contra `blog_is_administrator`, pero la seguridad de los datos sigue dependiendo
de las políticas RLS de Supabase, no de ocultar controles en el navegador.

Configura `PUBLIC_SUPABASE_URL` y `PUBLIC_SUPABASE_ANON_KEY` en `.env` local y,
cuando corresponda, en Netlify antes de compilar. Solo usa la clave publicable
o `anon`, nunca `service_role` ni contraseñas. La usuaria confirmó el acceso con su cuenta real;
los casos de otra cuenta y visitante anónimo se verificaron con el script SQL,
y la interfaz se probó también con respuestas simuladas.

## Gestión de reseñas

Para buscar una portada en Open Library para una reseña sin portada, configura
`SUPABASE_SERVICE_ROLE_KEY` en el `.env` local y ejecuta
`npm run covers -- UUID-DE-RESEÑA` con Node 22.9 o posterior. El UUID es el campo
`id` de `blog_reviews`. El script usa `PUBLIC_SUPABASE_URL` o `SUPABASE_URL`.
La clave de servicio permite saltarse las políticas de seguridad: no la compartas
ni la configures en el navegador o Netlify.

Se envían a Open Library el título y autor de la reseña seleccionada, incluso si
es un borrador. El script busca una sola reseña por ejecución, exige coincidencia
de título y autor y no reemplaza portadas existentes. Guarda un enlace al tamaño
grande de Open Library, no un archivo en el bucket: los visitantes cargarán la
imagen desde Open Library. La edición y la resolución disponibles pueden variar;
revisa el resultado y respeta las [reglas de uso de su API](https://openlibrary.org/developers/api)
y de [portadas](https://openlibrary.org/dev/docs/api/covers).

Para admitir medias estrellas en la calificación, ejecuta primero
`migrations/20261202100000_half_star_ratings.sql` en el editor SQL de Supabase
y despliega la versión actualizada del sitio. El script
`import_reading_2025.sql` importa los libros terminados del registro de 2025
como borradores; omite los que ya tengan una reseña con el mismo título y autor.

Para guardar y mostrar la serie o saga, ejecuta después
`migrations/20261202110000_review_series.sql` y despliega la versión actualizada.
Si ya importaste lecturas de 2026 con el script anterior, la migración conserva
las series que estaban en `extra_frontmatter`. Después puedes ejecutar
`import_reading_2026.sql` para importar los libros terminados que aún falten.

En `/admin/resenas` se pueden crear borradores independientes, editar los
borradores generados al terminar una lectura y eliminar borradores tras confirmar.
Los formularios para crear y editar lecturas y reseñas se abren en páginas
independientes; al guardar o cancelar se vuelve al listado correspondiente.
Eliminar un borrador no elimina la lectura terminada ni sus imágenes. El editor
usa un campo de opinión para todos los borradores. Al abrir una reseña con el
formato anterior se extrae su opinión y, al guardarla, las demás secciones dejan
de formar parte del contenido. Las imágenes HTML reconocidas dentro de la opinión
se pasan a imágenes de contexto. Si el formato no se reconoce, se conserva todo
el contenido en el campo para que pueda revisarse manualmente. El respaldo
`original_source` de las cinco reseñas importadas no se modifica.

Las imágenes de contexto se guardan en `extra_frontmatter.context_images`; los
archivos se suben al bucket privado `blog-covers`. Las imágenes asociadas a
reseñas publicadas se muestran mediante una ruta del servidor, sujeta a la
política de Storage. La vista previa muestra el contenido del editor visual. La
edición comprueba la última actualización para evitar sobrescribir cambios de
otra sesión. Las imágenes sustituidas o eliminadas pueden quedar sin uso en
Storage y requieren revisión y limpieza manual.

Ejecuta `migrations/20261204150000_published_cover_metadata.sql` después de la
política de imágenes publicadas. Permite consultar los metadatos necesarios para
descargar únicamente las imágenes asociadas a reseñas publicadas, sin habilitar
el listado del bucket ni el acceso a borradores.

El panel permite publicar y retirar reseñas. Las cinco reseñas Markdown existentes se
importaron como borradores mediante `import_existing_reviews.sql` y se verificaron
con `verify_import_existing_reviews.sql`; sus originales se conservan en
`src/data/legacy-reviews/`, fuera de las rutas públicas de Astro.
No ejecutes la importación nuevamente: se detiene si encuentra una colisión.
Las páginas, los índices y el RSS consultan la función pública en cada solicitud,
sin exponer borradores. Las rutas antiguas vuelven a estar disponibles cuando se
publican sus reseñas. Los despliegues anteriores y las copias ya descargadas
pueden seguir mostrando contenido retirado.

## Trabajo pendiente antes de usarlo

Para preparar la fuente pública, ejecuta una sola vez
`migrations/20261126100000_published_reviews_feed.sql` y después
`verify_published_reviews_feed.sql`. La función devuelve únicamente reseñas
publicadas y los campos necesarios para el sitio, sin incluir el respaldo
`original_source` ni el resto de `extra_frontmatter`. La verificación usa datos
temporales y termina con `rollback`. Esta consulta no cambia los permisos
existentes de acceso directo a la tabla.

Ejecuta una sola vez `migrations/20261126110000_published_reviews_actions.sql`
después de la fuente pública y verifica con `verify_published_reviews_actions.sql`.
Esta migración agrega la función administrativa para publicar o retirar y la
política de descarga de imágenes de reseñas publicadas.

1. Verificar la gestión de reseñas con la cuenta real y los permisos con usuarios
   anónimos y otro usuario autenticado, incluyendo llamadas directas a la API,
   concurrencia y fallos.
2. Completar la integración de Storage: validar el contenido real de imágenes,
   usar nombres seguros, gestionar archivos no utilizados y habilitar acceso
   público únicamente cuando corresponda. No confiar solo en la extensión o MIME.
3. Comprobar la descarga de imágenes reales de reseñas publicadas y borradores
   con sesiones anónimas y administrativas, y revisar las demás políticas del bucket.

## Publicación dinámica en Netlify

Astro utiliza el adaptador de Netlify y consulta la fuente pública por solicitud.
Configura `PUBLIC_SUPABASE_URL` y `PUBLIC_SUPABASE_ANON_KEY` en Netlify y despliega
esta versión una vez; no hace falta un deploy hook ni `PUBLIC_PUBLISHED_REVIEWS_ENABLED`.
Al publicar, editar o retirar, los cambios aparecen al recargar las páginas y el
RSS. Las respuestas dinámicas usan `Cache-Control: no-store`; no se pueden revocar
copias ya descargadas, otros cachés o despliegues antiguos. Si Supabase no responde,
las páginas que dependen de la consulta devuelven un error en lugar de datos vacíos.
Las funciones dinámicas cuentan para los límites y consumo de Netlify.

En entornos con certificados corporativos, Node debe confiar en la autoridad
certificadora correspondiente (por ejemplo, con `NODE_EXTRA_CA_CERTS` apuntando
a un archivo PEM confiable). No desactives la verificación TLS.

La usuaria confirmó que aplicó las políticas de Storage y ejecutó la
verificación de configuración correctamente. Siguen pendientes las pruebas
de subida y descarga con archivos y sesiones reales, la revisión de otras
políticas aplicables y la configuración de publicación en Netlify.
