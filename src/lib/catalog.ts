export interface Guide {
  id: string;
  path: string;
  title: string;
  description: string;
  icon: string;
  iconSvg?: string | null;
  iconPath: string | null;
  color: string;
  version: string;
  updated: string | null;
}
export function normalize(value: string) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('es');
}
export function sitePath(base: string, path = '') {
  return `${base.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
}
export function guideHref(base: string, path: string) {
  return sitePath(base, path.split('/').map(encodeURIComponent).join('/'));
}
