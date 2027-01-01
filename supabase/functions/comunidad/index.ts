// La función «comunidad» de Supabase: lo que la página no puede hacer sola porque necesita claves secretas.
// Recibe siempre POST con { accion, ... } y la sesión de quien pregunta. Devuelve JSON; si algo sale mal, { error }.
//
//   subir      { tipo, mime, peso }   ->  { clave, url, mime }   la página manda el archivo a url con PUT
//   listo      { clave }              ->  { listo: true }        comprueba que llegó; recién ahí se puede publicar
//   ver        { claves: [] }         ->  { urls: { clave: url } }   direcciones para mostrar o escuchar, duran de 6 a 12 horas
//   descargar  { clave }              ->  { url }                la misma, pero el navegador la guarda con su nombre original
//   limpiar    {}                     ->  { borrados }           borra de R2 lo que ya no tiene posteo
//   borrarme   { contrasena }         ->  { borrada: true }      borra la cuenta, sus alias, sus posteos y sus archivos
//
// Las claves se cargan en el panel de Supabase (Edge Functions, Secrets), nunca acá: ver supabase/LEEME.md.
// Solo usa S3 estándar: para mudarse a un servidor propio alcanza con cambiar S3_ENDPOINT, S3_BUCKET y las dos claves.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { AwsClient } from 'npm:aws4fetch@1'

const env = (n: string) => Deno.env.get(n) ?? ''
const llave = (nuevas: string, vieja: string) => { try { return JSON.parse(env(nuevas)).default ?? env(vieja) } catch { return env(vieja) } }
const URL_BASE = env('SUPABASE_URL')
const PUBLICA = llave('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY'), SECRETA = llave('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY')
const s3 = new AwsClient({ accessKeyId: env('S3_ACCESS_KEY_ID'), secretAccessKey: env('S3_SECRET_ACCESS_KEY'), service: 's3', region: env('S3_REGION') || 'auto' })
const SIN_SESION = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }
const SEIS_HORAS = 6 * 3600

const CABECERAS = {
  'Access-Control-Allow-Origin': '*',       // no usa cookies: sin la sesión de alguien no hace nada
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info, x-supabase-api-version',
  'Access-Control-Allow-Methods': 'POST'
}
const responder = (datos: unknown, status = 200) => Response.json(datos, { status, headers: CABECERAS })
class Aviso extends Error {}                // un error que la persona puede leer

const lugar = (clave: string) => new URL(`${env('S3_ENDPOINT')}/${env('S3_BUCKET')}/${clave}`)
async function firmar(method: string, clave: string, dura: number, mas: { headers?: Record<string, string>; datetime?: string; query?: Record<string, string> } = {}) {
  const u = lugar(clave)
  u.searchParams.set('X-Amz-Expires', String(dura))
  for (const [k, v] of Object.entries(mas.query ?? {})) u.searchParams.set(k, v)
  return (await s3.sign(u.href, { method, headers: mas.headers, aws: { signQuery: true, allHeaders: true, ...(mas.datetime ? { datetime: mas.datetime } : {}) } })).url
}
// La fecha de la firma cambia cada 6 horas: así la dirección se repite y el navegador no vuelve a bajar lo que ya tiene.
function turno() {
  const t = Math.floor(Date.now() / 1000 / SEIS_HORAS) * SEIS_HORAS
  return new Date(t * 1000).toISOString().replace(/[:-]|\.\d{3}/g, '')
}

