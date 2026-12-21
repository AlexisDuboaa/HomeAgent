import { expect, test, type Page } from '@playwright/test'
import { LONG_NAME, mockNetwork } from './mock'

const ROUTES = [
  '/',
  '/rooms',
  '/rooms/1',
  '/rooms/2',
  '/rooms/3',
  '/scenes',
  '/more',
  '/lights',
  '/routines',
  '/routines/new',
  '/routines/a1',
  '/settings',
]

// Safari/WebKit ne passe aux boutons et liens qu'avec Option+Tab (réglage macOS par défaut).
const tabKey = (browserName: string) => (browserName === 'webkit' ? 'Alt+Tab' : 'Tab')

const isMobile = (page: Page) => (page.viewportSize()?.width ?? 0) < 768

async function settle(page: Page) {
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(300)
}

test.describe('mise en page', () => {
  for (const route of ROUTES) {
    test(`pas de débordement horizontal : ${route}`, async ({ page }) => {
      await mockNetwork(page)
      await page.goto(route)
      await settle(page)
      const { scrollWidth, innerWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }))
      expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
    })
  }

  test('configuration du pont accessible sans débordement', async ({ page }) => {
    await mockNetwork(page, { configured: false })
    await page.goto('/')
    await expect(page.getByText('Connexion Hue')).toBeVisible()
    await page.getByRole('button', { name: /IP manuellement/ }).click()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    )
    expect(overflow).toBeLessThanOrEqual(0)
    const box = await page.locator('.fixed.inset-0 > div').boundingBox()
    expect(box!.x).toBeGreaterThanOrEqual(0)
    expect(box!.x + box!.width).toBeLessThanOrEqual(page.viewportSize()!.width)
  })

  test('zoom non désactivé', async ({ page }) => {
    await mockNetwork(page)
    await page.goto('/')
    const content = await page.locator('meta[name=viewport]').getAttribute('content')
    expect(content).not.toMatch(/user-scalable\s*=\s*(no|0)|maximum-scale/)
  })

  test('navigation : barre basse sur téléphone, barre latérale sur ordinateur', async ({ page }) => {
    await mockNetwork(page)
    await page.goto('/')
    await settle(page)
    const bottom = page.getByRole('navigation', { name: 'Navigation principale' })
    if (isMobile(page)) {
      await expect(bottom).toBeVisible()
      await expect(page.locator('aside').filter({ hasText: 'Hue Dashboard' })).toBeHidden()
      for (const name of ['Accueil', 'Pièces', 'Scènes', 'Plus']) {
        const box = await bottom.getByRole('link', { name }).boundingBox()
        expect(box!.height).toBeGreaterThanOrEqual(44)
        expect(box!.width).toBeGreaterThanOrEqual(44)
      }
    } else {
      await expect(bottom).toBeHidden()
      await expect(page.locator('aside').filter({ hasText: 'Hue Dashboard' })).toBeVisible()
    }
  })

  test('un seul défilement vertical sur téléphone, dernier contrôle non masqué', async ({ page }) => {
    test.skip(!isMobile(page), 'téléphone uniquement')
    await mockNetwork(page)
    for (const route of ['/', '/rooms/1', '/lights', '/settings', '/routines/new']) {
      await page.goto(route)
      await settle(page)
      const nested = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('body *')].filter((el) => {
          const o = getComputedStyle(el).overflowY
          return (o === 'auto' || o === 'scroll') && el.scrollHeight > el.clientHeight + 1
        }).length
      )
      expect(nested, `défilement imbriqué sur ${route}`).toBe(0)

      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
      const navTop = (await page.getByRole('navigation', { name: 'Navigation principale' }).boundingBox())!.y
      const lastBottom = await page.evaluate(() => {
        const els = [...document.querySelectorAll<HTMLElement>('main *')].filter(
          (el) => el.getBoundingClientRect().height > 0
        )
        return Math.max(...els.map((el) => el.getBoundingClientRect().bottom))
      })
      expect(lastBottom, `contenu masqué par la barre sur ${route}`).toBeLessThanOrEqual(navTop + 1)
    }
  })
})

