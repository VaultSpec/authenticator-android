import type { CSSProperties, ReactNode } from 'react'
import { useEffect, useState } from 'react'
import {
  AbsoluteFill, Easing, Freeze, OffthreadVideo, continueRender, delayRender, interpolate, random, staticFile,
  useCurrentFrame, useVideoConfig,
} from 'remotion'
import LINES from '../public/vo/lines.json'

export const FPS = 30
export const sec = (s: number) => Math.round(s * FPS)
export const expo = Easing.bezier(0.16, 1, 0.3, 1)
export const inOut = Easing.bezier(0.65, 0, 0.35, 1)

/** 0→1 between two times in seconds (local to the current Sequence). */
export const ramp = (frame: number, from: number, to: number, easing = expo) =>
  interpolate(frame / FPS, [from, to], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing })

export const C = {
  ink: '#0b0b0e',
  paper: '#f4f3f1',
  text: '#f5f5f7',
  muted: '#a1a1aa',
  ember: '#ff4b1f',
  pink: '#ff2d78',
  gradient: 'linear-gradient(100deg, #ff5a26 0%, #ff2d78 100%)',
}
export const DISPLAY = '"Schibsted Grotesk", -apple-system, "SF Pro Display", system-ui, sans-serif'
export const MONO = 'ui-monospace, "SF Mono", Menlo, monospace'

export type LineName = keyof typeof LINES
export const line = (name: LineName) => LINES[name]

/** Loads the display face before the first frame renders. */
export const useFonts = () => {
  const [handle] = useState(() => delayRender('display font'))
  useEffect(() => {
    const face = new FontFace('Schibsted Grotesk', `url(${staticFile('brand/schibsted-grotesk-latin.woff2')})`, { weight: '400 900' })
    face.load().then((f) => { document.fonts.add(f); continueRender(handle) }).catch(() => continueRender(handle))
  }, [handle])
}

export const gradientText: CSSProperties = {
  backgroundImage: C.gradient, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
}

const GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz0123456789#$%&*+=/<>?'
/** Text that resolves left to right out of random glyphs; [p] is 0→1. */
export const scramble = (text: string, p: number, seed: string, frame: number) => {
  const resolved = Math.floor(p * text.length)
  return text.split('').map((c, i) =>
    i < resolved || c === ' ' ? c : GLYPHS[Math.floor(random(`${seed}-${i}-${Math.floor(frame / 2)}`) * GLYPHS.length)],
  ).join('')
}

