import { useState } from 'react'

interface Props {
  /** Valeur courante en %, telle que connue du pont. */
  value: number
  min?: number
  label: string
  color?: string
  disabled?: boolean
  onCommit: (value: number) => void
}

const COMMIT_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown']

/**
 * Curseur de luminosité. La commande n'est envoyée qu'au relâchement (souris,
 * tactile ou clavier) et seulement si la valeur a changé : donner le focus ou
 * tabuler sur le curseur n'envoie jamais rien.
 */
export default function BrightnessSlider({
  value,
  min = 0,
  label,
  color = '#FFB347',
  disabled,
  onCommit,
}: Props) {
  const [local, setLocal] = useState(value)
  const [committed, setCommitted] = useState(value)
  const [prevValue, setPrevValue] = useState(value)

  // Resynchronise sur une valeur venue du pont (sondage, optimisme) sans écraser un geste en cours.
  if (value !== prevValue) {
    setPrevValue(value)
    setLocal(value)
    setCommitted(value)
  }

  const commit = (next: number) => {
    if (next === committed) return
    setCommitted(next)
    onCommit(next)
  }

  return (
    <input
      type="range"
      min={min}
      max={100}
      value={local}
      disabled={disabled}
      aria-label={label}
      aria-valuetext={`${local} %`}
      onChange={(e) => setLocal(Number(e.target.value))}
      onPointerUp={(e) => commit(Number(e.currentTarget.value))}
      onKeyUp={(e) => {
        if (COMMIT_KEYS.includes(e.key)) commit(Number(e.currentTarget.value))
      }}
      className="w-full"
      style={
        {
          '--fill': `${local}%`,
          '--track': color,
          opacity: disabled ? 0.4 : 1,
        } as React.CSSProperties
      }
    />
  )
}
