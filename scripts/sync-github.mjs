// Pulls the public repos from GitHub into src/data/github.json.
//
// Runs before every build (`prebuild`) and daily from .github/workflows/sync.yml,
// so new repos, descriptions and star counts show up on the site without
// touching the code. If GitHub can't be reached the existing file is kept and
// the build carries on.
//
// Per-repo controls, all set on GitHub itself:
//   - add the topic `hide` to keep a repo off the site
//   - the repo description and topics are what the site shows
//
// Optional: with GROQ_API_KEY set, repos that have a README but no hand-written
// entry in projects.json get a short writeup generated from that README. The
// result is cached per push, so each repo is only summarised when it changes.

import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const USER = 'Dharani-Sundharam'
const SKIP = new Set([USER.toLowerCase(), 'portfolio']) // profile README + this site
const OUT = fileURLToPath(new URL('../src/data/github.json', import.meta.url))
const GROQ_MODEL = process.env.GROQ_MODEL || 'llama-3.1-8b-instant'

const headers = { 'User-Agent': 'portfolio-sync', Accept: 'application/vnd.github+json' }
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`

async function readExisting() {
  try {
    return JSON.parse(await readFile(OUT, 'utf8'))
  } catch {
    return { repos: [] }
  }
}

async function fetchReadme(repo, branch) {
  for (const file of ['README.md', 'readme.md', 'Readme.md']) {
    const res = await fetch(`https://raw.githubusercontent.com/${USER}/${repo}/${branch}/${file}`)
    if (res.ok) return res.text()
  }
  return null
}

// Ask Groq for a writeup that only restates what the README says.
async function summarise(repo, readme) {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
    body: JSON.stringify({
      model: GROQ_MODEL,
      temperature: 0.2,
      messages: [
        {
          role: 'system',
          content:
            'You write short project entries for an engineer\'s portfolio from a README. ' +
            'Use only facts stated in the README: never invent numbers, results, awards or features. ' +
            'Write plainly in the first person without hype words. ' +
            'Reply with JSON only: {"description": one sentence under 30 words, ' +
            '"detail": two or three sentences on how it works, "tech": up to 6 short technology names}.',
        },
        { role: 'user', content: `Repository: ${repo}\n\nREADME:\n${readme.slice(0, 12000)}` },
      ],
    }),
  })
  if (!res.ok) throw new Error(`Groq ${res.status}`)
  const text = (await res.json()).choices[0].message.content
  const json = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1))
  if (typeof json.description !== 'string') throw new Error('bad summary shape')
  return {
    description: json.description,
    detail: typeof json.detail === 'string' ? json.detail : '',
    tech: Array.isArray(json.tech) ? json.tech.filter((t) => typeof t === 'string').slice(0, 6) : [],
  }
}

async function main() {
  const existing = await readExisting()
  const cached = new Map(existing.repos.map((r) => [r.name, r]))

  const res = await fetch(`https://api.github.com/users/${USER}/repos?per_page=100&sort=pushed`, { headers })
  if (!res.ok) throw new Error(`GitHub ${res.status}`)
  const raw = await res.json()

  const repos = []
  for (const r of raw) {
    if (r.fork || r.archived || r.private) continue
    if (SKIP.has(r.name.toLowerCase()) || (r.topics ?? []).includes('hide')) continue

    const entry = {
      id: r.id,
      name: r.name,
      url: r.html_url,
      description: r.description ?? '',
      language: r.language ?? '',
      topics: r.topics ?? [],
      stars: r.stargazers_count,
      homepage: r.homepage ?? '',
      createdAt: r.created_at,
      pushedAt: r.pushed_at,
    }

    // Reuse the generated writeup unless the repo has been pushed to since.
    const old = cached.get(r.name)
    if (old?.ai && old.pushedAt === r.pushed_at) {
      entry.ai = old.ai
    } else if (process.env.GROQ_API_KEY) {
      try {
        const readme = await fetchReadme(r.name, r.default_branch)
        if (readme && readme.trim().length > 200) entry.ai = await summarise(r.name, readme)
      } catch (err) {
        console.warn(`  no writeup for ${r.name}: ${err.message}`)
        if (old?.ai) entry.ai = old.ai
      }
    } else if (old?.ai) {
      entry.ai = old.ai
    }
    repos.push(entry)
  }

  await writeFile(OUT, JSON.stringify({ user: USER, repos }, null, 2) + '\n')
  console.log(`github sync: ${repos.length} repos written`)
}

main().catch((err) => {
  // Never fail the build over a sync problem — the last good file is still there.
  console.warn(`github sync skipped: ${err.message}`)
})
