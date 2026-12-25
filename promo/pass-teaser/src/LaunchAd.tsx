import type { CSSProperties, ReactNode } from 'react'
import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import LINES from '../public/vo/ad.json'
import { C, DISPLAY, FPS, Mark, Phone, Shell, Stage, gradientText, inOut, ramp, sec, useFonts } from './kit'
import { CipherRain, Lock, Say, Window } from './LaunchTeaser'
import { Pulse, Term } from './SSHTeaser'
import { Avatar, CAST, Face, Icon, NameTag, type Who } from './cast'

/**
 * The launch ad for 11 February 2027: an office where passwords are shared the way most teams share them, what changes
 * with Pass, and what it does for one person at home. The people, the company and the passwords are made up; the admin
 * panel and the apps are captures of the real ones. Voice: `python3 narrate.py ad`.
 */

/** The track with 3.516 s of its middle played three times, so its big hit (42.549 s in) falls on the date. */
const MUSIC_FROM = 12
const HIT = MUSIC_FROM + 42.549
const S = {
  office: { at: 0.0,  dur: 3.6 },
  sheet:  { at: 3.4,  dur: 2.6 },
  chat:   { at: 5.8,  dur: 2.4 },
  bank:   { at: 8.0,  dur: 3.2 },
  left:   { at: 11.0, dur: 3.5 },
  better: { at: 14.3, dur: 2.0 },
  name:   { at: 16.2, dur: 2.4 },
  teams:  { at: 18.4, dur: 5.5 },
  admin:  { at: 23.7, dur: 3.5 },
  leave:  { at: 27.0, dur: 3.4 },
  dev:    { at: 30.2, dur: 7.3 },
  home:   { at: 37.2, dur: 2.7 },
  items:  { at: 39.7, dur: 6.0 },
  sealed: { at: 45.5, dur: 2.5 },
  quantum: { at: 47.8, dur: 3.7 },
  outro:  { at: 51.3, dur: 8.9 },
} as const
export const AD_TOTAL = 60.2

const VOICE = {
  meet: 0.7, sheet: 3.6, chat: 6.0, bank: 8.2, left: 11.2, better: 14.6, name: 16.45, teams: 18.7, need: 20.9, admin: 24.0,
  leave: 27.3, dev: 30.5, ask: 32.75, home: 37.45, items: 39.95, sealed: 45.75, quantum: 48.15, both: 51.6, date: HIT + 0.4, bye: HIT + 2.3,
}
type Line = keyof typeof VOICE
const VOICES = Object.entries(VOICE) as [Line, number][]
const spoken = (name: Line, scene: keyof typeof S) => LINES[name].words.map((w) => VOICE[name] + w.start - S[scene].at - 0.1)

const Scene = ({ name, children }: { name: keyof typeof S; children: ReactNode }) => (
  <Sequence name={name} from={sec(S[name].at)} durationInFrames={sec(S[name].dur)}>{children}</Sequence>
)
const useVertical = () => { const { width, height } = useVideoConfig(); return height > width }
const pop = Easing.bezier(0.34, 1.5, 0.64, 1)
const RED = '#ff5468'

/** The "before" half is cold and grey-blue; Pass brings the warm light. */
const Cold = ({ children }: { children: ReactNode }) => (
  <AbsoluteFill style={{ background: 'radial-gradient(90% 80% at 50% 30%, #243044, #111722 60%, #0b0e15)', overflow: 'hidden' }}>{children}</AbsoluteFill>
)
const Head = ({ children, top }: { children: ReactNode; top?: number }) => {
  const V = useVertical()
  return <AbsoluteFill style={{ alignItems: 'center', paddingTop: top ?? (V ? 240 : 70) }}>{children}</AbsoluteFill>
}

// ─── 1. The office ───

const City = ({ x, w, seed }: { x: number; w: number; seed: string }) => (
  <g>{Array.from({ length: Math.ceil(w / 62) }, (_, i) => {
    const h = 90 + random(`${seed}h${i}`) * 210, bx = x + i * 62
    return <g key={i}><rect x={bx} y={520 - h} width="58" height={h} fill="#1b2740" />
      {Array.from({ length: Math.floor(h / 26) * 3 }, (_, k) => random(`${seed}${i}-${k}`) > 0.55
        ? <rect key={k} x={bx + 9 + (k % 3) * 15} y={530 - h + Math.floor(k / 3) * 26} width="8" height="11" fill="#ffd9a0" opacity={0.35 + random(`${seed}o${i}${k}`) * 0.5} /> : null)}</g>
  })}</g>
)
const Plant = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => {
  const sway = Math.sin(useCurrentFrame() / 26) * 2
  return <g transform={`translate(${x} ${y}) scale(${s})`}>
    {[-52, -28, -6, 20, 46].map((a, i) => <path key={a} d="M0 0 Q-26 -70 0 -150 Q26 -70 0 0" fill={i % 2 ? '#2f7d63' : '#256650'} transform={`rotate(${a + sway})`} />)}
    <path d="M-36 -8 H36 L27 62 H-27 Z" fill="#c8674a" /></g>
}
/** A desk with someone behind a laptop. [y] is the desk top. */
const Desk = ({ who, x, y, size, mood = 'flat' as const, look = 0, laptop = 0 }: { who: Who; x: number; y: number; size: number; mood?: 'happy' | 'flat' | 'worried'; look?: number; laptop?: number }) => (
  <g>
    <g transform={`translate(${x - size / 2} ${y - size * 0.98})`}><Avatar who={who} size={size} mood={mood} look={look} /></g>
    <rect x={x - size * 0.8} y={y} width={size * 1.6} height={size * 0.07} rx={size * 0.02} fill="#b98a62" />
    <rect x={x - size * 0.74} y={y + size * 0.07} width={size * 1.48} height={size * 0.9} fill="#2a2f3d" />
    <g transform={`translate(${x + laptop * size} ${y})`}>
      <path d={`M${-size * 0.24} 0 L${-size * 0.22} ${-size * 0.27} H${size * 0.22} L${size * 0.24} 0 Z`} fill="#c9ced8" />
      <circle cx="0" cy={-size * 0.135} r={size * 0.02} fill="#8b93a3" />
    </g>
  </g>
)

const OfficeScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const { width, height } = useVideoConfig()
  const t = frame / FPS
  const k = V ? 1.78 : 1
  const zoom = 1 + ramp(frame, 0, S.office.dur, inOut) * 0.09
  const near = V ? 235 : 330
  return (
    <AbsoluteFill style={{ background: '#141a28', overflow: 'hidden' }}>
      <Shell dur={S.office.dur} inDur={0} outDur={0.3}>
        <svg width={width} height={height} viewBox={`${960 - width / k / 2} 0 ${width / k} 1080`} style={{ transform: `scale(${zoom})`, transformOrigin: '50% 55%' }}>
          <defs>
            <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#263a63" /><stop offset=".6" stopColor="#7c5a7e" /><stop offset="1" stopColor="#e08a63" /></linearGradient>
            <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2b3347" /><stop offset="1" stopColor="#222839" /></linearGradient>
            <radialGradient id="lamp"><stop offset="0" stopColor="#ffdca8" stopOpacity=".5" /><stop offset="1" stopColor="#ffdca8" stopOpacity="0" /></radialGradient>
            <clipPath id="win"><rect x="250" y="120" width="1420" height="400" rx="10" /></clipPath>
          </defs>
          <rect x="-200" y="-100" width="2400" height="1300" fill="url(#wall)" />
          <rect x="-200" y="760" width="2400" height="500" fill="#1a1f2c" />
          <g clipPath="url(#win)"><rect x="250" y="120" width="1420" height="400" fill="url(#sky)" /><g transform={`translate(${-t * 4} 0)`}><City x={240} w={1500} seed="c" /></g></g>
          <rect x="250" y="120" width="1420" height="400" rx="10" fill="none" stroke="#454f68" strokeWidth="12" />
          {[605, 960, 1315].map((x) => <rect key={x} x={x - 4} y="120" width="8" height="400" fill="#454f68" />)}
          {[430, 960, 1490].map((x) => <g key={x}><path d={`M${x} -100 V52`} stroke="#0f131c" strokeWidth="5" /><path d={`M${x - 52} 92 Q${x - 46} 48 ${x} 48 Q${x + 46} 48 ${x + 52} 92 Z`} fill="#0f131c" /><circle cx={x} cy="120" r="200" fill="url(#lamp)" /></g>)}
          <Plant x={150} y={740} s={1.25} /><Plant x={1790} y={730} s={1.15} />
          <Desk who="kofi" x={960 - near - 250} y={690} size={190} look={0.6} />
          <Desk who="ines" x={960 + near + 250} y={690} size={190} look={-0.6} />
          <Desk who="noor" x={960 - near} y={735} size={220} look={0.5} laptop={-0.1} />
          <Desk who="ravi" x={960 + near} y={735} size={220} look={-0.5} laptop={0.1} />
          <Desk who="maya" x={960} y={V ? 850 : 835} size={V ? 350 : 390} mood={t > 2.6 ? 'worried' : 'happy'} laptop={V ? 0.3 : 0.42} />
        </svg>
        <AbsoluteFill style={{ background: V ? 'linear-gradient(rgba(8,10,16,.94) 12%, transparent 46%)' : 'linear-gradient(transparent 62%, rgba(8,10,16,.92))' }} />
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: V ? 'flex-start' : 'flex-end', paddingTop: V ? 240 : 0, paddingBottom: 64, boxSizing: 'border-box' }}>
          <Say text={LINES.meet.text} times={spoken('meet', 'office')} size={V ? 84 : 74} accent={['maya']} width={V ? 900 : 1750} style={{ textWrap: 'balance' }} />
        </AbsoluteFill>
      </Shell>
    </AbsoluteFill>
  )
}

// ─── 2. The spreadsheet ───

const ROWS = [['Company bank', 'admin', 'Fernway2024!'], ['Payroll', 'maya', 'Fernway2024!'], ['GitHub', 'fernway-dev', 'letmein99'], ['Figma', 'design', 'Design123'], ['Servers', 'root', 'root-fernway'], ['Email admin', 'maya', 'Summer2025']]
const SheetScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const p = ramp(frame, 0.05, 0.7), t = frame / FPS
  const w = V ? 960 : 1240, f = V ? 33 : 34
  return (
    <Cold><Shell dur={S.sheet.dur} inDur={0.25} outDur={0.3}>
      <Head><Say text={LINES.sheet.text} times={spoken('sheet', 'sheet')} size={V ? 88 : 84} accent={['spreadsheet']} width={V ? 900 : 1700} /></Head>
      <AbsoluteFill style={{ alignItems: 'center', top: V ? 620 : 250, perspective: 2200 }}>
        <div style={{ width: w, borderRadius: 16, overflow: 'hidden', background: '#fff', fontFamily: DISPLAY, color: '#1b2230', fontSize: f, boxShadow: '0 60px 110px -30px rgba(0,0,0,.8)',
          opacity: p, transform: `translateY(${(1 - p) * 300}px) rotateX(${(1 - p) * 24}deg) rotate(${-1 + t * 0.3}deg)` }}>
          <div style={{ background: '#1f7a4d', color: '#fff', padding: '16px 28px', fontWeight: 700, fontSize: f * 0.86 }}>Team passwords FINAL v3.xlsx</div>
          {[['Account', 'Username', 'Password'], ...ROWS].map((r, i) => (
            <div key={i} style={{ display: 'grid', gridTemplateColumns: V ? '1.15fr 1fr 1.15fr' : '60px 1.1fr 1fr 1.2fr', borderTop: '1px solid #d8dee6', background: i ? '#fff' : '#eef2f6', fontWeight: i ? 500 : 700 }}>
              {V ? null : <div style={{ padding: '15px 0', textAlign: 'center', color: '#8a94a3', background: '#eef2f6', fontWeight: 500 }}>{i + 1}</div>}
              {r.map((c, j) => {
                const hot = i && j === 2 ? ramp(frame, 0.9 + i * 0.09, 1.2 + i * 0.09) : 0
                return <div key={j} style={{ padding: '15px 20px', borderLeft: '1px solid #d8dee6', whiteSpace: 'nowrap', background: `rgba(255,84,104,${hot * 0.2})`, color: hot > 0.5 ? '#b3152c' : undefined, fontWeight: hot > 0.5 ? 700 : undefined }}>{c}</div>
              })}
            </div>
          ))}
        </div>
      </AbsoluteFill>
      <Avatar who="maya" mood="worried" look={V ? 0 : 0.8} size={V ? 520 : 400} style={{ position: 'absolute', bottom: -20, left: V ? 280 : 60 }} />
    </Shell></Cold>
  )
}

