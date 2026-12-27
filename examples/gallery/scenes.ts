import type { SceneDef } from 'beatdeck';

/**
 * The same eight screens for every theme: the five type roles, the furniture, a code frame that hits every token kind,
 * a terminal, a diagram, and the status colours. Beat names are the keys of sr.ts.
 */
export const SCENES: SceneDef[] = [
  { id: '01', title: 'OPEN', beats: [{ name: 'title' }] },
  { id: '02', title: 'SECTION', beats: [{ name: 'title' }] },
  { id: '03', title: 'QUOTE', beats: [{ name: 'quote' }] },
  { id: '04', title: 'CODE', beats: [{ name: 'kotlin' }, { name: 'xml' }, { name: 'shell' }] },
  { id: '05', title: 'TERMINAL', beats: [{ name: 'run' }, { name: 'marks' }] },
  { id: '06', title: 'DIAGRAM', beats: [{ name: 'flow' }] },
  { id: '07', title: 'FURNITURE', beats: [{ name: 'furniture' }] },
  { id: '08', title: 'STATUS', beats: [{ name: 'status' }] },
];
