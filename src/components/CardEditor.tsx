import { useRef, useState } from 'react';
import { GuideIcon } from '@/components/GuideIcon';
import { Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { type Guide, sitePath, guideHref } from '@/lib/catalog';
const presets = [
 ['AWS Developer','#E28A16','cloud'], ['Backend','#4369B0','server'], ['Scrum Developer','#2563EB','refresh-cw'], ['Java','#B45309','code'], ['Mockito','#65A30D','flask-conical'], ['JUnit','#DC2626','clipboard-list'], ['MongoDB','#16803C','database'], ['Spring Boot','#65A30D','leaf']
];
const iconNames = ['book-open','database','cloud','code','terminal','graduation-cap','languages','flask-conical','layers','shield','network','leaf','clipboard-list','file-text','calculator','brain','server','globe','refresh-cw','cpu'];
export default function CardEditor({guide,base}:{guide:Guide;base:string}) {
 const dialog=useRef<HTMLDialogElement>(null);
 const initial=()=>({title:guide.title,description:guide.description,svg:guide.iconSvg||'',icon:guide.iconPath?'../'.repeat(guide.id.split('/').length-1)+guide.iconPath.replace(/^guides\//,''):guide.icon,color:guide.color,version:guide.version,updated:guide.updated||''});
 const [data,setData]=useState(initial); const [busy,setBusy]=useState(false); const [error,setError]=useState('');
 const validColor=/^#[0-9a-f]{6}$/i.test(data.color); const color=validColor?data.color:'#64748b';
 const previewSrc=data.svg?`data:image/svg+xml,${encodeURIComponent(data.svg)}`:data.icon===initial().icon&&guide.iconPath?guideHref(base,guide.iconPath):null;
 const endpoint=sitePath(base,'__quiztats/card');
 function field(key:keyof typeof data,value:string){setData(d=>({...d,[key]:value}));}
 async function save(){setBusy(true);setError('');try{const auth=await fetch(endpoint,{cache:'no-store'});if(!auth.ok)throw new Error('Servidor local no disponible.');const {token}=await auth.json();const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','X-Quiztats-Token':token},body:JSON.stringify({id:guide.id,metadata:data})});const result=await res.json();if(!res.ok)throw new Error(result.error);location.reload();}catch(e){setError(String(e));setBusy(false);}}
 return <><Button variant="ghost" size="icon" aria-label={`Personalizar ${guide.title}`} title="Personalizar tarjeta" onClick={()=>{setData(initial());setError('');dialog.current?.showModal();}}><Pencil/></Button>
 <dialog ref={dialog} onCancel={e=>{if(busy)e.preventDefault();}} className="fixed inset-0 m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-xl border bg-background p-5 text-foreground shadow-xl backdrop:bg-black/50">
 <h2 className="text-xl font-semibold">Personalizar tarjeta</h2><p className="mb-4 text-sm text-muted-foreground">Los cambios solo afectan al catálogo.</p>
 <fieldset disabled={busy} className="space-y-3">
 {(['title','description','version','updated'] as const).map((k,i)=><label key={k} className="block text-sm">{['Título','Descripción','Versión','Fecha de actualización'][i]}<Input className="mt-1" type={k==='updated'?'date':'text'} value={data[k]} onChange={e=>field(k,e.target.value)}/></label>)}
 <label className="block text-sm">Color</label><div className="flex items-center gap-2"><input aria-label="Selector de color" className="h-10 w-16" type="color" value={color} onChange={e=>field('color',e.target.value)}/><Input aria-label="Color hexadecimal" value={data.color} onChange={e=>field('color',e.target.value)} placeholder="#4369B0" aria-invalid={!validColor}/></div>
 {!validColor&&<p className="text-sm text-destructive">Usa # seguido de seis dígitos hexadecimales.</p>}
 <p className="text-sm">Catálogo de iconos</p><div className="grid grid-cols-5 gap-2 sm:grid-cols-8">{iconNames.map(i=><Button key={i} type="button" variant={!data.svg&&data.icon===i?'default':'outline'} size="icon" className="w-full" title={i} aria-label={i} aria-pressed={!data.svg&&data.icon===i} onClick={()=>setData(d=>({...d,icon:i,svg:''}))}><GuideIcon name={i} color={!data.svg&&data.icon===i?'#ffffff':color}/></Button>)}</div>
 <label className="block text-sm">Importar SVG (máximo 64 KiB)<Input type="file" accept=".svg,image/svg+xml" onChange={async e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;try{if(f.size>65536)throw new Error('SVG demasiado grande');const svg=await f.text();if(/<!|<\?/.test(svg)||new DOMParser().parseFromString(svg,'image/svg+xml').documentElement.localName!=='svg')throw new Error('SVG inválido');setData(d=>({...d,svg,icon:'book-open'}));setError('');}catch(err){setError(String(err));}}}/></label>
 {data.svg&&<Button variant="outline" onClick={()=>field('svg','')}>Quitar SVG personalizado</Button>}
 <div className="rounded-lg border bg-card p-4 space-y-2" style={{borderLeft:`4px solid ${color}`}}><p className="text-xs text-muted-foreground">Vista previa</p><GuideIcon name={data.icon} color={color} src={previewSrc}/><p className="font-semibold">{data.title}</p><p className="text-sm text-muted-foreground">{data.description}</p></div>
 <label className="block text-sm">Estilos rápidos<select className="mt-1 block w-full rounded-md border bg-background p-2" value="" onChange={e=>{const p=presets.find(p=>p[0]===e.target.value);if(p)setData(d=>({...d,color:p[1],icon:p[2],svg:''}));}}><option value="">Elegir estilo…</option>{presets.map(p=><option key={p[0]}>{p[0]}</option>)}</select></label></fieldset>
 {error&&<p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}<div className="mt-4 flex justify-end gap-2"><Button variant="outline" disabled={busy} onClick={()=>dialog.current?.close()}>Cancelar</Button><Button disabled={busy||!data.title.trim()||!validColor} onClick={save}>{busy?'Guardando…':'Guardar'}</Button></div></dialog></>;
}
