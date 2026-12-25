import curatedData from '@/data/projects.json'
import githubData from '@/data/github.json'

// One project as the apps render it. Hand-written entries live in
// projects.json; everything else is filled in from GitHub by
// scripts/sync-github.mjs, so a new public repo shows up without a code change.
export type Project = {
  id: number
  name: string
  title: string
  description: string
  detail: string
  tech: string[]
  color: string
  meta: string
  image?: string
  images?: string[]
  url: string
  stars: number
  language: string
  updated?: string // ISO date of the last push, when the project has a public repo
  auto?: boolean // true when the entry was built from GitHub alone
}

type Repo = (typeof githubData.repos)[number] & {
  ai?: { description: string; detail: string; tech: string[] }
}

const REPOS = githubData.repos as Repo[]
const slug = (url: string) =>
  url.toLowerCase().replace(/\.git$/, '').replace(/\/+$/, '').split('/').pop() ?? ''
const repoBySlug = new Map(REPOS.map((r) => [r.name.toLowerCase(), r]))

// Hand-written entries keep their copy and photos; stars and dates come from GitHub.
const curated: Project[] = (curatedData.projects as Project[]).map((p) => {
  const repo = p.url ? repoBySlug.get(slug(p.url)) : undefined
  return repo ? { ...p, stars: repo.stars, updated: repo.pushedAt } : p
})

const claimed = new Set(curated.map((p) => slug(p.url)).filter(Boolean))
const pretty = (name: string) => name.replace(/[-_]+/g, ' ').trim()

// Any other public repo becomes a project using what GitHub knows about it.
const fromGitHub: Project[] = REPOS.filter((r) => !claimed.has(r.name.toLowerCase())).map((r) => ({
  id: r.id,
  name: pretty(r.name),
  title: pretty(r.name),
  description: r.ai?.description || r.description || 'Work in progress. The README tab has the latest.',
  detail: r.ai?.detail ?? '',
  tech: r.ai?.tech?.length ? r.ai.tech : r.topics.length ? r.topics : r.language ? [r.language] : [],
  color: '#3a6ea5',
  meta: r.language || 'Repository',
  url: r.url,
  stars: r.stars,
  language: r.language,
  updated: r.pushedAt,
  auto: true,
}))

// Most recently worked on first; projects without a repo go last.
export const PROJECTS: Project[] = [...curated, ...fromGitHub].sort((a, b) =>
  (b.updated ?? '').localeCompare(a.updated ?? ''),
)

// "14 Dec 2026" — fixed locale so server and client render the same text.
export function formatUpdated(iso?: string): string {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}
