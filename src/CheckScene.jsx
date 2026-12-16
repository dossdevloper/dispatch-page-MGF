import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'

/* Dispatch check scene: cartons index along a conveyor, each one is weighed and
   barcode-scanned, gets a "passed" sticker, is palletised by an overhead gripper,
   and a forklift takes the full pallet away. */

const CARTON_W = 40
const PALLET_W = 138
const WEIGHTS = [20, 20.1, 19.9, 20, 20.2, 19.8]
const slotAt = (i) => ({ x: 7 + (i % 3) * 42, y: 7 + Math.floor(i / 3) * 28 })   // inside the pallet load
const rodFor = (bottom) => 90 - bottom   // gripper rod length that puts the suction head on a carton

export function Carton({ className = '' }) {
  return <div className={`chk-carton ${className}`}><i /><b /></div>
}

function Inspector() {
  return (
    <svg viewBox="0 0 60 92" width="60" height="92">
      <ellipse cx="28" cy="89" rx="18" ry="2.5" fill="rgba(20,50,79,.18)" />
      <g fill="#25384c"><rect x="18" y="58" width="8" height="28" rx="3" /><rect x="29" y="58" width="8" height="28" rx="3" /></g>
      <g fill="#0d2338"><rect x="17" y="84" width="12" height="5" rx="2" /><rect x="29" y="84" width="13" height="5" rx="2" /></g>
      <rect x="14" y="29" width="27" height="32" rx="8" fill="#1f5d93" />
      <path d="M17 30h7l3 7 3-7h8v30H17z" fill="#d8e840" />
      <path d="M17 46h21M17 53h21" stroke="#fff" strokeWidth="2.6" />
      <circle cx="28" cy="19" r="9" fill="#e9bd93" />
      <path d="M18 18a10 10 0 0 1 20 0z" fill="#fff" stroke="#c5ced8" /><rect x="17" y="17" width="25" height="3" rx="1.5" fill="#dfe5ec" />
      <circle cx="33" cy="21" r="1.1" fill="#14324f" />
      {/* clipboard */}
      <g transform="rotate(8 46 46)">
        <rect x="36" y="34" width="18" height="23" rx="2" fill="#8a5a2b" />
        <rect x="38" y="37" width="14" height="18" fill="#fff" />
        <rect x="42" y="32.5" width="6" height="4" rx="1" fill="#51606f" />
        {[41, 46, 51].map((y) => (
          <g key={y}>
            <path d={`M40 ${y}l1.4 1.4 2.4-2.8`} fill="none" stroke="#2fa66f" strokeWidth="1.3" />
            <line x1="45" x2="50" y1={y} y2={y} stroke="#9fb3c8" strokeWidth="1.2" />
          </g>
        ))}
      </g>
      <g className="chk-arm">
        <path d="M24 34q3 14 17 15" fill="none" stroke="#1f5d93" strokeWidth="7" strokeLinecap="round" />
        <circle cx="42" cy="49" r="3.8" fill="#e9bd93" />
        <line x1="42" y1="49" x2="47" y2="43" stroke="#0d2338" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    </svg>
  )
}

