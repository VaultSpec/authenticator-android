import type { CSSProperties, ReactNode } from 'react'
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { C, DISPLAY, FPS, MONO, Mark, Shell, Stage, gradientText, ramp, sec, useFonts } from './kit'
import VO from '../public/vo/pq.json'

/**
 * "What is post-quantum encryption?" An explainer, every picture drawn. Narration: `python3 narrate.py pq`.
 * Scenes follow the narration: each starts a moment before its line, and its animations are cued to spoken words.
 */

type Line = keyof typeof VO
const ORDER: Line[] = ['open', 'today', 'quantum', 'shor', 'harvest', 'pq', 'lattice', 'nist', 'hybrid', 'pass', 'outro']
const say = (name: Line) => VO[name]
const norm = (w: string) => w.toLowerCase().replace(/[.,:!?’']/g, '').replace(/s$/, '')
/** When [word] is spoken in [name], seconds from the line's start. */
const wordAt = (name: Line, word: string) => say(name).words.find((w) => norm(w.w) === norm(word))?.start ?? 0

// Scene timing (seconds, absolute): narration lines one after another, with a breath between
const GAP: Partial<Record<Line, number>> = { open: 0.55, shor: 0.9, harvest: 0.9, lattice: 0.8, hybrid: 0.8, pass: 1.0 }
const S = {} as Record<Line, { at: number; dur: number; vo: number }>
{
  let t = 0.7
  ORDER.forEach((n) => { S[n] = { vo: t, at: t - 0.45, dur: 0 }; t += say(n).duration + (GAP[n] ?? 0.7) })
  ORDER.forEach((n, i) => { const next = ORDER[i + 1]; S[n].dur = next ? S[next].at - S[n].at + 0.35 : say(n).duration + 5.5 })
  S.open.at = 0
  S.open.dur += 0.25
  // "Visit vaultspec.me" is said over the outro, after "VaultSpec Pass"
  S.visit = { at: S.outro.at, dur: 0, vo: S.outro.vo + say('outro').duration + 0.45 }
  S.outro.dur = S.visit.vo + say('visit').duration + 3.6 - S.outro.at
}
export const PQ_TOTAL = S.outro.at + S.outro.dur
/** The music's big hit (32.0s into the track) lands on "VaultSpec" in the last line. */
const HIT = S.outro.vo + wordAt('outro', 'vaultspec')

const useVertical = () => { const { width, height } = useVideoConfig(); return height > width }
/** Seconds into the current scene at which [word] of the scene's line is spoken. */
const cue = (name: Line, word: string) => S[name].vo - S[name].at + wordAt(name, word)
const lineStart = (name: Line) => S[name].vo - S[name].at

const Scene = ({ name, children }: { name: Line; children: ReactNode }) => (
  <Sequence name={name} from={sec(S[name].at)} durationInFrames={sec(S[name].dur)}>
    <Shell dur={S[name].dur} inDur={name === 'open' ? 0.8 : 0.5}><Stage><Canvas>{children}</Canvas></Stage></Shell>
  </Sequence>
)

/**
 * The drawing area: 1920×860 at the top of a 16:9 frame (captions below); in 9:16 the same drawing, scaled, in the
 * upper middle.
 */
const Canvas = ({ children }: { children: ReactNode }) => {
  const V = useVertical()
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: '50%', top: V ? 330 : 0, width: 1920, height: 860, marginLeft: -960,
        transform: V ? 'scale(0.74)' : undefined, transformOrigin: '50% 0' }}>
        {children}
      </div>
    </AbsoluteFill>
  )
}

const Abs = ({ x, y, children, style }: { x: number; y: number; children: ReactNode; style?: CSSProperties }) => (
  <div style={{ position: 'absolute', left: x, top: y, width: 'max-content', transform: 'translate(-50%, -50%)', ...style }}>{children}</div>
)

/** Fades and lifts in at [at] (scene seconds). */
const In = ({ at, children, dy = 30, dur = 0.6, style }: { at: number; children: ReactNode; dy?: number; dur?: number; style?: CSSProperties }) => {
  const p = ramp(useCurrentFrame(), at, at + dur)
  return <div style={{ opacity: p, transform: `translateY(${(1 - p) * dy}px)`, filter: `blur(${(1 - p) * 10}px)`, ...style }}>{children}</div>
}

const Label = ({ children, size = 30, color = C.muted, weight = 650, style }: { children: ReactNode; size?: number; color?: string; weight?: number; style?: CSSProperties }) => (
  <div style={{ fontFamily: DISPLAY, fontWeight: weight, fontSize: size, color, letterSpacing: '-0.01em', whiteSpace: 'nowrap', ...style }}>{children}</div>
)

const Chip = ({ children, accent = false, size = 26 }: { children: ReactNode; accent?: boolean; size?: number }) => (
  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, padding: `${size * 0.35}px ${size * 0.75}px`, borderRadius: 999,
    fontFamily: DISPLAY, fontWeight: 700, fontSize: size, color: accent ? '#fff' : C.text, whiteSpace: 'nowrap',
    background: accent ? C.gradient : 'rgba(30,30,36,.94)', border: accent ? 'none' : '1px solid rgba(255,255,255,.12)' }}>{children}</div>
)

const Card = ({ children, width, height, style }: { children: ReactNode; width: number; height?: number; style?: CSSProperties }) => (
  <div style={{ width, height, borderRadius: 32, padding: 40, boxSizing: 'border-box', background: 'rgba(22,22,27,.88)',
    border: '1px solid rgba(255,255,255,.09)', boxShadow: '0 40px 80px -30px rgba(0,0,0,.8)', ...style }}>{children}</div>
)

