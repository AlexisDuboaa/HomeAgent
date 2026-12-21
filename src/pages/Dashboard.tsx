import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Search, Bell, Lightbulb, Home, Palette, RefreshCw } from 'lucide-react'
import { useHue } from '../context/HueContext'
import LightCard from '../components/LightCard'
import RoomCard from '../components/RoomCard'
import SceneCard from '../components/SceneCard'
import { briToPercent } from '../api/hue'

function getGreeting(): string {
  const h = new Date().getHours()
  if (h < 6) return 'Bonne nuit'
  if (h < 12) return 'Bonjour'
  if (h < 18) return 'Bon après-midi'
  return 'Bonsoir'
}

export default function Dashboard() {
  const { lights, groups, scenes, loading, refresh } = useHue()

  const activeLights = useMemo(
    () => lights.filter((l) => l.state.on && l.state.reachable),
    [lights]
  )
  const avgBri = useMemo(() => {
    if (activeLights.length === 0) return 0
    return Math.round(
      activeLights.reduce((acc, l) => acc + briToPercent(l.state.bri), 0) / activeLights.length
    )
  }, [activeLights])

  // Show max 3 cards on dashboard
  const featuredLights = useMemo(() => lights.slice(0, 6), [lights])
  const featuredScenes = useMemo(
    () => scenes.filter((s) => s.type === 'GroupScene' && s.group).slice(0, 5),
    [scenes]
  )

  const stats = [
    { label: 'Lampes actives', value: activeLights.length, color: '#FFB347', icon: Lightbulb },
    { label: 'Pièces', value: groups.length, color: '#60A5FA', icon: Home },
    { label: 'Scènes', value: scenes.length, color: '#A78BFA', icon: Palette },
    { label: 'Luminosité moy.', value: `${avgBri}%`, color: '#34D399', icon: Lightbulb },
  ]

  // Sur téléphone : pièces et scènes avant les statistiques et les lampes.
  // Sur ordinateur, la grille `.dashboard-grid` replace les blocs via grid-area.
  return (
    <div className="flex flex-col md:h-full md:overflow-hidden">
      {/* Top bar */}
      <header className="flex items-center justify-between gap-3 px-4 md:px-8 py-4 md:py-0 md:h-[72px] shrink-0">
        <div className="min-w-0">
          <h1 className="text-xl md:text-[22px] font-bold text-white">{getGreeting()} 👋</h1>
          <p className="text-[13px] text-text-secondary mt-0.5">
            {activeLights.length} lampes actives · {groups.length} pièces
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-2 bg-bg-card rounded-xl px-4 h-9 w-48">
            <Search size={15} className="text-text-secondary shrink-0" />
            <span className="text-sm text-text-secondary">Rechercher...</span>
          </div>
          <button
            onClick={refresh}
            disabled={loading}
            aria-label="Actualiser"
            className="w-11 h-11 md:w-9 md:h-9 bg-bg-card rounded-xl flex items-center justify-center text-text-secondary hover:text-white transition-colors"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            aria-label="Notifications"
            className="hidden md:flex w-9 h-9 bg-bg-card rounded-xl items-center justify-center text-text-secondary hover:text-white transition-colors"
          >
            <Bell size={16} />
          </button>
          <div className="hidden md:block w-9 h-9 rounded-full bg-gradient-to-br from-accent-orange to-accent-orange-dark" />
        </div>
      </header>

      {/* Scrollable body */}
      <div className="md:flex-1 md:overflow-y-auto px-4 md:px-8 pb-8">
        <div className="dashboard-grid">
          {/* Rooms */}
          <section style={{ gridArea: 'rooms' }}>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-lg text-white">Pièces</h2>
              <Link to="/rooms" className="text-[13px] text-accent-orange hover:underline py-2">
                Tout voir →
              </Link>
            </div>
            {groups.length === 0 && !loading ? (
              <p className="text-sm text-text-secondary">Aucune pièce configurée.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {groups.slice(0, 4).map((group) => (
                  <RoomCard key={group.id} group={group} />
                ))}
              </div>
            )}
          </section>

          {/* Scenes */}
          <aside style={{ gridArea: 'scenes' }} className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-lg text-white">Scènes rapides</h2>
              <Link to="/scenes" className="text-[13px] text-accent-orange hover:underline py-2">
                Tout voir →
              </Link>
            </div>
            {featuredScenes.length === 0 && !loading ? (
              <p className="text-sm text-text-secondary">Aucune scène disponible.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {featuredScenes.map((scene) => {
                  const group = groups.find((g) => g.id === scene.group)
                  return <SceneCard key={scene.id} scene={scene} group={group} />
                })}
              </div>
            )}
          </aside>

          {/* Stats */}
          <div style={{ gridArea: 'stats' }} className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
            {stats.map(({ label, value, color, icon: Icon }) => (
              <div key={label} className="bg-bg-card rounded-2xl p-4 md:p-5">
                <Icon size={18} style={{ color }} aria-hidden="true" />
                <p className="text-2xl font-bold mt-2" style={{ color }}>
                  {value}
                </p>
                <p className="text-xs text-text-secondary mt-1">{label}</p>
              </div>
            ))}
          </div>

          {/* Individual lights */}
          <section style={{ gridArea: 'lights' }} className="min-w-0">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-lg text-white">Lampes</h2>
              <Link to="/lights" className="text-[13px] text-accent-orange hover:underline py-2">
                Tout voir →
              </Link>
            </div>
            {featuredLights.length === 0 && !loading ? (
              <p className="text-sm text-text-secondary">Aucune lampe trouvée.</p>
            ) : (
              <div className="grid grid-cols-1 min-[480px]:grid-cols-2 gap-4 md:flex md:overflow-x-auto md:pb-2">
                {featuredLights.map((light) => (
                  <div key={light.id} className="md:w-[200px] md:shrink-0">
                    <LightCard light={light} />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