/** A narration line, word by word, each word arriving at the moment it's spoken. */
export const Kinetic = ({ name, at, size, accent = [], align = 'center', color = C.text, width = 1500, style }: {
  name: LineName; at: number; size: number; accent?: string[]; align?: 'left' | 'center'; color?: string; width?: number; style?: CSSProperties
}) => {
  const frame = useCurrentFrame()
  const words = line(name).words
  return (
    <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: size, lineHeight: 1.04, letterSpacing: '-0.035em',
      color, textAlign: align, maxWidth: width, ...style }}>
      {words.map((w, i) => {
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

/** Dark stage: drifting ember and pink light, a faint grid, a vignette. */
export const Stage = ({ children, light = false }: { children?: ReactNode; light?: boolean }) => {
  const frame = useCurrentFrame()
  const t = frame / FPS
  const a = { x: 30 + Math.sin(t * 0.35) * 12, y: 35 + Math.cos(t * 0.27) * 10 }
  const b = { x: 72 + Math.cos(t * 0.31) * 10, y: 68 + Math.sin(t * 0.22) * 12 }
  return (
    <AbsoluteFill style={{ background: light ? C.paper : C.ink, overflow: 'hidden' }}>
      <AbsoluteFill style={{ opacity: light ? 0.55 : 1, background:
        `radial-gradient(38% 46% at ${a.x}% ${a.y}%, ${light ? 'rgba(255,120,80,.22)' : 'rgba(255,75,31,.20)'}, transparent 70%),` +
        `radial-gradient(34% 40% at ${b.x}% ${b.y}%, ${light ? 'rgba(255,60,140,.16)' : 'rgba(255,45,120,.16)'}, transparent 70%)` }} />
      <AbsoluteFill style={{ opacity: light ? 0.5 : 0.35, backgroundSize: '64px 64px',
        backgroundImage: `linear-gradient(${light ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.04)'} 1px, transparent 1px),` +
          `linear-gradient(90deg, ${light ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.04)'} 1px, transparent 1px)`,
        maskImage: 'radial-gradient(70% 70% at 50% 50%, black, transparent)', WebkitMaskImage: 'radial-gradient(70% 70% at 50% 50%, black, transparent)' }} />
      {children}
      <AbsoluteFill style={{ pointerEvents: 'none', background: `radial-gradient(120% 90% at 50% 50%, transparent 55%, ${light ? 'rgba(0,0,0,.08)' : 'rgba(0,0,0,.55)'})` }} />
    </AbsoluteFill>
  )
}

/** Scene in/out: arrives out of a blur and a push, leaves into one. */
export const Shell = ({ children, dur, inDur = 0.5, outDur = 0.4, from = 'zoom' }: {
  children: ReactNode; dur: number; inDur?: number; outDur?: number; from?: 'zoom' | 'up' | 'none'
}) => {
  const frame = useCurrentFrame()
  const i = inDur ? ramp(frame, 0, inDur) : 1
  const o = outDur ? ramp(frame, dur - outDur, dur, Easing.in(Easing.cubic)) : 0
  const scale = (from === 'zoom' ? 1.12 - 0.12 * i : 1) * (1 - 0.06 * o)
  const y = from === 'up' ? (1 - i) * 80 : 0
  return (
    <AbsoluteFill style={{ opacity: i * (1 - o), transform: `translateY(${y - o * 30}px) scale(${scale})`,
      filter: `blur(${(1 - i) * 18 + o * 14}px)` }}>{children}</AbsoluteFill>
  )
}

export const CLIPS = {
  ios_home: 7.85, ios_detail: 11.44, ios_codes: 7.18, ios_gen: 3.67, ios_dark: 9.22,
  and_home: 5.1, and_detail: 5.78, and_codes: 8.64, and_gen: 4.3, and_dark: 7.52,
} as const
export type Clip = keyof typeof CLIPS

/** A phone body around a screen recording. Holds the last frame if the scene outlasts the clip. */
export const Phone = ({ clip, from = 0, rate = 1, height = 820, style }: {
  clip: Clip; from?: number; rate?: number; height?: number; style?: CSSProperties
}) => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const ios = clip.startsWith('ios')
  const w = height * (ios ? 1206 / 2622 : 1080 / 2424)
  const radius = height * (ios ? 0.071 : 0.05)
  const bezel = height * 0.016
  const last = Math.max(0, Math.floor(((CLIPS[clip] - from - 0.15) * fps) / rate))
  const video = (
    <OffthreadVideo src={staticFile(`clips/${clip}.mp4`)} startFrom={Math.round(from * fps)} playbackRate={rate} muted
      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
  )
  return (
    <div style={{ width: w + bezel * 2, height: height + bezel * 2, padding: bezel, borderRadius: radius + bezel, position: 'relative',
      background: ios ? 'linear-gradient(145deg,#5b5e66,#2a2c31 40%,#45474e)' : 'linear-gradient(145deg,#3a3f4c,#1c1f27 45%,#353a47)',
      boxShadow: '0 50px 90px -30px rgba(0,0,0,.75), 0 18px 40px -20px rgba(0,0,0,.6), inset 0 0 0 1.5px rgba(255,255,255,.14)', ...style }}>
      <div style={{ position: 'absolute', inset: bezel * 0.45, borderRadius: radius + bezel * 0.55, background: '#050507' }} />
      <div style={{ position: 'relative', width: w, height, borderRadius: radius, overflow: 'hidden', background: '#000' }}>
        {frame > last ? <Freeze frame={last}>{video}</Freeze> : video}
        {!ios && <div style={{ position: 'absolute', left: '50%', top: height * 0.018, width: height * 0.022, height: height * 0.022,
          marginLeft: -height * 0.011, borderRadius: '50%', background: '#000', boxShadow: 'inset 0 0 0 2px #1b1d24' }} />}
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(115deg, rgba(255,255,255,.10) 0%, rgba(255,255,255,0) 32%)', pointerEvents: 'none' }} />
      </div>
    </div>
  )
}

/** The VaultSpec mark (brand/logo.svg) at a given size. */
export const Mark = ({ size, style }: { size: number; style?: CSSProperties }) => (
  <img src={staticFile('brand/logo.svg')} style={{ width: size, height: size, display: 'block', ...style }} />
)
