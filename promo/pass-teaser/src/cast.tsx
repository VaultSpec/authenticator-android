import type { CSSProperties, ReactNode } from 'react'
import { Easing, random, useCurrentFrame } from 'remotion'
import { C, DISPLAY, FPS, ramp } from './kit'

/** The people in the launch ad: drawn, so nobody real is in it. */
type Hair = 'bun' | 'short' | 'curly' | 'long' | 'scarf' | 'beard' | 'bob' | 'fade'
interface Person { name: string; skin: string; shade: string; hair: Hair; color: string; shirt: string; glasses?: boolean }
export const CAST = {
  maya:  { name: 'Maya',  skin: '#c98a62', shade: '#b07450', hair: 'bun',   color: '#241612', shirt: '#ff5a3c' },
  leo:   { name: 'Leo',   skin: '#f0c3a0', shade: '#dba681', hair: 'curly', color: '#8a4b25', shirt: '#4f7bff', glasses: true },
  sam:   { name: 'Sam',   skin: '#e6b08a', shade: '#cf9570', hair: 'short', color: '#3b2a22', shirt: '#5f7f78' },
  noor:  { name: 'Noor',  skin: '#d9a076', shade: '#c0875f', hair: 'scarf', color: '#7a5bd6', shirt: '#3a3553' },
  kofi:  { name: 'Kofi',  skin: '#7a4a30', shade: '#643a24', hair: 'fade',  color: '#17100d', shirt: '#f0b429' },
  ines:  { name: 'Ines',  skin: '#f3cdb0', shade: '#deb292', hair: 'long',  color: '#c7763a', shirt: '#2f9e83' },
  ravi:  { name: 'Ravi',  skin: '#a9704a', shade: '#925c39', hair: 'beard', color: '#1b1311', shirt: '#d9d4cc' },
  mina:  { name: 'Mina',  skin: '#f2cfae', shade: '#ddb48f', hair: 'bob',   color: '#15131a', shirt: '#e0558a' },
} satisfies Record<string, Person>
export type Who = keyof typeof CAST
export type Mood = 'happy' | 'flat' | 'worried'

const Behind = ({ p }: { p: Person }) => {
  if (p.hair === 'bun') return <><circle cx="100" cy="30" r="21" fill={p.color} /><path d="M52 92 Q46 36 100 36 Q154 36 148 92 L148 112 H52 Z" fill={p.color} /></>
  if (p.hair === 'long') return <path d="M48 98 Q40 34 100 34 Q160 34 152 98 Q152 150 166 178 L34 178 Q48 150 48 98 Z" fill={p.color} />
  if (p.hair === 'bob') return <path d="M46 98 Q40 34 100 34 Q160 34 154 98 L157 137 Q140 146 100 146 Q60 146 43 137 Z" fill={p.color} />
  if (p.hair === 'scarf') return <path d="M44 100 Q38 28 100 28 Q162 28 156 100 Q158 154 146 178 L54 178 Q42 154 44 100 Z" fill={p.color} />
  return null
}
const Front = ({ p }: { p: Person }) => {
  switch (p.hair) {
    case 'bun': return <path d="M56 88 Q56 48 102 47 Q144 48 144 88 Q134 66 104 62 Q72 64 56 88 Z" fill={p.color} />
    case 'long': return <path d="M56 98 Q54 46 108 46 Q146 50 144 98 Q138 70 114 60 Q88 78 56 98 Z" fill={p.color} />
    case 'bob': return <path d="M55 92 Q54 46 100 46 Q146 46 145 92 Q142 78 138 76 H62 Q58 78 55 92 Z" fill={p.color} />
    case 'short': return <path d="M53 86 Q48 40 96 39 Q150 34 147 86 Q142 66 128 62 Q92 72 66 60 Q56 68 53 86 Z" fill={p.color} />
    case 'fade': return <path d="M54 82 Q54 42 100 42 Q146 42 146 82 Q142 62 100 60 Q58 62 54 82 Z" fill={p.color} />
    case 'beard': return <><path d="M53 86 Q50 40 100 40 Q150 40 147 86 Q140 62 112 62 Q74 62 53 86 Z" fill={p.color} />
      <path d="M55 102 Q57 150 100 153 Q143 150 145 102 Q138 118 120 117 Q100 111 80 117 Q62 118 55 102 Z" fill={p.color} /></>
    case 'curly': return <>{[[58, 72, 15], [66, 54, 17], [84, 43, 18], [104, 40, 18], [124, 46, 18], [139, 60, 16], [145, 77, 12], [98, 53, 16], [118, 57, 13], [80, 58, 13]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={p.color} />)}</>
    case 'scarf': return <path fillRule="evenodd" d="M46 100 Q40 30 100 30 Q160 30 154 100 Q150 158 100 164 Q50 158 46 100 Z M61 100 Q63 144 100 147 Q137 144 139 100 Q137 62 100 61 Q63 62 61 100 Z" fill={p.color} />
  }
}

