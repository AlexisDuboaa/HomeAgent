interface Props {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  color?: string
  disabled?: boolean
}

/** Interrupteur accessible : zone tactile de 44 px, état exposé via role="switch". */
export default function Switch({ checked, onChange, label, color = '#FFB347', disabled }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="flex items-center justify-center w-14 h-11 shrink-0 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-orange"
    >
      <span
        className="relative block w-11 h-6 rounded-full transition-all"
        style={{ background: checked ? color : '#2E2E3F' }}
      >
        <span
          className="absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all"
          style={{ left: checked ? 'calc(100% - 20px)' : '4px' }}
        />
      </span>
    </button>
  )
}
