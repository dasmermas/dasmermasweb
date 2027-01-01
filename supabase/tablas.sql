-- Das Mermas, Comunidad: tablas y permisos (instalado el 1/1/2027; los cambios van como migraciones aparte).
-- Pensado para Supabase: auth.users guarda el mail y la contraseña, y auth.uid() dice quién pregunta.
-- Un mail = una cuenta. Una cuenta puede tener hasta 5 alias. Nadie ve de quién es un alias,
-- salvo que la persona haya marcado «vinculado» en ese alias y en otro de los suyos.

create table public.perfiles (
  id uuid primary key default gen_random_uuid(),
  alias text not null check (alias ~ '^[[:alnum:]_.-]{3,20}$'),
  sobre text not null default '' check (char_length(sobre) <= 80),
  cara text not null default 'sapo' check (cara ~ '^[a-z]{1,20}$'),
  -- Retrato opcional: dos PNG en base64, de 32x32 y 16x16. Va directo al HTML de la página, así que solo entra
  -- base64, y el comienzo fijo asegura que sea un PNG de esa medida. Sin foto, se usa el dibujo de cara.
  foto text[] check (foto is null or coalesce(cardinality(foto) = 2
    and foto[1] ~ '^iVBORw0KGgoAAAANSUhEUgAAACAAAAAg[A-Za-z0-9+/]+={0,2}$' and char_length(foto[1]) <= 8192
    and foto[2] ~ '^iVBORw0KGgoAAAANSUhEUgAAABAAAAAQ[A-Za-z0-9+/]+={0,2}$' and char_length(foto[2]) <= 8192, false)),
  vinculado boolean not null default false,
  creado timestamptz not null default now()
);
create unique index perfiles_alias on public.perfiles (lower(alias));

-- De qué cuenta es cada alias. Aparte, para que leer un perfil nunca lo revele.
create table public.duenos (
  perfil uuid primary key references public.perfiles on delete cascade,
  cuenta uuid not null references auth.users on delete cascade
);
create index duenos_cuenta on public.duenos (cuenta);

-- Quién administra: puede borrar posteos ajenos. Se agrega solo desde el panel del servicio (ver supabase/LEEME.md).
create table public.administradores (cuenta uuid primary key references auth.users on delete cascade);

-- Los archivos que están en R2 (o en cualquier servicio que hable S3). La página nunca escribe acá directamente.
-- listo: la función «comunidad» comprobó que el archivo llegó. sobra: ya no tiene posteo y hay que borrarlo de R2.
create table public.archivos (
  clave text primary key,
  cuenta uuid references auth.users on delete set null,
  tipo text not null check (tipo in ('audio', 'imagen', 'texto')),
  mime text not null,
  peso bigint not null check (peso between 1 and 52428800),      -- 50 MB
  listo boolean not null default false,
  sobra boolean not null default false,
  creado timestamptz not null default now()
);
create index archivos_cuenta on public.archivos (cuenta);

-- Los links de presentación de cada alias, hasta 6. icono: un nombre de pack.js.
create table public.links (
  perfil uuid not null references public.perfiles on delete cascade,
  orden int not null check (orden between 1 and 6),
  url text not null check (url ~ '^https://[^[:space:]]+$' and char_length(url) <= 300),
  icono text not null default 'world' check (icono ~ '^[A-Za-z0-9_.-]{1,60}$'),
  primary key (perfil, orden),
  unique (perfil, url)
);

-- Las categorías de cada tipo. Para cambiar una, se edita esta lista y los posteos la siguen.
create table public.categorias (
  tipo text not null check (tipo in ('audio', 'imagen', 'link', 'texto')),
  nombre text not null,
  orden int not null,
  primary key (tipo, nombre)
);
insert into public.categorias (tipo, nombre, orden) values
  ('audio', 'Canción', 1), ('audio', 'Sample', 2), ('audio', 'Loop', 3), ('audio', 'Grabación de campo', 4), ('audio', 'Voz', 5), ('audio', 'Otro audio', 6),
  ('imagen', 'Foto', 1), ('imagen', 'Dibujo', 2), ('imagen', 'Collage', 3), ('imagen', 'Textura', 4), ('imagen', 'Otra imagen', 5),
  ('link', 'Herramienta', 1), ('link', 'Archivo y biblioteca', 2), ('link', 'Música', 3), ('link', 'Video', 4), ('link', 'Lectura', 5), ('link', 'Otro link', 6),
  ('texto', 'Poema', 1), ('texto', 'Cuento', 2), ('texto', 'Letra de canción', 3), ('texto', 'Ensayo', 4), ('texto', 'Nota', 5), ('texto', 'Otro texto', 6);