/** A padlock. [open] 0→1 lifts the shackle; [broken] tints it red with a crack. */
const Lock = ({ size, open = 0, color = C.text, gradient = false, broken = 0, glow = 0 }: {
  size: number; open?: number; color?: string; gradient?: boolean; broken?: number; glow?: number
}) => {
  const id = `g${Math.round(size)}${gradient ? 'g' : ''}`
  const fill = broken > 0 ? `rgba(239,68,68,${0.25 + broken * 0.6})` : gradient ? `url(#${id})` : color
  return (
    <svg width={size} height={size * 1.15} viewBox="0 0 100 115" style={{ overflow: 'visible', filter: glow ? `drop-shadow(0 0 ${glow * 40}px rgba(255,75,31,.55))` : undefined }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff5a26" /><stop offset="1" stopColor="#ff2d78" /></linearGradient>
      </defs>
      <path d="M28 52 V34 a22 22 0 0 1 44 0 V52" fill="none" stroke={broken > 0 ? '#ef4444' : gradient ? `url(#${id})` : color} strokeWidth={10} strokeLinecap="round"
        transform={`translate(${open * 14} ${-open * 16}) rotate(${open * 18} 72 52)`} />
      <rect x={12} y={48} width={76} height={62} rx={14} fill={fill} />
      <circle cx={50} cy={74} r={7} fill={C.ink} /><rect x={46.5} y={76} width={7} height={16} rx={3.5} fill={C.ink} />
      {broken > 0 && <path d="M40 48 L52 66 L44 78 L58 96 L54 110" fill="none" stroke={C.ink} strokeWidth={4} strokeLinejoin="round"
        strokeDasharray={120} strokeDashoffset={120 * (1 - broken)} />}
    </svg>
  )
}

const DIGITS = (seed: string, n: number) => Array.from({ length: n }, (_, i) => Math.floor(random(`${seed}-${i}`) * 10)).join('')
const BIG = DIGITS('rsa', 96)
const comma = (n: number) => Math.floor(n).toLocaleString('en-US')

// ─── 1. Everything you keep online is locked with math. ─────────────────────

const PLAIN = ['password: correct-horse-battery', 'Meet at 7. Bring the documents.', 'Card 4929 •••• •••• 6411', 'ssh-ed25519 AAAAC3Nza… you@laptop',
  'Your code is 482 913', 'Dear Sam, the results are in…']
const GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz0123456789+/=#$%&'

const OpenScene = () => {
  const frame = useCurrentFrame()
  const t = frame / FPS
  const lock = cue('open', 'locked')
  const shut = ramp(frame, lock - 0.1, lock + 0.35, Easing.out(Easing.back(2)))
  return (
    <>
      {PLAIN.map((row, i) => {
        const y = 110 + i * 120
        const drift = ((t * (24 + i * 7)) % 400) - 200
        const k = interpolate(t, [lock + i * 0.08, lock + 0.9 + i * 0.08], [0, row.length], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
        const text = row.split('').map((c, j) => j < k && c !== ' ' ? GLYPHS[Math.floor(random(`o${i}-${j}-${Math.floor(frame / 3)}`) * GLYPHS.length)] : c).join('')
        return (
          <div key={i} style={{ position: 'absolute', top: y, left: (i % 2 ? 1060 : 120) + drift * (i % 2 ? -1 : 1), fontFamily: MONO, fontSize: 34,
            color: k > 0 ? 'rgba(255,120,80,.42)' : 'rgba(245,245,247,.55)', whiteSpace: 'pre', opacity: ramp(frame, 0.2 + i * 0.12, 0.9 + i * 0.12) }}>{text}</div>
        )
      })}
      <Abs x={960} y={400}>
        <In at={0.3} dy={40}>
          <div style={{ padding: 60, borderRadius: 999, background: 'radial-gradient(closest-side, rgba(11,11,14,.95), rgba(11,11,14,.6) 70%, transparent)' }}>
            <Lock size={230} open={1 - shut} gradient glow={shut} />
          </div>
        </In>
      </Abs>
      <Abs x={960} y={720}><In at={cue('open', 'math')}><Label size={40} color={C.text} style={{ fontFamily: MONO }}>c = mᵉ mod n</Label></In></Abs>
    </>
  )
}

// ─── 2. Today's locks: RSA and elliptic curves, billions of years. ──────────

const curve = (() => {
  // y² = x³ − x + 1, drawn in a 520×300 box
  const pts: string[] = []
  const map = (x: number, y: number) => `${(x + 1.45) * 150},${150 - y * 52}`
  const xs = Array.from({ length: 160 }, (_, i) => -1.3247 + i * 0.022)
  for (const x of xs) pts.push(map(x, Math.sqrt(Math.max(0, x ** 3 - x + 1))))
  const lower = xs.slice().reverse().map((x) => map(x, -Math.sqrt(Math.max(0, x ** 3 - x + 1))))
  return `M${[...lower, ...pts].join(' L')}`
})()

const TodayScene = () => {
  const frame = useCurrentFrame()
  const rsa = cue('today', 'rsa')
  const ecc = cue('today', 'elliptic')
  const clock = cue('today', 'ordinary')
  const years = interpolate(frame / FPS, [clock, cue('today', 'billion') + 0.4], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.exp) })
  const draw = ramp(frame, ecc, ecc + 1.6, Easing.inOut(Easing.cubic))
  const V = useVertical()
  return (
    <>
      <Abs x={V ? 960 : 560} y={V ? 250 : 330}>
        <In at={rsa - 0.15}>
          <Card width={760} height={470}>
            <Label size={52} color={C.text} weight={800}>RSA</Label>
            <Label size={26}>Hard because: factoring a huge number</Label>
            <div style={{ fontFamily: MONO, fontSize: 31, color: '#d4d4d8', lineHeight: 1.45, marginTop: 26, wordBreak: 'break-all' }}>
              n = {BIG.slice(0, 60)}…
            </div>
            <div style={{ fontFamily: MONO, fontSize: 40, marginTop: 18, color: C.text }}>= p × q <span style={gradientText}>?</span></div>
          </Card>
        </In>
      </Abs>
      <Abs x={V ? 960 : 1360} y={V ? 760 : 330}>
        <In at={ecc - 0.15}>
          <Card width={700} height={470}>
            <Label size={52} color={C.text} weight={800}>Elliptic curves</Label>
            <Label size={26}>Hard because: undoing k · P</Label>
            <svg width={620} height={300} viewBox="0 0 620 300" style={{ marginTop: 14 }}>
              <line x1={0} y1={150} x2={620} y2={150} stroke="rgba(255,255,255,.12)" />
              <path d={curve} fill="none" stroke="url(#cg)" strokeWidth={5} strokeDasharray={2000} strokeDashoffset={2000 * (1 - draw)} strokeLinecap="round" />
              <defs><linearGradient id="cg"><stop offset="0" stopColor="#ff5a26" /><stop offset="1" stopColor="#ff2d78" /></linearGradient></defs>
              {[0.15, 0.42, 0.66, 0.9].map((p, i) => {
                const q = ramp(frame, ecc + 0.9 + i * 0.22, ecc + 1.2 + i * 0.22)
                const x = -1.0 + p * 2.6
                const y = (i % 2 ? -1 : 1) * Math.sqrt(Math.max(0, x ** 3 - x + 1))
                return <circle key={i} cx={(x + 1.45) * 150} cy={150 - y * 52} r={9 * q} fill={C.text} />
              })}
            </svg>
          </Card>
        </In>
      </Abs>
      <Abs x={960} y={V ? 1170 : 720}>
        <In at={clock - 0.2}>
          <div style={{ display: 'flex', flexDirection: V ? 'column' : 'row', alignItems: V ? 'center' : 'baseline', gap: V ? 4 : 26 }}>
            <Label size={32}>Ordinary computer, time to break:</Label>
            <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 64, color: C.text, fontVariantNumeric: 'tabular-nums', minWidth: 560, textAlign: V ? 'center' : 'left' }}>
              {years < 1 ? `${comma(10 ** (years * 9.3))} years` : <span style={gradientText}>billions of years</span>}
            </div>
          </div>
        </In>
      </Abs>
    </>
  )
}

