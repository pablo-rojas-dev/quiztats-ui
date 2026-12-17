import { useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { type Guide, sitePath } from '@/lib/catalog';

export default function DeleteGuide({guide,base,onDeleted}:{guide:Guide;base:string;onDeleted:()=>void}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [deleted,setDeleted]=useState(false);
  async function remove() {
    setBusy(true); setError('');
    try {
      const endpoint=sitePath(base,'__quiztats/delete');
      const auth=await fetch(endpoint,{cache:'no-store'});
      if(!auth.ok) throw new Error('Servidor local no disponible.');
      const {token}=await auth.json();
      const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','X-Quiztats-Token':token},body:JSON.stringify({id:guide.id})});
      const result=await res.json();
      if(!res.ok) throw new Error(result.error || 'No se pudo eliminar la guía.');
      onDeleted();
      if(result.warning){setDeleted(true);setError(result.warning);setBusy(false);return;}
      location.reload();
    } catch(e) {setError(String(e));setBusy(false);}
  }
  return <><Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive" title="Eliminar guía" aria-label={`Eliminar ${guide.title}`} onClick={()=>{setError('');dialog.current?.showModal();}}><Trash2/></Button>
    <dialog ref={dialog} aria-label="Eliminar guía" onCancel={e=>{if(busy||deleted)e.preventDefault();}} className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border bg-background p-5 text-foreground shadow-xl backdrop:bg-black/50">
      <h2 className="text-xl font-semibold">Eliminar guía</h2>
      <p className="mt-3 text-sm">¿Eliminar definitivamente <strong>{guide.title}</strong>?</p>
      <p className="mt-2 break-all text-xs text-muted-foreground">guides/{guide.id}</p>
      <p className="mt-2 text-sm text-muted-foreground">Se eliminará el HTML y su personalización. Los recursos compartidos y el progreso guardado en el navegador se conservarán.</p>
      {error&&<p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      <div className="mt-5 flex justify-end gap-2">{deleted?<Button onClick={()=>location.reload()}>Actualizar catálogo</Button>:<><Button variant="outline" disabled={busy} onClick={()=>dialog.current?.close()}>Cancelar</Button><Button variant="destructive" disabled={busy} onClick={remove}>{busy?'Eliminando…':'Eliminar'}</Button></>}</div>
    </dialog></>;
}
