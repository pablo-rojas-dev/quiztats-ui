import { BookOpen, Database, Cloud, Code, Terminal, GraduationCap, Languages, FlaskConical, Layers, Shield, Network, Leaf, ClipboardList, FileText, Calculator, Brain, Server, Globe, RefreshCw, Cpu } from "lucide-react";
export const icons = {'book-open':BookOpen,database:Database,cloud:Cloud,code:Code,terminal:Terminal,'graduation-cap':GraduationCap,languages:Languages,'flask-conical':FlaskConical,layers:Layers,shield:Shield,network:Network,leaf:Leaf,'clipboard-list':ClipboardList,'file-text':FileText,calculator:Calculator,brain:Brain,server:Server,globe:Globe,'refresh-cw':RefreshCw,cpu:Cpu};
export function GuideIcon({name,color,src}:{name:string;color:string;src?:string|null}) {
 const Icon=icons[name as keyof typeof icons]||BookOpen;
 return src?<span aria-hidden="true" className="block size-6" style={{backgroundColor:color,maskImage:`url(${JSON.stringify(src)})`,maskSize:'contain',maskRepeat:'no-repeat',maskPosition:'center',WebkitMaskImage:`url(${JSON.stringify(src)})`,WebkitMaskSize:'contain',WebkitMaskRepeat:'no-repeat',WebkitMaskPosition:'center'}}/>:<Icon className="size-6" style={{color}} aria-hidden="true"/>;
}
