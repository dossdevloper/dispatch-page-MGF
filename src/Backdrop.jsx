import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import CheckScene from './CheckScene.jsx'
import DockScene from './DockScene.jsx'
import HighwayScene from './HighwayScene.jsx'

/* Page background: drifting cartons plus one animated scene along the bottom,
   chosen by the current step (dispatch, check or shipment). */

// small outlined boxes that drift upward – deterministic so render stays pure
const BOXES = [
  { x: 5, s: 26 }, { x: 14, s: 18 }, { x: 24, s: 32 }, { x: 36, s: 20 }, { x: 47, s: 28 },
  { x: 58, s: 16 }, { x: 68, s: 30 }, { x: 78, s: 22 }, { x: 88, s: 28 }, { x: 95, s: 18 },
]

const uri = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`

const RACKS = uri(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="100" viewBox="0 0 300 100">
<g fill="#d9d0c3"><rect x="0" y="0" width="5" height="100"/><rect x="150" y="0" width="5" height="100"/></g>
<g fill="#cfc5b6"><rect x="0" y="30" width="300" height="4"/><rect x="0" y="62" width="300" height="4"/><rect x="0" y="94" width="300" height="4"/></g>
<g fill="#e7dfd2" stroke="#d4c9b9" stroke-width="1"><rect x="12" y="12" width="36" height="18"/><rect x="54" y="16" width="28" height="14"/><rect x="90" y="8" width="40" height="22"/>
<rect x="14" y="44" width="30" height="18"/><rect x="50" y="40" width="44" height="22"/><rect x="104" y="46" width="30" height="16"/>
<rect x="164" y="10" width="42" height="20"/><rect x="214" y="16" width="30" height="14"/><rect x="252" y="8" width="38" height="22"/>
<rect x="166" y="42" width="34" height="20"/><rect x="208" y="46" width="40" height="16"/><rect x="258" y="40" width="30" height="22"/>
<rect x="12" y="76" width="44" height="18"/><rect x="64" y="72" width="32" height="22"/><rect x="104" y="78" width="36" height="16"/>
<rect x="164" y="74" width="30" height="20"/><rect x="204" y="78" width="44" height="16"/></g></svg>`)

function Worker() {
  return (
    <svg viewBox="0 0 50 90" width="50" height="90">
      <ellipse cx="25" cy="88" rx="16" ry="2.5" fill="rgba(20,50,79,.18)" />
      <g fill="#1b3a57">
        <rect x="16" y="58" width="7" height="26" rx="3" />
        <rect x="27" y="58" width="7" height="26" rx="3" />
      </g>
      <g fill="#0d2338"><rect x="14" y="83" width="11" height="5" rx="2" /><rect x="26" y="83" width="12" height="5" rx="2" /></g>
      <rect x="12" y="30" width="26" height="31" rx="8" fill="#e8650f" />
      <rect x="12" y="43" width="26" height="3.5" fill="#fff" opacity=".9" /><rect x="12" y="51" width="26" height="3.5" fill="#fff" opacity=".9" />
      <circle cx="25" cy="20" r="9" fill="#f1c8a0" />
      <path d="M15 19a10 10 0 0 1 20 0z" fill="#ffd35c" /><rect x="13" y="18" width="24" height="3.5" rx="1.7" fill="#f2b705" />
      <circle cx="29" cy="22" r="1.1" fill="#14324f" />
      <g className="dsp-arm">
        <rect x="28" y="31" width="9" height="25" rx="4.5" fill="#1b3a57" />
        <circle cx="32.5" cy="57" r="4.3" fill="#f1c8a0" />
      </g>
    </svg>
  )
}

function Scene({ variant }) {
  const ref = useRef(null)
  const [width, setWidth] = useState(() => window.innerWidth)
  useEffect(() => {
    let t
    const on = () => { clearTimeout(t); t = setTimeout(() => setWidth(window.innerWidth), 250) }
    window.addEventListener('resize', on)
    return () => { window.removeEventListener('resize', on); clearTimeout(t) }
  }, [])

  // drifting cartons
  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = gsap.context(() => {
      gsap.utils.toArray('.bd-box').forEach((el, i) => {
        gsap.fromTo(el,
          { y: window.innerHeight + 40, rotation: 0, opacity: 0 },
          {
            y: -80, rotation: i % 2 ? 90 : -90, duration: 18 + (i % 4) * 5, ease: 'none', repeat: -1,
            delay: -i * 3,
            onUpdate() { el.style.opacity = String(Math.sin(this.progress() * Math.PI) * 0.5) },
          })
      })
    }, ref)
    return () => ctx.revert()
  }, [width])

  return (
    <div className="bd" ref={ref} aria-hidden="true">
      <div className="bd-grid" />
      {BOXES.map((b, i) => (
        <div key={i} className="bd-box" style={{ left: `${b.x}%`, width: b.s, height: b.s }} />
      ))}
      {variant === 'ship' ? <HighwayScene width={width} worker={<Worker />} />
        : variant === 'check' ? <CheckScene width={width} racks={RACKS} />
          : <DockScene width={width} worker={<Worker />} />}
    </div>
  )
}

export default function Backdrop({ variant = 'dispatch' }) {
  return <Scene key={variant} variant={variant} />
}