const admin = () => createClient(URL_BASE, SECRETA, SIN_SESION)
async function limpiar() {
  const a = admin(), { data, error } = await a.rpc('archivos_sobrantes')
  if (error) throw error
  const fuera: string[] = []
  await Promise.all((data as string[]).map(async clave => {
    const r = await s3.fetch(lugar(clave).href, { method: 'DELETE' })
    if (r.ok || r.status === 404) fuera.push(clave)
  }))
  if (fuera.length) { const { error } = await a.from('archivos').delete().in('clave', fuera); if (error) throw error }
  return fuera.length
}
const limpiarSinMolestar = () => limpiar().catch(e => { console.error('limpiar', e); return 0 })

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CABECERAS })
  if (req.method !== 'POST') return responder({ error: 'Solo POST' }, 405)
  try {
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer /i, '')
    const suyo = createClient(URL_BASE, PUBLICA, { ...SIN_SESION, global: { headers: { Authorization: `Bearer ${token}` } } })   // con los permisos de quien pregunta
    const { data: { user } } = token ? await suyo.auth.getUser(token) : { data: { user: null } }
    if (!user) return responder({ error: 'Hay que entrar primero.' }, 401)
    const p = await req.json().catch(() => ({})) ?? {}

    if (p.accion === 'subir') {
      await limpiarSinMolestar()
      const peso = Number(p.peso)
      const { data: clave, error } = await suyo.rpc('pedir_subida', { que: String(p.tipo), formato: String(p.mime), bytes: Number.isSafeInteger(peso) ? peso : 0 })
      if (error) throw error.code === 'P0001' ? new Aviso(error.message + '.') : error
      // El tipo y el peso van en la firma: con esta dirección solo se puede subir exactamente eso.
      return responder({ clave, mime: p.mime, url: await firmar('PUT', clave, 1800, { headers: { 'Content-Type': p.mime, 'Content-Length': String(peso) } }) })
    }
    if (p.accion === 'listo') {
      const a = admin()
      const { data: f, error } = await a.from('archivos').select('clave, mime, peso').eq('clave', String(p.clave)).eq('cuenta', user.id).eq('sobra', false).maybeSingle()
      if (error) throw error
      if (!f) throw new Aviso('No se encontró ese archivo.')
      const r = await s3.fetch(lugar(f.clave).href, { method: 'HEAD', headers: { 'Accept-Encoding': 'identity' } })
      if (!r.ok) throw new Aviso('El archivo no terminó de subir. Prueba de nuevo.')
      if (Number(r.headers.get('Content-Length')) !== f.peso || r.headers.get('Content-Type') !== f.mime) {
        await a.from('archivos').update({ sobra: true }).eq('clave', f.clave)
        throw new Aviso('El archivo llegó cambiado. Prueba de nuevo.')
      }
      const { error: mal } = await a.from('archivos').update({ listo: true }).eq('clave', f.clave)
      if (mal) throw mal
      return responder({ listo: true })
    }
    if (p.accion === 'ver') {
      const claves = Array.isArray(p.claves) ? p.claves.slice(0, 100).map(String) : []
      if (!claves.length) return responder({ urls: {} })
      const { data, error } = await suyo.from('posteos').select('archivo').in('archivo', claves)
      if (error) throw error
      const datetime = turno()
      return responder({ urls: Object.fromEntries(await Promise.all(data.map(async x => [x.archivo, await firmar('GET', x.archivo, 2 * SEIS_HORAS, { datetime })]))) })
    }
    if (p.accion === 'descargar') {
      const { data, error } = await suyo.from('posteos').select('archivo, original').eq('archivo', String(p.clave)).maybeSingle()
      if (error) throw error
      if (!data) throw new Aviso('Ese archivo ya no está.')
      const nombre = encodeURIComponent(data.original).replace(/['()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase())
      return responder({ url: await firmar('GET', data.archivo, 600, { query: { 'response-content-disposition': `attachment; filename*=UTF-8''${nombre}` } }) })
    }
    if (p.accion === 'limpiar') return responder({ borrados: await limpiar() })
    if (p.accion === 'borrarme') {
      // Pide la contraseña otra vez: no alcanza con encontrar la página abierta.
      const prueba = createClient(URL_BASE, PUBLICA, SIN_SESION)
      const { error } = await prueba.auth.signInWithPassword({ email: user.email!, password: String(p.contrasena ?? '') })
      if (error) throw error.code === 'invalid_credentials' ? new Aviso('La contraseña no es esa.') : error
      const { error: mal } = await admin().auth.admin.deleteUser(user.id)
      if (mal) throw mal
      await limpiarSinMolestar()
      return responder({ borrada: true })
    }
    return responder({ error: 'No existe esa acción.' }, 400)
  } catch (e) {
    if (e instanceof Aviso) return responder({ error: e.message }, 400)
    console.error(e)
    return responder({ error: 'Algo falló. Prueba de nuevo en un rato.' }, 500)
  }
})
