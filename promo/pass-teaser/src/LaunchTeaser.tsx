import type { CSSProperties, ReactNode } from 'react'
import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import LINES from '../public/vo/launch.json'
import { C, DISPLAY, FPS, MONO, Mark, Phone, Shell, Stage, gradientText, inOut, ramp, scramble, sec, useFonts } from './kit'

/**
 * The launch on 11 February 2027, for people and for businesses in one film. The admin panel images are captures of the
 * real app with a made-up company. The words arrive as they're spoken: the voice comes from `python3 narrate.py launch`.
 */

/** The music's big hit: the date lands on it. */
const HIT = 32.0
const S = {
  open:   { at: 0.0,  dur: 4.7 },
  seal:   { at: 4.5,  dur: 3.4 },
  name:   { at: 7.7,  dur: 2.6 },
  you:    { at: 10.1, dur: 4.6 },
  team:   { at: 14.5, dur: 2.9 },
  share:  { at: 17.2, dur: 3.9 },
  admin:  { at: 20.9, dur: 5.9 },
  sealed: { at: 26.6, dur: 2.7 },
  outro:  { at: 29.1, dur: 8.6 },
} as const
export const LAUNCH_TOTAL = 37.7

/** When each line of the voice starts. */
const VOICE = {
  open: 0.3, vault: 4.7, name: 7.95, you: 10.35, team: 14.75, share: 17.45, invite: 21.15, rules: 23.05, log: 25.0,
  sealed: 26.85, both: 29.85, date: HIT + 0.4, bye: HIT + 2.3,
}
type Line = keyof typeof VOICE
const VOICES = Object.entries(VOICE) as [Line, number][]
/** When each word of a line is spoken, in seconds of its scene. */
const spoken = (name: Line, scene: keyof typeof S) => LINES[name].words.map((w) => VOICE[name] + w.start - S[scene].at - 0.1)

const Scene = ({ name, children }: { name: keyof typeof S; children: ReactNode }) => (
  <Sequence name={name} from={sec(S[name].at)} durationInFrames={sec(S[name].dur)}>{children}</Sequence>
)
const useVertical = () => { const { width, height } = useVideoConfig(); return height > width }

/** Words arriving at their [times]; [accent] words get the gradient. */
export const Say = ({ text, times, size, accent = [], align = 'center', width = 1500, style }: {
  text: string; times: number[]; size: number; accent?: string[]; align?: 'left' | 'center'; width?: number; style?: CSSProperties
}) => {
  const frame = useCurrentFrame()
  return (
    <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: size, lineHeight: 1.05, letterSpacing: '-0.035em', color: C.text,
      textAlign: align, maxWidth: width, ...style }}>
      {text.split(' ').map((w, i) => {
        const p = ramp(frame, times[i], times[i] + 0.45)
        return <span key={i} style={{ display: 'inline-block', marginRight: '0.24em', opacity: p, transform: `translateY(${(1 - p) * 0.5}em) scale(${0.9 + p * 0.1})`,
          filter: `blur(${(1 - p) * 14}px)`, ...(accent.includes(w.toLowerCase().replace(/[.,]/g, '')) ? gradientText : {}) }}>{w}</span>
      })}
    </div>
  )
}

