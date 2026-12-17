import { useRef, useState } from 'react';
import { Plus, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { sitePath } from '@/lib/catalog';

export default function LocalImport({base}:{base:string}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [files,setFiles] = useState<{file:File;name:string}[]>([]);
  const [messages,setMessages] = useState<string[]>([]);
  const [busy,setBusy] = useState(false);
  const [changed,setChanged] = useState(false);
  const [drag,setDrag] = useState(false);
  const endpoint = sitePath(base,'__quiztats/import');
  function select(list:FileList|null) { if(list) {setFiles(Array.from(list,f=>({file:f,name:f.name})));setMessages([]);} }
  async function save() {
    setBusy(true);setMessages([]);
    try {
      const auth = await fetch(endpoint,{cache:'no-store'});
      if(!auth.ok) throw new Error('No se pudo conectar con el servidor local.');
      const {token} = await auth.json();
      const failed:typeof files = [];
      for(const entry of files) {
        const {file,name}=entry;
        try {
          const res = await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/octet-stream','X-Quiztats-Token':token,'X-Guide-Name':encodeURIComponent(name)},body:file});
          const result = await res.json();
          if(!res.ok) throw new Error(result.error);
          setChanged(true);setMessages(prev=>[...prev,`Guardada: ${name}`]);
        } catch(e) {failed.push(entry);setMessages(prev=>[...prev,`${name}: ${e instanceof Error?e.message:String(e)}`]);}
      }
      setFiles(failed);
    } catch(e) {setMessages([String(e)]);} finally {setBusy(false);}
  }
  function close(){if(busy)return;dialog.current?.close();if(changed)location.reload();}
  return <>
    <Button onClick={()=>dialog.current?.showModal()}><Plus/>Agregar guía</Button>
    <dialog ref={dialog} onCancel={e=>{e.preventDefault();close();}} className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-lg max-h-[90vh] overflow-y-auto rounded-xl border bg-background p-6 text-foreground shadow-xl backdrop:bg-black/50">
      <h2 className="text-xl font-semibold">Agregar guías</h2>
      <p className="mt-2 text-sm text-muted-foreground">Selecciona archivos HTML autónomos. Se guardarán en guides/ sin modificar su contenido ni metadatos.</p>
      <label onDragOver={e=>{e.preventDefault();if(!busy)setDrag(true);}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);if(!busy)select(e.dataTransfer.files);}} className={`my-4 flex cursor-pointer flex-col items-center gap-3 rounded-lg border border-dashed p-6 text-center ${drag?'bg-accent':''}`}>
        <Upload aria-hidden="true"/><span>Arrastra archivos o selecciónalos</span><input type="file" accept=".html,text/html" multiple disabled={busy} onChange={e=>{select(e.target.files);e.target.value='';}} className="w-full text-sm"/>
      </label>
      <ul className="max-h-40 overflow-auto break-all text-sm">{files.map((f,i)=><li key={i} className="mb-2"><label className="block">{f.file.name} · {Math.ceil(f.file.size/1024)} KiB<input className="block w-full rounded border bg-background p-2" disabled={busy} value={f.name} onChange={e=>setFiles(old=>old.map((x,j)=>j===i?{...x,name:e.target.value}:x))}/></label></li>)}</ul>
      <div role="status" aria-live="polite" className="my-3 max-h-40 overflow-auto break-words text-sm">{messages.map((m,i)=><p key={i}>{m}</p>)}</div>
      <div className="flex flex-wrap justify-end gap-2"><Button variant="outline" disabled={busy} onClick={close}>{changed?'Actualizar catálogo':'Cerrar'}</Button><Button disabled={busy||!files.length||files.some(f=>!/^[\p{L}\p{N}][\p{L}\p{N} ._-]{0,119}\.html$/iu.test(f.name))} onClick={save}>{busy?'Guardando…':'Guardar guías'}</Button></div>
    </dialog>
  </>;
}
