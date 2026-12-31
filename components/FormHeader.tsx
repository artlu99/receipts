import { Link } from 'one'
import { wordmarkButton } from './ui'

type FormHeaderProps = {
  title: string
  closeHref?: '/'
  submitLabel?: string
  busy?: boolean
}

export function FormHeader({ title, closeHref = '/', submitLabel, busy }: FormHeaderProps) {
  return (
    <header
      style={{
        display: 'grid',
        gridTemplateColumns: '44px minmax(0, 1fr) 44px',
        alignItems: 'center',
        gap: 8,
        paddingBlock: 8,
        width: '100%',
        minWidth: 0,
      }}
    >
      <Link href={closeHref} aria-label="Back to timeline" style={wordmarkButton}>
        <CloseMark />
      </Link>
      <h1 style={{ margin: 0, fontSize: 22, textAlign: 'center', minWidth: 0 }}>{title}</h1>
      {submitLabel ? (
        <button
          type="submit"
          disabled={busy}
          aria-label={busy ? 'Saving…' : submitLabel}
          style={{
            ...wordmarkButton,
            opacity: busy ? 0.45 : 1,
            color: 'light-dark(#178a45, #3dcc72)',
          }}
        >
          <CheckMark />
        </button>
      ) : (
        <span />
      )}
    </header>
  )
}

function CloseMark() {
  return (
    <svg
      width={22}
      height={22}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      style={{ width: 22, height: 22, display: 'block' }}
    >
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </svg>
  )
}

function CheckMark() {
  return (
    <svg
      width={30}
      height={30}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={4.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ width: 30, height: 30, display: 'block' }}
    >
      <path d="M4.5 12.6l5.4 5.4L19.6 6.4" />
    </svg>
  )
}