/** A capture of the web app in a plain window. [src] is a pair: -w for 16:9, -v for 9:16. */
export const Window = ({ src, over, mix = 0, width, zoom = 1, scroll = 0, style }: {
  src: string; over?: string; mix?: number; width: number; /** 16:9: closer to the panel, past the sidebar */ zoom?: number; /** px scrolled */ scroll?: number; style?: CSSProperties
}) => {
  const V = useVertical()
  const x = V ? 'v' : 'w'
  const image: CSSProperties = { width: '100%', display: 'block' }
  return (
    <div style={{ width, borderRadius: 22, overflow: 'hidden', background: '#111114', border: '1px solid rgba(255,255,255,.13)',
      boxShadow: '0 60px 110px -30px rgba(0,0,0,.85), 0 20px 40px -16px rgba(0,0,0,.6)', ...style }}>
      <div style={{ position: 'relative', zIndex: 1, background: '#111114', height: 46, display: 'flex', alignItems: 'center', gap: 9, padding: '0 18px', borderBottom: '1px solid rgba(255,255,255,.07)' }}>
        {[0, 1, 2].map((i) => <div key={i} style={{ width: 13, height: 13, borderRadius: 7, background: 'rgba(255,255,255,.18)' }} />)}
        <div style={{ flex: 1, textAlign: 'center', marginRight: 55, fontFamily: DISPLAY, fontWeight: 600, fontSize: 18, color: C.muted }}>pass.vaultspec.me</div>
      </div>
      <div style={{ position: 'relative', transform: `translateY(${-scroll}px) scale(${zoom})`, transformOrigin: '60% 0%' }}>
        <Img src={staticFile(`biz/${src}-${x}.png`)} style={image} />
        {over ? <Img src={staticFile(`biz/${over}-${x}.png`)} style={{ ...image, position: 'absolute', inset: 0, opacity: mix }} /> : null}
      </div>
    </div>
  )
}

// ─── 1. Your passwords. Your passkeys. Your two-factor codes. ───

export const CipherRain = ({ opacity = 1 }: { opacity?: number }) => {
  const frame = useCurrentFrame()
  const { width, height } = useVideoConfig()
  return (
    <AbsoluteFill style={{ opacity, fontFamily: MONO, fontSize: 22, color: 'rgba(255,255,255,.16)', overflow: 'hidden' }}>
      {Array.from({ length: Math.ceil(width / 58) }, (_, c) => {
        const y = ((frame * (1.2 + random(`s${c}`) * 2.4) + random(`o${c}`) * (height + 300)) % (height + 400)) - 400
        const fade = 'linear-gradient(transparent, black 40%, transparent)'
        return <pre key={c} style={{ position: 'absolute', left: c * 58 + 6, top: y, margin: 0, lineHeight: '30px', maskImage: fade, WebkitMaskImage: fade }}>
          {Array.from({ length: 22 }, (_, r) => scramble('x', 0, `${c}-${r}`, frame + r * 3)).join('\n')}</pre>
      })}
    </AbsoluteFill>
  )
}

const OpenScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const w = spoken('open', 'open')
  const rows = [['passwords.', w[0]], ['passkeys.', w[2]], ['two-factor codes.', w[4]]] as const
  const out = ramp(frame, 4.1, 4.7, Easing.in(Easing.cubic))
  return (
    <Stage>
      <CipherRain opacity={interpolate(frame, [0, 20], [0, 1], { extrapolateRight: 'clamp' })} />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', transform: `scale(${1 - out * 0.6})`, opacity: 1 - out, filter: `blur(${out * 16}px)` }}>
        {rows.map(([word, t], i) => {
          const p = ramp(frame, t, t + 0.55)
          const later = rows[i + 1] ? ramp(frame, rows[i + 1][1], rows[i + 1][1] + 0.5) : 0
          return <div key={word} style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: V ? 84 : 122, letterSpacing: '-0.04em', lineHeight: 1.1, color: C.text,
            opacity: p * (1 - later * 0.5), transform: `translateY(${(1 - p) * 40}px)`, filter: `blur(${(1 - p) * 10}px)` }}>
            Your <span style={gradientText}>{scramble(word, ramp(frame, t, t + 0.6, Easing.linear), `k${i}`, frame)}</span></div>
        })}
      </AbsoluteFill>
    </Stage>
  )
}

// ─── 2 and 8. The lock, and what's behind it ───

