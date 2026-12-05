import { useEffect, useRef, useState } from 'react'
import { asset } from './ui.jsx'

/* One video at a time, one after another, then round again. Plays (muted, as browsers require for
   autoplay) only while it is on screen; tap the sound button for audio, tap a bar to jump to that video. */
export default function VideoReel({ videos, ratio = '9 / 16' }) {
  const frame = useRef(null)
  const refs = useRef([])
  const [i, setI] = useState(0)
  const [muted, setMuted] = useState(true)
  const [paused, setPaused] = useState(false)
  const [onScreen, setOnScreen] = useState(false)
  const [progress, setProgress] = useState(0)
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const [held, setHeld] = useState(reduced) // reduced motion: wait for a tap before playing

  useEffect(() => {
    const el = frame.current
    if (!el || !('IntersectionObserver' in window)) { setOnScreen(true); return }
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { threshold: 0.35 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // Only the current video ever plays; every other one is paused and rewound.
  useEffect(() => {
    refs.current.forEach((v, n) => {
      if (!v) return
      if (n !== i) { v.pause(); if (v.currentTime) v.currentTime = 0; return }
      v.muted = muted
      if (onScreen && !paused && !held) v.play().catch(() => setPaused(true))
      else v.pause()
    })
  }, [i, onScreen, paused, held, muted])

  const next = () => { setProgress(0); setI((n) => (n + 1) % videos.length) }
  const go = (n) => { setProgress(0); setPaused(false); setHeld(false); setI(n) }
  const toggle = () => { if (held) { setHeld(false); setPaused(false) } else setPaused((p) => !p) }

  if (!videos?.length) return null
  const stopped = paused || held
  return (
    <div className="mx-auto w-full max-w-[420px]" data-video-reel data-active={i}>
      <div ref={frame} className="relative overflow-hidden border border-gold/30 bg-black" style={{ aspectRatio: ratio, maxHeight: '78svh', marginInline: 'auto' }}>
        {videos.map((v, n) => (
          <video key={v.src} ref={(el) => { refs.current[n] = el }} src={asset(v.src)} poster={v.poster ? asset(v.poster) : undefined}
            muted playsInline preload={n === i || n === (i + 1) % videos.length ? 'auto' : 'metadata'}
            onEnded={next} onTimeUpdate={(e) => n === i && setProgress(e.currentTarget.duration ? e.currentTarget.currentTime / e.currentTarget.duration : 0)}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${n === i ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
            aria-hidden={n !== i} data-video={n} aria-label={v.alt || `Clean Dream video ${n + 1}`} />
        ))}
        <button type="button" onClick={toggle} className="absolute inset-0 flex items-center justify-center" aria-label={stopped ? 'Play' : 'Pause'} data-reel-toggle>
          {stopped ? (
            <span className="flex h-16 w-16 items-center justify-center rounded-full border border-gold/70 bg-ink/60 backdrop-blur-sm">
              <svg viewBox="0 0 24 24" className="ml-1 h-6 w-6 fill-gold-light"><path d="M7 4.5v15l12.5-7.5z" /></svg>
            </span>
          ) : null}
        </button>
        <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/50 to-transparent" />
        <div className="absolute inset-x-3 top-3 flex gap-1.5">
          {videos.map((_, n) => (
            <button key={n} type="button" onClick={() => go(n)} className="h-5 flex-1 py-2" aria-label={`Play video ${n + 1}`} data-reel-bar={n}>
              <span className="block h-[2px] w-full overflow-hidden bg-ivory/30">
                <span className="block h-full bg-gold-light" style={{ width: n < i ? '100%' : n === i ? `${Math.round(progress * 100)}%` : '0%' }} />
              </span>
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setMuted((m) => !m)} className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full border border-ivory/30 bg-ink/60 text-ivory backdrop-blur-sm hover:border-gold"
          aria-label={muted ? 'Turn the sound on' : 'Turn the sound off'} data-reel-sound={muted ? 'off' : 'on'}>
          <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
            {muted ? <path d="M16 9.5l5 5M21 9.5l-5 5" /> : <path d="M16 9a4.5 4.5 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" />}
          </svg>
        </button>
      </div>
      <p className="mt-3 text-center font-body text-[11px] uppercase tracking-wide text-smoke">{i + 1} of {videos.length}</p>
    </div>
  )
}
