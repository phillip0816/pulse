// The v1 "definition of done", end to end, in a real browser at phone size:
//  1. An admin creates a group, adds sessions and sees who is coming.
//  2. A new user signs up, sees groups in their city, joins one and taps "Voy".
//  3. After the session starts, they confirm attendance and see it in their history.
//  4. With enough attended sessions, they get into a group that requires history.
import { test, expect, devices, type Page } from '@playwright/test'

process.loadEnvFile('.env')
const stamp = `${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`

async function signUp(page: Page, name: string, email: string) {
  await page.goto('/')
  await page.fill('#email', email)
  await page.fill('#password', 'test-password-123')
  await page.getByRole('button', { name: 'Crear cuenta' }).click()
  await page.fill('#name', name)
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await page.getByRole('button', { name: /^Madrid/ }).click()
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await page.getByRole('button', { name: 'Empezar' }).click()
  await expect(page.locator('.tabbar')).toBeVisible()
}

async function createGroup(page: Page, name: string, minAttended: number) {
  await page.goto('/crear')
  await page.fill('#g-name', name)
  await page.fill('#g-area', 'Malasaña')
  await page.fill('#g-min', String(minAttended))
  await page.getByRole('button', { name: 'Crear grupo' }).click()
  await expect(page.getByRole('heading', { name: 'Nueva sesión' })).toBeVisible()
  return page.url().replace('/nueva-sesion', '')
}

/** Madrid wall-clock date/time `minutes` from now, rounded up to the minute. */
function madridIn(minutes: number) {
  const at = new Date(Math.ceil((Date.now() + minutes * 60_000) / 60_000) * 60_000)
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', ...o }).format(at)
  return { at, date: f({ year: 'numeric', month: '2-digit', day: '2-digit' }), time: f({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) }
}

test.afterAll(async () => {
  // Remove this run's users (their groups, RSVPs and attendance cascade away).
  await fetch(`https://api.supabase.com/v1/projects/${process.env.SUPABASE_PROJECT_REF}/database/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.SUPABASE_ACCESS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: `delete from auth.users where email like 'test+e2e${stamp}%@pulse.test'` }),
  })
})

test('core loop: join, Voy, attend, history, gated group', async ({ browser, page }, info) => {
  const device = devices[info.project.metadata.device as string]
  const tag = `${stamp}${info.project.name}`
  const groupName = `Malasaña Run ${info.project.name}`

  // ── 1. Admin: a group with a session starting in ~2 minutes, and a gated group
  const adminCtx = await browser.newContext({ ...device, baseURL: 'http://localhost:5173' })
  const admin = await adminCtx.newPage()
  await signUp(admin, 'Organizadora', `test+e2e${tag}-admin@pulse.test`)
  const groupUrl = await createGroup(admin, groupName, 0)
  const soon = madridIn(2)
  await admin.fill('#s-date', soon.date)
  await admin.fill('#s-time', soon.time)
  await admin.fill('#s-meet', 'Plaza del Dos de Mayo')
  await admin.getByRole('button', { name: 'Publicar sesión' }).click()
  await expect(admin.getByText('Eres el organizador')).toBeVisible()

  const gatedUrl = await createGroup(admin, `Malasaña Pro ${info.project.name}`, 1)
  const tomorrow = madridIn(24 * 60)
  await admin.fill('#s-date', tomorrow.date)
  await admin.fill('#s-meet', 'Plaza del Dos de Mayo')
  await admin.getByRole('button', { name: 'Publicar sesión' }).click()
  await expect(admin.getByText('Eres el organizador')).toBeVisible()

  // ── 2. New user: sees groups in their city, joins, taps "Voy"
  await signUp(page, 'Corredor', `test+e2e${tag}-runner@pulse.test`)
  await expect(page.getByRole('heading', { name: 'Madrid' })).toBeVisible()
  await expect(page.locator('.list .bib-title', { hasText: groupName })).toBeVisible()

  await page.goto(gatedUrl)
  await expect(page.getByRole('button', { name: 'Te falta 1 sesión' })).toBeDisabled()

  await page.goto(groupUrl)
  await page.getByRole('button', { name: 'Unirme' }).click()
  await expect(page.getByText('Eres miembro')).toBeVisible()
  await page.locator('.bib').getByRole('button', { name: 'Voy' }).click()
  await expect(page.locator('.bib').getByRole('button', { name: /Vas/ })).toBeVisible()

  // Admin sees who is coming
  await admin.goto(groupUrl)
  await admin.locator('.bib-link').first().click()
  await expect(admin.locator('.people')).toContainText('Corredor')

  // ── 3. Wait for the start, confirm, see it in history
  await page.locator('.bib-link').first().click()
  await expect(page.getByText(/Podrás confirmar/)).toBeVisible()
  await page.waitForTimeout(Math.max(0, soon.at.getTime() - Date.now() + 2_000))
  await page.reload()
  await page.getByRole('button', { name: 'Confirmar que fui' }).click()
  await expect(page.locator('.action-bar')).toContainText('Asististe')

  await page.goto('/perfil')
  await expect(page.locator('.history li')).toHaveCount(1)
  await expect(page.locator('.history')).toContainText(groupName)

  // ── 4. The gated group now lets them in
  await page.goto(gatedUrl)
  await expect(page.getByText('Cumples el requisito')).toBeVisible()
  await page.getByRole('button', { name: 'Unirme' }).click()
  await expect(page.getByText('Eres miembro')).toBeVisible()

  await adminCtx.close()
})
