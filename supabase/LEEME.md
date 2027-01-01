# Cuentas y archivos de Comunidad

Supabase guarda las cuentas y la base, Cloudflare R2 los archivos y Brevo manda los mails.
Todo este repositorio es público: **ninguna clave secreta va acá ni en un chat**. Se cargan en el panel de Supabase.

Estado: los pasos 1 a 7 están hechos: proyecto `comunidad` de Supabase, en São Paulo, bucket `dasmermas` de R2 y mails por Brevo. Falta probar el registro con un mail de verdad y el paso 8.

## Instalar

1. **Base.** En Supabase, SQL Editor: pegar `tablas.sql` y ejecutarlo una sola vez.
2. **R2.** Crear un bucket privado (sin acceso público) y un token de R2 con permiso «Object Read & Write» solo para ese bucket. En Settings, CORS policy:
   ```json
   [{ "AllowedOrigins": ["https://dasmermas.org", "https://www.dasmermas.org"],
      "AllowedMethods": ["GET", "PUT"], "AllowedHeaders": ["content-type"], "MaxAgeSeconds": 3600 }]
   ```
3. **Secretos.** En Supabase, Edge Functions, Secrets:
   - `S3_ENDPOINT`: `https://<id de la cuenta>.r2.cloudflarestorage.com`, sin barra al final
   - `S3_BUCKET`: el nombre del bucket
   - `S3_ACCESS_KEY_ID` y `S3_SECRET_ACCESS_KEY`: las del token de R2
4. **Función.** Crear una Edge Function llamada `comunidad` con `functions/comunidad/index.ts`. Dejar encendida la verificación de JWT.
5. **Mails.** En Authentication, SMTP: los datos SMTP de Brevo. La clave SMTP se pega ahí y en ningún otro lado. Hasta entonces Supabase manda muy pocos mails por hora.
6. **Plantillas de mail.** «Confirm signup» lleva un link a la página: `<a href="{{ .RedirectTo }}#confirmar={{ .TokenHash }}">Entrar a Comunidad</a>`. «Reset password» lleva un código: `{{ .Token }}`, sin link.
   En Authentication, URL Configuration: Site URL `https://dasmermas.org/` y, en Redirect URLs, `https://dasmermas.org/`, `https://www.dasmermas.org/` y `https://dasmermas.org/prueba/`.
7. **Ajustes.** Authentication: «Confirm email» encendido y contraseña de 8 letras como mínimo.
8. **Encender.** En `cuenta.js`, completar `SERVICIO` con la URL del proyecto y la clave *publishable*. Las dos son públicas.

## Quién administra

Quien administra puede borrar posteos ajenos. Se agrega desde el SQL Editor, con el mail de una cuenta ya confirmada:

```sql
insert into public.administradores select id from auth.users where email = 'EL MAIL';
```

## Topes

50 MB por archivo, 1 GB por cuenta y 9,5 GB en total, para no salir de los 10 GB gratis de R2. Están en `pedir_subida`, en `tablas.sql`.

## Mudarse a un servidor propio

La base es Postgres común: se copia con `pg_dump`, incluido el esquema `auth`, donde están las cuentas con sus contraseñas cifradas.
Supabase se puede instalar en un servidor propio, y con eso la página y la función siguen iguales. Los archivos se copian con cualquier programa que hable S3, como `rclone`,
a un servicio propio compatible con S3, y se cambian los cuatro secretos. Las sesiones abiertas se cierran: cada persona entra de nuevo con su misma contraseña.
