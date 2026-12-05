import bakedLiveSnapshot from './liveSnapshot.json';

export interface TechStackItem {
  id: string;
  name: string;
  svg: string;
  docsUrl: string;
  repos: string[];
  /** CSS filter that keeps a dim or dark logo readable on the dark tiles. */
  filter?: string | null;
}

export interface TechStackGroup {
  category: string;
  items: TechStackItem[];
}

/** Auto-detected by ThanhNguyxnOrg/.github from every repository; baked by `npm run sync`. */
export const TECH_STACK: TechStackGroup[] =
  (bakedLiveSnapshot as { techstack?: TechStackGroup[] }).techstack ?? [];