create table public.posteos (
  id uuid primary key default gen_random_uuid(),
  perfil uuid not null references public.perfiles on delete cascade,
  tipo text not null check (tipo in ('audio', 'imagen', 'link', 'texto')),
  titulo text not null default '' check (char_length(titulo) <= 60),     -- opcional
  nombre text not null check (char_length(nombre) between 1 and 60),   -- para las listas: el título, el archivo o la página
  categoria text not null,
  texto text not null default '' check (char_length(texto) <= 140),
  url text check (url ~ '^https://[^[:space:]]+$' and char_length(url) <= 2000),
  archivo text unique references public.archivos,
  original text check (char_length(original) between 1 and 200 and original !~ '[/\\[:cntrl:]]'),   -- nombre del archivo con su extensión, para la descarga
  cuerpo text check (char_length(cuerpo) between 1 and 50000),   -- lo que dice un posteo de texto; el .txt queda en archivo
  principio text generated always as (left(cuerpo, 700)) stored,   -- para las listas, sin traer el texto entero
  picos real[] check (cardinality(picos) <= 120),
  duracion real check (duracion > 0),   -- segundos, solo audios
  creado timestamptz not null default now(),
  foreign key (tipo, categoria) references public.categorias on update cascade,
  check ((cuerpo is not null) = (tipo = 'texto')),
  check ((original is not null) = (tipo <> 'link')),
  check ((tipo = 'link' and url is not null and archivo is null) or (tipo <> 'link' and archivo is not null and url is null))
);
create index posteos_creado on public.posteos (creado desc);
create index posteos_perfil on public.posteos (perfil, creado desc);

create function public.es_mio(p uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.duenos d where d.perfil = p and d.cuenta = auth.uid()) $$;

create function public.es_admin() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.administradores a where a.cuenta = auth.uid()) $$;

-- Para avisar antes de crear la cuenta si el alias está ocupado. Es lo único que se puede preguntar sin entrar.
create function public.alias_libre(nuevo text) returns boolean
language sql stable security definer set search_path = '' as
$$ select not exists (select 1 from public.perfiles p where lower(p.alias) = lower(nuevo)) $$;

-- Anota un archivo que se va a subir y devuelve su clave. Los topes de espacio están acá.
create function public.pedir_subida(que text, formato text, bytes bigint) returns text
language plpgsql security definer set search_path = '' as $$
declare yo uuid := auth.uid(); c text;
begin
  if yo is null then raise exception 'Hay que entrar primero'; end if;
  if not coalesce(formato = any (case que
    when 'audio' then array['audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/wav', 'audio/flac']
    when 'imagen' then array['image/jpeg', 'image/png', 'image/gif', 'image/webp']
    when 'texto' then array['text/plain; charset=utf-8'] end), false) then raise exception 'Ese formato no se puede subir'; end if;
  if bytes is null or bytes < 1 or bytes > 52428800 then raise exception 'El archivo puede pesar hasta 50 MB'; end if;
  perform pg_advisory_xact_lock(20270101);
  -- 1 GB por cuenta, y 9,5 GB entre todas para no salir de los 10 GB gratis de R2
  if (select coalesce(sum(a.peso), 0) from public.archivos a where a.cuenta = yo) + bytes > 1000000000 then raise exception 'Llegaste a 1 GB de archivos. Borra alguno para subir más'; end if;
  if (select coalesce(sum(a.peso), 0) from public.archivos a) + bytes > 9500000000 then raise exception 'Comunidad se quedó sin espacio por ahora'; end if;
  c := que || '/' || gen_random_uuid();
  insert into public.archivos (clave, cuenta, tipo, mime, peso) values (c, yo, que, formato, bytes);
  return c;
