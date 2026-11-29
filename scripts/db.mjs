// Run SQL against the hosted Supabase project through the Management API.
// Usage:  node --env-file=.env scripts/db.mjs supabase/migrations/xxx.sql
//         node --env-file=.env scripts/db.mjs -e "select 1"
// Needs SUPABASE_ACCESS_TOKEN and SUPABASE_PROJECT_REF in .env (never commit them).
import { readFileSync } from 'node:fs'

const { SUPABASE_ACCESS_TOKEN: token, SUPABASE_PROJECT_REF: ref } = process.env
if (!token || !ref) {
  console.error('Missing SUPABASE_ACCESS_TOKEN or SUPABASE_PROJECT_REF in .env')
  process.exit(1)
}

const [flag, value] = process.argv.slice(2)
const query = flag === '-e' ? value : readFileSync(flag, 'utf8')

const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ query }),
})
const body = await res.text()
if (!res.ok) {
  console.error(`HTTP ${res.status}: ${body}`)
  process.exit(1)
}
console.log(body)
