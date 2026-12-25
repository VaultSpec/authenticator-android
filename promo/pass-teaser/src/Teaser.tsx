import type { ReactNode } from 'react'
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import {
  C, DISPLAY, FPS, Kinetic, MONO, Mark, Phone, Shell, Stage, expo, gradientText, inOut, line, ramp, scramble, sec, useFonts,
} from './kit'
import type { LineName } from './kit'

/** Scene start, length and when its narration starts (seconds, absolute). The music's hit is at 32.0s. */
const S = {
  open:   { at: 0.0,  dur: 4.8, vo: 0.5 },
  vault:  { at: 4.6,  dur: 3.8, vo: 4.85 },
  name:   { at: 8.2,  dur: 2.8, vo: 8.75 },
  phones: { at: 10.8, dur: 3.4, vo: 11.05 },
  codes:  { at: 14.0, dur: 3.6, vo: 14.25 },
  gen:    { at: 17.4, dur: 3.0, vo: 17.6 },
  dark:   { at: 20.2, dur: 3.4, vo: 20.4 },
  crypto: { at: 23.4, dur: 5.4, vo: 23.7 },
  outro:  { at: 28.6, dur: 8.9, vo: 29.67 },
} as const
const HIT = 32.0
export const TOTAL = 37.5

const Scene = ({ name, children }: { name: keyof typeof S; children: ReactNode }) => (
  <Sequence name={name} from={sec(S[name].at)} durationInFrames={sec(S[name].dur)}>{children}</Sequence>
)
/** Narration start relative to its scene. */
const vo = (name: keyof typeof S) => S[name].vo - S[name].at
/** True in the 9:16 composition. */
const useVertical = () => { const { width, height } = useVideoConfig(); return height > width }

// ─── 1. Your passwords. Your passkeys. Your two-factor codes. ───────────────

const CipherRain = ({ opacity = 1 }: { opacity?: number }) => {
  const frame = useCurrentFrame()
  const { width, height } = useVideoConfig()
  return (
    <AbsoluteFill style={{ opacity, fontFamily: MONO, fontSize: 22, color: 'rgba(255,255,255,.16)', overflow: 'hidden' }}>
      {Array.from({ length: Math.ceil(width / 58) }, (_, c) => {
        const speed = 1.2 + random(`s${c}`) * 2.4
        const y = ((frame * speed + random(`o${c}`) * (height + 300)) % (height + 400)) - 400
        const chars = Array.from({ length: 22 }, (_, r) => scramble('x', 0, `${c}-${r}`, frame + r * 3)).join('\n')
        return <pre key={c} style={{ position: 'absolute', left: c * 58 + 6, top: y, margin: 0, lineHeight: '30px',
          maskImage: 'linear-gradient(transparent, black 40%, transparent)', WebkitMaskImage: 'linear-gradient(transparent, black 40%, transparent)' }}>{chars}</pre>
      })}
    </AbsoluteFill>
  )
}

const OpenScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const w = line('open').words
  const rows = [
    { lead: 'Your', key: 'passwords.', t: vo('open') + w[0].start },
    { lead: 'Your', key: 'passkeys.', t: vo('open') + w[2].start },
    { lead: 'Your', key: 'two-factor codes.', t: vo('open') + w[4].start },
  ]
  const collapse = ramp(frame, 4.25, 4.8, Easing.in(Easing.cubic))
  return (
    <Stage>
      <CipherRain opacity={interpolate(frame, [0, 20], [0, 1], { extrapolateRight: 'clamp' })} />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', transform: `scale(${1 - collapse * 0.6})`,
        opacity: 1 - collapse, filter: `blur(${collapse * 16}px)` }}>
        {rows.map((r, i) => {
          const p = ramp(frame, r.t - 0.05, r.t + 0.5)
          const s = ramp(frame, r.t, r.t + 0.6, Easing.linear)
          const later = rows[i + 1] ? ramp(frame, rows[i + 1].t, rows[i + 1].t + 0.5) : 0
          return (
            <div key={i} style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: V ? 88 : 118, textAlign: 'center', letterSpacing: '-0.04em', lineHeight: 1.08,
              color: C.text, opacity: p * (1 - later * 0.55), transform: `translateY(${(1 - p) * 40}px)`, filter: `blur(${(1 - p) * 10}px)` }}>
              {r.lead} <span style={gradientText}>{scramble(r.key, s, `k${i}`, frame)}</span>
            </div>
          )
        })}
      </AbsoluteFill>
    </Stage>
  )
}