end $$;

-- Un posteo solo puede usar un archivo propio, que ya llegó y del mismo tipo.
create function public.archivo_sirve(c text, que text) returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.archivos a where a.clave = c and a.cuenta = auth.uid() and a.tipo = que
  and a.listo and not a.sobra and a.creado > now() - interval '23 hours') $$;

-- Lo que hay que borrar de R2: archivos sin posteo, o que se subieron y no se publicaron en un día.
create function public.archivos_sobrantes() returns setof text
language sql stable security definer set search_path = '' as $$
  select a.clave from public.archivos a
  where a.sobra or (a.creado < now() - interval '1 day' and not exists (select 1 from public.posteos p where p.archivo = a.clave))
  order by a.creado limit 50
$$;
create function public.soltar_archivo() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.archivos set sobra = true where clave = old.archivo;
  return null;
end $$;
create trigger soltar_archivo after delete on public.posteos
  for each row when (old.archivo is not null) execute function public.soltar_archivo();

-- Al borrar una cuenta se van sus alias, y con ellos sus posteos.
create function public.borrar_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.perfiles where id = old.perfil;
  return null;
end $$;
create trigger borrar_perfil after delete on public.duenos for each row execute function public.borrar_perfil();

-- Crea un alias para quien está adentro. Es la única manera de crear uno.
create function public.crear_alias(nuevo text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare yo uuid := auth.uid(); p uuid;
begin
  if yo is null then raise exception 'Hay que entrar primero'; end if;
  perform pg_advisory_xact_lock(hashtextextended(yo::text, 0));   -- dos pedidos a la vez no pasan el tope
  if (select count(*) from public.duenos d where d.cuenta = yo) >= 5 then raise exception 'Ya tienes 5 alias'; end if;
  insert into public.perfiles (alias) values (nuevo) returning id into p;
  insert into public.duenos (perfil, cuenta) values (p, yo);
  return p;
end $$;

-- Cambia todos los links de un alias de una vez. Corre con los permisos de quien la llama.
create function public.guardar_links(p uuid, nuevos jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  delete from public.links where perfil = p;
  insert into public.links (perfil, orden, url, icono)
  select p, n, x ->> 'url', coalesce(x ->> 'icono', 'world') from jsonb_array_elements(nuevos) with ordinality as t(x, n);
end $$;

-- Los otros alias de la misma persona, solo si los dos lados están vinculados.
create function public.vinculados(p uuid) returns setof public.perfiles
language sql stable security definer set search_path = '' as $$
  select otro.* from public.duenos a
  join public.perfiles este on este.id = a.perfil and este.vinculado
  join public.duenos b on b.cuenta = a.cuenta and b.perfil <> a.perfil
  join public.perfiles otro on otro.id = b.perfil and otro.vinculado
  where a.perfil = p
$$;

alter table public.perfiles enable row level security;
alter table public.duenos enable row level security;
alter table public.posteos enable row level security;
alter table public.categorias enable row level security;
alter table public.links enable row level security;
alter table public.administradores enable row level security;   -- sin permisos para nadie: no se lee ni se toca desde la página
alter table public.archivos enable row level security;

create policy "quien entró ve los perfiles" on public.perfiles for select to authenticated using (true);
create policy "cada quien edita sus alias" on public.perfiles for update to authenticated using (public.es_mio(id)) with check (public.es_mio(id));
create policy "cada quien borra sus alias" on public.perfiles for delete to authenticated using (public.es_mio(id));
create policy "cada quien ve cuáles son sus alias" on public.duenos for select to authenticated using (cuenta = auth.uid());
create policy "quien entró ve los links" on public.links for select to authenticated using (true);
create policy "cada quien maneja sus links" on public.links for all to authenticated using (public.es_mio(perfil)) with check (public.es_mio(perfil));
create policy "quien entró ve las categorías" on public.categorias for select to authenticated using (true);
create policy "quien entró ve los posteos" on public.posteos for select to authenticated using (true);
create policy "se publica con un alias propio" on public.posteos for insert to authenticated
  with check (public.es_mio(perfil) and (archivo is null or public.archivo_sirve(archivo, tipo)));
create policy "cada quien borra lo suyo, y quien administra todo" on public.posteos for delete to authenticated using (public.es_mio(perfil) or public.es_admin());

-- Quien no entró no llega a nada. La fecha la pone el servidor.
revoke all on public.perfiles, public.duenos, public.posteos, public.categorias, public.links, public.administradores, public.archivos from public, anon, authenticated;
grant select, delete on public.perfiles, public.posteos to authenticated;
grant update (alias, sobre, cara, foto, vinculado) on public.perfiles to authenticated;
grant insert (perfil, tipo, titulo, nombre, categoria, texto, url, archivo, original, cuerpo, picos, duracion) on public.posteos to authenticated;
grant select, insert, update, delete on public.links to authenticated;
grant select on public.duenos, public.categorias to authenticated;
revoke all on function public.guardar_links(uuid, jsonb), public.es_mio(uuid), public.es_admin(), public.crear_alias(text), public.vinculados(uuid), public.alias_libre(text),
  public.pedir_subida(text, text, bigint), public.archivo_sirve(text, text), public.archivos_sobrantes(), public.soltar_archivo(), public.borrar_perfil()
  from public, anon, authenticated;
grant execute on function public.guardar_links(uuid, jsonb), public.es_mio(uuid), public.es_admin(), public.crear_alias(text), public.vinculados(uuid),
  public.pedir_subida(text, text, bigint), public.archivo_sirve(text, text) to authenticated;
grant execute on function public.alias_libre(text) to anon, authenticated;
-- La función «comunidad» usa service_role para confirmar las subidas y limpiar.
grant select, update, delete on public.archivos to service_role;
grant execute on function public.archivos_sobrantes() to service_role;

-- Los guardados: carpetas, playlists y accesos a posteos o usuarios. Son de la cuenta y no los ve nadie más.
-- en = la carpeta donde está; null = suelto en Guardados. Las carpetas Posteos, Playlists y Usuarios (fija)
-- las crea el servidor con cada cuenta nueva: no se renombran, mueven ni borran.
create table public.guardados (
  id uuid primary key default gen_random_uuid(),
  cuenta uuid not null default auth.uid() references auth.users on delete cascade,
  tipo text not null check (tipo in ('carpeta', 'lista', 'posteo', 'usuario')),
  nombre text check (char_length(nombre) between 1 and 40),
  en uuid,
  tipo_en text generated always as (case when en is not null then 'carpeta' end) stored,
  posteo uuid references public.posteos on delete cascade,
  perfil uuid references public.perfiles on delete cascade,
  fija boolean not null default false,
  unique (id, cuenta, tipo),
  unique (cuenta, posteo),
  unique (cuenta, perfil),
  foreign key (en, cuenta, tipo_en) references public.guardados (id, cuenta, tipo),   -- solo dentro de una carpeta propia
  check ((nombre is not null) = (tipo in ('carpeta', 'lista'))),
  check ((posteo is not null) = (tipo = 'posteo')),
  check ((perfil is not null) = (tipo = 'usuario'))
);
create index guardados_en on public.guardados (en);

create table public.pistas (
  lista uuid not null,
  cuenta uuid not null default auth.uid(),
  tipo text not null default 'lista' check (tipo = 'lista'),
  posteo uuid not null references public.posteos on delete cascade,
  orden int not null,
  primary key (lista, posteo),
  foreign key (lista, cuenta, tipo) references public.guardados (id, cuenta, tipo) on delete cascade
);

-- Una carpeta no puede terminar adentro de sí misma.
create function public.sin_vueltas() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.cuenta::text, 1));
  if exists (with recursive arriba as (
    select g.id, g.en from public.guardados g where g.id = new.en
    union select g.id, g.en from public.guardados g join arriba a on g.id = a.en
  ) select 1 from arriba where id = new.id) then raise exception 'Una carpeta no entra en sí misma'; end if;
  return new;
