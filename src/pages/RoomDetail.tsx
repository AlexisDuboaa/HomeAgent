import { useMemo } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, Lightbulb, Sparkles, SlidersHorizontal, Power } from 'lucide-react'
import { useHue } from '../context/HueContext'
import LightCard from '../components/LightCard'
import SceneCard from '../components/SceneCard'
import BrightnessSlider from '../components/BrightnessSlider'
import type { HueGroup } from '../types/hue'
import { briToPercent, percentToBri } from '../api/hue'

const ROOM_ICONS: Record<string, string> = {
  'Living room': '🛋️',
  Kitchen: '🍳',
  Bedroom: '🛏️',
  Bathroom: '🚿',
  Office: '💻',
  'Dining room': '🍽️',
  Hallway: '🚪',
  Garage: '🚗',
  Garden: '🌿',
  Terrace: '☀️',
}

function BackToRooms() {
  return (
    <Link
      to="/rooms"
      className="inline-flex items-center gap-2 min-h-[44px] text-text-secondary hover:text-white transition-colors text-sm"
    >
      <ArrowLeft size={16} aria-hidden="true" />
      Pièces
    </Link>
  )
}

export default function RoomDetail() {
  const { id } = useParams<{ id: string }>()
  const { groups, error } = useHue()
  const group = groups.find((g) => g.id === id)

  if (!group) {
    // Lien direct : les pièces ne sont pas encore chargées tant que le premier sondage n'a pas abouti.
    const notLoadedYet = groups.length === 0 && !error
    return (
      <div className="flex flex-col items-center justify-center md:h-full min-h-[60vh] gap-4 px-4 text-center">
        <p className="text-text-secondary">
          {notLoadedYet
            ? 'Chargement de la pièce…'
            : groups.length === 0
              ? 'Pont Hue injoignable.'
              : 'Pièce introuvable.'}
        </p>
        <BackToRooms />
      </div>
    )
  }

  // key : l'état local du curseur ne doit jamais survivre à un changement de pièce.
  return <RoomDetailContent key={group.id} group={group} />
}

function RoomDetailContent({ group }: { group: HueGroup }) {
  const { lights, scenes, toggleGroup, updateGroup } = useHue()

  const roomLights = useMemo(() => lights.filter((l) => l.roomId === group.id), [lights, group.id])
  const roomScenes = useMemo(
    () => scenes.filter((s) => s.type === 'GroupScene' && s.group === group.id),
    [scenes, group.id]
  )
  const activeLights = useMemo(
    () => roomLights.filter((l) => l.state.on && l.state.reachable),
    [roomLights]
  )
  const offlineCount = roomLights.filter((l) => !l.state.reachable).length
  const avgBri = useMemo(() => {
    if (activeLights.length === 0) return 0
    return Math.round(
      activeLights.reduce((acc, l) => acc + briToPercent(l.state.bri), 0) / activeLights.length
    )
  }, [activeLights])

  const isAnyOn = group.state.any_on
  const icon = ROOM_ICONS[group.class ?? ''] ?? '💡'

  return (
    <div className="flex flex-col md:h-full md:overflow-hidden">
      {/* Header : nom + marche/arrêt, puis luminosité */}
      <header className="px-4 md:px-8 pt-3 md:pt-5 pb-4 shrink-0">
        <BackToRooms />

        <div className="flex flex-wrap items-center justify-between gap-3 mt-2">
          <div className="flex items-center gap-4 min-w-0 flex-1 basis-56">
            <div
              className="w-12 h-12 md:w-14 md:h-14 rounded-2xl flex items-center justify-center text-2xl md:text-3xl shrink-0"
              style={{ background: isAnyOn ? '#FFB34720' : '#2E2E3F' }}
              aria-hidden="true"
            >
              {icon}
            </div>
            <div className="min-w-0">
              <h1 className="text-xl md:text-2xl font-bold text-white break-words">{group.name}</h1>
              <p className="text-sm text-text-secondary mt-0.5">
                {isAnyOn ? 'Allumé' : 'Éteint'} · {activeLights.length}/{roomLights.length} lampes
                actives
                {offlineCount > 0 && ` · ${offlineCount} hors ligne`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => toggleGroup(group.id, !isAnyOn)}
            className={`flex items-center justify-center gap-2 px-4 min-h-[44px] w-full sm:w-auto rounded-xl text-sm font-medium transition-all ${
              isAnyOn
                ? 'bg-accent-orange text-black'
                : 'bg-bg-card text-text-secondary hover:text-white'
            }`}
          >
            <Power size={15} aria-hidden="true" />
            {isAnyOn ? 'Tout éteindre' : 'Tout allumer'}
          </button>
        </div>

        {/* Group brightness bar */}
        <div className="mt-4 bg-bg-card rounded-2xl px-4 md:px-5 py-3 flex items-center gap-4">
          <SlidersHorizontal size={18} className="text-accent-orange shrink-0" aria-hidden="true" />
          <div className="flex-1 min-w-0 flex flex-col">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-white">Luminosité de la pièce</span>
              <span className="text-sm font-semibold text-accent-orange">
                {isAnyOn ? `${avgBri} %` : 'Éteint'}
              </span>
            </div>
            <BrightnessSlider
              value={isAnyOn ? Math.max(1, avgBri) : 1}
              min={1}
              disabled={!isAnyOn}
              label={`Luminosité de la pièce ${group.name}`}
              onCommit={(val) => updateGroup(group.id, { bri: percentToBri(val), on: val > 0 })}
            />
          </div>
        </div>
      </header>

      {/* Body : scènes d'abord sur téléphone, lampes ensuite */}
      <div className="md:flex-1 md:overflow-y-auto px-4 md:px-8 pb-8">
        <div className="flex flex-col md:flex-row gap-6">
          {/* Scènes */}
          <aside className="order-first md:order-last md:w-64 md:shrink-0 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-accent-purple" aria-hidden="true" />
              <h2 className="font-bold text-base text-white">Scènes</h2>
            </div>
            {roomScenes.length === 0 ? (
              <p className="text-sm text-text-secondary">Aucune scène pour cette pièce.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-2">
                {roomScenes.map((scene) => (
                  <SceneCard key={scene.id} scene={scene} group={group} />
                ))}
              </div>
            )}
          </aside>

          {/* Lampes */}
          <div className="flex-1 min-w-0 flex flex-col gap-6">
            <section>
              <div className="flex items-center gap-2 mb-3">
                <Lightbulb size={16} className="text-accent-orange" aria-hidden="true" />
                <h2 className="font-bold text-base text-white">Lampes</h2>
              </div>
              {roomLights.length === 0 ? (
                <p className="text-sm text-text-secondary">Aucune lampe dans cette pièce.</p>
              ) : (
                <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3 gap-4">
                  {roomLights.map((light) => (
                    <LightCard key={light.id} light={light} />
                  ))}
                </div>
              )}
            </section>

            {/* Stats row */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-bg-card rounded-2xl p-4">
                <p className="text-xl font-bold text-accent-orange">{roomLights.length}</p>
                <p className="text-xs text-text-secondary mt-0.5">Lampes total</p>
              </div>
              <div className="bg-bg-card rounded-2xl p-4">
                <p className="text-xl font-bold text-accent-green">{activeLights.length}</p>
                <p className="text-xs text-text-secondary mt-0.5">Actives</p>
              </div>
              <div className="bg-bg-card rounded-2xl p-4">
                <p className="text-xl font-bold text-accent-blue">{avgBri}%</p>
                <p className="text-xs text-text-secondary mt-0.5">Lum. moy.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