test.describe('parcours et commandes', () => {
  test('naviguer et ouvrir une fiche n’envoie aucune commande', async ({ page, browserName }) => {
    const net = await mockNetwork(page)
    await page.goto('/')
    await settle(page)
    for (const route of ROUTES) {
      await page.goto(route)
      await settle(page)
    }
    // Ouvre une pièce depuis la liste puis clavier sur les curseurs (Tab uniquement).
    await page.goto('/rooms')
    await page.getByRole('link', { name: new RegExp(LONG_NAME.slice(0, 20)) }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(LONG_NAME)
    for (let i = 0; i < 12; i++) await page.keyboard.press(tabKey(browserName))
    expect(net.commands).toEqual([])
    // Seules les polices Google sont demandées ; elles sont interceptées et avortées (rien ne sort).
    expect(net.external.filter((u) => !/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(u))).toEqual([])
  })

  test('accueil mobile : pièces avant les statistiques, lampes en dernier', async ({ page }) => {
    test.skip(!isMobile(page), 'téléphone uniquement')
    await mockNetwork(page)
    await page.goto('/')
    await settle(page)
    const y = async (heading: string) =>
      (await page.getByRole('heading', { name: heading, exact: true }).boundingBox())!.y
    const stats = (await page.getByText('Lampes actives', { exact: true }).boundingBox())!.y
    expect(await y('Pièces')).toBeLessThan(await y('Scènes rapides'))
    expect(await y('Scènes rapides')).toBeLessThan(stats)
    expect(stats).toBeLessThan(await y('Lampes'))
  })

  test('ouvrir une pièce et l’allumer/éteindre sont deux actions distinctes (bon groupe)', async ({ page }) => {
    const net = await mockNetwork(page)
    await page.goto('/rooms')
    await settle(page)

    // Chambre (groupe 2) éteinte → allumer
    const bedroom = page.getByRole('switch', { name: 'Éclairage Chambre' })
    await expect(bedroom).toHaveAttribute('aria-checked', 'false')
    const box = await bedroom.boundingBox()
    expect(box!.height).toBeGreaterThanOrEqual(44)
    expect(box!.width).toBeGreaterThanOrEqual(44)
    await bedroom.click()
    await expect.poll(() => net.commands.length).toBe(1)
    expect(net.commands[0]).toMatchObject({ method: 'PUT', url: '/api/fake-user/groups/2/action', body: { on: true } })
    await expect(page).toHaveURL(/\/rooms$/) // allumer n'ouvre pas la pièce

    // Bureau (groupe 3) allumé → éteindre
    await page.getByRole('switch', { name: 'Éclairage Bureau' }).click()
    await expect.poll(() => net.commands.length).toBe(2)
    expect(net.commands[1]).toMatchObject({ url: '/api/fake-user/groups/3/action', body: { on: false } })

    // Ouvrir la pièce : navigation seule, aucune commande de plus
    await page.getByRole('link', { name: /^Cuisine/ }).click()
    await expect(page).toHaveURL(/\/rooms\/4$/)
    expect(net.commands.length).toBe(2)
  })

  test('lien direct vers une pièce, retour vers Pièces', async ({ page }) => {
    const net = await mockNetwork(page)
    await page.goto('/rooms/3')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bureau')
    await page.getByRole('link', { name: 'Pièces', exact: true }).first().click()
    await expect(page).toHaveURL(/\/rooms$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Pièces' })).toBeVisible()
    expect(net.commands).toEqual([])
  })

  test('pièce inconnue : message et retour utilisable', async ({ page }) => {
    await mockNetwork(page)
    await page.goto('/rooms/999')
    await expect(page.getByText('Pièce introuvable.')).toBeVisible()
    await page.getByRole('link', { name: 'Pièces', exact: true }).first().click()
    await expect(page).toHaveURL(/\/rooms$/)
  })

  test('détail : marche/arrêt et luminosité avant les scènes, puis les lampes ; curseur clavier sur le bon groupe', async ({ page, browserName }) => {
    const net = await mockNetwork(page)
    await page.goto('/rooms/3')
    await settle(page)

    const power = page.getByRole('button', { name: 'Tout éteindre' })
    const slider = page.getByRole('slider', { name: 'Luminosité de la pièce Bureau' })
    const scene = page.getByRole('button', { name: 'Activer la scène Concentration dans Bureau' })
    const lamp = page.getByRole('slider', { name: 'Luminosité Bureau' })
    const top = async (l: typeof power) => (await l.boundingBox())!.y
    expect(await top(power)).toBeLessThan(await top(slider))
    expect(await top(slider)).toBeLessThan(await top(scene))
    if (isMobile(page)) expect(await top(scene)).toBeLessThan(await top(lamp))

    // Tab seul ne commande rien ; flèche clavier commande le groupe 3 uniquement
    await slider.focus()
    await page.keyboard.press(tabKey(browserName))
    await page.keyboard.press(`Shift+${tabKey(browserName)}`)
    expect(net.commands).toEqual([])
    await slider.focus()
    await page.keyboard.press('ArrowLeft')
    await expect.poll(() => net.commands.length).toBe(1)
    expect(net.commands[0].url).toBe('/api/fake-user/groups/3/action')
    expect(net.commands[0].body).toMatchObject({ on: true })

    await scene.click()
    await expect.poll(() => net.commands.length).toBe(2)
    expect(net.commands[1]).toMatchObject({ url: '/api/fake-user/groups/3/action', body: { scene: 's4' } })
  })

  test('scènes : activation dans le bon groupe', async ({ page }) => {
    const net = await mockNetwork(page)
    await page.goto('/scenes')
    await settle(page)
    await page.getByRole('button', { name: 'Activer la scène Nuit dans Chambre' }).click()
    await expect.poll(() => net.commands.length).toBe(1)
    expect(net.commands[0]).toMatchObject({ url: '/api/fake-user/groups/2/action', body: { scene: 's3' } })
    const box = await page.getByRole('button', { name: /Activer la scène Nuit/ }).boundingBox()
    expect(box!.height).toBeGreaterThanOrEqual(44)
  })

  test('lampe hors ligne signalée par le texte, sans commande possible', async ({ page }) => {
    await mockNetwork(page)
    await page.goto('/rooms/1')
    await settle(page)
    await expect(page.getByText('Hors ligne', { exact: true })).toBeVisible()
    await expect(page.getByRole('switch', { name: 'Lampe Applique hors ligne' })).toHaveCount(0)
  })

  test('lampe : interrupteur et curseur de la bonne lampe', async ({ page }) => {
    const net = await mockNetwork(page)
    await page.goto('/lights')
    await settle(page)
    await page.getByRole('switch', { name: 'Lampe Chevet gauche' }).click()
    await expect.poll(() => net.commands.length).toBe(1)
    expect(net.commands[0]).toMatchObject({ url: '/api/fake-user/lights/4/state', body: { on: true } })
  })

  test('Plus mène aux Lampes, Routines et Réglages', async ({ page }) => {
    test.skip(!isMobile(page), 'téléphone uniquement')
    await mockNetwork(page)
    await page.goto('/')
    await page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: 'Plus' }).click()
    for (const [label, url] of [['Lampes', '/lights'], ['Routines', '/routines'], ['Réglages', '/settings']]) {
      await page.getByRole('link', { name: new RegExp(`^${label}`) }).click()
      await expect(page).toHaveURL(new RegExp(`${url}$`))
      await expect(
        page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: 'Plus' })
      ).toHaveAttribute('aria-current', 'page')
      await page.goBack()
    }
  })

  test('navigation clavier : lien de pièce puis interrupteur', async ({ page, browserName }) => {
    const net = await mockNetwork(page)
    await page.goto('/rooms')
    await settle(page)
    const link = page.getByRole('link', { name: /^Chambre/ })
    await link.focus()
    await page.keyboard.press(tabKey(browserName))
    await expect(page.getByRole('switch', { name: 'Éclairage Chambre' })).toBeFocused()
    expect(net.commands).toEqual([])
    await page.keyboard.press('Space')
    await expect.poll(() => net.commands.length).toBe(1)
    expect(net.commands[0].url).toBe('/api/fake-user/groups/2/action')
  })
})
