import { test } from '@playwright/test'
import { mockNetwork } from './mock'

// Captures fictives pour la PR : RECORD_DIR=docs/captures/<avant|apres> npx playwright test e2e/before-after.spec.ts
const dir = process.env.RECORD_DIR

const pages: [string, string][] = [
  ['accueil', '/'],
  ['pieces', '/rooms'],
  ['piece', '/rooms/1'],
  ['scenes', '/scenes'],
  ['lampes', '/lights'],
  ['routines', '/routines'],
  ['reglages', '/settings'],
]

test.describe('captures', () => {
  test.skip(!dir, 'RECORD_DIR non défini')
  for (const [name, path] of pages) {
    test(name, async ({ page }, info) => {
      await mockNetwork(page)
      await page.goto(path)
      await page.waitForTimeout(600)
      await page.screenshot({ path: `${dir}/${info.project.name}-${name}.png` })
    })
  }
})
