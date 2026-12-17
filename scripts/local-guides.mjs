import { randomBytes } from 'node:crypto';
import { mkdir, lstat, writeFile, unlink, readFile, realpath, rename } from 'node:fs/promises';
import { resolve } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
const run = promisify(execFile);
const root = fileURLToPath(new URL('../', import.meta.url));
const limit = 20 * 1024 * 1024;
export function localGuides(base = '/') {
  const token = randomBytes(32).toString('hex');
  const editEndpoint = `${base.replace(/\/$/, '')}/__quiztats/card`;
  const deleteEndpoint = `${base.replace(/\/$/, '')}/__quiztats/delete`;
  const endpoint = `${base.replace(/\/$/, '')}/__quiztats/import`;
  let busy = false;
  return { name: 'quiztats-local-guides', apply: 'serve', configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      const editing = req.url?.split('?')[0] === editEndpoint;
      const deleting = req.url?.split('?')[0] === deleteEndpoint;
      if (!editing && !deleting && req.url?.split('?')[0] !== endpoint) return next();
      const reply = (status, data) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(data)); };
      const host = req.headers.host || '';
      if (!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress) || !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)) return reply(403,{error:'Solo disponible en localhost.'});
      if (req.method === 'GET') return reply(200,{token});
      if (req.method !== 'POST' || req.headers.origin !== `http://${host}` || req.headers['x-quiztats-token'] !== token || req.headers['content-type'] !== (editing || deleting ? 'application/json' : 'application/octet-stream')) return reply(403,{error:'Solicitud no autorizada.'});
      if (busy) return reply(409,{error:'Hay otra operación en curso.'});
      busy = true;
      let saved;
      try {
        if (deleting) {
          const chunks = []; let size = 0;
          for await (const chunk of req) { size += chunk.length; if (size > 8192) return reply(413,{error:'Solicitud demasiado grande.'}); chunks.push(chunk); }
          const {id} = JSON.parse(Buffer.concat(chunks).toString('utf8'));
          if (typeof id !== 'string' || !/\.html$/i.test(id) || id.split('/').some(p=>!p || p.startsWith('.') || p.startsWith('_') || p.includes('\\'))) throw new Error('Ruta inválida.');
          const dir = resolve(root,'guides'); const file = resolve(dir,id);
          if (!file.startsWith(dir + '/') || await realpath(file) !== file || !(await lstat(file)).isFile()) throw new Error('Guía inválida.');
          const sidecar = file + '.card.json';
          const files = [file];
          try { if (!(await lstat(sidecar)).isFile()) throw new Error('Archivo de metadatos inválido.'); files.push(sidecar); } catch(e) { if(e.code !== 'ENOENT') throw e; }
          const moved = [];
          try {
            for (const source of files) {
              const backup = resolve(dir,'.delete-' + randomBytes(16).toString('hex'));
              await rename(source,backup); moved.push([source,backup]);
            }
            await run('python3',['scripts/prepare_catalog.py'],{cwd:root,timeout:120000});
          } catch(e) {
            for (const [source,backup] of moved.reverse()) await rename(backup,source);
            await run('python3',['scripts/prepare_catalog.py'],{cwd:root,timeout:120000}).catch(()=>{});
            throw e;
          }
          const cleanup = await Promise.allSettled(moved.map(([,backup])=>unlink(backup)));
          return reply(200,{id,warning:cleanup.some(r=>r.status==='rejected')?'No se pudo limpiar un respaldo oculto en guides/.':null});
        }
        if (editing) {
          const chunks = []; let size = 0;
          for await (const chunk of req) { size += chunk.length; if (size > 160000) return reply(413,{error:'Metadatos demasiado grandes.'}); chunks.push(chunk); }
          const {id, metadata} = JSON.parse(Buffer.concat(chunks).toString('utf8'));
          if (typeof id !== 'string' || ! /\.html$/i.test(id) || id.split('/').some(p=>!p || p.startsWith('.') || p.startsWith('_') || p.includes('\\'))) throw new Error('Ruta inválida.');
          const dir = resolve(root,'guides'); const file = resolve(dir,id);
          if (!file.startsWith(dir + '/') || await realpath(file) !== file || !(await lstat(file)).isFile()) throw new Error('Guía inválida.');
          const keys = ['title','description','icon','color','version','updated','svg'];
          if (!metadata || keys.some(k=>typeof metadata[k] !== 'string' || metadata[k].length > (k==='svg'?65536:2000)) || !/^#[0-9a-f]{6}$/i.test(metadata.color) || !metadata.title.trim()) throw new Error('Metadatos inválidos.');
          const sidecar = file + '.card.json';
          let old; try { if (!(await lstat(sidecar)).isFile()) throw new Error('Archivo de metadatos inválido.'); old = await readFile(sidecar); } catch(e) { if(e.code !== 'ENOENT') throw e; }
          const temp = sidecar + '.' + randomBytes(8).toString('hex') + '.tmp';
          await writeFile(temp,JSON.stringify(Object.fromEntries(keys.map(k=>[k,metadata[k]])),null,2)+'\n',{flag:'wx'});
          try { await rename(temp,sidecar); await run('python3',['scripts/prepare_catalog.py'],{cwd:root,timeout:120000}); } catch(e) { await unlink(temp).catch(()=>{}); if(old) await writeFile(sidecar,old); else await unlink(sidecar).catch(()=>{}); await run('python3',['scripts/prepare_catalog.py'],{cwd:root,timeout:120000}).catch(()=>{}); throw e; }
          return reply(200,{id});
        }
        const name = decodeURIComponent(String(req.headers['x-guide-name'] || ''));
        if (!/^[\p{L}\p{N}][\p{L}\p{N} ._-]{0,119}\.html$/iu.test(name)) return reply(400,{error:'Nombre inválido. Usa letras, números, espacios o guiones y extensión .html.'});
        const chunks = []; let size = 0;
        for await (const chunk of req) { size += chunk.length; if(size > limit) { reply(413,{error:'Máximo 20 MiB por guía.'}); return; } chunks.push(chunk); }
        const bytes = Buffer.concat(chunks);
        const html = new TextDecoder('utf-8',{fatal:true}).decode(bytes);
        if (!/<(?:!doctype\s+html|html[\s>]|head[\s>]|body[\s>])/i.test(html)) return reply(400,{error:'Se requiere un documento HTML en UTF-8.'});
        const dir = resolve(root,'guides'); await mkdir(dir,{recursive:true});
        if (!(await lstat(dir)).isDirectory()) throw new Error('guides/ debe ser una carpeta real.');
        const target = resolve(dir,name);
        await writeFile(target,bytes,{flag:'wx'}); saved = target;
        await run('python3',['scripts/prepare_catalog.py'],{cwd:root,timeout:120000});
        reply(201,{name});
      } catch (err) {
        if(saved) { await unlink(saved).catch(()=>{}); await run('python3',['scripts/prepare_catalog.py'],{cwd:root,timeout:120000}).catch(()=>{}); }
        reply(err.code==='EEXIST'?409:400,{error:err.code==='EEXIST'?'Ya existe una guía con ese nombre. Renombra el archivo antes de importarlo.':String(err.message || err)});
      } finally { busy = false; }
    });
  }};
}
