import { Link } from 'one'
import '../components/App.css'
import '../components/Landing.css'
import { pageStyle, primaryButton } from '../components/ui'

const shots = [
  { src: '/screenshots/timeline.png', alt: 'Receipts timeline grouped by date' },
  { src: '/screenshots/new.png', alt: 'New receipt form with photo upload' },
  { src: '/screenshots/detail.png', alt: 'Receipt detail with photo and totals' },
]

export default function WelcomePage() {
  return (
    <main
      style={{
        ...pageStyle,
        paddingBottom: 'calc(32px + env(safe-area-inset-bottom, 0px))',
        paddingInline: 20,
      }}
    >
      <header
        className="landing-hero"
        style={{
          display: 'grid',
          gap: 14,
          paddingTop: 28,
          maxWidth: 720,
          marginInline: 'auto',
        }}
      >
        <img src="/favicon.svg" alt="" width={56} height={56} />
        <p style={{ margin: 0, letterSpacing: 1.4, fontSize: 12, fontWeight: 700 }}>RECEIPTS</p>
        <h1 style={{ margin: 0, fontSize: 40, lineHeight: '44px' }}>Photograph a receipt. Find it later.</h1>
        <p className="landing-copy" style={{ margin: 0, fontSize: 18, lineHeight: '26px', opacity: 0.82 }}>
          A phone-first timeline for paper receipts. Capture from the camera, keep the photo, and browse
          purchases by day.
        </p>
        <Link href="/" style={{ ...primaryButton, textDecoration: 'none', display: 'inline-grid', placeItems: 'center', justifySelf: 'start' }}>
          Open the app
        </Link>
      </header>

      <section
        className="landing-gallery"
        style={{
          marginTop: 36,
          maxWidth: 720,
          marginInline: 'auto',
          display: 'grid',
          gap: 18,
        }}
      >
        <div
          className="landing-phone"
          style={{
            width: 'min(100%, 320px)',
            marginInline: 'auto',
            borderRadius: 28,
            overflow: 'hidden',
            borderWidth: 8,
            borderStyle: 'solid',
            borderColor: 'light-dark(#1c2a26, #0d1211)',
            backgroundColor: '#0d1211',
          }}
        >
          <div style={{ overflow: 'hidden' }}>
            <div className="landing-track">
              {shots.map((shot) => (
                <img key={shot.src} src={shot.src} alt={shot.alt} />
              ))}
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gap: 16 }}>
          {shots.map((shot) => (
            <figure key={shot.src} style={{ margin: 0, display: 'grid', gap: 8 }}>
              <img
                src={shot.src}
                alt={shot.alt}
                style={{ width: '100%', borderRadius: 18, backgroundColor: 'light-dark(#efe6d4, #1c2421)' }}
              />
              <figcaption style={{ opacity: 0.72 }}>{shot.alt}</figcaption>
            </figure>
          ))}
        </div>
      </section>
    </main>
  )
}
