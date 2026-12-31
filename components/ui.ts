export const pageStyle = {
  colorScheme: 'light dark',
  color: 'light-dark(#1c2a26, #f4efe4)',
  backgroundColor: 'light-dark(#f6f1e7, #121816)',
  fontFamily: 'system-ui',
  minHeight: '100vh',
  width: '100%',
  maxWidth: '100%',
  overflowX: 'hidden',
  boxSizing: 'border-box',
  paddingTop: 'env(safe-area-inset-top, 0px)',
  paddingBottom: 'calc(88px + env(safe-area-inset-bottom, 0px))',
} satisfies One.CSSProperties

export const cardStyle = {
  display: 'grid',
  gap: 8,
  padding: 14,
  borderRadius: 18,
  backgroundColor: 'light-dark(#fffaf1, #1c2421)',
  borderWidth: 1,
  borderStyle: 'solid',
  borderColor: 'light-dark(#e4d8c4, #2c3834)',
} satisfies One.CSSProperties

export const fieldStyle = {
  display: 'grid',
  gap: 6,
} satisfies One.CSSProperties

export const inputStyle = {
  minHeight: 44,
  width: '100%',
  minWidth: 0,
  boxSizing: 'border-box',
  borderRadius: 12,
  borderWidth: 1,
  borderStyle: 'solid',
  borderColor: 'light-dark(#d8cbb6, #3a4742)',
  backgroundColor: 'light-dark(#fff, #151c1a)',
  color: 'inherit',
  padding: '10px 12px',
} satisfies One.CSSProperties

export const primaryButton = {
  minHeight: 48,
  borderWidth: 0,
  borderRadius: 16,
  padding: '12px 16px',
  fontWeight: 700,
  backgroundColor: '#c45c36',
  color: '#fffaf1',
} satisfies One.CSSProperties

export const wordmarkButton = {
  minWidth: 44,
  minHeight: 44,
  display: 'grid',
  placeItems: 'center',
  borderWidth: 0,
  borderStyle: 'solid',
  padding: 0,
  backgroundColor: 'transparent',
  color: 'inherit',
  appearance: 'none',
  textDecoration: 'none',
  cursor: 'pointer',
} satisfies One.CSSProperties