export function Forklift() {
  return (
    <svg viewBox="0 0 150 100" width="150" height="100">
      <ellipse cx="102" cy="97" rx="46" ry="3" fill="rgba(20,50,79,.16)" />
      {/* mast */}
      <g fill="#3a4b5d"><rect x="58" y="6" width="4" height="84" /><rect x="66" y="6" width="4" height="84" /><rect x="58" y="6" width="12" height="4" /></g>
      {/* forks + carriage (lifts) */}
      <g className="chk-forks" fill="#1b2b3c">
        <rect x="2" y="91" width="58" height="4" rx="1" />
        <rect x="55" y="54" width="7" height="41" rx="1" />
      </g>
      {/* body, overhead guard and driver */}
      <path d="M72 58h24l6-6h30q12 0 12 14v22H72z" fill="#f2b705" stroke="#8a6500" strokeWidth="1.5" />
      <rect x="128" y="58" width="16" height="30" rx="5" fill="#d99f00" />
      <path d="M80 58V18h44l8 34" fill="none" stroke="#1b2b3c" strokeWidth="3.5" strokeLinejoin="round" />
      <rect x="96" y="38" width="17" height="21" rx="6" fill="#e8650f" />
      <circle cx="104" cy="31" r="6.5" fill="#e9bd93" />
      <path d="M97 30a7.5 7.5 0 0 1 15 0z" fill="#fff" stroke="#c5ced8" />
      <path d="M97 45l-10 7" stroke="#e8650f" strokeWidth="4" strokeLinecap="round" />
      <line x1="86" y1="47" x2="90" y2="58" stroke="#1b2b3c" strokeWidth="2.5" />
      <rect x="112" y="68" width="14" height="3" rx="1.5" fill="#8a6500" />
      <circle className="chk-lamp" cx="102" cy="15" r="3" fill="#e8650f" />
      {[[84, 13], [128, 11]].map(([cx, r]) => (
        <g key={cx}>
          <circle cx={cx} cy={97 - r} r={r} fill="#152635" />
          <g className="chk-wheel" data-origin={`${cx} ${97 - r}`}>
            <circle cx={cx} cy={97 - r} r={r * 0.55} fill="#cdd5dd" />
            <path d={`M${cx - r * 0.55} ${97 - r}h${r * 1.1}M${cx} ${97 - r - r * 0.55}v${r * 1.1}`} stroke="#51606f" strokeWidth="1.5" />
          </g>
        </g>
      ))}
    </svg>
  )
}

