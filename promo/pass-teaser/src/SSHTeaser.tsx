import type { CSSProperties, ReactNode } from 'react'
import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { C, DISPLAY, FPS, MONO, Mark, Shell, Stage, gradientText, ramp, scramble, sec, useFonts } from './kit'
import VO from '../public/vo/ssh.json'

/**
 * The Mac SSH agent teaser. Every app image is a capture of the real app (a demo vault with a throwaway key);
 * the terminal is drawn. Narration: `python3 narrate.py ssh`.
 */

type Line = keyof typeof VO
const say = (name: Line) => VO[name]
const wordAt = (name: Line, word: string) => say(name).words.find((w) => w.w.toLowerCase().replace(/[.,]/g, '') === word)?.start ?? 0

/** The music's big hit is at 32.0s; "Now" in "Now on Mac" lands on it. */
const HIT = 32.0

/** Scene start, length and narration start (seconds, absolute). */
const S = {
  open:   { at: 0.0,  dur: 5.7, vo: 0.6 },
  move:   { at: 5.5,  dur: 3.0, vo: 5.75 },
  agent:  { at: 8.3,  dur: 4.8, vo: 8.55 },
  setup:  { at: 12.9, dur: 2.8, vo: 13.1 },
  ask:    { at: 15.5, dur: 4.3, vo: 15.75 },
  agents: { at: 19.6, dur: 3.2, vo: 19.85 },
  sign:   { at: 22.6, dur: 2.8, vo: 22.85 },
  never:  { at: 25.2, dur: 5.4, vo: 25.5 },
  outro:  { at: 30.4, dur: 11.4, vo: HIT - wordAt('outro', 'now') },
  // Second outro line, over the outro: where to download it, and what's next.
  release: { at: 30.4, dur: 0, vo: 33.6 },
} as const
export const SSH_TOTAL = 41.8

const Scene = ({ name, children }: { name: keyof typeof S; children: ReactNode }) => (
  <Sequence name={name} from={sec(S[name].at)} durationInFrames={sec(S[name].dur)}>{children}</Sequence>
)
const vo = (name: keyof typeof S) => S[name].vo - S[name].at
/** True in the 9:16 composition. */
const useVertical = () => { const { width, height } = useVideoConfig(); return height > width }

/** A narration line, word by word as it's spoken. */
const Say = ({ name, at, size, accent = [], align = 'center', width = 1500, style }: {
  name: Line; at: number; size: number; accent?: string[]; align?: 'left' | 'center'; width?: number; style?: CSSProperties
}) => {
  const frame = useCurrentFrame()
  return (
    <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: size, lineHeight: 1.05, letterSpacing: '-0.035em',
      color: C.text, textAlign: align, maxWidth: width, ...style }}>
      {say(name).words.map((w, i) => {
        const p = ramp(frame, at + w.start - 0.04, at + w.start + 0.42)
        const bare = w.w.toLowerCase().replace(/[.,]/g, '')
        return (
          <span key={i} style={{ display: 'inline-block', marginRight: '0.24em', opacity: p,
            transform: `translateY(${(1 - p) * 0.5}em) scale(${0.9 + p * 0.1})`, filter: `blur(${(1 - p) * 14}px)`,
            ...(accent.includes(bare) ? gradientText : {}) }}>{w.w}</span>
        )
      })}
    </div>
  )
}

/** A capture of a real app window (2x pixels), shown at [width] points with a deep shadow. */
const Shot = ({ src, width, style }: { src: string; width: number; style?: CSSProperties }) => (
  <Img src={staticFile(`mac/${src}`)} style={{ width, display: 'block',
    filter: 'drop-shadow(0 40px 60px rgba(0,0,0,.55)) drop-shadow(0 12px 20px rgba(0,0,0,.35))', ...style }} />
)