// ─── 3. The chat ───

const CHAT: { who: Who; text: ReactNode; at: number }[] = [
  { who: 'leo', text: 'What’s the bank login?', at: 0.15 },
  { who: 'maya', text: <>admin / <b style={{ color: '#ffd0d6' }}>Fernway2024!</b></>, at: 0.65 },
  { who: 'ines', text: 'Can I have it too?', at: 1.05 },
  { who: 'kofi', text: 'Sent it to the agency as well', at: 1.4 },
]
const ChatScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  return (
    <Cold><Shell dur={S.chat.dur} inDur={0.25} outDur={0.3}>
      <Head><Say text={LINES.chat.text} times={spoken('chat', 'chat')} size={V ? 92 : 88} accent={['chats']} width={V ? 860 : 1700} /></Head>
      <AbsoluteFill style={{ alignItems: 'center', top: V ? 620 : 270 }}>
        <div style={{ width: V ? 940 : 1180, display: 'flex', flexDirection: 'column', gap: V ? 44 : 30 }}>
          {CHAT.map((m, i) => {
            const p = ramp(frame, m.at, m.at + 0.35, pop), mine = m.who === 'maya', size = V ? 124 : 116
            return <div key={i} style={{ display: 'flex', flexDirection: mine ? 'row-reverse' : 'row', alignItems: 'center', gap: 24, opacity: Math.min(1, p * 1.6), transform: `scale(${0.7 + p * 0.3})`, transformOrigin: mine ? '100% 50%' : '0 50%' }}>
              <Face who={m.who} size={size} mood={mine ? 'worried' : 'happy'} />
              <div style={{ fontFamily: DISPLAY, fontWeight: 600, fontSize: V ? 42 : 42, color: '#fff', padding: '24px 34px', borderRadius: 32, background: mine ? '#b32437' : '#323c50' }}>{m.text}</div>
            </div>
          })}
        </div>
      </AbsoluteFill>
    </Shell></Cold>
  )
}

// ─── 4, 5 and 10. One person, and everything they can open ───

const Chip = ({ name, state, p, size, wide }: { name: string; state: 'needed' | 'open' | 'shut'; p: number; size: number; wide: number }) => {
  const bad = state === 'open'
  return <div style={{ width: wide, display: 'flex', alignItems: 'center', gap: 18, fontFamily: DISPLAY, fontWeight: 700, fontSize: size, color: state === 'shut' ? C.muted : C.text, padding: '18px 26px', borderRadius: 20, whiteSpace: 'nowrap',
    background: bad ? 'rgba(200,40,62,.28)' : 'rgba(255,255,255,.07)', border: `2px solid ${bad ? RED : 'rgba(255,255,255,.2)'}`, opacity: Math.min(1, p * 1.5), transform: `translateX(${(1 - p) * 60}px)` }}>
    <Icon name={state === 'shut' ? 'lock' : 'open'} size={size * 1.05} color={bad ? '#ff8c9a' : state === 'shut' ? C.muted : '#6fdcae'} /><span style={{ flex: 1 }}>{name}</span>
    <span style={{ fontWeight: 600, fontSize: size * 0.72, color: bad ? '#ffb3bd' : C.muted }}>{state === 'needed' ? 'Needed' : bad ? 'Open' : 'Locked'}</span>
  </div>
}

const AccessScene = ({ scene, voice, who, tag, tagBad, chips, accent, shutAt, mood }: {
  scene: 'bank' | 'left' | 'leave'; voice: 'bank' | 'left' | 'leave'; who: Who; tag: string; tagBad?: boolean; chips: { name: string; needed?: boolean; at: number }[]
  accent: string[]; shutAt?: number; mood: 'happy' | 'flat' | 'worried'
}) => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const p = ramp(frame, 0.05, 0.7)
  const gone = shutAt ? ramp(frame, shutAt, shutAt + 0.9) : 0
  const Room = shutAt ? Stage : Cold
  return (
    <Room><Shell dur={S[scene].dur} inDur={0.25} outDur={0.3}>
      <Head><Say text={LINES[voice].text} times={spoken(voice, scene)} size={V ? 80 : 66} accent={accent} width={V ? 920 : 1840} style={{ textWrap: 'balance' }} /></Head>
      <AbsoluteFill style={{ flexDirection: V ? 'column' : 'row', alignItems: 'center', justifyContent: 'center', gap: V ? 50 : 150, top: V ? 300 : 130 }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: V ? 22 : 30, opacity: p * (1 - gone * 0.45), transform: `translateX(${-gone * (V ? 0 : 60)}px)` }}>
          <div style={{ width: V ? 460 : 560, height: V ? 460 : 560, borderRadius: 600, overflow: 'hidden', background: tagBad || shutAt ? 'linear-gradient(160deg,#3d4454,#1d212b)' : 'linear-gradient(160deg,#46598a,#232b42)' }}>
            <Avatar who={who} size={V ? 470 : 570} mood={mood} gray={shutAt ? gone * 0.9 : tagBad ? 0.35 : 0} look={V ? 0 : 0.7} style={{ marginLeft: -5, marginTop: 8 }} />
          </div>
          <NameTag at={0.35} bad={tagBad} size={V ? 38 : 36}>{tag}</NameTag>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: V ? 20 : 20 }}>
          {chips.map((c, i) => <Chip key={c.name} name={c.name} p={ramp(frame, c.at, c.at + 0.4)} size={V ? 38 : 37} wide={V ? 820 : 720}
            state={shutAt && frame / FPS > shutAt + i * 0.09 ? 'shut' : c.needed ? 'needed' : 'open'} />)}
        </div>
      </AbsoluteFill>
    </Shell></Room>
  )
}
const everything = (at: number) => ['Company bank', 'Payroll', 'Servers', 'GitHub', 'Email admin'].map((name, i) => ({ name, at: at + i * 0.13 }))

// ─── 6 and 7. A better way ───

const BetterScene = () => {
  const V = useVertical()
  return <AbsoluteFill style={{ background: '#050608' }}><Shell dur={S.better.dur} inDur={0.2} outDur={0.35}>
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}><Say text={LINES.better.text} times={spoken('better', 'better')} size={V ? 132 : 138} accent={['better']} width={V ? 820 : 1700} /></AbsoluteFill>
  </Shell></AbsoluteFill>
}

const NameScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const mark = ramp(frame, 0.05, 0.8, Easing.bezier(0.34, 1.56, 0.64, 1))
  const w = spoken('name', 'name'), word = ramp(frame, w[2], w[3] + 0.4, inOut)
  return (
    <Stage>
      <Shell dur={S.name.dur} inDur={0} outDur={0.35}>
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', flexDirection: V ? 'column' : 'row', gap: V ? 56 : 44 }}>
          <div style={{ transform: `scale(${0.3 + mark * 0.7}) rotate(${(1 - mark) * -28}deg)`, opacity: Math.min(1, mark * 2), filter: 'drop-shadow(0 30px 60px rgba(255,60,60,.45))' }}><Mark size={V ? 240 : 200} /></div>
          <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: V ? 116 : 150, letterSpacing: '-0.045em', color: C.text, whiteSpace: 'nowrap', clipPath: `inset(-20% ${(1 - word) * 100}% -20% 0)` }}>VaultSpec <span style={gradientText}>Pass</span></div>
        </AbsoluteFill>
      </Shell>
      <AbsoluteFill style={{ background: '#fff', opacity: (1 - ramp(frame, 0, 0.45)) * 0.85, mixBlendMode: 'screen' }} />
    </Stage>
  )
}

// ─── 8. A vault for each team ───

const TEAMS: { name: string; people: Who[]; items: string[] }[] = [
  { name: 'Design', people: ['leo', 'mina', 'ines'], items: ['Figma', 'Adobe', 'Website'] },
  { name: 'Engineering', people: ['kofi', 'noor'], items: ['GitHub', 'Servers', 'Sentry'] },
  { name: 'Finance', people: ['maya', 'ravi'], items: ['Company bank', 'Payroll', 'Invoices'] },
]
const TeamsScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const { width, height } = useVideoConfig()
  const turn = VOICE.need - S.teams.at
  const focus = ramp(frame, turn + 0.5, turn + 1.1)
  const W = V ? 940 : 540, H = V ? 380 : 590, gap = V ? 32 : 44
  const x0 = V ? (width - W) / 2 : (width - W * 3 - gap * 2) / 2, y0 = V ? 560 : 330
  const face = V ? 116 : 124
  let n = 0
  return (
    <Stage><Shell dur={S.teams.dur} inDur={0.3} outDur={0.35}>
      <Head><div style={{ position: 'relative', width: '100%', display: 'flex', justifyContent: 'center' }}>
        <div style={{ opacity: 1 - ramp(frame, turn - 0.3, turn - 0.05) }}><Say text={LINES.teams.text} times={spoken('teams', 'teams')} size={V ? 96 : 92} accent={['vault']} width={V ? 860 : 1700} /></div>
        <div style={{ position: 'absolute', top: 0 }}><Say text={LINES.need.text} times={spoken('need', 'teams')} size={V ? 72 : 76} accent={['need']} width={V ? 1000 : 1840} style={{ textWrap: 'balance' }} /></div>
      </div></Head>
      {TEAMS.map((team, i) => {
        const x = V ? x0 : x0 + i * (W + gap), y = V ? y0 + i * (H + gap) : y0
        const p = ramp(frame, 0.25 + i * 0.13, 0.85 + i * 0.13), dim = i ? focus : 0
        return (
          <div key={team.name}>
            <div style={{ position: 'absolute', left: x, top: y, width: W, height: H, borderRadius: 34, padding: V ? 34 : 36, boxSizing: 'border-box', opacity: p * (1 - dim * 0.62), transform: `translateY(${(1 - p) * 120}px) scale(${1 + (i ? -0.03 : 0.02) * focus})`,
              background: 'rgba(24,24,30,.92)', border: `2px solid ${i ? 'rgba(255,255,255,.14)' : `rgba(255,90,60,${0.2 + focus * 0.8})`}`, fontFamily: DISPLAY, color: C.text }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 800, fontSize: V ? 46 : 44, letterSpacing: '-0.02em' }}>{team.name}<Icon name={i && focus > 0.5 ? 'lock' : 'open'} size={V ? 44 : 42} color={i && focus > 0.5 ? C.muted : '#ff7a4d'} /></div>
              <div style={{ position: 'absolute', left: 36, right: 36, bottom: V ? 30 : 34, display: 'flex', flexDirection: V ? 'row' : 'column', flexWrap: 'wrap', gap: 12 }}>
                {team.items.map((name, k) => {
                  const q = ramp(frame, 1.5 + i * 0.12 + k * 0.1, 1.9 + i * 0.12 + k * 0.1)
                  return <div key={name} style={{ opacity: q, transform: `translateY(${(1 - q) * 14}px)`, fontWeight: 600, fontSize: V ? 34 : 34, padding: V ? '14px 24px' : '15px 24px', borderRadius: 16, background: 'rgba(255,255,255,.07)' }}>{name}</div>
                })}
              </div>
            </div>
            {team.people.map((who, k) => {
              const at = 0.6 + n * 0.07; n += 1
              const go = ramp(frame, at, at + 0.7, inOut)
              const tx = x + 36 + k * (face + 18), ty = y + (V ? 112 : 124)
              const sx = width / 2 - face / 2 + (n - 4) * face * 0.7, sy = height + 80
              return <div key={who} style={{ position: 'absolute', left: sx + (tx - sx) * go, top: sy + (ty - sy) * go - Math.sin(go * Math.PI) * 120, opacity: 1 - dim * 0.62 }}><Face who={who} size={face} ring={i ? undefined : `rgba(255,120,80,${0.2 + focus * 0.8})`} /></div>
            })}
          </div>
        )
      })}
    </Shell></Stage>
  )
}

// ─── 9. The admin panel ───

const AdminScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const w = spoken('admin', 'admin'), cut = w[3]
  const beats = [{ src: 'security', over: 'security-on', at: 0 }, { src: 'activity', over: undefined, at: cut }]
  return (
    <Stage><Shell dur={S.admin.dur} inDur={0.25} outDur={0.35}>
      <Head><Say text={LINES.admin.text} times={w} size={V ? 92 : 86} accent={['rules', 'changed']} width={V ? 860 : 1700} /></Head>
      {beats.map((b, i) => {
        const p = ramp(frame, b.at, b.at + 0.55), out = i ? 0 : ramp(frame, cut, cut + 0.4, Easing.in(Easing.cubic))
        if (p <= 0 && i) return null
        return <AbsoluteFill key={b.src} style={{ perspective: 2400, alignItems: 'center', top: V ? 600 : 230, opacity: 1 - out }}>
          <Window src={b.src} over={b.over} mix={ramp(frame, 0.75, 0.95, Easing.linear)} zoom={V ? 1 : 1.75} scroll={i ? ramp(frame, cut + 0.5, cut + 1.4, inOut) * (V ? 420 : 470) : 0} width={V ? 920 : 1360}
            style={{ opacity: p, transform: `translateX(${(1 - p) * 700 - out * 400}px) rotateY(${(1 - p) * -20 + out * 12}deg)` }} />
        </AbsoluteFill>
      })}
    </Shell></Stage>
  )
}

// ─── 11. Developers ───

/** When the prompt is approved: on "ask you first". */
const TOUCH = VOICE.ask + (LINES.ask.words.find((w) => w.w === 'ask')?.start ?? 3) - S.dev.at + 0.35
const TOOLS = ['ssh', 'Git', 'GitHub', 'Claude Code', 'Cursor', 'Codex']
/** The prompt is a capture of Pass for Mac; the terminal is drawn. */
const DevScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const w = spoken('ask', 'dev'), turn = VOICE.ask - S.dev.at
  const come = ramp(frame, 0.1, 0.8), prompt = ramp(frame, 1.35, 1.9, pop), ok = ramp(frame, TOUCH + 0.2, TOUCH + 0.55)
  const P = V ? 800 : 700, H = P * 748 / 892
  return (
    <Stage><Shell dur={S.dev.dur} inDur={0.3} outDur={0.35}>
      <Head><div style={{ position: 'relative', width: '100%', display: 'flex', justifyContent: 'center' }}>
        <div style={{ opacity: 1 - ramp(frame, turn - 0.25, turn - 0.02) }}><Say text={LINES.dev.text} times={spoken('dev', 'dev')} size={V ? 92 : 88} accent={['ssh', 'agent']} width={V ? 900 : 1800} style={{ textWrap: 'balance' }} /></div>
        <div style={{ position: 'absolute', top: 0, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Say text="Git, GitHub, even AI coding agents." times={w.slice(0, 6)} size={V ? 72 : 70} width={V ? 940 : 1800} style={{ textWrap: 'balance' }} />
          <Say text="They all have to ask you first." times={w.slice(6)} size={V ? 72 : 70} accent={['ask', 'first']} width={V ? 940 : 1800} style={{ textWrap: 'balance' }} />
        </div>
      </div></Head>
      <div style={{ position: 'absolute', left: V ? 50 : 130, top: V ? 640 : 330, opacity: come * (1 - prompt * 0.35), transform: `translateY(${(1 - come) * 200}px)` }}>
        <Term width={V ? 980 : 1080} height={V ? 440 : 470} title="Terminal" lines={[
          { text: 'git commit -S -m "Ship it"', at: 0.45 },
          { text: 'Waiting for VaultSpec Pass…', at: 1.4, kind: 'dim' },
          { text: '[main 4eee79e] Ship it', at: TOUCH + 0.5, kind: 'out' },
          { text: 'Signed with your key in Pass', at: TOUCH + 0.65, kind: 'good' },
        ]} />
      </div>
      <div style={{ position: 'absolute', left: V ? (1080 - P) / 2 : 1070, top: V ? 890 : 300, width: P, height: H, opacity: Math.min(1, prompt * 1.5), transform: `translateY(${(1 - prompt) * -160}px) scale(${0.9 + prompt * 0.1})` }}>
        <Img src={staticFile('mac/popup.png')} style={{ width: P, display: 'block', filter: 'drop-shadow(0 50px 70px rgba(0,0,0,.7))' }} />
        <Pulse at={TOUCH} x={P * 0.874} y={H * 0.85} size={100} />
        <div style={{ position: 'absolute', left: P * 0.874 - 36, top: H * 0.85 - 36, width: 72, height: 72, borderRadius: 36, background: '#34c759', display: 'grid', placeItems: 'center', color: '#fff', fontSize: 40, fontWeight: 800, fontFamily: DISPLAY, opacity: ok, transform: `scale(${0.4 + ok * 0.6})` }}>✓</div>
      </div>
      <div style={{ position: 'absolute', left: V ? 60 : 0, right: V ? 60 : 0, bottom: V ? 130 : 30, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: V ? 16 : 18 }}>
        {TOOLS.map((name, i) => { const at = i < 2 ? w[0] + i * 0.1 : i < 3 ? w[1] : w[3] + (i - 3) * 0.16, p = ramp(frame, at, at + 0.4, pop)
          return <div key={name} style={{ opacity: Math.min(1, p * 1.5), transform: `scale(${0.7 + p * 0.3})`, fontFamily: DISPLAY, fontWeight: 700, fontSize: V ? 38 : 34, color: C.text, padding: '12px 28px', borderRadius: 999, background: 'rgba(26,26,32,.95)', border: '1px solid rgba(255,255,255,.2)' }}>{name}</div> })}
        <div style={{ opacity: ramp(frame, 0.9, 1.3), fontFamily: DISPLAY, fontWeight: 600, fontSize: V ? 34 : 30, color: C.muted, padding: V ? '14px 12px' : 0, width: '100%', textAlign: 'center' }}>In Pass for Mac</div>
      </div>
    </Shell></Stage>
  )
}

// ─── 12. Home ───

const HomeScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const { width, height } = useVideoConfig()
  const k = V ? 1.78 : 1
  const glow = 0.85 + Math.sin(frame / 20) * 0.06
  const size = V ? 390 : 440
  return (
    <AbsoluteFill style={{ background: '#2a1b1c' }}><Shell dur={S.home.dur} inDur={0.3} outDur={0.3}>
      <svg width={width} height={height} viewBox={`${960 - width / k / 2} 0 ${width / k} 1080`} style={{ transform: `scale(${1.02 + ramp(frame, 0, S.home.dur, inOut) * 0.06})`, transformOrigin: '50% 60%' }}>
        <defs><radialGradient id="warm"><stop offset="0" stopColor="#ffc27a" stopOpacity=".75" /><stop offset="1" stopColor="#ffb066" stopOpacity="0" /></radialGradient>
          <linearGradient id="hw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a2d31" /><stop offset="1" stopColor="#63383a" /></linearGradient></defs>
        <rect x="-200" y="-100" width="2400" height="1300" fill="url(#hw)" /><rect x="-200" y="900" width="2400" height="400" fill="#3a2224" />
        <rect x="1180" y="330" width="270" height="330" rx="10" fill="#1d2747" stroke="#8a5a4c" strokeWidth="12" /><circle cx="1370" cy="405" r="26" fill="#f6e6c4" /><path d="M1315 330 V660 M1180 495 H1450" stroke="#8a5a4c" strokeWidth="8" />
        <rect x="420" y="380" width="190" height="240" rx="8" fill="#7a4644" stroke="#a06a58" strokeWidth="8" /><circle cx="515" cy="480" r="46" fill="#ff8a5c" /><path d="M432 610 L500 530 L560 585 L598 552 V610 Z" fill="#c4553f" />
        <g><path d="M690 920 V520" stroke="#2a1718" strokeWidth="9" /><path d="M636 520 L664 420 H716 L744 520 Z" fill="#ffd9a3" /><circle cx="690" cy="500" r="430" fill="url(#warm)" opacity={glow} /></g>
        <rect x="590" y="690" width="740" height="250" rx="60" fill="#8f3f4a" /><g transform={`translate(${960 - size / 2} ${815 - size})`}><Avatar who="maya" size={size} /></g>
        <rect x="550" y="800" width="820" height="170" rx="50" fill="#a34a55" /><rect x="530" y="740" width="130" height="230" rx="54" fill="#b1545f" /><rect x="1260" y="740" width="130" height="230" rx="54" fill="#b1545f" />
        <path d={`M${V ? 1062 : 1086} 790 Q${V ? 1050 : 1072} 888 ${V ? 1100 : 1124} 868`} fill="none" stroke={CAST.maya.shirt} strokeWidth="54" strokeLinecap="round" />
        <g transform={`translate(${V ? 1075 : 1100} 712) rotate(9)`}><rect x="0" y="0" width="82" height="156" rx="15" fill="#0d0e13" stroke="#5b5e66" strokeWidth="4" /><rect x="8" y="10" width="66" height="136" rx="9" fill="#17181f" /><rect x="26" y="50" width="30" height="30" rx="8" fill="#ff5a3c" /><rect x="18" y="94" width="46" height="6" rx="3" fill="#fff" opacity=".7" /><rect x="24" y="107" width="34" height="6" rx="3" fill="#fff" opacity=".35" /><ellipse cx="40" cy="150" rx="38" ry="24" fill={CAST.maya.skin} />{[14, 31, 48, 65].map((x) => <rect key={x} x={x - 7} y="118" width="14" height="36" rx="7" fill={CAST.maya.skin} stroke={CAST.maya.shade} strokeWidth="1.5" />)}</g>
        <Plant x={V ? 1235 : 1530} y={880} s={1.2} />
      </svg>
      <AbsoluteFill style={{ background: 'linear-gradient(rgba(30,14,16,.86), transparent 38%)' }} />
      <Head top={V ? 260 : 84}><Say text={LINES.home.text} times={spoken('home', 'home')} size={V ? 104 : 96} accent={['home']} width={V ? 860 : 1700} style={{ textWrap: 'balance' }} /></Head>
    </Shell></AbsoluteFill>
  )
}

