import type { Page, Request } from '@playwright/test'

// Données entièrement fictives : aucun accès au pont Hue réel. Toute requête qui
// ne vise pas le serveur de dev est interceptée ; le « pont » est hue.test.
const BRIDGE_HOST = 'hue.test'

const light = (name: string, on: boolean, bri: number, reachable = true) => ({
  name,
  state: { on, bri, ct: 366, colormode: 'ct', reachable },
  type: 'Extended color light',
  modelid: 'FAKE',
  manufacturername: 'Fictif',
  productname: 'Lampe fictive',
})

export const LONG_NAME =
  'Salon principal avec un nom vraiment très long pour vérifier le retour à la ligne'

export const lights = {
  '1': light('Plafonnier', true, 200),
  '2': light('Lampe de lecture', true, 100),
  '3': light('Applique hors ligne', false, 1, false),
  '4': light('Chevet gauche', false, 50),
  '5': light('Bureau', true, 254),
  '6': light('Lampe d’une pièce au nom extraordinairement long Hôtel-de-Ville', true, 150),
}

const group = (name: string, cls: string, ids: string[], anyOn: boolean) => ({
  name,
  lights: ids,
  type: 'Room',
  class: cls,
  state: { all_on: false, any_on: anyOn },
  action: { on: anyOn, bri: 150 },
})

export const groups = {
  '1': group(LONG_NAME, 'Living room', ['1', '2', '3'], true),
  '2': group('Chambre', 'Bedroom', ['4'], false),
  '3': group('Bureau', 'Office', ['5'], true),
  '4': group('Cuisine', 'Kitchen', ['6'], true),
}

const scene = (name: string, groupId: string) => ({
  name,
  group: groupId,
  lights: [],
  type: 'GroupScene',
})

export const scenes = {
  s1: scene('Détente', '1'),
  s2: scene('Lecture', '1'),
  s3: scene('Nuit', '2'),
  s4: scene('Concentration', '3'),
  s5: scene('Éclairage cuisine très long nom de scène à tronquer proprement', '4'),
}

export const automations = [
  {
    id: 'a1',
    name: 'Réveil progressif fictif',
    enabled: true,
    trigger: { type: 'time', hour: 7, minute: 0, days: [] },
    conditions: [],
    actions: [],
    createdAt: '2026-01-01T00:00:00.000Z',
  },
]

export interface Recorded {
  method: string
  url: string
  body: unknown
}

/**
 * Intercepte tout le réseau de la page. Retourne la liste des requêtes
 * d'écriture (PUT/POST/DELETE) émises vers le faux pont, pour vérifier
 * qu'une navigation n'envoie jamais de commande.
 */
export async function mockNetwork(
  page: Page,
  opts: { configured?: boolean } = {}
): Promise<{ commands: Recorded[]; external: string[] }> {
  const commands: Recorded[] = []
  const external: string[] = []

  if (opts.configured !== false) {
    await page.addInitScript((host) => {
      localStorage.setItem('hue_bridge_config', JSON.stringify({ ip: host, username: 'fake-user' }))
    }, BRIDGE_HOST)
  }

  await page.route('**/*', async (route) => {
    const request: Request = route.request()
    const url = new URL(request.url())
    const json = (body: unknown) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' },
        body: JSON.stringify(body),
      })

    if (url.hostname === BRIDGE_HOST) {
      if (request.method() === 'OPTIONS') return json({})
      if (request.method() !== 'GET') {
        commands.push({ method: request.method(), url: url.pathname, body: request.postDataJSON() })
        return json([{ success: {} }])
      }
      const path = url.pathname.replace('/api/fake-user', '')
      if (path === '/lights') return json(lights)
      if (path === '/groups') return json(groups)
      if (path === '/scenes') return json(scenes)
      if (path === '/sensors') return json({})
      return json({})
    }

    if (url.pathname.startsWith('/automations-api')) {
      if (request.method() !== 'GET') {
        commands.push({ method: request.method(), url: url.pathname, body: null })
        return json({})
      }
      if (url.pathname === '/automations-api/automations') return json(automations)
      if (url.pathname === '/automations-api/config') return json(null)
      return json([])
    }

    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost') return route.continue()

    external.push(request.url())
    return route.abort()
  })

  return { commands, external }
}
