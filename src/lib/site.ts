/**
 * Personal details in one place. Anything still in [BRACKETS] is a placeholder
 * that Jason fills in before the site goes public.
 */
export const site = {
  name: 'Jason Hu',
  school: 'UC Berkeley',
  major: 'Cognitive Science',
  year: new Date().getFullYear(),
  github: 'https://github.com/Jasonh1019',
  email: 'jasonhu1019@berkeley.edu',
  linkedin: '', // full URL — the button is hidden while this is empty
  resume: '', // e.g. '/resume.pdf' (file in public/) — hidden while empty
  availability: 'Graduating May 2027 · open to product and engineering roles',
  facts: [
    { label: 'Study', value: 'Cognitive Science, UC Berkeley · May 2027' },
    { label: 'Work', value: 'Product Lead, Autoseek' },
    { label: 'Before', value: 'Research at UCLA and Vanderbilt · software engineering intern' },
    { label: 'Toolkit', value: 'Swift · Python · C++ · TypeScript · Claude Code' },
  ],
};

/** Pill colour from the status text (see prompt §3, "Status pills"). */
export function pillTone(status: string): 'green' | 'amber' | 'grey' {
  const s = status.toLowerCase();
  if (/(paused|planned|exploring|idea)/.test(s)) return 'grey';
  if (/(in use|in daily use|shipped)/.test(s)) return 'green';
  return 'amber';
}

export const FILTERS = ['All', 'Software', 'Hardware', 'ML/Data', 'Web', 'iOS'] as const;
