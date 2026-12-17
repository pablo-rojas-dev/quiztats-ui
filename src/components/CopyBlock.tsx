import { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
export default function CopyBlock({ text, label }: {text:string;label:string}) {
  const [status,setStatus]=useState('');
  async function copy(){try{await navigator.clipboard.writeText(text);setStatus('Copiado');}catch{setStatus('Selecciona el texto y cópialo manualmente.');}}
  return <div className="overflow-hidden rounded-lg border bg-card"><div className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2"><span className="text-xs font-medium text-muted-foreground">{label}</span><Button variant="outline" size="sm" onClick={copy}>{status==='Copiado'?<Check/>:<Copy/>}{status==='Copiado'?'Copiado':'Copiar'}</Button></div><pre className="max-h-96 overflow-auto p-4 text-xs leading-relaxed"><code>{text}</code></pre><span role="status" className={status&&status!=='Copiado'?'block px-4 pb-3 text-xs text-muted-foreground':'sr-only'}>{status}</span></div>;
}