/** Head and shoulders. They breathe, blink and look around a little. */
export const Avatar = ({ who, size = 300, mood = 'happy', gray = 0, look = 0, style }: {
  who: Who; size?: number; mood?: Mood; gray?: number; /** -1 left to 1 right */ look?: number; style?: CSSProperties
}) => {
  const frame = useCurrentFrame()
  const p: Person = CAST[who]
  const t = frame / FPS + random(who) * 9
  const blink = (t % 3.1) < 0.12 ? 0.12 : 1
  const bob = Math.sin(t * 1.9) * 1.6
  const gx = look * 4 + Math.sin(t * 0.6) * 1.2
  const brow = mood === 'worried' ? 5 : 0
  return (
    <svg width={size} height={size * 1.05} viewBox="0 0 200 210" style={{ overflow: 'visible', filter: gray ? `grayscale(${gray})` : undefined, ...style }}>
      <g transform={`translate(0 ${bob})`}>
        <Behind p={p} />
        <path d="M22 212 Q22 166 74 158 L126 158 Q178 166 178 212 Z" fill={p.shirt} />
        <path d="M82 136 V162 Q100 180 118 162 V136 Z" fill={p.hair === 'scarf' ? p.color : p.shade} />
        <g transform={`translate(${gx * 0.5} 0) rotate(${Math.sin(t * 0.8) * 1.6} 100 140)`}>
          {p.hair !== 'scarf' ? <><circle cx="54" cy="101" r="9" fill={p.shade} /><circle cx="146" cy="101" r="9" fill={p.shade} /></> : null}
          <path d="M55 92 Q55 50 100 50 Q145 50 145 92 Q145 148 100 150 Q55 148 55 92 Z" fill={p.skin} />
          <Front p={p} />
          {[80, 120].map((x, i) => <g key={x}>
            <ellipse cx={x + gx} cy="99" rx="5" ry={6 * blink} fill="#1d1412" />
            <path d={i ? `M${x - 9} ${86 - brow} Q${x} ${82 - brow * 0.3} ${x + 10} ${87 + brow * 0.4}` : `M${x - 10} ${87 + brow * 0.4} Q${x} ${82 - brow * 0.3} ${x + 9} ${86 - brow}`}
              fill="none" stroke={p.hair === 'scarf' ? '#2a1c17' : p.color} strokeWidth="4" strokeLinecap="round" />
          </g>)}
          {p.glasses ? <g fill="rgba(255,255,255,.1)" stroke="#20242e" strokeWidth="3.4"><circle cx={80 + gx * 0.4} cy="99" r="14.5" /><circle cx={120 + gx * 0.4} cy="99" r="14.5" /><path d={`M${94.5 + gx * 0.4} 98 h11`} /></g> : null}
          <path d={`M${100 + gx * 0.6} 103 q4 9 -3 11`} fill="none" stroke={p.shade} strokeWidth="3.4" strokeLinecap="round" />
          {mood === 'happy' ? <path d="M85 124 Q100 140 115 124 Z" fill="#fff" stroke="#8c3b33" strokeWidth="2" strokeLinejoin="round" />
            : mood === 'flat' ? <path d="M88 129 H112" stroke="#7c3a32" strokeWidth="4" strokeLinecap="round" />
            : <path d="M87 133 Q100 122 113 133" fill="none" stroke="#7c3a32" strokeWidth="4" strokeLinecap="round" />}
        </g>
      </g>
    </svg>
  )
}

/** The same person in a round frame, for chats and lists. */
export const Face = ({ who, size = 90, mood, gray, ring = 'rgba(255,255,255,.16)', style }: { who: Who; size?: number; mood?: Mood; gray?: number; ring?: string; style?: CSSProperties }) => (
  <div style={{ width: size, height: size, borderRadius: size, overflow: 'hidden', background: 'linear-gradient(160deg,#3a4256,#20242f)', boxShadow: `0 0 0 ${Math.max(2, size * 0.03)}px ${ring}`, flex: 'none', ...style }}>
    <Avatar who={who} size={size * 1.04} mood={mood} gray={gray} style={{ marginLeft: -size * 0.02, marginTop: -size * 0.02 }} />
  </div>
)

export const NameTag = ({ children, at, bad = false, size = 32, style }: { children: ReactNode; at: number; bad?: boolean; size?: number; style?: CSSProperties }) => {
  const p = ramp(useCurrentFrame(), at, at + 0.4, Easing.bezier(0.34, 1.56, 0.64, 1))
  return <div style={{ opacity: Math.min(1, p * 1.5), transform: `scale(${0.7 + p * 0.3})`, fontFamily: DISPLAY, fontWeight: 700, fontSize: size, color: C.text, whiteSpace: 'nowrap',
    padding: '0.35em 0.9em', borderRadius: 999, background: bad ? '#c22a3c' : 'rgba(18,20,28,.86)', border: `1px solid ${bad ? 'rgba(255,255,255,.25)' : 'rgba(255,255,255,.2)'}`, ...style }}>{children}</div>
}

const PATHS = {
  lock: 'M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z', open: 'M7 11V8a5 5 0 0 1 9.6-2M5 11h14v10H5z',
  password: 'M3 8h18v8H3zM7.5 12h.01M12 12h.01M16.5 12h.01', passkey: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2.5 20a6.5 6.5 0 0 1 10-5.5M17.5 15.5a3 3 0 1 0-1 0V21l1.5-1.4M17 9.6h.01',
  card: 'M3 5h18v14H3zM3 10h18M7 15h4', note: 'M5 3h10l4 4v14H5zM9 11h6M9 15h6', code: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.5 2',
} as const
export const Icon = ({ name, size = 32, color = 'currentColor' }: { name: keyof typeof PATHS; size?: number; color?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}><path d={PATHS[name]} /></svg>
)
