# État d'avancement — HomeAgent / Hue Dashboard

Mis à jour par Claude après chaque fonctionnalité, pour que ChatGPT sache où en est le projet.

## Fonctionnalités

| Domaine | État |
| --- | --- |
| Commandes Hue (lampes, pièces, scènes), polling 10 s, mises à jour optimistes | fait |
| Automatisations (service `automation-engine`, formulaire, historique) | fait |
| Interface mobile Hue (navigation basse, pièces en priorité, cibles ≥ 44 px) | fait — PR en revue (brief ProjectForge-Knowledge #15) |
| Vérification sur iPhone réel / Safari iOS | **à faire** (WebKit de bureau testé seulement) |

## Interface mobile (< 768 px)

- Navigation basse : Accueil / Pièces / Scènes / Plus ; Plus (`/more`) mène à Lampes, Routines, Réglages.
- Bureau (≥ 768 px) inchangé : barre latérale, défilement interne par page.
- Accueil mobile : pièces, scènes rapides, statistiques, lampes. Une carte de pièce = lien d'ouverture + interrupteur séparé.
- Détail d'une pièce : nom + marche/arrêt, luminosité de la pièce, scènes, puis lampes. Retour vers `/rooms` par lien (fonctionne en accès direct).
- Curseurs : commande envoyée seulement au relâchement ou à une touche fléchée, et seulement si la valeur a changé.

## Vérification

- `npm run build`, `npm run lint`, `npm run test:e2e` (Playwright, 320/390/430 px + 1280 px, Chromium et WebKit).
- Réseau entièrement simulé (`e2e/mock.ts`, pont fictif `hue.test`) : aucun accès au pont réel.
- Captures fictives avant/après : `docs/captures/avant` et `docs/captures/apres`
  (régénérables : `RECORD_DIR=docs/captures/apres npx playwright test e2e/before-after.spec.ts`).

## Historique

- 2026-12-21 — Refonte mobile des commandes Hue (navigation basse, pièces d'abord, composants Switch/BrightnessSlider, tests e2e Playwright).