export const Lock = ({ at, size = 420 }: { at: number; size?: number }) => {
  const frame = useCurrentFrame()
  const ring = ramp(frame, 0.05, at + 0.3, inOut)
  const shut = ramp(frame, at, at + 0.35, Easing.bezier(0.5, 0, 0.2, 1.4))
  const pulse = ramp(frame, at + 0.1, at + 1.1)
  const around = 2 * Math.PI * 170
  return (
    <svg width={size} height={size} viewBox="0 0 420 420" style={{ overflow: 'visible' }}>
      <defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff5a26" /><stop offset="1" stopColor="#ff2d78" /></linearGradient></defs>
      <circle cx="210" cy="210" r="170" fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="2" />
      <circle cx="210" cy="210" r="170" fill="none" stroke="url(#lg)" strokeWidth="6" strokeLinecap="round" strokeDasharray={around}
        strokeDashoffset={around * (1 - ring)} transform="rotate(-90 210 210)" />
      <circle cx="210" cy="210" r={170 + pulse * 90} fill="none" stroke="url(#lg)" strokeWidth={4 * (1 - pulse)} opacity={1 - pulse} />
      <g transform={`translate(0 ${-34 * (1 - shut)})`}><path d="M168 196 V160 a42 42 0 0 1 84 0 V196" fill="none" stroke={C.text} strokeWidth="16" strokeLinecap="round" /></g>
      <rect x="146" y="190" width="128" height="104" rx="22" fill="url(#lg)" />
      <circle cx="210" cy="234" r="12" fill={C.ink} /><rect x="204" y="238" width="12" height="28" rx="6" fill={C.ink} />
    </svg>
  )
}

const SealScene = () => {
  const V = useVertical()
  return (
    <Stage>
      <Shell dur={S.seal.dur} inDur={0.35}>
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: V ? 90 : 60 }}>
          <Lock at={0.95} size={V ? 520 : 420} />
          <Say text="One vault, sealed on your device." times={spoken('vault', 'seal')} size={V ? 88 : 84} accent={['sealed']} width={V ? 860 : 1600} />
        </AbsoluteFill>
      </Shell>
    </Stage>
  )
}

const SealedScene = () => {
  const V = useVertical()
  return (
    <Stage>
      <CipherRain opacity={0.9} />
      <Shell dur={S.sealed.dur} inDur={0.3}>
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
          <Say text="And even we can’t read any of it." times={spoken('sealed', 'sealed')} size={V ? 128 : 138} accent={['we']} width={V ? 880 : 1500} />
        </AbsoluteFill>
      </Shell>
    </Stage>
  )
}

// ─── 3. VaultSpec Pass ───

const NameScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const mark = ramp(frame, 0.05, 0.9, Easing.bezier(0.34, 1.56, 0.64, 1))
  const w = spoken('name', 'name')
  const word = ramp(frame, w[2], w[3] + 0.45, inOut)
  return (
    <Stage>
      <Shell dur={S.name.dur} inDur={0} outDur={0.35}>
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', flexDirection: V ? 'column' : 'row', gap: V ? 56 : 44 }}>
          <div style={{ transform: `scale(${0.3 + mark * 0.7}) rotate(${(1 - mark) * -28}deg)`, opacity: Math.min(1, mark * 2), filter: 'drop-shadow(0 30px 60px rgba(255,60,60,.45))' }}><Mark size={V ? 240 : 200} /></div>
          <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: V ? 116 : 150, letterSpacing: '-0.045em', color: C.text, whiteSpace: 'nowrap',
            clipPath: `inset(-20% ${(1 - word) * 100}% -20% 0)`, transform: `translateX(${(1 - word) * -40}px)` }}>VaultSpec <span style={gradientText}>Pass</span></div>
        </AbsoluteFill>
      </Shell>
      <AbsoluteFill style={{ background: '#fff', opacity: (1 - ramp(frame, 0, 0.45)) * 0.85, mixBlendMode: 'screen' }} />
    </Stage>
  )
}

// ─── 4. Free for you. On every device you own. ───

