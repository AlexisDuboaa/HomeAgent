import { Lightbulb, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { HueGroup } from '../types/hue'
import { useHue } from '../context/HueContext'
import { briToPercent } from '../api/hue'
import Switch from './Switch'

interface Props {
  group: HueGroup
}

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

export default function RoomCard({ group }: Props) {
  const { toggleGroup, lights } = useHue()
  const roomLights = lights.filter((l) => l.roomId === group.id)
  const activeLights = roomLights.filter((l) => l.state.on && l.state.reachable)
  const offlineCount = roomLights.filter((l) => !l.state.reachable).length
  const avgBri =
    activeLights.length > 0
      ? Math.round(
          activeLights.reduce((acc, l) => acc + briToPercent(l.state.bri), 0) / activeLights.length
        )
      : 0

  const isAnyOn = group.state.any_on
  const icon = ROOM_ICONS[group.class ?? ''] ?? '💡'

  // Ouvrir la pièce (lien) et l'allumer (interrupteur) sont deux actions distinctes.
  return (
    <div className="bg-bg-card rounded-2xl pl-4 pr-2 py-3 flex items-center gap-2 hover:bg-bg-hover transition-all">
      <Link
        to={`/rooms/${group.id}`}
        className="flex items-center gap-3 flex-1 min-w-0 min-h-[44px] rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-orange"
      >
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0"
          style={{ background: isAnyOn ? '#FFB34720' : '#2E2E3F' }}
          aria-hidden="true"
        >
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-white text-sm leading-snug line-clamp-2 break-words">
            {group.name}
          </p>
          <p className="text-xs text-text-secondary mt-0.5 flex items-center gap-1.5">
            <Lightbulb size={12} className={isAnyOn ? 'text-accent-orange' : 'text-text-muted'} />
            <span>
              {isAnyOn ? `Allumé · ${avgBri} % moy.` : 'Éteint'}
              {' · '}
              {activeLights.length}/{roomLights.length} actives
              {offlineCount > 0 && ` · ${offlineCount} hors ligne`}
            </span>
          </p>
        </div>
        <ChevronRight size={16} className="text-text-muted shrink-0" aria-hidden="true" />
      </Link>

      <Switch
        checked={isAnyOn}
        onChange={(next) => toggleGroup(group.id, next)}
        label={`Éclairage ${group.name}`}
      />
    </div>
  )
}
