import { Lightbulb } from 'lucide-react'
import type { HueLight } from '../types/hue'
import { useHue } from '../context/HueContext'
import { briToPercent, hueStateToColor } from '../api/hue'
import Switch from './Switch'
import BrightnessSlider from './BrightnessSlider'

interface Props {
  light: HueLight
}

export default function LightCard({ light }: Props) {
  const { toggleLight, setLightBrightness } = useHue()
  const color = hueStateToColor(light)
  const isOn = light.state.on && light.state.reachable
  const bri = briToPercent(light.state.bri)

  if (!light.state.reachable) {
    return (
      <div className="relative bg-bg-card rounded-3xl p-5 flex flex-col gap-3 w-full opacity-60">
        <div className="flex items-center justify-between gap-2">
          <Lightbulb size={28} className="text-text-muted" aria-hidden="true" />
          <span className="text-xs text-text-secondary bg-white/10 px-2 py-0.5 rounded-full">
            Hors ligne
          </span>
        </div>
        <div className="mt-3 min-w-0">
          <p className="font-bold text-white break-words line-clamp-2">{light.name}</p>
          <p className="text-xs text-text-secondary mt-0.5 break-words">
            {light.roomName || 'Non assigné'}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div
      className="relative rounded-3xl p-5 flex flex-col gap-3 w-full transition-all"
      style={{
        background: '#1C1C2A',
        boxShadow: isOn
          ? `0 4px 32px -8px ${color}70, 0 0 0 1px ${color}25`
          : '0 0 0 1px #ffffff08',
      }}
    >
      {/* Color wash — tinted background reflecting bulb color */}
      {isOn && (
        <div
          className="absolute inset-0 rounded-3xl pointer-events-none"
          style={{
            background: `radial-gradient(ellipse at 25% 20%, ${color}40 0%, ${color}08 55%, transparent 80%)`,
          }}
        />
      )}

      {/* Top row */}
      <div className="flex items-center justify-between relative">
        <div
          className="w-8 h-8 rounded-xl flex items-center justify-center"
          style={{ background: isOn ? `${color}30` : '#2E2E3F' }}
        >
          <Lightbulb size={18} style={{ color: isOn ? color : '#555566' }} aria-hidden="true" />
        </div>

        <Switch
          checked={isOn}
          onChange={(next) => toggleLight(light.id, next)}
          label={`Lampe ${light.name}`}
          color={color}
        />
      </div>

      {/* Info */}
      <div className="mt-1 relative min-w-0">
        <p className="font-bold text-white text-[15px] leading-tight break-words line-clamp-2">
          {light.name}
        </p>
        <p className="text-xs text-text-secondary mt-0.5 break-words">
          {light.roomName || 'Non assigné'}
        </p>
      </div>

      {/* Brightness */}
      <div className="flex flex-col relative">
        <div className="flex items-center justify-between">
          <span className="text-xs text-text-secondary">{isOn ? 'Allumée' : 'Éteinte'}</span>
          <span className="text-xs font-semibold" style={{ color: isOn ? color : '#888899' }}>
            {isOn ? `${bri} %` : '—'}
          </span>
        </div>
        <BrightnessSlider
          value={isOn ? bri : 0}
          disabled={!isOn}
          label={`Luminosité ${light.name}`}
          color={color}
          onCommit={(val) => setLightBrightness(light.id, val)}
        />
      </div>
    </div>
  )
}
