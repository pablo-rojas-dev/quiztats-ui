import DeleteGuide from '@/components/DeleteGuide';
import CardEditor from '@/components/CardEditor';
import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Search, Star, Clock, Download, ArrowUpRight, X, LibraryBig } from 'lucide-react';
import { GuideIcon } from '@/components/GuideIcon';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { type Guide, guideHref, normalize } from '@/lib/catalog';

type View = 'all' | 'favorites' | 'recent';
type Sort = 'az' | 'za' | 'updated';
function readList(key: string): string[] { try { const value: unknown = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(value) ? [...new Set(value.filter((v): v is string => typeof v === 'string'))] : []; } catch { return []; } }
function saveList(key: string, value: string[]) { try {localStorage.setItem(key, JSON.stringify(value));} catch { /* catalog remains usable */ } }
const formatDate = (s: string) => new Intl.DateTimeFormat('es-MX',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(`${s}T00:00:00Z`));

export default function Catalog({ guides, base }: { guides: Guide[]; base: string }) {
  const [query,setQuery] = useState('');
  const [view,setView] = useState<View>('all');
  const [sort,setSort] = useState<Sort>('az');
  const [favorites,setFavorites] = useState<string[]>([]);
  const [recent,setRecent] = useState<string[]>([]);
  const [ready,setReady] = useState(false);
  const prefix = `quiztats-ui:v1:${base.replace(/\/$/,'') || '/'}:`;
  useEffect(()=>{const sync=()=>{setFavorites(readList(prefix+'favorites'));setRecent(readList(prefix+'recent'));}; sync();setReady(true);window.addEventListener('storage',sync);window.addEventListener('pageshow',sync);return ()=>{window.removeEventListener('storage',sync);window.removeEventListener('pageshow',sync);};},[prefix]);
  const filtered = useMemo(()=>{
    const tokens = normalize(query).trim().split(/\s+/).filter(Boolean);
    return guides.filter(g=>{
      if (view==='favorites' && !favorites.includes(g.id)) return false;
      if (view==='recent' && !recent.includes(g.id)) return false;
      const hay = normalize([g.title,g.description,g.version,g.id].join(' '));
      return tokens.every(t=>hay.includes(t));
    }).sort((a,b)=>{
      const alphabetical = a.title.localeCompare(b.title,'es',{sensitivity:'base'}) || a.id.localeCompare(b.id);
      if(view==='recent') return recent.indexOf(a.id)-recent.indexOf(b.id);
      if(sort==='updated') return (b.updated || '').localeCompare(a.updated || '') || alphabetical;
      return sort==='za' ? -alphabetical : alphabetical;
    });
  },[guides,query,view,sort,favorites,recent]);
  function toggle(id:string) { const next=favorites.includes(id)?favorites.filter(x=>x!==id):[...favorites,id];setFavorites(next);saveList(prefix+'favorites',next); }
  function record(id:string) {const next=[id,...recent.filter(x=>x!==id)].slice(0,50);setRecent(next);saveList(prefix+'recent',next);}
  function reset() {setQuery('');setView('all');setSort('az');}
  const selectClass='h-10 min-w-0 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs focus-visible:ring-[3px] focus-visible:ring-ring/40';
  const validIds = new Set(guides.map(g=>g.id));
  return <section aria-label="Catálogo de guías" className="space-y-6">
    <div className="flex flex-wrap gap-2" aria-label="Vistas del catálogo">
      {([{id:'all',label:'Todas',Icon:LibraryBig,count:guides.length},{id:'favorites',label:'Favoritas',Icon:Star,count:favorites.filter(id=>validIds.has(id)).length},{id:'recent',label:'Recientes',Icon:Clock,count:recent.filter(id=>validIds.has(id)).length}] as const).map(({id,label,Icon,count})=><Button key={id} variant={view===id?'default':'outline'} aria-pressed={view===id} onClick={()=>setView(id)}><Icon/>{label}<span className="text-xs opacity-70">{count}</span></Button>)}
    </div>
    <div className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_1fr]">
      <label className="space-y-1.5 text-xs font-medium"><span>Buscar</span><div className="relative"><Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground"/><Input className="pl-9 pr-9" type="search" placeholder="Título o descripción…" value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button className="absolute right-2 top-2 rounded p-1" aria-label="Limpiar búsqueda" onClick={()=>setQuery('')}><X className="size-4"/></button>}</div></label>
      <label className="space-y-1.5 text-xs font-medium"><span>Orden</span><select className={selectClass} value={sort} onChange={e=>setSort(e.target.value as Sort)} disabled={view==='recent'}><option value="az">Nombre A–Z</option><option value="za">Nombre Z–A</option><option value="updated">Actualización</option></select></label>
    </div>
    <div className="flex items-center justify-between gap-2"><p role="status" className="text-sm text-muted-foreground">{filtered.length} de {guides.length} {guides.length===1?'guía':'guías'}</p>{(query||view!=='all'||sort!=='az')&&<Button variant="ghost" size="sm" onClick={reset}><X/>Restablecer</Button>}</div>
    {filtered.length===0?<div className="rounded-xl border border-dashed py-16 px-5 text-center"><BookOpen className="mx-auto mb-4 size-9 text-muted-foreground"/><h2 className="font-semibold">{guides.length===0?'Tu biblioteca está vacía':view==='favorites'&&!favorites.length?'Aún no tienes favoritas':view==='recent'&&!recent.length?'Aún no has abierto guías':'No se encontraron guías'}</h2><p className="mt-2 text-sm text-muted-foreground">{guides.length===0?'Agrega archivos HTML a guides/ y vuelve a compilar.':'Prueba otra búsqueda o cambia los filtros.'}</p><Button asChild variant="outline" className="mt-4"><a href={guideHref(base,'help/')}>Ver Help</a></Button></div>:
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {filtered.map(g=>{const starred=favorites.includes(g.id);const href=guideHref(base,g.path);return <Card key={g.id} className="relative min-w-0 overflow-hidden transition-shadow hover:shadow-md" style={{borderLeftWidth:3,borderLeftColor:g.color}}>
        <CardHeader><div className="flex items-start justify-between gap-3"><div className="grid size-11 shrink-0 place-items-center rounded-lg border" style={{color:g.color,backgroundColor:`${g.color}15`}}><GuideIcon name={g.icon} color={g.color} src={g.iconSvg?`data:image/svg+xml,${encodeURIComponent(g.iconSvg)}`:g.iconPath?guideHref(base,g.iconPath):null}/></div><div className="flex gap-1">{import.meta.env.DEV && <><CardEditor guide={g} base={base}/><DeleteGuide guide={g} base={base} onDeleted={()=>{saveList(prefix+'favorites',readList(prefix+'favorites').filter(id=>id!==g.id));saveList(prefix+'recent',readList(prefix+'recent').filter(id=>id!==g.id));}}/></>}<Button variant="ghost" size="icon" disabled={!ready} aria-label={`${starred?'Quitar de':'Agregar a'} favoritas: ${g.title}`} aria-pressed={starred} onClick={()=>toggle(g.id)}><Star className={starred?'fill-amber-400 text-amber-500':'text-muted-foreground'}/></Button></div></div><CardTitle className="break-words text-lg"><a href={href} onClick={()=>record(g.id)} onAuxClick={e=>{if(e.button===1)record(g.id);}} className="hover:underline underline-offset-4">{g.title}</a></CardTitle>{g.description&&<CardDescription className="break-words">{g.description}</CardDescription>}</CardHeader>
        <CardContent className="flex flex-1 flex-col gap-3">{(g.version||g.updated)&&<p className="mt-auto text-xs text-muted-foreground">{[g.version&&`v${g.version}`,g.updated&&formatDate(g.updated)].filter(Boolean).join(' · ')}</p>}</CardContent>
        <CardFooter className="gap-2"><Button asChild className="flex-1"><a href={href} onClick={()=>record(g.id)} onAuxClick={e=>{if(e.button===1)record(g.id);}}>Abrir guía <ArrowUpRight/></a></Button><Button asChild variant="outline" size="icon"><a href={href} download aria-label={`Descargar HTML de ${g.title}`} title="Descargar HTML"><Download/></a></Button></CardFooter>
      </Card>;})}
    </div>}
  </section>;
}