export default function CheckScene({ width, racks }) {
  const ref = useRef(null)

  useLayoutEffect(() => {
    const root = ref.current
    const $ = (selector) => root.querySelector(selector)
    const $$ = (selector) => [...root.querySelectorAll(selector)]
    let current = null
    let alive = true

    const ctx = gsap.context(() => {
      const W = root.clientWidth || width
      const compact = W < 720
      const beltEnd = W - (compact ? 170 : 350)
      const station = Math.max(70, Math.round(beltEnd * (compact ? 0.3 : 0.42)))   // centre of the station
      const stationX = station - CARTON_W / 2
      const endX = beltEnd - CARTON_W - 6
      const steps = Math.max(1, Math.round((endX - stationX) / 210))
      const gap = Math.max(1, (endX - stationX) / steps)
      const before = Math.ceil((stationX + 60) / gap)
      const palletX = beltEnd + (compact ? 10 : 30)

      const cartons = $$('.chk-onbelt')
      const placed = $$('.chk-onpallet')
      const xAt = (p) => stationX + p * gap
      const state = cartons.map((el, i) => ({ el, p: i - before, used: i - before <= steps }))

      gsap.set($$('.chk-part'), { right: W - beltEnd })
      gsap.set($('.chk-station'), { left: station })
      gsap.set($('.chk-inspector'), { left: station - 112, display: station < 120 ? 'none' : 'block' })
      gsap.set($('.chk-load'), { left: palletX, x: 0, y: 0, opacity: 1 })
      gsap.set($('.chk-rail'), { left: endX - 10, width: palletX + PALLET_W - endX + 20 })
      gsap.set($('.chk-gripper'), { x: endX })
      gsap.set($('.chk-rod'), { height: 6 })
      gsap.set($('.chk-held'), { opacity: 0 })
      gsap.set($('.chk-cone'), { opacity: 0 })
      gsap.set($('.chk-scanline'), { opacity: 0 })

      state.forEach(({ el, p, used }) => {
        gsap.set(el, { display: used ? 'block' : 'none', x: xAt(p), opacity: 1 })
        gsap.set(el.querySelector('b'), { scale: p > 0 ? 1 : 0 })
      })

      let filled = 2
      placed.forEach((el, i) => {
        const { x, y } = slotAt(i)
        gsap.set(el, { left: x, bottom: y, opacity: i < filled ? 1 : 0 })
      })

      // forklift waits just off the right edge; its forks reach under the pallet from the right
      const forkX = palletX + PALLET_W - 58
      const away = W - forkX + 30
      const forklift = $('.chk-forklift')
      gsap.set(forklift, { left: forkX, x: away })

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

      const wheels = $$('.chk-wheel')
      wheels.forEach((w) => gsap.set(w, { svgOrigin: w.dataset.origin }))
      gsap.to($('.chk-lamp'), { opacity: 0.25, duration: 0.45, yoyo: true, repeat: -1 })
      gsap.to($('.chk-inspector'), { y: -1, duration: 1.1, yoyo: true, repeat: -1, ease: 'sine.inOut' })

      const screen = $('.chk-screen')
      const weightText = $('.chk-weight')
      const statusText = $('.chk-status')
      const countText = $('.chk-count')
      const held = $('.chk-held')
      const gripper = $('.chk-gripper')
      const rod = $('.chk-rod')
      let checked = 0

      const cycle = () => {
        if (!alive) return
        const onScale = state.find((c) => c.used && c.p === 0)
        const atEnd = state.find((c) => c.used && c.p === steps)
        const tl = gsap.timeline({ onComplete: cycle })
        current = tl

        /* ---- weigh and scan ---- */
        const reading = { kg: 0 }
        const target = WEIGHTS[checked % WEIGHTS.length]
        tl.call(() => { screen.dataset.state = 'busy'; statusText.textContent = 'SCANNING…' }, null, 0)
          .to($('.chk-plate'), { y: 2, duration: 0.12, yoyo: true, repeat: 1 }, 0)
          .to(reading, { kg: target, duration: 0.8, ease: 'power2.out', onUpdate: () => { weightText.textContent = reading.kg.toFixed(1) } }, 0.1)
          .to($('.chk-cone'), { opacity: 1, duration: 0.15 }, 0.1)
          .fromTo($('.chk-scanline'), { y: 0, opacity: 1 }, { y: 24, duration: 0.3, ease: 'none', yoyo: true, repeat: 3 }, 0.15)
          .to([$('.chk-cone'), $('.chk-scanline')], { opacity: 0, duration: 0.15 }, 1.4)

        /* ---- passed: sticker on the carton, inspector ticks the sheet ---- */
          .call(() => {
            checked += 1
            screen.dataset.state = 'ok'
            statusText.textContent = 'PASSED ✓'
            countText.textContent = String(checked)
          }, null, 1.5)
          .fromTo(onScale.el.querySelector('b'), { scale: 2.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3, ease: 'back.out(2)' }, 1.5)
          .to($('.chk-arm'), { rotation: -12, svgOrigin: '24 34', duration: 0.14, yoyo: true, repeat: 3 }, 1.55)

        /* ---- gripper lifts the carton at the belt end onto the pallet ---- */
        if (atEnd && filled < 6) {
          const slot = slotAt(filled)
          const dropX = palletX + slot.x
          const dropBottom = 20 + slot.y
          const index = filled
          filled += 1
          tl.to(rod, { height: rodFor(46), duration: 0.3, ease: 'power2.in' }, 0)
            .call(() => { gsap.set(atEnd.el, { opacity: 0 }); gsap.set(held, { opacity: 1, x: endX, bottom: 46 }) }, null, 0.34)
            .to(rod, { height: rodFor(86), duration: 0.35, ease: 'power2.out' }, 0.4)
            .to(held, { bottom: 86, duration: 0.35, ease: 'power2.out' }, 0.4)
            .to([gripper, held], { x: dropX, duration: 0.55, ease: 'power1.inOut' }, 0.75)
            .to(rod, { height: rodFor(dropBottom), duration: 0.35, ease: 'power2.in' }, 1.3)
            .to(held, { bottom: dropBottom, duration: 0.35, ease: 'power2.in' }, 1.3)
            .call(() => { gsap.set(held, { opacity: 0 }); gsap.set(placed[index], { opacity: 1 }) }, null, 1.67)
            .to(rod, { height: 6, duration: 0.25 }, 1.7)
            .to(gripper, { x: endX, duration: 0.45, ease: 'power1.inOut' }, 1.95)
        }

        /* ---- full pallet: forklift drives in, lifts and takes it away ---- */
        if (filled >= 6) {
          const turn = (away / (2 * Math.PI * 12)) * 360
          const load = $('.chk-load')
          const forks = $('.chk-forks')
          tl.to(forklift, { x: 0, duration: 1.5, ease: 'power2.out' }, '+=0.2')
            .to(wheels, { rotation: `-=${turn}`, duration: 1.5, ease: 'power2.out' }, '<')
            .to([load, forks], { y: -9, duration: 0.45, ease: 'sine.inOut' })
            .to([forklift, load], { x: `+=${away}`, duration: 1.7, ease: 'power2.in' }, '+=0.15')
            .to(wheels, { rotation: `+=${turn}`, duration: 1.7, ease: 'power2.in' }, '<')
            .set(placed, { opacity: 0 })
            .set([load, forks], { x: 0, y: 0 })
            .fromTo(load, { opacity: 0 }, { opacity: 1, duration: 0.35, immediateRender: false })
          filled = 0
        }

        /* ---- index the belt by one position ---- */
        const move = 1.1
        tl.call(() => {
          screen.dataset.state = 'idle'
          statusText.textContent = 'NEXT CARTON'
          weightText.textContent = '0.0'
        }, null, '+=0.25')
        if (atEnd) {
          // the picked carton goes back to the start of the line, unchecked
          atEnd.p = -before - 1
          tl.set(atEnd.el, { x: xAt(atEnd.p), opacity: 1 })
            .set(atEnd.el.querySelector('b'), { scale: 0 })
        }
        state.filter((c) => c.used).forEach((c) => { c.p += 1 })
        tl.addLabel('move')
        state.filter((c) => c.used).forEach((c) => tl.to(c.el, { x: xAt(c.p), duration: move, ease: 'power1.inOut' }, 'move'))
        tl.fromTo($$('.chk-belt'), { backgroundPositionX: '0px' }, { backgroundPositionX: `${Math.round(gap / 36) * 36}px`, duration: move, ease: 'power1.inOut', immediateRender: false }, 'move')
      }
      cycle()
    }, ref)

    return () => { alive = false; current?.kill(); ctx.revert() }
  }, [width])

  return (
    <div className="bd-road dsp chk-scene" ref={ref}>
      <div className="dsp-wall" style={{ backgroundImage: racks }} />
      <div className="dsp-floor" />
      <div className="dsp-legs chk-part" />
      <div className="dsp-rail chk-part" />
      <div className="dsp-belt chk-part chk-belt" />
      <div className="dsp-belt-hi chk-part chk-belt" />

      {Array.from({ length: 16 }, (_, i) => <Carton key={i} className="chk-onbelt" />)}

      <div className="chk-inspector"><Inspector /></div>

      <div className="chk-station">
        <span className="chk-post l" /><span className="chk-post r" /><span className="chk-beam" />
        <span className="chk-head"><i /></span>
        <span className="chk-cone" />
        <span className="chk-scanline" />
        <span className="chk-plate" />
        <div className="chk-screen" data-state="idle">
          <div><em className="chk-weight">0.0</em> kg</div>
          <small className="chk-status">NEXT CARTON</small>
          <span><b className="chk-count">0</b> checked</span>
        </div>
      </div>

      <div className="chk-rail" />
      <div className="chk-gripper"><span className="chk-trolley" /><span className="chk-rod" /><span className="chk-suction" /></div>
      <Carton className="chk-held passed" />

      <div className="chk-forklift"><Forklift /></div>
      <div className="chk-load">
        <div className="chk-pallet"><i /><i /><i /></div>
        {Array.from({ length: 6 }, (_, i) => <Carton key={i} className="chk-onpallet passed" />)}
      </div>
    </div>
  )
}