// ─── 2. One vault, sealed on your device before anything leaves it. ────────

const VaultScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const { width, height } = useVideoConfig()
  const w = line('vault').words
  const sealAt = vo('vault') + w[2].start
  const ring = ramp(frame, 0.1, 1.4, inOut)
  const seal = ramp(frame, sealAt, sealAt + 0.35, Easing.bezier(0.5, 0, 0.2, 1.4))
  const pulse = ramp(frame, sealAt + 0.1, sealAt + 1.1)
  const pull = ramp(frame, 0, sealAt + 0.2, Easing.in(Easing.cubic))
  return (
    <Stage>
      <Shell dur={S.vault.dur} inDur={0.35}>
        {/* Ciphertext tiles drawn into the vault */}
        <AbsoluteFill>
          {Array.from({ length: 26 }, (_, i) => {
            const ang = random(`a${i}`) * Math.PI * 2 + frame * 0.01
            const r0 = 520 + random(`r${i}`) * 380
            const r = r0 * (1 - pull * 0.92)
            return <div key={i} style={{ position: 'absolute', left: width / 2 + Math.cos(ang) * r * (V ? 0.8 : 1.4) - 60, top: height * (V ? 0.42 : 0.435) + Math.sin(ang) * r * (V ? 1.4 : 0.8) - 18,
              fontFamily: MONO, fontSize: 24, color: i % 4 === 0 ? C.ember : 'rgba(255,255,255,.55)', opacity: (1 - pull) * 0.9,
              padding: '6px 12px', border: '1px solid rgba(255,255,255,.14)', borderRadius: 10, background: 'rgba(255,255,255,.04)' }}>
              {scramble('a9F2', 0, `t${i}`, frame)}
            </div>
          })}
        </AbsoluteFill>
        <AbsoluteFill style={{ alignItems: 'center', top: -90, justifyContent: 'center' }}>
          <svg width="420" height="420" viewBox="0 0 420 420">
            <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff5a26" /><stop offset="1" stopColor="#ff2d78" /></linearGradient></defs>
            <circle cx="210" cy="210" r="170" fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="2" />
            <circle cx="210" cy="210" r="170" fill="none" stroke="url(#g)" strokeWidth="6" strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 170} strokeDashoffset={2 * Math.PI * 170 * (1 - ring)} transform="rotate(-90 210 210)" />
            <circle cx="210" cy="210" r={170 + pulse * 90} fill="none" stroke="url(#g)" strokeWidth={4 * (1 - pulse)} opacity={1 - pulse} />
            {/* Lock: the shackle drops shut on "sealed" */}
            <g transform={`translate(0 ${-34 * (1 - seal)})`}>
              <path d="M168 196 V160 a42 42 0 0 1 84 0 V196" fill="none" stroke={C.text} strokeWidth="16" strokeLinecap="round" />
            </g>
            <rect x="146" y="190" width="128" height="104" rx="22" fill="url(#g)" />
            <circle cx="210" cy="234" r="12" fill={C.ink} /><rect x="204" y="238" width="12" height="28" rx="6" fill={C.ink} />
          </svg>
        </AbsoluteFill>
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'flex-end', paddingBottom: V ? 520 : 150 }}>
          <Kinetic name="vault" at={vo('vault')} size={V ? 74 : 66} accent={['sealed']} width={V ? 900 : 1400} />
        </AbsoluteFill>
      </Shell>
    </Stage>
  )
}

// ─── 3. This is VaultSpec Pass. ────────────────────────────────────────────

const NameScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const flash = 1 - ramp(frame, 0, 0.45)
  const mark = ramp(frame, 0.05, 0.9, Easing.bezier(0.34, 1.56, 0.64, 1))
  const word = ramp(frame, vo('name') + line('name').words[2].start - 0.1, vo('name') + line('name').words[3].start + 0.5, inOut)
  const sweep = ramp(frame, vo('name') + 0.9, vo('name') + 1.9, inOut)
  return (
    <Stage>
      <Shell dur={S.name.dur} inDur={0} outDur={0.35}>
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', flexDirection: V ? 'column' : 'row', gap: V ? 56 : 44 }}>
          <div style={{ transform: `scale(${0.3 + mark * 0.7}) rotate(${(1 - mark) * -28}deg)`, opacity: Math.min(1, mark * 2),
            filter: 'drop-shadow(0 30px 60px rgba(255,60,60,.45))' }}>
            <Mark size={200} />
          </div>
          <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: V ? 106 : 150, letterSpacing: '-0.045em', color: C.text, position: 'relative', whiteSpace: 'nowrap',
            clipPath: `inset(-20% ${(1 - word) * 100}% -20% 0)`, transform: `translateX(${(1 - word) * -40}px)` }}>
            VaultSpec <span style={gradientText}>Pass</span>
            <div style={{ position: 'absolute', inset: 0, transform: `translateX(${-120 + sweep * 240}%)`, mixBlendMode: 'overlay',
              background: 'linear-gradient(100deg, transparent 35%, rgba(255,255,255,.9) 50%, transparent 65%)' }} />
          </div>
        </AbsoluteFill>
      </Shell>
      <AbsoluteFill style={{ background: '#fff', opacity: flash * 0.85, mixBlendMode: 'screen' }} />
    </Stage>
  )
}

// ─── 4. Built for iPhone. And for Android. ─────────────────────────────────


const PhonesScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const w = line('phones').words
  const ios = ramp(frame, vo('phones') + w[2].start - 0.35, vo('phones') + w[2].start + 0.6)
  const and = ramp(frame, vo('phones') + w[5].start - 0.35, vo('phones') + w[5].start + 0.6)
  const drift = interpolate(frame, [0, sec(S.phones.dur)], [0, 1])
  return (
    <Stage>
      <Shell dur={S.phones.dur} inDur={0.3}>
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: V ? 250 : 70 }}>
          <Kinetic name="phones" at={vo('phones')} size={V ? 84 : 72} accent={['iphone', 'android']} width={V ? 860 : 1500} />
        </AbsoluteFill>
        <AbsoluteFill style={{ perspective: 2200, flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-start', gap: V ? 30 : 220, top: V ? 560 : 210 }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center',
            transform: `translateX(${(1 - ios) * -900}px) translateY(${40 - drift * 60}px) rotateY(${18 + (1 - ios) * 40 - drift * 8}deg) rotateZ(${(1 - ios) * -8}deg)`, opacity: ios }}>
            <Phone clip="ios_home" from={3.0} height={V ? 980 : 760} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center',
            transform: `translateX(${(1 - and) * 900}px) translateY(${40 - drift * 60}px) rotateY(${-18 - (1 - and) * 40 + drift * 8}deg) rotateZ(${(1 - and) * 8}deg)`, opacity: and }}>
            <Phone clip="and_home" from={0.6} height={V ? 980 : 760} />
          </div>
        </AbsoluteFill>
      </Shell>
    </Stage>
  )
}

// ─── 5. One-time codes, right next to your logins. ─────────────────────────

const CodesScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const t = frame / FPS
  const enter = ramp(frame, 0, 0.9)
  return (
    <Stage>
      <Shell dur={S.codes.dur} inDur={0.35} from="up">
        <AbsoluteFill style={V ? { alignItems: 'center', paddingTop: 230 } : { justifyContent: 'center', paddingLeft: 130 }}>
          <Kinetic name="codes" at={vo('codes')} size={V ? 88 : 84} accent={['one-time', 'codes']} align={V ? 'center' : 'left'} width={V ? 900 : 700} />
          <div style={{ marginTop: 34, fontFamily: MONO, fontSize: 28, color: C.muted, opacity: ramp(frame, 1.6, 2.2) }}>
            {scramble('TOTP  ·  refreshed every 30 seconds', ramp(frame, 1.6, 2.6, Easing.linear), 'totp', frame)}
          </div>
        </AbsoluteFill>
        <AbsoluteFill style={{ perspective: 2000, left: V ? 0 : 820 }}>
          <div style={{ position: 'absolute', left: V ? 470 : 470, top: V ? 640 : 110, transform: `translateZ(-260px) rotateY(${-26 + t * 3}deg) rotateX(6deg) translateX(${(1 - enter) * 500}px)` }}>
            <Phone clip="and_codes" from={2.0} height={V ? 960 : 820} />
          </div>
          <div style={{ position: 'absolute', left: V ? 90 : 60, top: V ? 720 : 150, transform: `rotateY(${-16 + t * 4}deg) rotateX(4deg) translateY(${(1 - enter) * 600}px)` }}>
            <Phone clip="ios_codes" from={1.5} height={V ? 960 : 820} />
          </div>
        </AbsoluteFill>
      </Shell>
    </Stage>
  )
}

// ─── 6. Strong passwords, in a tap. ────────────────────────────────────────

const GenScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const t = frame / FPS
  const secrets = ['k7#Qv9!mZ2@xR4pL', 'Tq8$wN3^hB6&cY1s', 'mP5*rJ0%gV7#eK2z']
  const which = Math.min(2, Math.floor(t / 1.0))
  const settle = ramp(frame, which * 30, which * 30 + 18, Easing.linear)
  const spin = ramp(frame, 0, 0.9)
  return (
    <Stage>
      <Shell dur={S.gen.dur} inDur={0.3}>
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', fontFamily: MONO, fontWeight: 700, fontSize: 220, letterSpacing: '-0.02em',
          color: 'transparent', WebkitTextStroke: '2px rgba(255,90,40,.35)', whiteSpace: 'nowrap', transform: `translateX(${-t * 90 + 120}px)`, top: -40 }}>
          {scramble(secrets[which], settle, `gen${which}`, frame)}
        </AbsoluteFill>
        <AbsoluteFill style={{ perspective: 1800, alignItems: 'center', top: V ? 380 : 70 }}>
          <div style={{ display: 'flex', gap: V ? 30 : 80, transform: `rotateX(${(1 - spin) * 50}deg) rotateZ(${(1 - spin) * -10}deg) translateY(${(1 - spin) * 260}px) scale(${0.8 + spin * 0.2})` }}>
            <div style={{ transform: 'rotateY(14deg)' }}><Phone clip="ios_gen" from={1.35} rate={0.75} height={V ? 980 : 740} /></div>
            <div style={{ transform: 'rotateY(-14deg)' }}><Phone clip="and_gen" from={0.4} height={V ? 980 : 740} /></div>
          </div>
        </AbsoluteFill>
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: V ? 'flex-start' : 'flex-end', paddingBottom: 60, paddingTop: V ? 220 : 0 }}>
          <div style={{ padding: '14px 38px', borderRadius: 999, background: 'rgba(11,11,14,.72)', backdropFilter: 'blur(14px)', border: '1px solid rgba(255,255,255,.1)' }}>
            <Kinetic name="gen" at={vo('gen')} size={V ? 68 : 64} accent={['strong']} />
          </div>
        </AbsoluteFill>
      </Shell>
    </Stage>
  )
}

// ─── 7. Light or dark, it feels at home. ───────────────────────────────────