const PLATFORMS = ['iPhone', 'Android', 'Mac', 'Windows', 'Linux', 'Web']
const YouScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const t = frame / FPS
  const mac = ramp(frame, 0.55, 1.5), left = ramp(frame, 0.8, 1.7), right = ramp(frame, 1.0, 1.9)
  const phone = V ? 800 : 640
  return (
    <Stage>
      <Shell dur={S.you.dur} inDur={0.3}>
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: V ? 220 : 64 }}>
          <Say text="Free for you, on every device you own." times={spoken('you', 'you')} size={V ? 84 : 86} accent={['free']} width={V ? 960 : 1800} />
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 14, marginTop: V ? 40 : 26, maxWidth: V ? 780 : 1500 }}>
            {PLATFORMS.map((name, i) => {
              const p = ramp(frame, 1.2 + i * 0.11, 1.7 + i * 0.11)
              return <div key={name} style={{ opacity: p, transform: `translateY(${(1 - p) * 16}px)`, fontFamily: DISPLAY, fontWeight: 600, fontSize: V ? 34 : 28, color: C.text,
                padding: '8px 24px', borderRadius: 999, border: '1px solid rgba(255,255,255,.18)', background: 'rgba(255,255,255,.05)' }}>{name}</div>
            })}
          </div>
        </AbsoluteFill>
        <AbsoluteFill style={{ alignItems: 'center', top: V ? 720 : 300 }}>
          <Img src={staticFile('mac/main_all.png')} style={{ width: V ? 1060 : 1180, opacity: mac, transform: `translateY(${(1 - mac) * 400 - t * 6}px) scale(${0.94 + mac * 0.06})`,
            filter: 'drop-shadow(0 40px 60px rgba(0,0,0,.6))' }} />
        </AbsoluteFill>
        <AbsoluteFill style={{ perspective: 2200, flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-start', gap: V ? 90 : 900, top: V ? 1010 : 380 }}>
          <div style={{ opacity: left, transform: `translateY(${(1 - left) * 600 - t * 12}px) rotateY(${14 - t * 2}deg)` }}><Phone clip="ios_detail" from={2.6} height={phone} /></div>
          <div style={{ opacity: right, transform: `translateY(${(1 - right) * 600 - t * 12}px) rotateY(${-14 + t * 2}deg)` }}><Phone clip="and_detail" from={1.4} height={phone} /></div>
        </AbsoluteFill>
      </Shell>
    </Stage>
  )
}

// ─── 5. And ready for your whole team. ───

const TeamScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const { width, height } = useVideoConfig()
  const letters = 'AINKLMSTJRDBEGHOPV'.split('')
  return (
    <Stage>
      <Shell dur={S.team.dur} inDur={0.25}>
        {/* One person, then everyone around them */}
        <AbsoluteFill>
          {letters.map((c, i) => {
            const p = ramp(frame, 0.25 + i * 0.055, 0.95 + i * 0.055, Easing.bezier(0.34, 1.4, 0.64, 1))
            const angle = (i / letters.length) * Math.PI * 2 + frame * 0.003
            const far = i % 2 ? 1 : 0.86
            const x = width / 2 + Math.cos(angle) * (V ? 450 : 820) * (V ? 1 : far) * p, y = height / 2 + Math.sin(angle) * (V ? 700 : 420) * far * p
            const size = (V ? 104 : 92) * (0.8 + random(`av${i}`) * 0.4)
            return <div key={i} style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: size, opacity: Math.min(1, p * 1.4),
              transform: `scale(${p})`, display: 'grid', placeItems: 'center', background: i % 3 ? 'rgba(255,255,255,.09)' : C.gradient, border: '1px solid rgba(255,255,255,.16)',
              fontFamily: DISPLAY, fontWeight: 700, fontSize: size * 0.42, color: C.text }}>{c}</div>
          })}
        </AbsoluteFill>
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
          <Say text="And ready for your whole team." times={spoken('team', 'team')} size={V ? 112 : 128} accent={['team']} width={V ? 700 : 1200} />
        </AbsoluteFill>
      </Shell>
    </Stage>
  )
}

// ─── 6. Share a vault, not a password in a chat. ───

const ShareScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const t = frame / FPS
  const p = ramp(frame, 0.1, 1.1)
  return (
    <Stage>
      <Shell dur={S.share.dur} inDur={0.3}>
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: V ? 230 : 62 }}>
          <Say text="Share a vault, not a password in a chat." times={spoken('share', 'share')} size={V ? 92 : 80} accent={['vault']} width={V ? 920 : 1700} />
        </AbsoluteFill>
        <AbsoluteFill style={{ perspective: 2400, alignItems: 'center', top: V ? 740 : 220 }}>
          <Window src={V ? 'teams' : 'vault'} width={V ? 900 : 1360} style={{ opacity: p, height: V ? 760 : undefined,
            transform: `translateY(${(1 - p) * 500 - t * 10}px) rotateX(${(1 - p) * 30 + 4 - t}deg) scale(${1 + t * 0.008})` }} />
        </AbsoluteFill>
      </Shell>
    </Stage>
  )
}

// ─── 7. Invite people. Set the rules. See what changed. ───

const BEATS = [
  { text: 'Invite people.', src: 'people', at: 0, line: 'invite' },
  { text: 'Set the rules.', src: 'security', over: 'security-on', at: 1.95, line: 'rules' },
  { text: 'See what changed.', src: 'activity', at: 3.9, line: 'log' },
] as const
const AdminScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const t = frame / FPS
  return (
    <Stage>
      <Shell dur={S.admin.dur} inDur={0.25}>
        {BEATS.map((b, i) => {
          const next = BEATS[i + 1]?.at ?? 99
          if (t < b.at - 0.05 || t > next + 0.45) return null
          const p = ramp(frame, b.at, b.at + 0.65), out = ramp(frame, next, next + 0.4, Easing.in(Easing.cubic))
          const flip = ramp(frame, b.at + 0.85, b.at + 1.05, Easing.linear)
          return (
            <AbsoluteFill key={b.src} style={{ opacity: 1 - out }}>
              <AbsoluteFill style={{ alignItems: 'center', paddingTop: V ? 270 : 62, opacity: 1 - ramp(frame, next - 0.25, next, Easing.linear) }}><Say text={b.text} times={spoken(b.line, 'admin')} size={V ? 112 : 88} accent={['people', 'rules', 'changed']} width={V ? 900 : 1600} /></AbsoluteFill>
              <AbsoluteFill style={{ perspective: 2400, alignItems: 'center', top: V ? 620 : 220 }}>
                <Window src={b.src} over={'over' in b ? b.over : undefined} mix={flip} zoom={V ? 1 : 1.75} scroll={b.src === 'activity' ? ramp(frame, b.at + 0.7, b.at + 1.7, inOut) * (V ? 420 : 470) : 0} width={V ? 900 : 1360} style={{ opacity: p,
                  transform: `translateX(${(1 - p) * (V ? 500 : 900) - out * 500}px) rotateY(${(1 - p) * -22 + out * 14}deg) scale(${1 + (t - b.at) * 0.01})` }} />
              </AbsoluteFill>
            </AbsoluteFill>
          )
        })}
      </Shell>
    </Stage>
  )
}

// ─── 9. For you. For your business. 11 February 2027. ───

const OutroScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const t = frame / FPS, hit = HIT - S.outro.at
  const brand = ramp(frame, 0.15, 0.9)
  const slam = ramp(frame, hit - 0.06, hit + 0.35, Easing.bezier(0.2, 0, 0, 1))
  const shake = t > hit && t < hit + 0.3 ? Math.sin(t * 90) * (1 - (t - hit) / 0.3) * 10 : 0
  const end = ramp(frame, S.outro.dur - 1.1, S.outro.dur, Easing.in(Easing.quad))
  const foot = ramp(frame, hit + 0.9, hit + 1.5)
  return (
    <Stage>
      <AbsoluteFill style={{ opacity: 1 - end, transform: `translate(${shake}px, ${shake * 0.6}px)` }}>
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: V ? 330 : 120, opacity: brand, transform: `translateY(${(1 - brand) * -30}px)` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 26 }}>
            <Mark size={V ? 104 : 96} style={{ filter: 'drop-shadow(0 14px 30px rgba(255,60,60,.4))' }} />
            <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: V ? 84 : 88, letterSpacing: '-0.04em', color: C.text, whiteSpace: 'nowrap' }}>VaultSpec <span style={gradientText}>Pass</span></div>
          </div>
        </AbsoluteFill>
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', opacity: 1 - slam, transform: `scale(${1 - slam * 0.2})`, filter: `blur(${slam * 20}px)` }}>
          <Say text="For you," times={spoken('both', 'outro').slice(0, 2)} size={V ? 88 : 132} />
          <Say text="and for your business." times={spoken('both', 'outro').slice(2)} size={V ? 88 : 132} accent={['business']} width={1800} />
        </AbsoluteFill>
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'column', opacity: slam, transform: `scale(${2 - slam})`, filter: `blur(${(1 - slam) * 30}px)` }}>
          <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: V ? 178 : 210, letterSpacing: '-0.05em', lineHeight: 0.95, whiteSpace: 'nowrap', textAlign: 'center' }}>
            <span style={{ color: C.text }}>11 </span><span style={gradientText}>February</span>{V ? <br /> : ' '}<span style={{ color: C.text }}>2027</span>
          </div>
        </AbsoluteFill>
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'flex-end', paddingBottom: V ? 400 : 120, opacity: foot, transform: `translateY(${(1 - foot) * 20}px)`, fontFamily: DISPLAY, textAlign: 'center' }}>
          <div style={{ fontWeight: 600, fontSize: V ? 44 : 40, color: C.muted }}>Free for you. Ready for your team.</div>
          <div style={{ marginTop: 16, fontWeight: 700, fontSize: V ? 56 : 50, color: C.text }}>vaultspec.me</div>
        </AbsoluteFill>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(60% 60% at 50% 52%, rgba(255,110,60,${t > hit ? (1 - ramp(frame, hit, hit + 0.5)) * 0.7 : 0}), transparent 70%)`, mixBlendMode: 'screen' }} />
    </Stage>
  )
}

const Soundtrack = () => {
  const sfx = (file: string, at: number, volume: number) => (
    <Sequence key={`${file}${at}`} from={sec(at)} layout="none"><Audio src={staticFile(`brand/${file}`)} volume={volume} /></Sequence>
  )
  return <>
    <Audio src={staticFile('brand/music.mp3')} volume={(f) => {
      // Down before the voice, and back up after it
      const t = f / FPS
      const voice = Math.max(...VOICES.map(([n, at]) => interpolate(t, [at - 0.25, at, at + LINES[n].duration, at + LINES[n].duration + 0.35], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })))
      return (0.55 - 0.23 * voice) * interpolate(t, [0, 0.6, LAUNCH_TOTAL - 1.5, LAUNCH_TOTAL], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
    }} />
    {VOICES.map(([n, at]) => (
      <Sequence key={n} from={sec(at)} layout="none"><Audio src={staticFile(LINES[n].file)} /></Sequence>
    ))}
    {[S.seal.at, S.you.at, S.share.at, S.admin.at, S.admin.at + 1.95, S.admin.at + 3.9, S.sealed.at].map((t) => sfx('sfx_whoosh.mp3', t - 0.15, 0.35))}
    {[S.seal.at + 0.95, S.admin.at + 2.8].map((t) => sfx('sfx_tick.mp3', t, 0.5))}
    {sfx('sfx_hit.mp3', S.name.at, 0.55)}
    {sfx('sfx_hit.mp3', S.team.at + 0.1, 0.35)}
    {sfx('sfx_riser.mp3', HIT - 2, 0.4)}
    {sfx('sfx_hit.mp3', HIT, 0.75)}
  </>
}

export const LaunchTeaser = () => {
  useFonts()
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      <Scene name="open"><OpenScene /></Scene>
      <Scene name="seal"><SealScene /></Scene>
      <Scene name="name"><NameScene /></Scene>
      <Scene name="you"><YouScene /></Scene>
      <Scene name="team"><TeamScene /></Scene>
      <Scene name="share"><ShareScene /></Scene>
      <Scene name="admin"><AdminScene /></Scene>
      <Scene name="sealed"><SealedScene /></Scene>
      <Scene name="outro"><OutroScene /></Scene>
      <Soundtrack />
    </AbsoluteFill>
  )
}
