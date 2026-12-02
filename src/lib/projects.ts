import { getCollection, type CollectionEntry } from 'astro:content';

export type Project = CollectionEntry<'projects'>;

export async function allProjects(): Promise<Project[]> {
  const list = await getCollection('projects');
  return list.sort((a, b) => a.data.order - b.data.order);
}

/** Flagships are capped at 3 chapters on the home page. */
export function flagships(list: Project[]) {
  return list.filter((p) => p.data.tier === 'flagship' && p.data.chapter).slice(0, 3);
}

export function featured(list: Project[]) {
  return list.filter((p) => p.data.tier === 'featured' && p.data.tile);
}

export function proofLines(list: Project[]) {
  return list
    .flatMap((p) => p.data.proof)
    .sort((a, b) => a.rank - b.rank)
    .map(({ headline, detail }) => ({ headline, detail }));
}

/** Nav for the home page: one anchor per chapter, then More work / About / Contact. */
export function homeNav(list: Project[]) {
  return [
    ...flagships(list).map((p) => ({ label: p.data.chapter!.navLabel, href: `#${p.id}` })),
    { label: 'More work', href: '#more' },
    { label: 'About', href: '#about' },
    { label: 'Contact', href: '#contact' },
  ];
}

export const innerNav = [
  { label: 'Work', href: '/projects/' },
  { label: 'About', href: '/#about' },
  { label: 'Contact', href: '/#contact' },
];