/** A drawn terminal window. Lines are [text, at, kind]: a command types out, output appears. */
type TermLine = { text: string; at: number; kind?: 'cmd' | 'out' | 'good' | 'dim' }
export const Term = ({ lines, width = 1100, height = 520, title = 'zsh', style }: {
  lines: TermLine[]; width?: number; height?: number; title?: string; style?: CSSProperties
}) => {
  const frame = useCurrentFrame()
  const t = frame / FPS
  return (
    <div style={{ width, height, borderRadius: 18, overflow: 'hidden', background: 'rgba(17,17,20,.96)',
      border: '1px solid rgba(255,255,255,.10)', boxShadow: '0 40px 80px -20px rgba(0,0,0,.7), 0 10px 30px rgba(0,0,0,.4)', ...style }}>
      <div style={{ height: 52, display: 'flex', alignItems: 'center', gap: 9, padding: '0 20px', borderBottom: '1px solid rgba(255,255,255,.06)' }}>
        {['#ff5f57', '#febc2e', '#28c840'].map((c) => <div key={c} style={{ width: 14, height: 14, borderRadius: 7, background: c }} />)}
        <div style={{ flex: 1, textAlign: 'center', marginRight: 60, fontFamily: DISPLAY, fontWeight: 600, fontSize: 19, color: C.muted }}>{title}</div>
      </div>
      <div style={{ padding: '24px 30px', fontFamily: MONO, fontSize: 27, lineHeight: 1.55, whiteSpace: 'pre' }}>
        {lines.map((l, i) => {
          if (t < l.at) return null
          if (l.kind === 'cmd' || l.kind === undefined) {
            const n = Math.floor(Math.min(1, (t - l.at) / Math.max(0.35, l.text.length * 0.028)) * l.text.length)
            const typing = n < l.text.length || Math.floor(t * 2.2) % 2 === 0
            const later = lines.slice(i + 1).some((m) => t >= m.at)
            return (
              <div key={i}><span style={{ color: '#ff6a45' }}>❯ </span><span style={{ color: C.text }}>{l.text.slice(0, n)}</span>
                {!later && typing && <span style={{ background: C.text, color: C.text }}>▏</span>}</div>
            )
          }
          const p = ramp(frame, l.at, l.at + 0.25)
          const color = l.kind === 'good' ? '#4ade80' : l.kind === 'dim' ? '#6b6b73' : '#c9c9d1'
          return <div key={i} style={{ color, opacity: p }}>{l.text}</div>
        })}
      </div>
    </div>
  )
}

/** A ring that grows and fades from a point, for a press or a touch. */
export const Pulse = ({ at, x, y, size = 90, color = C.ember }: { at: number; x: number | string; y: number | string; size?: number; color?: string }) => {
  const frame = useCurrentFrame()
  return (
    <>
      {[0, 0.18].map((d) => {
        const p = ramp(frame, at + d, at + d + 0.8, Easing.out(Easing.cubic))
        return <div key={d} style={{ position: 'absolute', left: x, top: y, width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2,
          borderRadius: '50%', border: `3px solid ${color}`, opacity: p > 0 && p < 1 ? 1 - p : 0, transform: `scale(${0.4 + p * 1.6})` }} />
      })}
    </>
  )
}

// ─── 1. Your SSH keys live in a file. Anyone who copies it becomes you. ─────

const KEY_LINES = Array.from({ length: 5 }, (_, i) =>
  Array.from({ length: 52 }, (_, j) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'[Math.floor(random(`k${i}-${j}`) * 64)]).join(''))

const OpenScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const v = vo('open')
  const copies = v + wordAt('open', 'copies')
  const out = ramp(frame, S.open.dur - 0.5, S.open.dur, Easing.in(Easing.cubic))
  const block = (
    <Term width={V ? 1000 : 1060} height={430} title="~/.ssh" lines={[
      { text: 'cat ~/.ssh/id_ed25519', at: 0.25 },
      { text: '-----BEGIN OPENSSH PRIVATE KEY-----', at: 1.0, kind: 'out' },
      ...KEY_LINES.map((text, i) => ({ text, at: 1.05 + i * 0.05, kind: 'dim' as const })),
      { text: '-----END OPENSSH PRIVATE KEY-----', at: 1.35, kind: 'out' },
    ]} />
  )
  return (
    <Stage>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', paddingBottom: V ? 260 : 150, opacity: 1 - out, filter: `blur(${out * 14}px)` }}>
        <div style={{ position: 'relative' }}>
          {/* Copies drift away from the original, tinted red. */}
          {[-1, 1, 0].map((dir, i) => {
            const p = ramp(frame, copies + i * 0.12, copies + i * 0.12 + 1.1)
            return (
              <div key={i} style={{ position: 'absolute', inset: 0, opacity: p * 0.5 * (1 - ramp(frame, copies + 1.6, copies + 2.2)),
                transform: `translate(${dir * p * (V ? 300 : 520)}px, ${(dir === 0 ? -1 : 0.4) * p * (V ? 420 : 220)}px) rotate(${dir * p * 7}deg) scale(${1 - p * 0.25})`,
                filter: 'sepia(1) saturate(6) hue-rotate(-30deg) blur(1px)' }}>{block}</div>
            )
          })}
          <div style={{ position: 'relative', transform: `scale(${1 + ramp(frame, 0, 5.5, Easing.linear) * 0.04})` }}>{block}</div>
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'flex-end', paddingBottom: V ? 330 : 110, opacity: 1 - out }}>
        <Say name="open" at={v} size={V ? 76 : 70} accent={['you']} width={V ? 940 : 1600} />
      </AbsoluteFill>
    </Stage>
  )
}