end $$;
create trigger sin_vueltas before insert or update of en on public.guardados
  for each row when (new.tipo = 'carpeta' and new.en is not null) execute function public.sin_vueltas();

-- Al sacar una carpeta, lo que tenía pasa a la que la contenía.
create function public.subir_contenido() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- si se está borrando la cuenta entera, no hay nada que acomodar
  if exists (select 1 from auth.users u where u.id = old.cuenta) then
    update public.guardados set en = old.en where en = old.id;
  end if;
  return old;
end $$;
create trigger subir_contenido before delete on public.guardados
  for each row when (old.tipo = 'carpeta') execute function public.subir_contenido();

create function public.carpetas_iniciales() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.guardados (cuenta, tipo, nombre, fija)
  values (new.id, 'carpeta', 'Posteos', true), (new.id, 'carpeta', 'Playlists', true), (new.id, 'carpeta', 'Usuarios', true);
  return new;
end $$;
create trigger carpetas_iniciales after insert on auth.users for each row execute function public.carpetas_iniciales();

alter table public.guardados enable row level security;
alter table public.pistas enable row level security;
create policy "cada quien ve sus guardados" on public.guardados for select to authenticated using (cuenta = auth.uid());
create policy "cada quien guarda lo suyo" on public.guardados for insert to authenticated with check (cuenta = auth.uid());
create policy "cada quien ordena lo suyo" on public.guardados for update to authenticated using (cuenta = auth.uid() and not fija) with check (cuenta = auth.uid());
create policy "cada quien saca lo suyo" on public.guardados for delete to authenticated using (cuenta = auth.uid() and not fija);
create policy "cada quien maneja sus playlists" on public.pistas for all to authenticated using (cuenta = auth.uid()) with check (cuenta = auth.uid());
revoke all on public.guardados, public.pistas from public, anon, authenticated;
grant select, delete on public.guardados, public.pistas to authenticated;
grant insert (id, tipo, nombre, en, posteo, perfil), update (nombre, en) on public.guardados to authenticated;
grant insert (lista, posteo, orden), update (orden) on public.pistas to authenticated;
revoke all on function public.sin_vueltas(), public.subir_contenido(), public.carpetas_iniciales() from public, anon, authenticated;