// ─── 3. Quantum computers: superposition and interference. ──────────────────

const Qubit = ({ x, y, phase, size = 120 }: { x: number; y: number; phase: number; size?: number }) => {
  const t = useCurrentFrame() / FPS
  const a = t * 2.2 + phase
  const tip = { x: Math.cos(a) * size * 0.4, y: -Math.abs(Math.sin(a * 0.7 + phase)) * size * 0.38 + Math.sin(a) * size * 0.08 }
  return (
    <svg width={size} height={size} viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`} style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, overflow: 'visible' }}>
      <circle r={size * 0.45} fill="url(#qb)" stroke="rgba(255,255,255,.25)" />
      <ellipse rx={size * 0.45} ry={size * 0.13} fill="none" stroke="rgba(255,255,255,.22)" strokeDasharray="4 6" />
      <line x1={0} y1={0} x2={tip.x} y2={tip.y} stroke="#fff" strokeWidth={4} strokeLinecap="round" />
      <circle cx={tip.x} cy={tip.y} r={7} fill="#ff5a26" />
      <defs><radialGradient id="qb" cx="35%" cy="30%"><stop offset="0" stopColor="rgba(255,120,90,.55)" /><stop offset="1" stopColor="rgba(255,45,120,.10)" /></radialGradient></defs>
    </svg>
  )
}

const QuantumScene = () => {
  const frame = useCurrentFrame()
  const t = frame / FPS
  const sup = cue('quantum', 'superposition')
  const inter = cue('quantum', 'interference')
  // Waves that line up into one peak as interference kicks in
  const align = ramp(frame, inter, inter + 2.2, Easing.inOut(Easing.cubic))
  const waves = [1.0, 1.7, 2.6, 3.3, 4.1]
  const path = (fn: (x: number) => number) => `M${Array.from({ length: 241 }, (_, i) => `${i * 5},${fn(i * 5)}`).join(' L')}`
  const each = (k: number, x: number) => Math.cos(((x - 600) / 1200) * Math.PI * 2 * waves[k] + (1 - align) * (t * (1 + k * 0.6) + k * 2.1))
  const sum = (x: number) => waves.reduce((s, _, k) => s + each(k, x), 0) / waves.length
  return (
    <>
      {Array.from({ length: 7 }, (_, i) => (
        <In key={i} at={0.2 + i * 0.1} style={{ position: 'absolute', inset: 0 }}>
          <Qubit x={420 + i * 180} y={230} phase={i * 1.3} />
        </In>
      ))}
      <svg width={1920} height={860} style={{ position: 'absolute', inset: 0 }}>
        {Array.from({ length: 6 }, (_, i) => <line key={i} x1={420 + i * 180 + 60} y1={230} x2={420 + (i + 1) * 180 - 60} y2={230}
          stroke="rgba(255,255,255,.18)" strokeWidth={3} strokeDasharray="6 8" strokeDashoffset={-t * 30} />)}
        <g transform="translate(360 560)" opacity={ramp(frame, sup - 0.2, sup + 0.6)}>
          {waves.map((_, k) => <path key={k} d={path((x) => each(k, x) * 60)} fill="none" stroke="rgba(255,255,255,.16)" strokeWidth={2.5} />)}
          <path d={path((x) => -(Math.max(0, sum(x)) ** 3) * 190 * align + sum(x) * 60 * (1 - align))} fill="none" stroke="url(#wg)" strokeWidth={6}
            opacity={ramp(frame, inter - 0.2, inter + 0.4)} strokeLinecap="round" />
          <defs><linearGradient id="wg"><stop offset="0" stopColor="#ff5a26" /><stop offset="1" stopColor="#ff2d78" /></linearGradient></defs>
        </g>
      </svg>
      <Abs x={500} y={380}><In at={sup}><Chip>Superposition</Chip></In></Abs>
      <Abs x={1420} y={380}><In at={inter}><Chip accent>Interference</Chip></In></Abs>
      <Abs x={960} y={790}><In at={cue('quantum', 'hidden')}><Label size={30}>Wrong answers cancel out. The right one stands out.</Label></In></Abs>
    </>
  )
}

// ─── 4. Shor, 1994: not billions of years. Days. ────────────────────────────

const ShorScene = () => {
  const frame = useCurrentFrame()
  const brk = cue('shor', 'break')
  const not = cue('shor', 'not')
  const days = cue('shor', 'days')
  const split = ramp(frame, brk, brk + 1.0, Easing.inOut(Easing.cubic))
  const sweep = ramp(frame, brk - 0.5, brk + 0.5, Easing.inOut(Easing.quad))
  const strike = ramp(frame, not + 0.1, not + 0.6)
  const p = `${BIG.slice(0, 26)}…`, q = `${BIG.slice(48, 74)}…`
  return (
    <>
      <Abs x={960} y={110}><In at={cue('shor', '1994')}><Chip accent size={30}>1994 · Peter Shor</Chip></In></Abs>
      <Abs x={960} y={290}>
        <In at={0.2}>
          <Lock size={110} open={ramp(frame, brk + 0.2, brk + 0.7, Easing.out(Easing.back(2)))} broken={ramp(frame, brk + 0.1, brk + 0.6)} />
        </In>
      </Abs>
      <div style={{ position: 'absolute', top: 430, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 30 * split + 6,
        fontFamily: MONO, fontSize: 30, color: '#d4d4d8' }}>
        <div style={{ transform: `translateX(${-split * 60}px)`, textAlign: 'right' }}>
          {split > 0.5 && <div style={{ ...gradientText, fontFamily: DISPLAY, fontWeight: 800, fontSize: 40 }}>p</div>}{p}
        </div>
        <div style={{ opacity: split, fontSize: 50, color: C.text }}>×</div>
        <div style={{ transform: `translateX(${split * 60}px)` }}>
          {split > 0.5 && <div style={{ ...gradientText, fontFamily: DISPLAY, fontWeight: 800, fontSize: 40 }}>q</div>}{q}
        </div>
      </div>
      <div style={{ position: 'absolute', top: 400, height: 120, width: 260, left: -260 + sweep * 2440,
        background: 'linear-gradient(90deg, transparent, rgba(255,90,38,.35), rgba(255,45,120,.5), transparent)', filter: 'blur(18px)' }} />
      <Abs x={960} y={700}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 60 }}>
          <In at={not - 0.3}>
            <div style={{ position: 'relative', fontFamily: DISPLAY, fontWeight: 800, fontSize: 64, color: `rgba(245,245,247,${1 - strike * 0.6})` }}>
              billions of years
              <div style={{ position: 'absolute', left: 0, top: '54%', height: 7, borderRadius: 4, width: `${strike * 100}%`, background: '#ef4444' }} />
            </div>
          </In>
          <In at={days - 0.05} dy={0}>
            <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 120 * (0.85 + 0.15 * ramp(frame, days, days + 0.4)), ...gradientText }}>days</div>
          </In>
        </div>
      </Abs>
    </>
  )
}

// ─── 5. Harvest now, decrypt later. ─────────────────────────────────────────

const Envelope = ({ open = 0 }: { open?: number }) => (
  <svg width={70} height={52} viewBox="0 0 70 52">
    <rect x={2} y={2} width={66} height={48} rx={8} fill={open > 0.5 ? 'rgba(239,68,68,.9)' : 'rgba(245,245,247,.9)'} />
    <path d={`M4 6 L35 ${30 - open * 30} L66 6`} fill="none" stroke={C.ink} strokeWidth={3.5} />
    {open < 0.5 && <rect x={28} y={28} width={14} height={12} rx={3} fill={C.ink} />}
  </svg>
)

const HarvestScene = () => {
  const frame = useCurrentFrame()
  const harvest = cue('harvest', 'harvest')
  const decrypt = cue('harvest', 'decrypt')
  const travel = ramp(frame, decrypt - 0.6, decrypt + 0.4, Easing.inOut(Easing.cubic))
  const opened = ramp(frame, decrypt + 0.4, decrypt + 0.9)
  const box = 560 + travel * 860
  return (
    <>
      <svg width={1920} height={860} style={{ position: 'absolute', inset: 0 }}>
        <line x1={250} y1={640} x2={1670} y2={640} stroke="rgba(255,255,255,.25)" strokeWidth={4} strokeDasharray="10 10" />
        <circle cx={560} cy={640} r={12} fill={C.text} />
        <circle cx={1420} cy={640} r={12} fill={C.ember} />
      </svg>
      <Abs x={560} y={700}><Label size={30} color={C.text}>Today</Label></Abs>
      <Abs x={1420} y={700}><Label size={30} color={C.text}>Big quantum computer arrives</Label></Abs>
      <Abs x={1420} y={760}><In at={0.4}><Label size={24}>not yet</Label></In></Abs>
      {/* Locked messages stream in from the left and pile up in the attacker's storage */}
      {Array.from({ length: 10 }, (_, i) => {
        const start = harvest - 0.2 + i * 0.22
        const p = ramp(frame, start, start + 0.9, Easing.inOut(Easing.cubic))
        if (p <= 0) return null
        const sx = 80, sy = 180 + (i % 5) * 70
        const tx = box - 70 + (i % 5) * 30, ty = 400 - Math.floor(i / 5) * 56 - 20
        const x = sx + (tx - sx) * p, y = sy + (ty - sy) * p - Math.sin(p * Math.PI) * 60
        return <div key={i} style={{ position: 'absolute', left: x - 35, top: y - 26, transform: `rotate(${(1 - p) * (i % 2 ? 12 : -12) + opened * (i % 2 ? 18 : -14)}deg) translateY(${-opened * (40 + (i % 3) * 30)}px)` }}>
          <Envelope open={opened} /></div>
      })}
      <div style={{ position: 'absolute', left: box - 130, top: 440, width: 260, height: 130, borderRadius: 24, background: 'rgba(28,28,34,.95)',
        border: '2px solid rgba(255,255,255,.14)', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: ramp(frame, harvest - 0.5, harvest) }}>
        <Label size={26} color={C.text}>Attacker’s storage</Label>
      </div>
      <Abs x={560} y={110}><In at={harvest}><Chip size={34}>Harvest now</Chip></In></Abs>
      <Abs x={1420} y={110}><In at={decrypt}><Chip accent size={34}>Decrypt later</Chip></In></Abs>
      {opened > 0 && Array.from({ length: 6 }, (_, i) => (
        <div key={i} style={{ position: 'absolute', left: 1240 + (i % 3) * 140, top: 210 + Math.floor(i / 3) * 52 - opened * 20, opacity: opened * (1 - ramp(frame, decrypt + 2.6, decrypt + 3.2)),
          fontFamily: MONO, fontSize: 22, color: '#fca5a5' }}>{['password', 'IBAN', 'messages', 'contracts', 'health', 'keys'][i]}</div>
      ))}
    </>
  )
}

// ─── 6. Post-quantum cryptography: new locks. ───────────────────────────────

const LOCK_DOTS = (() => {
  const out: { x: number; y: number }[] = []
  for (let gx = 0; gx <= 14; gx++) for (let gy = 0; gy <= 10; gy++) out.push({ x: -190 + gx * 27, y: 10 + gy * 25 })
  for (let a = 0; a <= 20; a++) {
    const th = Math.PI + (a / 20) * Math.PI
    for (const r of [118, 148]) out.push({ x: Math.cos(th) * r, y: Math.sin(th) * r })
  }
  return out
})()

const PQScene = () => {
  const frame = useCurrentFrame()
  const fix = cue('pq', 'fix')
  const locks = cue('pq', 'lock')
  return (
    <>
      <svg width={1920} height={860} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <defs><linearGradient id="pg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff5a26" /><stop offset="1" stopColor="#ff2d78" /></linearGradient></defs>
        <g transform="translate(960 400)">
          {LOCK_DOTS.map((d, i) => {
            const start = locks - 1.0 + random(`pd${i}`) * 0.9
            const p = ramp(frame, start, start + 1.1, Easing.inOut(Easing.cubic))
            const fx = (random(`px${i}`) - 0.5) * 1800, fy = (random(`py${i}`) - 0.5) * 800
            return <circle key={i} cx={fx + (d.x - fx) * p} cy={fy + (d.y - fy) * p} r={6.5} fill="url(#pg)" opacity={0.25 + p * 0.75} />
          })}
        </g>
      </svg>
      <Abs x={960} y={110}>
        <In at={lineStart('pq')}>
          <div style={{ fontFamily: DISPLAY, fontWeight: 850, fontSize: 84, letterSpacing: '-0.04em', color: C.text }}>
            <span style={gradientText}>Post-quantum</span> cryptography
          </div>
        </In>
      </Abs>
      <Abs x={960} y={770}><In at={fix + 0.8}><Label size={32}>New math, made to resist quantum attacks</Label></In></Abs>
    </>
  )
}

// ─── 7. Lattices: a secret point, hidden under noise, in hundreds of dimensions. ─

const B1 = { x: 128, y: 26 }, B2 = { x: 52, y: 112 }
const LATTICE = (() => {
  const out: { x: number; y: number; i: number; j: number }[] = []
  for (let i = -8; i <= 8; i++) for (let j = -5; j <= 5; j++) {
    const x = i * B1.x + j * B2.x, y = i * B1.y + j * B2.y
    if (Math.abs(x) < 900 && Math.abs(y) < 380) out.push({ x, y, i, j })
  }
  return out
})()

const LatticeScene = () => {
  const frame = useCurrentFrame()
  const t = frame / FPS
  const secret = cue('lattice', 'secret')
  const noise = cue('lattice', 'noise')
  const dims = cue('lattice', 'hundred')
  const none = cue('lattice', 'known')
  const target = { x: 2 * B1.x + 1 * B2.x, y: 2 * B1.y + 1 * B2.y }
  const nz = ramp(frame, noise - 0.2, noise + 0.6)
  const off = { x: 58 * nz + Math.sin(t * 5) * 6 * nz, y: -44 * nz + Math.cos(t * 4) * 6 * nz }
  const many = ramp(frame, dims - 0.2, dims + 1.4, Easing.inOut(Easing.cubic))
  const dimCount = Math.round(interpolate(many, [0, 1], [2, 768]))
  return (
    <>
      <svg width={1920} height={860} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <defs>
          <radialGradient id="nz"><stop offset="0" stopColor="rgba(255,90,38,.55)" /><stop offset="1" stopColor="rgba(255,45,120,0)" /></radialGradient>
          <marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill={C.text} /></marker>
        </defs>
        <g transform="translate(960 420)">
          {[3, 2, 1].map((k) => (
            <g key={k} opacity={many * 0.22} transform={`rotate(${k * 17 + t * (3 + k)}) scale(${1 + k * 0.06})`}>
              {LATTICE.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={4} fill="#ff6a45" />)}
            </g>
          ))}
          {LATTICE.map((p, i) => {
            const q = ramp(frame, 0.1 + (Math.abs(p.i) + Math.abs(p.j)) * 0.05, 0.5 + (Math.abs(p.i) + Math.abs(p.j)) * 0.05)
            return <circle key={i} cx={p.x} cy={p.y} r={7 * q} fill="rgba(245,245,247,.75)" />
          })}
          <g opacity={ramp(frame, 0.5, 1.1) * (1 - ramp(frame, secret, secret + 0.6))}>
            <line x1={0} y1={0} x2={B1.x} y2={B1.y} stroke={C.text} strokeWidth={4} markerEnd="url(#ar)" />
            <line x1={0} y1={0} x2={B2.x} y2={B2.y} stroke={C.text} strokeWidth={4} markerEnd="url(#ar)" />
          </g>
          {/* The secret point, then the noisy point everyone else sees */}
          <circle cx={target.x} cy={target.y} r={24} fill="none" stroke="url(#pg2)" strokeWidth={6}
            opacity={ramp(frame, secret, secret + 0.4) * (1 - 0.8 * nz)} />
          <circle cx={target.x + off.x} cy={target.y + off.y} r={70 * nz} fill="url(#nz)" />
          <circle cx={target.x + off.x} cy={target.y + off.y} r={10 * nz} fill="#ff2d78" />
          <defs><linearGradient id="pg2"><stop offset="0" stopColor="#ff5a26" /><stop offset="1" stopColor="#ff2d78" /></linearGradient></defs>
        </g>
      </svg>
      <Abs x={960 + 2 * B1.x + B2.x + 90} y={420 + 2 * B1.y + B2.y - 120}>
        <In at={noise + 0.3}><Chip size={24}>secret + noise</Chip></In>
      </Abs>
      <Abs x={300} y={90}>
        <In at={dims - 0.2}>
          <div style={{ fontFamily: DISPLAY, fontWeight: 850, fontSize: 64, color: C.text, fontVariantNumeric: 'tabular-nums', padding: '6px 26px', borderRadius: 22, background: 'rgba(11,11,14,.85)' }}>
            <span style={gradientText}>{dimCount}</span> <span style={{ fontSize: 34, color: C.muted }}>dimensions</span>
          </div>
        </In>
      </Abs>
      <Abs x={960} y={790}>
        <In at={none}>
          <div style={{ display: 'flex', gap: 22 }}>
            <Chip>Classical computer ✕</Chip><Chip>Quantum computer ✕</Chip>
          </div>
        </In>
      </Abs>
    </>
  )
}

// ─── 8. NIST standards: ML-KEM and ML-DSA. ──────────────────────────────────

const Standard = ({ name, fips, what, detail, icon }: { name: string; fips: string; what: string; detail: string; icon: ReactNode }) => (
  <Card width={700} height={420}>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div style={{ fontFamily: DISPLAY, fontWeight: 850, fontSize: 76, letterSpacing: '-0.03em', ...gradientText }}>{name}</div>
      {icon}
    </div>
    <div style={{ marginTop: 10 }}><Chip size={22}>{fips}</Chip></div>
    <Label size={40} color={C.text} weight={750} style={{ marginTop: 34 }}>{what}</Label>
    <Label size={28} style={{ marginTop: 10, whiteSpace: 'normal' }}>{detail}</Label>
  </Card>
)

const KeysIcon = () => (
  <svg width={110} height={80} viewBox="0 0 110 80"><g fill="none" stroke={C.text} strokeWidth={6} strokeLinecap="round">
    <circle cx={22} cy={40} r={14} /><path d="M36 40 H58 M50 40 v10" /><circle cx={88} cy={40} r={14} /><path d="M74 40 H58" /></g></svg>
)
const PenIcon = () => (
  <svg width={100} height={80} viewBox="0 0 100 80"><g fill="none" stroke={C.text} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round">
    <path d="M60 10 L80 30 L40 70 H20 V50 Z" /><path d="M12 76 C30 66 50 80 90 70" /></g></svg>
)

const NistScene = () => {
  const frame = useCurrentFrame()
  const stamp = ramp(frame, cue('nist', 'standard') - 0.1, cue('nist', 'standard') + 0.35, Easing.out(Easing.back(2.5)))
  const V = useVertical()
  return (
    <>
      <Abs x={960} y={100}>
        <In at={cue('nist', '2024')}>
          <div style={{ display: 'flex', gap: 18, alignItems: 'center' }}>
            <Chip size={30}>NIST · August 2024</Chip>
            <div style={{ transform: `scale(${1.6 - stamp * 0.6}) rotate(-6deg)`, opacity: stamp, padding: '8px 22px', borderRadius: 12,
              border: `4px solid ${C.ember}`, color: C.ember, fontFamily: DISPLAY, fontWeight: 900, fontSize: 30, letterSpacing: '0.08em' }}>STANDARD</div>
          </div>
        </In>
      </Abs>
      <Abs x={V ? 960 : 560} y={V ? 400 : 470}>
        <In at={cue('nist', 'ml-kem')}>
          <Standard name="ML-KEM" fips="FIPS 203" what="Agree on keys" detail="Two devices end up with the same secret key, without ever sending it." icon={<KeysIcon />} />
        </In>
      </Abs>
      <Abs x={V ? 960 : 1360} y={V ? 880 : 470}>
        <In at={cue('nist', 'ml-dsa')}>
          <Standard name="ML-DSA" fips="FIPS 204" what="Digital signatures" detail="Proves who wrote something, and that nobody changed it." icon={<PenIcon />} />
        </In>
      </Abs>
    </>
  )
}

// ─── 9. Hybrid: break both. ─────────────────────────────────────────────────

const HybridScene = () => {
  const frame = useCurrentFrame()
  const pair = cue('hybrid', 'pair')
  const brk = cue('hybrid', 'break')
  const hit = ramp(frame, brk - 0.15, brk + 0.25)
  const bolt = ramp(frame, brk - 0.4, brk) * (1 - ramp(frame, brk + 0.3, brk + 0.6))
  const join = ramp(frame, pair + 0.6, pair + 1.6, Easing.inOut(Easing.cubic))
  return (
    <>
      <Abs x={960} y={95}><In at={cue('hybrid', 'hybrid')}><Chip accent size={34}>Hybrid</Chip></In></Abs>
      <Abs x={620} y={330}>
        <In at={pair - 0.2}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
            <Lock size={150} color="#9aa3b2" broken={hit} open={hit * 0.7} />
            <Label size={34} color={C.text} weight={800}>X25519</Label><Label size={24}>proven classic</Label>
          </div>
        </In>
      </Abs>
      <Abs x={1300} y={330}>
        <In at={pair + 0.3}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
            <Lock size={150} gradient glow={hit} />
            <Label size={34} color={C.text} weight={800}>ML-KEM</Label><Label size={24}>post-quantum</Label>
          </div>
        </In>
      </Abs>
      <svg width={1920} height={860} style={{ position: 'absolute', inset: 0 }}>
        <path d="M620 520 C620 640 960 600 960 690" fill="none" stroke="rgba(255,255,255,.35)" strokeWidth={5} strokeDasharray={600} strokeDashoffset={600 * (1 - join)} />
        <path d="M1300 520 C1300 640 960 600 960 690" fill="none" stroke="url(#hg)" strokeWidth={5} strokeDasharray={600} strokeDashoffset={600 * (1 - join)} />
        <defs><linearGradient id="hg"><stop offset="0" stopColor="#ff5a26" /><stop offset="1" stopColor="#ff2d78" /></linearGradient></defs>
        <path d="M560 0 L640 150 L590 160 L660 300" fill="none" stroke="#c4b5fd" strokeWidth={8} strokeLinejoin="round" opacity={bolt}
          style={{ filter: 'drop-shadow(0 0 16px #a78bfa)' }} />
      </svg>
      <Abs x={960} y={740}>
        <In at={pair + 1.2}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <Chip size={30}>🔑 One key from both</Chip>
            {hit > 0 && <div style={{ opacity: ramp(frame, brk + 0.5, brk + 0.9) }}><Chip accent size={30}>Still safe</Chip></div>}
          </div>
        </In>
      </Abs>
      <Abs x={440} y={160}><div style={{ opacity: ramp(frame, brk + 0.2, brk + 0.6) }}><Label size={24} color="#fca5a5">broken by a quantum computer</Label></div></Abs>
    </>
  )
}

// ─── 10. VaultSpec Pass: X-Wing, ML-DSA, AES-256. ───────────────────────────

const Layer = ({ at, name, parts, role }: { at: number; name: string; parts: string; role: string }) => (
  <In at={at} dy={0} style={{ transformOrigin: 'left' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 26, padding: '26px 34px', borderRadius: 26, width: 900, boxSizing: 'border-box',
      background: 'rgba(22,22,27,.88)', border: '1px solid rgba(255,255,255,.09)' }}>
      <div style={{ width: 14, height: 70, borderRadius: 7, background: C.gradient }} />
      <div style={{ flex: 1 }}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 850, fontSize: 46, color: C.text, letterSpacing: '-0.02em' }}>{name}</div>
        <Label size={26}>{parts}</Label>
      </div>
      <Label size={30} color={C.text} weight={700}>{role}</Label>
    </div>
  </In>
)

const PassScene = () => {
  const frame = useCurrentFrame()
  const t = frame / FPS
  const xw = cue('pass', 'x-wing')
  const ds = cue('pass', 'ml-dsa')
  const aes = cue('pass', 'aes-256')
  const rings = [xw, ds, aes].map((a) => ramp(frame, a, a + 0.8))
  const V = useVertical()
  return (
    <>
      <Abs x={V ? 960 : 480} y={V ? 280 : 420}>
        <div style={{ position: 'relative', width: 520, height: 520, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {rings.map((r, i) => (
            <div key={i} style={{ position: 'absolute', inset: 90 - i * 45, borderRadius: '50%', opacity: r,
              border: `${3 + i}px solid rgba(255,${90 - i * 20},${60 + i * 30},${0.75 - i * 0.15})`, transform: `scale(${0.8 + r * 0.2}) rotate(${t * (12 - i * 5)}deg)`,
              borderStyle: i === 1 ? 'dashed' : 'solid' }} />
          ))}
          <In at={0.2}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
              <Mark size={150} />
              <Label size={40} color={C.text} weight={850}>VaultSpec Pass</Label>
            </div>
          </In>
        </div>
      </Abs>
      <div style={{ position: 'absolute', left: V ? 510 : 900, top: V ? 620 : 150, display: 'flex', flexDirection: 'column', gap: 26 }}>
        <Layer at={xw} name="X-Wing" parts="ML-KEM-768 + X25519, hybrid" role="Your vault keys" />
        <Layer at={ds} name="ML-DSA-65" parts="Post-quantum signatures" role="Signs" />
        <Layer at={aes} name="AES-256-GCM" parts="Quantum-resistant at 256 bits" role="Every item" />
      </div>
    </>
  )
}

// ─── 11. Safe today. Safe tomorrow. VaultSpec Pass. ─────────────────────────

const OutroScene = () => {
  const frame = useCurrentFrame()
  const v = lineStart('outro')
  const hit = HIT - S.outro.at
  const flash = ramp(frame, hit, hit + 0.8)
  const words = say('outro').words
  const show = (i: number) => ramp(frame, v + words[i].start - 0.05, v + words[i].start + 0.4)
  return (
    <>
      <Abs x={960} y={260}>
        <div style={{ display: 'flex', gap: 40, fontFamily: DISPLAY, fontWeight: 850, fontSize: 92, letterSpacing: '-0.04em', color: C.text }}>
          <span style={{ opacity: show(0), filter: `blur(${(1 - show(0)) * 12}px)` }}>Safe today.</span>
          <span style={{ opacity: show(2), filter: `blur(${(1 - show(2)) * 12}px)`, ...gradientText }}>Safe tomorrow.</span>
        </div>
      </Abs>
      <Abs x={960} y={540}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 34, opacity: ramp(frame, hit - 0.1, hit + 0.2),
          transform: `scale(${1.15 - 0.15 * ramp(frame, hit - 0.1, hit + 0.6)})` }}>
          <Mark size={150} />
          <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 120, letterSpacing: '-0.045em', color: C.text }}>VaultSpec Pass</div>
        </div>
      </Abs>
      <Abs x={960} y={720}>
        <In at={hit + 0.8}>
          <div style={{ display: 'flex', gap: 18 }}>
            <Chip size={26}>X-Wing</Chip><Chip size={26}>ML-KEM-768</Chip><Chip size={26}>ML-DSA-65</Chip><Chip size={26}>AES-256-GCM</Chip>
          </div>
        </In>
      </Abs>
      <Abs x={960} y={830}>
        <div style={{ display: 'flex', gap: 16, alignItems: 'baseline', fontFamily: DISPLAY, fontWeight: 800, fontSize: 56, letterSpacing: '-0.02em' }}>
          {(() => { const at = (w: string) => S.visit.vo - S.outro.at + wordAt('visit', w); const p = (w: string) => ramp(frame, at(w) - 0.05, at(w) + 0.4)
            return <>
              <span style={{ color: C.muted, opacity: p('visit'), filter: `blur(${(1 - p('visit')) * 10}px)` }}>Visit</span>
              <span style={{ ...gradientText, opacity: p('vaultspec'), filter: `blur(${(1 - p('vaultspec')) * 10}px)`,
                transform: `scale(${0.92 + 0.08 * p('vaultspec')})`, display: 'inline-block' }}>vaultspec.me</span>
            </> })()}
        </div>
      </Abs>
      <AbsoluteFill style={{ background: `radial-gradient(50% 50% at 50% 60%, rgba(255,110,60,${(1 - flash) * (frame / FPS > hit ? 0.55 : 0)}), transparent 70%)`,
        mixBlendMode: 'screen' }} />
    </>
  )
}

// ─── Captions: each line, word by word as it's spoken ───────────────────────

const Captions = () => {
  const frame = useCurrentFrame()
  const t = frame / FPS
  const V = useVertical()
  const current = ORDER.find((n) => n !== 'outro' && t > S[n].vo - 0.25 && t < S[n].vo + say(n).duration + 0.45)
  if (!current) return null
  const fade = ramp(frame, S[current].vo - 0.25, S[current].vo + 0.1) * (1 - ramp(frame, S[current].vo + say(current).duration + 0.15, S[current].vo + say(current).duration + 0.45))
  return (
    <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: V ? 300 : 70, opacity: fade }}>
      <div style={{ maxWidth: V ? 960 : 1560, textAlign: 'center', fontFamily: DISPLAY, fontWeight: 700, fontSize: V ? 54 : 46, lineHeight: 1.28, letterSpacing: '-0.015em' }}>
        {say(current).words.map((w, i) => {
          const on = ramp(frame, S[current].vo + w.start - 0.06, S[current].vo + w.start + 0.18)
          return <span key={i} style={{ color: on > 0 ? `rgba(245,245,247,${0.35 + on * 0.65})` : 'rgba(245,245,247,.28)', marginRight: '0.26em', display: 'inline-block' }}>{w.w}</span>
        })}
      </div>
    </AbsoluteFill>
  )
}

// ─── Sound ──────────────────────────────────────────────────────────────────

const speaking = (t: number) => [...ORDER, 'visit' as Line].some((n) => t > S[n].vo - 0.15 && t < S[n].vo + say(n).duration + 0.2)
const MUSIC = 42.03
/** The track plays twice: the second time starts so its big hit lands on the outro; the first ends as it begins. */
const B_START = HIT - 32.0
const A_START = B_START - MUSIC + 1.5

const Soundtrack = () => {
  const sfx = (file: string, at: number, volume: number) => (
    <Sequence from={sec(at)} layout="none"><Audio src={staticFile(`brand/${file}`)} volume={volume} /></Sequence>
  )
  const level = (t: number) => (speaking(t) ? 0.16 : 0.34)
  return (
    <>
      <Sequence from={Math.max(0, sec(A_START))} layout="none">
        <Audio src={staticFile('brand/music.mp3')} startFrom={Math.max(0, sec(-A_START))} volume={(f) => {
          const t = f / FPS + Math.max(0, A_START)
          return level(t) * interpolate(t, [0, 1.2, B_START - 0.2, B_START + 1.5], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
        }} />
      </Sequence>
      <Sequence from={sec(B_START)} layout="none">
        <Audio src={staticFile('brand/music.mp3')} volume={(f) => {
          const t = f / FPS + B_START
          const base = t > HIT - 0.3 ? 0.4 : level(t)
          return base * interpolate(t, [B_START, B_START + 1.5, PQ_TOTAL - 2, PQ_TOTAL], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
        }} />
      </Sequence>
      {[...ORDER, 'visit' as Line].map((n) => (
        <Sequence key={n} from={sec(S[n].vo)} layout="none"><Audio src={staticFile(say(n).file)} volume={1} /></Sequence>
      ))}
      {ORDER.slice(1, -1).map((n) => sfx('sfx_whoosh.mp3', S[n].at - 0.1, 0.22))}
      {sfx('sfx_tick.mp3', S.open.vo + wordAt('open', 'locked'), 0.6)}
      {sfx('sfx_hit.mp3', S.shor.vo + wordAt('shor', 'days'), 0.45)}
      {sfx('sfx_tick.mp3', S.harvest.vo + wordAt('harvest', 'decrypt') + 0.4, 0.5)}
      {sfx('sfx_tick.mp3', S.nist.vo + wordAt('nist', 'standard'), 0.6)}
      {sfx('sfx_hit.mp3', S.hybrid.vo + wordAt('hybrid', 'break'), 0.3)}
      {sfx('sfx_riser.mp3', HIT - 2.0, 0.25)}
      {sfx('sfx_hit.mp3', HIT, 0.45)}
    </>
  )
}

export const PQExplainer = () => {
  useFonts()
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      <Scene name="open"><OpenScene /></Scene>
      <Scene name="today"><TodayScene /></Scene>
      <Scene name="quantum"><QuantumScene /></Scene>
      <Scene name="shor"><ShorScene /></Scene>
      <Scene name="harvest"><HarvestScene /></Scene>
      <Scene name="pq"><PQScene /></Scene>
      <Scene name="lattice"><LatticeScene /></Scene>
      <Scene name="nist"><NistScene /></Scene>
      <Scene name="hybrid"><HybridScene /></Scene>
      <Scene name="pass"><PassScene /></Scene>
      <Scene name="outro"><OutroScene /></Scene>
      <Captions />
      <Soundtrack />
    </AbsoluteFill>
  )
}
