import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';
export function Input({className,type,...props}: ComponentProps<'input'>) {return <input type={type} data-slot="input" className={cn('border-input bg-background h-10 w-full min-w-0 rounded-md border px-3 py-2 text-base shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/40 focus-visible:ring-[3px] disabled:opacity-50 md:text-sm',className)} {...props}/>;}