const DarkWorld = ({ dark }: { dark: boolean }) => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const t = frame / FPS
  return (
    <Stage light={!dark}>
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: V ? 240 : 60 }}>
        <Kinetic name="dark" at={vo('dark')} size={V ? 84 : 76} width={V ? 860 : 1500} color={dark ? C.text : '#141417'} accent={dark ? ['dark'] : ['light']} />
      </AbsoluteFill>
      <AbsoluteFill style={{ perspective: 2000, flexDirection: 'row', justifyContent: 'center', gap: V ? 30 : 120, top: V ? 560 : 210 }}>
        <div style={{ transform: `rotateY(${16 - t * 3}deg)` }}>
          <Phone clip={dark ? 'ios_dark' : 'ios_home'} from={dark ? 3.2 : 4.3} height={V ? 980 : 780} />
        </div>
        <div style={{ transform: `rotateY(${-16 + t * 3}deg)` }}>
          <Phone clip={dark ? 'and_dark' : 'and_home'} from={dark ? 1.3 : 1.0} height={V ? 980 : 780} />
        </div>
      </AbsoluteFill>
    </Stage>
  )
}

const DarkScene = () => {
  const frame = useCurrentFrame()
  const at = vo('dark') + line('dark').words[2].start - 0.15
  const r = interpolate(frame / FPS, [at, at + 0.75], [0, 150], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: inOut })
  return (
    <Shell dur={S.dark.dur} inDur={0.3}>
      <DarkWorld dark={false} />
      <AbsoluteFill style={{ clipPath: `circle(${r}% at 88% 12%)` }}><DarkWorld dark /></AbsoluteFill>
      {/* the wipe's leading edge */}
      <AbsoluteFill style={{ clipPath: `circle(${r}% at 88% 12%)`, boxShadow: 'none', opacity: r > 0 && r < 149 ? 1 : 0,
        background: `radial-gradient(circle at 88% 12%, transparent ${Math.max(0, r * 1.21 - 2)}%, rgba(255,90,40,.55) ${r * 1.21}%, transparent ${r * 1.21 + 0.4}%)` }} />
    </Shell>
  )
}

// ─── 8. Post-quantum encryption. Zero knowledge. Only you can read it. ─────

const CHIPS = ['X-Wing', 'ML-KEM-768', 'X25519', 'AES-256-GCM', 'Argon2id', 'Ed25519', 'ML-DSA-65', 'HKDF-SHA256']

const CryptoScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const { width, height } = useVideoConfig()
  const w = line('crypto').words
  const beats = [
    { text: 'Post-quantum encryption.', at: vo('crypto') + w[0].start },
    { text: 'Zero knowledge.', at: vo('crypto') + w[2].start },
    { text: 'Only you can read it.', at: vo('crypto') + w[4].start },
  ]
  return (
    <Stage>
      <Shell dur={S.crypto.dur} inDur={0.35}>
        <AbsoluteFill style={{ perspective: 900 }}>
          {Array.from({ length: 24 }, (_, i) => {
            const chip = CHIPS[i % CHIPS.length]
            const cycle = 4.2
            const z = (((frame / FPS + random(`z${i}`) * cycle) % cycle) / cycle) // 0 far → 1 near
            const x = (random(`x${i}`) - 0.5) * width * 1.35
            const y = (random(`y${i}`) - 0.5) * height * 1.4
            return <div key={i} style={{ position: 'absolute', left: width / 2, top: height / 2, fontFamily: MONO, fontSize: 30, whiteSpace: 'nowrap',
              color: i % 3 === 0 ? '#ff7a50' : 'rgba(255,255,255,.75)', padding: '10px 20px', borderRadius: 14,
              border: '1px solid rgba(255,255,255,.14)', background: 'rgba(255,255,255,.04)',
              opacity: Math.sin(z * Math.PI) * 0.8, transform: `translate(-50%,-50%) translate3d(${x * z}px, ${y * z}px, ${-1400 + z * 1500}px)` }}>{chip}</div>
          })}
        </AbsoluteFill>
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
          {beats.map((b, i) => {
            const p = ramp(frame, b.at - 0.05, b.at + 0.45)
            const next = beats[i + 1] ? ramp(frame, beats[i + 1].at - 0.1, beats[i + 1].at + 0.3) : ramp(frame, S.crypto.dur - 0.6, S.crypto.dur)
            return <div key={i} style={{ position: 'absolute', fontFamily: DISPLAY, fontWeight: 800, fontSize: V ? 132 : i === 2 ? 150 : 130, lineHeight: 1.02, textAlign: 'center', width: V ? 900 : undefined,
              letterSpacing: '-0.045em', color: C.text, opacity: p * (1 - next), whiteSpace: V ? 'normal' : 'nowrap',
              transform: `translateY(${(1 - p) * 60 - next * 80}px) scale(${1.25 - p * 0.25 + next * 0.1})`, filter: `blur(${(1 - p) * 16 + next * 12}px)` }}>
              {i === 2 ? <>Only <span style={gradientText}>you</span> can read it.</> : b.text}
            </div>
          })}
        </AbsoluteFill>
      </Shell>
    </Stage>
  )
}