-- A quién sigue cada cuenta, y los avisos de lo que publican. Nadie ve quién lo sigue.
create table public.seguidos (
  cuenta uuid not null default auth.uid() references auth.users on delete cascade,
  perfil uuid not null references public.perfiles on delete cascade,
  creado timestamptz not null default now(),
  primary key (cuenta, perfil)
);
create index seguidos_perfil on public.seguidos (perfil);

create table public.avisos (
  cuenta uuid not null references auth.users on delete cascade,
  posteo uuid not null references public.posteos on delete cascade,
  leido boolean not null default false,
  creado timestamptz not null default now(),
  primary key (cuenta, posteo)
);
create index avisos_posteo on public.avisos (posteo);

-- Cada posteo nuevo deja un aviso a quienes siguen a ese alias. Nadie más puede crear avisos.
create function public.avisar_posteo() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.avisos (cuenta, posteo) select s.cuenta, new.id from public.seguidos s where s.perfil = new.perfil;
  return new;
end $$;
create trigger avisar_posteo after insert on public.posteos for each row execute function public.avisar_posteo();

alter table public.seguidos enable row level security;
alter table public.avisos enable row level security;
create policy "cada quien ve a quién sigue" on public.seguidos for select to authenticated using (cuenta = auth.uid());
create policy "se sigue a alias ajenos" on public.seguidos for insert to authenticated with check (cuenta = auth.uid() and not public.es_mio(perfil));
create policy "cada quien deja de seguir" on public.seguidos for delete to authenticated using (cuenta = auth.uid());
create policy "cada quien ve sus avisos" on public.avisos for select to authenticated using (cuenta = auth.uid());
create policy "cada quien marca sus avisos" on public.avisos for update to authenticated using (cuenta = auth.uid()) with check (cuenta = auth.uid());
create policy "cada quien borra sus avisos" on public.avisos for delete to authenticated using (cuenta = auth.uid());
revoke all on public.seguidos, public.avisos from public, anon, authenticated;
grant select, delete on public.seguidos, public.avisos to authenticated;
grant insert (perfil) on public.seguidos to authenticated;
grant update (leido) on public.avisos to authenticated;
revoke all on function public.avisar_posteo() from public, anon, authenticated;