// ─── 2. Move them into VaultSpec Pass. ──────────────────────────────────────

const MoveScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const v = vo('move')
  const fly = ramp(frame, v + 0.1, v + wordAt('move', 'vaultspec') + 0.2, Easing.inOut(Easing.cubic))
  const land = ramp(frame, v + wordAt('move', 'vaultspec') + 0.1, v + wordAt('move', 'vaultspec') + 0.5)
  const mark = ramp(frame, 0, 0.6)
  return (
    <Stage>
      <Shell dur={S.move.dur} inDur={0.4} outDur={0.35}>
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', gap: 56 }}>
          <div style={{ position: 'relative', width: 180, height: 180 }}>
            <Mark size={180} style={{ opacity: mark, transform: `scale(${0.7 + mark * 0.3 + land * 0.08 - ramp(frame, v + 1.4, v + 1.9) * 0.08})`,
              filter: `drop-shadow(0 20px ${40 + land * 40}px rgba(255,60,60,${0.35 + land * 0.35}))` }} />
            {/* The key file, flying in from the left and folding into the mark. */}
            <div style={{ position: 'absolute', left: 30, top: 40, width: 120, height: 100, borderRadius: 14,
              background: '#1d1d22', border: '1px solid rgba(255,255,255,.16)', display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: MONO, fontSize: 18, color: C.muted, opacity: fly > 0 && fly < 1 ? 1 : 0,
              transform: `translate(${(1 - fly) * -700}px, ${Math.sin(fly * Math.PI) * -120}px) scale(${1 - fly * 0.7}) rotate(${(1 - fly) * -20}deg)` }}>
              id_ed25519
            </div>
          </div>
          <Say name="move" at={v} size={V ? 100 : 110} accent={['vaultspec', 'pass']} width={V ? 940 : 1500} />
        </AbsoluteFill>
      </Shell>
    </Stage>
  )
}

// ─── 3. A built-in SSH agent. ssh, git and GitHub just work. ───────────────

const AgentScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const v = vo('agent')
  const rise = ramp(frame, 0, 1.2)
  const drift = ramp(frame, 0, S.agent.dur, Easing.linear)
  const chips = [
    { label: 'ssh', at: v + wordAt('agent', 'ssh') },
    { label: 'git', at: v + wordAt('agent', 'git') },
    { label: 'GitHub', at: v + wordAt('agent', 'github') },
  ]
  return (
    <Stage>
      <Shell dur={S.agent.dur} inDur={0.3} outDur={0.4} from="none">
        <AbsoluteFill style={{ perspective: 2400, alignItems: 'center', justifyContent: 'flex-start', paddingTop: V ? 600 : 250 }}>
          <div style={{ transform: `translateY(${(1 - rise) * 500}px) rotateX(${(1 - rise) * 26}deg) scale(${1.0 + drift * 0.06})`,
            transformOrigin: '50% 20%', opacity: rise }}>
            <Shot src="main_ssh.png" width={V ? 1020 : 1440} />
          </div>
        </AbsoluteFill>
        <AbsoluteFill style={{ background: V ? 'linear-gradient(rgba(11,11,14,.94) 0%, rgba(11,11,14,.6) 26%, transparent 34%)' : 'linear-gradient(rgba(11,11,14,.94) 0%, rgba(11,11,14,.6) 20%, transparent 32%)' }} />
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: V ? 260 : 70 }}>
          <Say name="agent" at={v} size={V ? 76 : 68} accent={['ssh', 'agent']} width={V ? 940 : 1700} />
        </AbsoluteFill>
        <AbsoluteFill style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', gap: 22, paddingBottom: V ? 380 : 70 }}>
          {chips.map((c) => {
            const p = ramp(frame, c.at - 0.05, c.at + 0.45)
            return (
              <div key={c.label} style={{ opacity: p, transform: `translateY(${(1 - p) * 40}px) scale(${0.85 + p * 0.15})`,
                display: 'flex', alignItems: 'center', gap: 14, padding: '16px 30px', borderRadius: 999,
                background: 'rgba(20,20,24,.92)', border: '1px solid rgba(255,255,255,.14)', boxShadow: '0 20px 40px rgba(0,0,0,.5)',
                fontFamily: MONO, fontSize: 34, color: C.text }}>
                <span style={{ width: 30, height: 30, borderRadius: 15, background: '#22c55e', color: '#04170a', fontSize: 20, fontWeight: 800,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: DISPLAY }}>✓</span>
                {c.label}
              </div>
            )
          })}
        </AbsoluteFill>
      </Shell>
    </Stage>
  )
}

// ─── 4. Set it up in one click. ────────────────────────────────────────────

const SetupScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const v = vo('setup')
  const click = v + wordAt('setup', 'click') - 0.1
  const W = V ? 1000 : 1240, H = W * 1304 / 1560
  const zoom = ramp(frame, 0, S.setup.dur, Easing.inOut(Easing.cubic))
  const press = Math.sin(ramp(frame, click, click + 0.25, Easing.linear) * Math.PI)
  const done = ramp(frame, click + 0.15, click + 0.5)
  // Turn On and step 2's number, as fractions of the capture.
  const btn = { x: 0.213 * W, y: 0.499 * H }
  const step = { x: 0.132 * W, y: 0.402 * H }
  return (
    <Stage>
      <Shell dur={S.setup.dur} inDur={0.35} outDur={0.35}>
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'flex-start', paddingTop: V ? 420 : 40 }}>
          <div style={{ position: 'relative', width: W, height: H, transformOrigin: `${btn.x}px ${btn.y}px`, transform: `scale(${1 + zoom * 0.25})` }}>
            <Shot src="setup.png" width={W} />
            <div style={{ position: 'absolute', left: btn.x - 66, top: btn.y - 22, width: 132, height: 44, borderRadius: 10,
              background: 'rgba(0,0,0,.25)', opacity: press }} />
            <Pulse at={click} x={btn.x} y={btn.y} size={110} />
            <div style={{ position: 'absolute', left: step.x - 24, top: step.y - 24, width: 48, height: 48, borderRadius: 24, background: '#34c759',
              display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 800, fontSize: 26, fontFamily: DISPLAY,
              opacity: done, transform: `scale(${0.5 + done * 0.5})` }}>✓</div>
          </div>
        </AbsoluteFill>
        <AbsoluteFill style={{ background: V ? 'linear-gradient(transparent 66%, rgba(11,11,14,.96) 78%)' : 'linear-gradient(transparent 62%, rgba(11,11,14,.96) 84%)' }} />
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'flex-end', paddingBottom: V ? 340 : 70 }}>
          <Say name="setup" at={v} size={96} accent={['one', 'click']} />
        </AbsoluteFill>
      </Shell>
    </Stage>
  )
}

// ─── 5. When anything reaches for a key, Pass asks you first. ──────────────

const AskScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const v = vo('ask')
  const reach = v + wordAt('ask', 'reaches')
  const pop = ramp(frame, reach + 0.1, reach + 0.7, Easing.bezier(0.2, 1.3, 0.4, 1))
  const dim = ramp(frame, reach, reach + 0.5)
  return (
    <Stage>
      <Shell dur={S.ask.dur} inDur={0.35} outDur={0.4}>
        <AbsoluteFill style={V ? { alignItems: 'center', justifyContent: 'flex-start', paddingTop: 300 } : { alignItems: 'flex-start', justifyContent: 'center', paddingLeft: 150, paddingBottom: 110 }}>
          <div style={{ opacity: 1 - dim * 0.45, filter: `blur(${dim * 2}px)` }}>
            <Term width={V ? 980 : 1040} height={380} title="release" lines={[
              { text: 'git add -A', at: 0.15 },
              { text: 'git commit -S -m "Ship the release"', at: 0.6 },
            ]} />
          </div>
        </AbsoluteFill>
        <AbsoluteFill style={V ? { alignItems: 'center', justifyContent: 'flex-start', paddingTop: 640 } : { alignItems: 'flex-end', justifyContent: 'flex-start', paddingRight: 120, paddingTop: 50 }}>
          <div style={{ opacity: Math.min(1, pop * 1.5), transform: `translateY(${(1 - pop) * -260}px) scale(${0.92 + pop * 0.08})`,
            filter: `blur(${(1 - Math.min(1, pop)) * 10}px)` }}>
            <Shot src="popup.png" width={V ? 900 : 780} style={{ filter: 'drop-shadow(0 50px 70px rgba(0,0,0,.6))' }} />
          </div>
        </AbsoluteFill>
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'flex-end', paddingBottom: V ? 300 : 90 }}>
          <Say name="ask" at={v} size={V ? 76 : 66} accent={['asks', 'first']} width={V ? 940 : 1700} />
        </AbsoluteFill>
      </Shell>
    </Stage>
  )
}

// ─── 6. One touch, and you're through. ─────────────────────────────────────

const AgentsScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const v = vo('agents')
  const W = V ? 980 : 1000, H = W * 748 / 892
  const push = ramp(frame, 0, S.agents.dur, Easing.inOut(Easing.cubic))
  const touch = v + wordAt('agents', 'touch') + 0.05
  const ok = ramp(frame, touch + 0.25, touch + 0.65)
  const finger = { x: 0.874 * W, y: 0.85 * H }
  return (
    <Stage>
      <Shell dur={S.agents.dur} inDur={0.35} outDur={0.35}>
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', paddingTop: V ? 120 : 170 }}>
          <div style={{ position: 'relative', width: W, height: H, transform: `scale(${0.98 + push * 0.06})` }}>
            <Shot src="popup.png" width={W} />
            <Pulse at={touch} x={finger.x} y={finger.y} size={120} />
            <div style={{ position: 'absolute', left: finger.x - 46, top: finger.y - 46, width: 92, height: 92, borderRadius: 46,
              background: '#34c759', boxShadow: '0 10px 30px rgba(52,199,89,.5)', display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'white', fontSize: 50, fontWeight: 800, fontFamily: DISPLAY, opacity: ok, transform: `scale(${0.4 + ok * 0.6})` }}>✓</div>
          </div>
        </AbsoluteFill>
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: V ? 330 : 64 }}>
          <Say name="agents" at={v} size={96} accent={['touch']} width={V ? 940 : 1800} />
        </AbsoluteFill>
      </Shell>
    </Stage>
  )
}

// ─── 7. Every commit, signed. ──────────────────────────────────────────────

const SignScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const v = vo('sign')
  const stamp = v + wordAt('sign', 'signed')
  const s = ramp(frame, stamp, stamp + 0.35, Easing.bezier(0.2, 0, 0, 1))
  return (
    <Stage>
      <Shell dur={S.sign.dur} inDur={0.3} outDur={0.35}>
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', paddingTop: V ? 80 : 140 }}>
          <div style={{ position: 'relative', transform: V ? 'scale(0.76)' : undefined }}>
            <Term width={1320} height={400} title="release" lines={[
              { text: 'git log --show-signature -1', at: 0.05 },
              { text: 'commit 4eee79e8a9cdaed03439724e682f64344336a466', at: 0.55, kind: 'out' },
              { text: 'Good "git" signature for you@vaultspec.dev with ED25519 key', at: 0.7, kind: 'good' },
              { text: '    SHA256:gu2WvQulXRcKjSuT3X1HEJyWfkdVxyStsIa5QjbC+IY', at: 0.75, kind: 'good' },
              { text: '    Ship the release', at: 0.85, kind: 'out' },
            ]} />
            <div style={{ position: 'absolute', right: 40, top: 74, padding: '10px 26px', borderRadius: 999, border: '2px solid #3fb950',
              color: '#3fb950', fontFamily: DISPLAY, fontWeight: 700, fontSize: 34, background: 'rgba(63,185,80,.12)',
              opacity: s, transform: `scale(${2 - s}) rotate(${(1 - s) * -8}deg)` }}>Verified</div>
          </div>
        </AbsoluteFill>
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: V ? 470 : 80 }}>
          <Say name="sign" at={v} size={96} accent={['signed']} width={V ? 940 : 1500} />
        </AbsoluteFill>
      </Shell>
    </Stage>
  )
}