// ─── 12. What one person gets ───

const KINDS = [['password', 'Passwords', 0], ['passkey', 'Passkeys', 1], ['card', 'Cards', 2], ['note', 'Notes', 3], ['code', 'Two-factor codes', 5]] as const
const PLATFORMS = ['iPhone', 'Android', 'Mac', 'Windows', 'Linux', 'Web']
const ItemsScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const w = spoken('items', 'items')
  const every = LINES.items.words.findIndex((x) => x.w === 'every')
  const mac = ramp(frame, w[every] - 0.35, w[every] + 0.5), phones = ramp(frame, w[every] - 0.15, w[every] + 0.7)
  return (
    <Stage><Shell dur={S.items.dur} inDur={0.3} outDur={0.35}>
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: V ? 230 : interpolate(mac, [0, 1], [330, 60]) }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: V ? 22 : 18, width: V ? 940 : 1840 }}>
          {KINDS.map(([icon, label, i]) => {
            const p = ramp(frame, w[i], w[i] + 0.45, pop)
            return <div key={label} style={{ opacity: Math.min(1, p * 1.5), transform: `scale(${0.6 + p * 0.4})`, display: 'flex', alignItems: 'center', gap: 18, fontFamily: DISPLAY, fontWeight: 800, letterSpacing: '-0.02em', fontSize: V ? 50 : 40, color: C.text, padding: V ? '22px 32px' : '18px 24px', borderRadius: 26, background: 'rgba(28,26,32,.95)', border: '2px solid rgba(255,255,255,.16)' }}>
              <span style={{ width: V ? 62 : 52, height: V ? 62 : 52, borderRadius: 14, display: 'grid', placeItems: 'center', background: C.gradient }}><Icon name={icon} size={V ? 38 : 32} color="#fff" /></span>{label}</div>
          })}
        </div>
        <div style={{ marginTop: V ? 46 : 34, opacity: mac }}><Say text="On every device you own." times={w.slice(every - 1)} size={V ? 72 : 64} accent={['every']} width={V ? 1040 : 1700} /></div>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 20, opacity: phones }}>
          {PLATFORMS.map((name) => <div key={name} style={{ fontFamily: DISPLAY, fontWeight: 600, fontSize: V ? 32 : 26, color: C.text, padding: '7px 22px', borderRadius: 999, border: '1px solid rgba(255,255,255,.2)', background: 'rgba(255,255,255,.05)' }}>{name}</div>)}
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ alignItems: 'center', top: V ? 1010 : 400 }}><Img src={staticFile('mac/main_all.png')} style={{ width: V ? 1040 : 1080, opacity: mac, transform: `translateY(${(1 - mac) * 400}px)`, filter: 'drop-shadow(0 40px 60px rgba(0,0,0,.6))' }} /></AbsoluteFill>
      <AbsoluteFill style={{ perspective: 2200, flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-start', gap: V ? 110 : 860, top: V ? 1160 : 450 }}>
        <div style={{ opacity: phones, transform: `translateY(${(1 - phones) * 600}px) rotateY(12deg)` }}><Phone clip="ios_detail" from={2.6} height={V ? 690 : 580} /></div>
        <div style={{ opacity: phones, transform: `translateY(${(1 - phones) * 700}px) rotateY(-12deg)` }}><Phone clip="and_detail" from={1.4} height={V ? 690 : 580} /></div>
      </AbsoluteFill>
    </Shell></Stage>
  )
}