// ─── 9. VaultSpec Pass, for iOS and Android. Coming soon. ──────────────────

const OutroScene = () => {
  const frame = useCurrentFrame()
  const V = useVertical()
  const t = frame / FPS
  const hit = HIT - S.outro.at
  const rise = ramp(frame, 0, 1.3)
  const brand = ramp(frame, vo('outro') - 0.1, vo('outro') + 0.6)
  const slam = ramp(frame, hit - 0.06, hit + 0.35, Easing.bezier(0.2, 0, 0, 1))
  const flash = ramp(frame, hit, hit + 0.5)
  const shake = t > hit && t < hit + 0.3 ? Math.sin(t * 90) * (1 - (t - hit) / 0.3) * 10 : 0
  const fadeOut = ramp(frame, S.outro.dur - 1.6, S.outro.dur, Easing.in(Easing.quad))
  return (
    <Stage>
      <AbsoluteFill style={{ opacity: 1 - fadeOut, transform: `translate(${shake}px, ${shake * 0.6}px)` }}>
        <Shell dur={S.outro.dur} inDur={0.4} outDur={0}>
          <AbsoluteFill style={{ perspective: 2200, flexDirection: 'row', justifyContent: 'center', gap: V ? -60 : 70, top: (V ? 560 : 400) + (1 - rise) * 700 + slam * 60 }}>
            <div style={{ transform: `rotateY(22deg) rotateZ(-4deg) translateZ(${-slam * 200}px)`, filter: `blur(${slam * 3}px)`, opacity: 1 - slam * 0.35 }}>
              <Phone clip="ios_detail" from={3.3} height={V ? 820 : 900} />
            </div>
            <div style={{ transform: `translateY(-60px) translateZ(${-slam * 200}px)`, filter: `blur(${slam * 3}px)`, opacity: 1 - slam * 0.35 }}>
              <Phone clip="ios_codes" from={2.2} height={V ? 820 : 900} />
            </div>
            <div style={{ transform: `rotateY(-22deg) rotateZ(4deg) translateZ(${-slam * 200}px)`, filter: `blur(${slam * 3}px)`, opacity: 1 - slam * 0.35 }}>
              <Phone clip="and_detail" from={2.2} height={V ? 820 : 900} />
            </div>
          </AbsoluteFill>
          <AbsoluteFill style={{ alignItems: 'center', paddingTop: V ? 230 : 70, opacity: brand, transform: `translateY(${(1 - brand) * -30 - slam * 20}px)` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 26 }}>
              <Mark size={92} style={{ filter: 'drop-shadow(0 14px 30px rgba(255,60,60,.4))' }} />
              <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: V ? 78 : 86, letterSpacing: '-0.04em', color: C.text, whiteSpace: 'nowrap' }}>
                VaultSpec <span style={gradientText}>Pass</span>
              </div>
            </div>
            <div style={{ marginTop: 22, display: 'flex', gap: 18, fontFamily: DISPLAY, fontWeight: 600, fontSize: 30, color: C.muted }}>
              {['iOS', 'Android'].map((p, i) => {
                const q = ramp(frame, vo('outro') + (i ? 1.72 : 1.15) - 0.1, vo('outro') + (i ? 1.72 : 1.15) + 0.4)
                return <div key={p} style={{ opacity: q, transform: `translateY(${(1 - q) * 14}px)`, padding: '8px 24px', borderRadius: 999,
                  border: '1px solid rgba(255,255,255,.16)', background: 'rgba(255,255,255,.05)', color: C.text }}>{p}</div>
              })}
            </div>
          </AbsoluteFill>
          <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', top: V ? 160 : 120 }}>
            <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: V ? 250 : 230, letterSpacing: '-0.05em', whiteSpace: 'nowrap', textAlign: 'center', lineHeight: 0.92,
              opacity: slam, transform: `scale(${2.2 - slam * 1.2})`, filter: `blur(${(1 - slam) * 30}px) drop-shadow(0 20px 60px rgba(0,0,0,.6))` }}>
              <span style={{ color: C.text }}>Coming </span>{V && <br />}<span style={gradientText}>soon</span>
            </div>
          </AbsoluteFill>
          <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'flex-end', paddingBottom: V ? 300 : 54,
            background: `linear-gradient(transparent ${V ? 55 : 70}%, rgba(11,11,14,${0.92 * ramp(frame, hit + 0.6, hit + 1.4)}) ${V ? 78 : 92}%)` }}>
            <div style={{ fontFamily: DISPLAY, fontWeight: 600, fontSize: 30, color: C.muted, opacity: ramp(frame, hit + 0.9, hit + 1.5) }}>
              Use it on the web today at <span style={{ color: C.text }}>vaultspec.me</span>
            </div>
          </AbsoluteFill>
        </Shell>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(60% 60% at 50% 55%, rgba(255,110,60,${(1 - flash) * (t > hit ? 0.7 : 0)}), transparent 70%)`, mixBlendMode: 'screen' }} />
    </Stage>
  )
}

// ─── Sound ─────────────────────────────────────────────────────────────────

const VO_LINES = Object.keys(S) as LineName[]
const speaking = (t: number) => VO_LINES.some((n) => t > S[n].vo - 0.15 && t < S[n].vo + line(n).duration + 0.2)

const Soundtrack = () => {
  const sfx = (file: string, at: number, volume: number) => (
    <Sequence from={sec(at)} layout="none"><Audio src={staticFile(`brand/${file}`)} volume={volume} /></Sequence>
  )
  return (
    <>
      <Audio src={staticFile('brand/music.mp3')} volume={(f) => {
        const t = f / FPS
        const duck = speaking(t) ? 0.32 : 0.55
        return duck * interpolate(t, [0, 0.6, TOTAL - 1.5, TOTAL], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
      }} />
      {VO_LINES.map((n) => (
        <Sequence key={n} from={sec(S[n].vo)} layout="none"><Audio src={staticFile(line(n).file)} volume={1} /></Sequence>
      ))}
      {[4.45, 10.65, 13.85, 17.25, 23.25, 28.45].map((t) => sfx('sfx_whoosh.mp3', t, 0.35))}
      {sfx('sfx_tick.mp3', S.vault.vo + line('vault').words[2].start, 0.5)}
      {sfx('sfx_whoosh.mp3', S.dark.vo + line('dark').words[2].start - 0.25, 0.3)}
      {sfx('sfx_hit.mp3', S.name.at, 0.55)}
      {sfx('sfx_riser.mp3', HIT - 2.0, 0.4)}
      {sfx('sfx_hit.mp3', HIT, 0.7)}
    </>
  )
}

export const Teaser = () => {
  useFonts()
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      <Scene name="open"><OpenScene /></Scene>
      <Scene name="vault"><VaultScene /></Scene>
      <Scene name="name"><NameScene /></Scene>
      <Scene name="phones"><PhonesScene /></Scene>
      <Scene name="codes"><CodesScene /></Scene>
      <Scene name="gen"><GenScene /></Scene>
      <Scene name="dark"><DarkScene /></Scene>
      <Scene name="crypto"><CryptoScene /></Scene>
      <Scene name="outro"><OutroScene /></Scene>
      <Soundtrack />
    </AbsoluteFill>
  )
}