// ─── 8. And the private key never leaves Pass. ─────────────────────────────

const NeverScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const v = vo('never')
  const t = frame / FPS
  const never = v + wordAt('never', 'never')
  const glow = ramp(frame, never, never + 0.6)
  return (
    <Stage>
      <Shell dur={S.never.dur} inDur={0.4} outDur={0.45}>
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', opacity: 0.32, filter: 'blur(5px)',
          transform: `scale(${1.15 + t * 0.012}) rotate(-3deg)` }}>
          <Shot src="settings_keys.png" width={1300} />
        </AbsoluteFill>
        <AbsoluteFill style={{ background: 'radial-gradient(55% 55% at 50% 50%, rgba(11,11,14,.55), rgba(11,11,14,.92))' }} />
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', gap: 44 }}>
          <div style={{ fontFamily: MONO, fontSize: V ? 26 : 30, color: C.muted, opacity: ramp(frame, 0.2, 0.8) }}>
            {scramble('-----BEGIN OPENSSH PRIVATE KEY-----', 1 - glow, 'never', frame).replace(/[^-\s]/g, (c, i) => (glow > 0.98 ? '•' : c))}
          </div>
          <Say name="never" at={v} size={V ? 96 : 104} accent={['never']} width={V ? 940 : 1600} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, opacity: glow, transform: `translateY(${(1 - glow) * 20}px)` }}>
            <Mark size={56} />
            <div style={{ fontFamily: DISPLAY, fontWeight: 600, fontSize: V ? 30 : 32, color: C.muted }}>Sealed in your vault. Signed inside Pass.</div>
          </div>
        </AbsoluteFill>
      </Shell>
    </Stage>
  )
}

// ─── 9. VaultSpec Pass. Now on Mac. Download it; iPhone and Android next. ──

const OutroScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const t = frame / FPS
  const hit = HIT - S.outro.at
  const rise = ramp(frame, 0, 1.4)
  const brand = ramp(frame, vo('outro') - 0.1, vo('outro') + 0.5)
  const slam = ramp(frame, hit - 0.06, hit + 0.35, Easing.bezier(0.2, 0, 0, 1))
  const flash = ramp(frame, hit, hit + 0.5)
  const shake = t > hit && t < hit + 0.3 ? Math.sin(t * 90) * (1 - (t - hit) / 0.3) * 10 : 0
  const fadeOut = ramp(frame, S.outro.dur - 1.5, S.outro.dur, Easing.in(Easing.quad))
  const tags = ['SSH agent', 'Git signing', 'Touch ID', 'Safari AutoFill']
  // "Now on Mac" lifts away for the download link as the second line starts
  const rel = (word: string) => S.release.vo - S.outro.at + wordAt('release', word)
  const settle = ramp(frame, rel('download') - 0.5, rel('download') + 0.3, Easing.bezier(0.65, 0, 0.35, 1))
  const link = ramp(frame, rel('download') - 0.1, rel('download') + 0.5)
  const open = ramp(frame, rel('open') - 0.1, rel('open') + 0.4)
  const proof = ramp(frame, rel('signed') - 0.1, rel('signed') + 0.4)
  const notary = ramp(frame, rel('notarized') - 0.1, rel('notarized') + 0.4)
  const iphone = ramp(frame, rel('iphone') - 0.1, rel('iphone') + 0.4)
  const android = ramp(frame, rel('android') - 0.1, rel('android') + 0.4)
  return (
    <Stage>
      <AbsoluteFill style={{ opacity: 1 - fadeOut, transform: `translate(${shake}px, ${shake * 0.6}px)` }}>
        <Shell dur={S.outro.dur} inDur={0.4} outDur={0}>
          <AbsoluteFill style={{ perspective: 2600, alignItems: 'center', justifyContent: 'flex-start', paddingTop: (V ? 760 : 430) + (1 - rise) * 500 }}>
            <div style={{ transform: `rotateX(${14 + (1 - rise) * 20}deg) translateZ(${-slam * 260}px)`, opacity: 0.9 - slam * 0.35,
              filter: `blur(${slam * 4}px)` }}>
              <Shot src="lock.png" width={V ? 1040 : 1500} />
            </div>
          </AbsoluteFill>
          <AbsoluteFill style={{ background: 'linear-gradient(rgba(11,11,14,.9) 0%, rgba(11,11,14,.4) 34%, transparent 50%, rgba(11,11,14,.85) 100%)' }} />
          <AbsoluteFill style={{ alignItems: 'center', paddingTop: V ? 250 : 80, opacity: brand, transform: `translateY(${(1 - brand) * -30 - slam * 20}px)` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 26 }}>
              <Mark size={96} style={{ filter: 'drop-shadow(0 14px 30px rgba(255,60,60,.4))' }} />
              <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: V ? 80 : 90, letterSpacing: '-0.04em', color: C.text, whiteSpace: 'nowrap' }}>
                VaultSpec <span style={gradientText}>Pass</span>
              </div>
            </div>
          </AbsoluteFill>
          <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', top: V ? 40 - settle * 330 : 60 - settle * 150 }}>
            <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: V ? 220 : 230, textAlign: 'center', letterSpacing: '-0.05em', whiteSpace: 'nowrap', lineHeight: 0.92,
              opacity: slam, transform: `scale(${(2.2 - slam * 1.2) * (1 - settle * 0.45)})`, filter: `blur(${(1 - slam) * 30}px) drop-shadow(0 20px 60px rgba(0,0,0,.6))` }}>
              <span style={{ color: C.text }}>Now on </span>{V && <br />}<span style={gradientText}>Mac</span>
            </div>
          </AbsoluteFill>
          {/* Download: the release URL, and that the build is signed and notarized */}
          <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', top: V ? 60 : 150, gap: 24 }}>
            <div style={{ opacity: link, transform: `translateY(${(1 - link) * 30}px) scale(${0.96 + link * 0.04})`, display: 'flex', alignItems: 'center', gap: 22,
              padding: V ? '18px 30px' : '20px 36px', borderRadius: 999, background: 'rgba(17,17,20,.88)', border: '1px solid rgba(255,120,80,.45)',
              boxShadow: '0 0 0 1px rgba(255,255,255,.04) inset, 0 30px 80px -24px rgba(255,90,60,.55)' }}>
              <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="#ff6a45" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M5 21h14" />
              </svg>
              <span style={{ fontFamily: MONO, fontWeight: 600, fontSize: V ? 40 : 46, color: C.text, letterSpacing: '-0.01em' }}>
                vaultspec.me/<span style={gradientText}>download/mac</span>
              </span>
              <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: V ? 24 : 26, padding: '6px 16px', borderRadius: 999,
                background: 'linear-gradient(135deg, #ff6a45, #e0337a)', color: '#fff' }}>v1.2</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', maxWidth: V ? 960 : 1500, gap: 14 }}>
              {[['Open source · GPL-3.0', open], ['Signed with Developer ID', proof], ['Notarized by Apple', notary]].map(([label, q]) => (
                <div key={label as string} style={{ opacity: q as number, transform: `translateY(${(1 - (q as number)) * 12}px)`, display: 'flex', alignItems: 'center', gap: 10,
                  padding: '9px 20px', borderRadius: 999, background: 'rgba(40,200,120,.10)', border: '1px solid rgba(40,200,120,.35)',
                  fontFamily: DISPLAY, fontWeight: 600, fontSize: V ? 32 : 26, color: '#7be3a8' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                  {label as string}
                </div>
              ))}
            </div>
          </AbsoluteFill>
          <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'flex-end', paddingBottom: V ? 300 : 70, gap: 26 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', maxWidth: V ? 1000 : 1600, gap: 16 }}>
              {tags.map((tag, i) => {
                const q = ramp(frame, hit + 0.6 + i * 0.15, hit + 1.0 + i * 0.15)
                return <div key={tag} style={{ opacity: q, transform: `translateY(${(1 - q) * 16}px)`, padding: '10px 26px', borderRadius: 999,
                  border: '1px solid rgba(255,255,255,.16)', background: 'rgba(255,255,255,.06)', color: C.text,
                  fontFamily: DISPLAY, fontWeight: 600, fontSize: V ? 36 : 30 }}>{tag}</div>
              })}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontFamily: DISPLAY, fontWeight: 600, fontSize: V ? 34 : 28, color: C.muted }}>
              {[['iPhone', iphone], ['Android', android]].map(([label, q]) => (
                <div key={label as string} style={{ opacity: q as number, transform: `translateY(${(1 - (q as number)) * 12}px)`, display: 'flex', alignItems: 'center', gap: 10,
                  padding: '6px 8px 6px 20px', borderRadius: 999, border: '1px solid rgba(255,255,255,.14)', background: 'rgba(255,255,255,.04)', color: C.text }}>
                  {label as string}
                  <span style={{ fontSize: V ? 22 : 19, fontWeight: 700, padding: '4px 12px', borderRadius: 999, background: 'rgba(255,255,255,.10)', color: C.muted }}>Coming soon</span>
                </div>
              ))}
            </div>
          </AbsoluteFill>
        </Shell>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(60% 60% at 50% 55%, rgba(255,110,60,${(1 - flash) * (t > hit ? 0.7 : 0)}), transparent 70%)`, mixBlendMode: 'screen' }} />
    </Stage>
  )
}

// ─── Sound ─────────────────────────────────────────────────────────────────

const LINES = Object.keys(S) as (keyof typeof S)[]
const speaking = (t: number) => LINES.some((n) => t > S[n].vo - 0.15 && t < S[n].vo + say(n).duration + 0.2)

const Soundtrack = () => {
  const sfx = (file: string, at: number, volume: number) => (
    <Sequence from={sec(at)} layout="none"><Audio src={staticFile(`brand/${file}`)} volume={volume} /></Sequence>
  )
  return (
    <>
      <Audio src={staticFile('brand/music.mp3')} volume={(f) => {
        const t = f / FPS
        const duck = speaking(t) ? 0.3 : 0.55
        return duck * interpolate(t, [0, 0.6, SSH_TOTAL - 1.5, SSH_TOTAL], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
      }} />
      {LINES.map((n) => (
        <Sequence key={n} from={sec(S[n].vo)} layout="none"><Audio src={staticFile(say(n).file)} volume={1} /></Sequence>
      ))}
      {[S.move.at, S.agent.at, S.setup.at, S.ask.at, S.agents.at, S.sign.at, S.never.at].map((t) => sfx('sfx_whoosh.mp3', t - 0.15, 0.3))}
      {sfx('sfx_tick.mp3', S.setup.vo + wordAt('setup', 'click') - 0.1, 0.6)}
      {sfx('sfx_tick.mp3', S.ask.vo + wordAt('ask', 'reaches') + 0.15, 0.5)}
      {sfx('sfx_tick.mp3', S.agents.vo + wordAt('agents', 'touch') + 0.3, 0.6)}
      {sfx('sfx_hit.mp3', S.sign.vo + wordAt('sign', 'signed'), 0.4)}
      {sfx('sfx_riser.mp3', HIT - 2.0, 0.4)}
      {sfx('sfx_hit.mp3', HIT, 0.7)}
    </>
  )
}

export const SSHTeaser = () => {
  useFonts()
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      <Scene name="open"><OpenScene /></Scene>
      <Scene name="move"><MoveScene /></Scene>
      <Scene name="agent"><AgentScene /></Scene>
      <Scene name="setup"><SetupScene /></Scene>
      <Scene name="ask"><AskScene /></Scene>
      <Scene name="agents"><AgentsScene /></Scene>
      <Scene name="sign"><SignScene /></Scene>
      <Scene name="never"><NeverScene /></Scene>
      <Scene name="outro"><OutroScene /></Scene>
      <Soundtrack />
    </AbsoluteFill>
  )
}