const SealedScene = () => {
  const V = useVertical()
  return <Stage><CipherRain opacity={0.9} /><Shell dur={S.sealed.dur} inDur={0.3}><AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
    <Say text="And even we can’t read any of it." times={spoken('sealed', 'sealed')} size={V ? 128 : 138} accent={['we']} width={V ? 880 : 1500} />
  </AbsoluteFill></Shell></Stage>
}

// ─── 14. Post-quantum ───

/** A slowly turning lattice, the kind of maths ML-KEM rests on, lighting up as the lock shuts. */
const Lattice = () => {
  const frame = useCurrentFrame()
  const { width, height } = useVideoConfig()
  const a = 0.5 + frame * 0.0035, wave = ramp(frame, 1.1, 2.6, Easing.linear) * 6.5
  const N = [-3, -2, -1, 0, 1, 2, 3], step = height > width ? 230 : 250
  const at = (i: number, j: number, k: number) => {
    const x = i * step, y = j * step * 0.8, z = k * step, rx = x * Math.cos(a) - z * Math.sin(a), rz = x * Math.sin(a) + z * Math.cos(a), f = 1500 / (1900 + rz)
    return { x: width / 2 + rx * f, y: height / 2 + (y + rz * 0.16) * f, f }
  }
  const near = (i: number, j: number, k: number) => { const d = wave - Math.hypot(i, j, k); return d < -0.9 ? 0 : d < 0 ? 1 + d / 0.9 : Math.max(0.4, 1 - d * 0.35) }
  return (
    <svg width={width} height={height} style={{ position: 'absolute', opacity: ramp(frame, 0, 0.7) }}>
      {N.flatMap((i) => N.flatMap((j) => N.map((k) => {
        const p = at(i, j, k), n = near(i, j, k), q = i < 3 ? at(i + 1, j, k) : null, d = Math.min(1, Math.max(0.12, (p.f - 0.5) * 1.5))
        return <g key={`${i}${j}${k}`}>
          {q ? <path d={`M${p.x} ${p.y} L${q.x} ${q.y}`} stroke={n > 0.1 ? '#ff6a45' : '#fff'} strokeWidth="1.2" opacity={0.2 * d + n * 0.4} /> : null}
          <circle cx={p.x} cy={p.y} r={(4 + n * 5) * p.f} fill={n > 0.1 ? '#ff7a55' : '#fff'} opacity={0.5 * d + n * 0.5} /></g>
      })))}
    </svg>
  )
}
const QuantumScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  return <Stage><Lattice />
    <AbsoluteFill style={{ background: `radial-gradient(${V ? '75% 42%' : '52% 58%'} at 50% 50%, rgba(10,10,13,.9) 40%, transparent)` }} />
    <Shell dur={S.quantum.dur} inDur={0.3} outDur={0.35}>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: V ? 70 : 34 }}>
        <Lock at={1.1} size={V ? 480 : 380} />
        <Say text={LINES.quantum.text} times={spoken('quantum', 'quantum')} size={V ? 104 : 92} accent={['quantum', 'computers']} width={V ? 900 : 1800} style={{ textWrap: 'balance' }} />
        <div style={{ display: 'flex', gap: 16 }}>
          {['ML-KEM-768 + X25519', 'AES-256'].map((x, i) => { const p = ramp(frame, 1.7 + i * 0.15, 2.1 + i * 0.15)
            return <div key={x} style={{ opacity: p, transform: `translateY(${(1 - p) * 16}px)`, fontFamily: DISPLAY, fontWeight: 600, fontSize: V ? 38 : 32, color: C.text, padding: '10px 28px', borderRadius: 999, border: '1px solid rgba(255,255,255,.22)', background: 'rgba(20,20,26,.9)' }}>{x}</div> })}
        </div>
      </AbsoluteFill>
    </Shell>
  </Stage>
}

// ─── 15. The date ───

const CROWD: Who[] = ['kofi', 'ines', 'noor', 'maya', 'leo', 'ravi', 'mina']
const OutroScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const t = frame / FPS, hit = HIT - S.outro.at
  const brand = ramp(frame, 0.1, 0.8), slam = ramp(frame, hit - 0.06, hit + 0.35, Easing.bezier(0.2, 0, 0, 1))
  const shake = t > hit && t < hit + 0.3 ? Math.sin(t * 90) * (1 - (t - hit) / 0.3) * 10 : 0
  const end = ramp(frame, S.outro.dur - 1.0, S.outro.dur, Easing.in(Easing.quad)), foot = ramp(frame, hit + 0.8, hit + 1.4)
  const size = V ? 132 : 150
  return (
    <Stage>
      <AbsoluteFill style={{ opacity: 1 - end, transform: `translate(${shake}px, ${shake * 0.6}px)` }}>
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: V ? 330 : 90, opacity: brand }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 26 }}><Mark size={V ? 104 : 92} style={{ filter: 'drop-shadow(0 14px 30px rgba(255,60,60,.4))' }} />
            <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 84, letterSpacing: '-0.04em', color: C.text, whiteSpace: 'nowrap' }}>VaultSpec <span style={gradientText}>Pass</span></div></div>
        </AbsoluteFill>
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', paddingBottom: V ? 200 : 100, boxSizing: 'border-box', opacity: 1 - slam, transform: `scale(${1 - slam * 0.2})`, filter: `blur(${slam * 20}px)` }}>
          <Say text="For your business," times={spoken('both', 'outro').slice(0, 3)} size={V ? 104 : 132} accent={['business']} width={1800} />
          <Say text="and for you." times={spoken('both', 'outro').slice(3)} size={V ? 104 : 132} accent={['you']} width={1800} />
        </AbsoluteFill>
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', paddingBottom: V ? 200 : 100, boxSizing: 'border-box', opacity: slam, transform: `scale(${2 - slam})`, filter: `blur(${(1 - slam) * 30}px)` }}>
          <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: V ? 178 : 200, letterSpacing: '-0.05em', lineHeight: 0.95, whiteSpace: 'nowrap', textAlign: 'center' }}>
            <span style={{ color: C.text }}>11 </span><span style={gradientText}>February</span>{V ? <br /> : ' '}<span style={{ color: C.text }}>2027</span></div>
        </AbsoluteFill>
        <AbsoluteFill style={{ alignItems: 'center', top: V ? 1130 : 640, opacity: foot, fontFamily: DISPLAY }}>
          <div style={{ fontWeight: 600, fontSize: V ? 42 : 38, color: C.muted }}>Ready for your team. Ready for you.</div>
          <div style={{ marginTop: 12, fontWeight: 700, fontSize: V ? 56 : 50, color: C.text }}>vaultspec.me</div>
        </AbsoluteFill>
        <AbsoluteFill style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', paddingBottom: V ? 270 : 48 }}>
          {CROWD.map((who, i) => { const p = ramp(frame, 0.3 + Math.abs(i - 3) * 0.09, 0.9 + Math.abs(i - 3) * 0.09, pop)
            return <div key={who} style={{ marginLeft: i ? -8 : 0, transform: `translateY(${(1 - p) * 260 - Math.sin(ramp(frame, hit + Math.abs(i - 3) * 0.05, hit + 0.45 + Math.abs(i - 3) * 0.05, Easing.linear) * Math.PI) * 34}px)`, opacity: Math.min(1, p * 1.5) }}><Face who={who} size={size} ring="#15151a" /></div> })}
        </AbsoluteFill>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(60% 60% at 50% 48%, rgba(255,110,60,${t > hit ? (1 - ramp(frame, hit, hit + 0.5)) * 0.7 : 0}), transparent 70%)`, mixBlendMode: 'screen' }} />
    </Stage>
  )
}

// ─── Sound ───

const Soundtrack = () => {
  const sfx = (file: string, at: number, volume: number) => <Sequence key={`${file}${at}`} from={sec(at)} layout="none"><Audio src={staticFile(`brand/${file}`)} volume={volume} /></Sequence>
  const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
  const voice = (t: number) => Math.max(...VOICES.map(([n, at]) => interpolate(t, [at - 0.25, at, at + LINES[n].duration, at + LINES[n].duration + 0.35], [0, 1, 1, 0], clamp)))
  return <>
    {/* The voice is about -23 dB and the track -12, so it sits near -30 under the words. */}
    {/* Muffled in the office, gone for "There's a better way", then the real thing on the name */}
    <Audio src={staticFile('brand/music_far.mp3')} volume={(f) => interpolate(f / FPS, [0, 0.5, 3, 6, 8, 11, 13.6, 14.5], [0, 0.6, 0.3, 0.13, 0.095, 0.075, 0.075, 0], clamp)} />
    <Sequence from={sec(MUSIC_FROM)} layout="none"><Audio src={staticFile('brand/music_ad.mp3')} volume={(f) => {
      const t = f / FPS + MUSIC_FROM
      return interpolate(voice(t), [0, 1], [t > HIT - 0.3 ? 0.55 : 0.3, 0.12]) * interpolate(t, [15.9, 16.3, AD_TOTAL - 1.4, AD_TOTAL], [0, 1, 1, 0], clamp)
    }} /></Sequence>
    {VOICES.map(([n, at]) => <Sequence key={n} from={sec(at)} layout="none"><Audio src={staticFile(LINES[n].file)} /></Sequence>)}
    {[S.sheet.at, S.bank.at, S.left.at, S.teams.at, S.admin.at, S.leave.at, S.dev.at, S.home.at, S.items.at, S.sealed.at, S.quantum.at].map((t) => sfx('sfx_whoosh.mp3', t - 0.1, 0.32))}
    {CHAT.map((m) => sfx('sfx_tick.mp3', S.chat.at + m.at, 0.5))}
    {[0, 1, 2, 3, 4].map((i) => sfx('sfx_tick.mp3', S.leave.at + SHUT + i * 0.09, 0.3))}
    {sfx('sfx_tick.mp3', S.dev.at + 1.35, 0.5)}{sfx('sfx_tick.mp3', S.dev.at + TOUCH, 0.5)}
    {sfx('sfx_tick.mp3', S.quantum.at + 1.1, 0.5)}
    {sfx('sfx_riser.mp3', S.name.at - 2, 0.35)}{sfx('sfx_hit.mp3', S.name.at, 0.55)}
    {sfx('sfx_riser.mp3', HIT - 2, 0.4)}{sfx('sfx_hit.mp3', HIT, 0.7)}
  </>
}
/** The doors shut on "access ends". */
const SHUT = VOICE.leave + LINES.leave.words[4].start - S.leave.at

export const LaunchAd = () => {
  useFonts()
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      <Scene name="office"><OfficeScene /></Scene>
      <Scene name="sheet"><SheetScene /></Scene>
      <Scene name="chat"><ChatScene /></Scene>
      <Scene name="bank"><AccessScene scene="bank" voice="bank" who="leo" tag={`${CAST.leo.name} · New designer`} accent={['bank', 'account']} mood="happy"
        chips={[{ name: 'Figma', needed: true, at: 0.4 }, { name: 'Company bank', at: 1.5 }, { name: 'Payroll', at: 1.75 }, { name: 'Servers', at: 1.95 }]} /></Scene>
      <Scene name="left"><AccessScene scene="left" voice="left" who="sam" tag="Sam · Left in June" tagBad accent={['still', 'every']} mood="flat" chips={everything(1.3)} /></Scene>
      <Scene name="better"><BetterScene /></Scene>
      <Scene name="name"><NameScene /></Scene>
      <Scene name="teams"><TeamsScene /></Scene>
      <Scene name="admin"><AdminScene /></Scene>
      <Scene name="leave"><AccessScene scene="leave" voice="leave" who="sam" tag="Sam · Leaving today" accent={['ends']} mood="flat" chips={everything(0.2)} shutAt={SHUT} /></Scene>
      <Scene name="dev"><DevScene /></Scene>
      <Scene name="home"><HomeScene /></Scene>
      <Scene name="items"><ItemsScene /></Scene>
      <Scene name="sealed"><SealedScene /></Scene>
      <Scene name="quantum"><QuantumScene /></Scene>
      <Scene name="outro"><OutroScene /></Scene>
      <Soundtrack />
    </AbsoluteFill>
  )
}
