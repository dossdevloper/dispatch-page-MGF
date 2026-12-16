import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { Carton, Forklift } from './CheckScene.jsx'

/* "Invoices ready for dispatch" scene: cartons arrive on a conveyor, a robot arm
   stacks them on a pallet, a forklift drives each pallet into the truck, and the
   full truck closes its curtain, leaves, and an empty one backs in. */

const uri = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`

// warehouse pallet racking: blue uprights, orange beams, stored cartons
const RACKING = uri(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="104" viewBox="0 0 240 104">
<g fill="#b9c8da"><rect x="0" y="0" width="5" height="104"/><rect x="120" y="0" width="5" height="104"/></g>
<g fill="#f2c7a2"><rect x="0" y="34" width="240" height="4"/><rect x="0" y="72" width="240" height="4"/></g>
<g fill="#ead9bd" stroke="#d8c29c">
<path d="M12 12h30v22H12zM44 18h24v16H44zM74 8h36v26H74z"/><path d="M134 16h28v18h-28zM166 10h34v24h-34zM204 18h28v16h-28z"/>
<path d="M14 50h38v22H14zM58 46h26v26H58zM90 54h22v18H90z"/><path d="M132 48h24v24h-24zM160 54h40v18h-40zM206 46h28v26h-28z"/>
<path d="M12 84h26v20H12zM42 80h34v24H42zM82 88h30v16H82zM134 82h36v22h-36zM176 86h24v18h-24zM206 80h28v24h-28z"/></g></svg>`)

const TRAILER_W = 285
const TRUCK_W = 378
const GAP = 150                       // spacing of cartons on the belt
const SHOULDER_Y = 86                 // robot pivot, measured from the top of the scene
const TRANSIT_Y = 11                  // height a carried carton travels at
const slotAt = (i) => ({ x: 6 + (i % 3) * 42, y: 8 + Math.floor(i / 3) * 28 })   // inside a pallet load

function Pallet({ className }) {
  return (
    <div className={`ld-load ${className}`}>
      <div className="chk-pallet"><i /><i /><i /></div>
      {Array.from({ length: 6 }, (_, i) => {
        const { x, y } = slotAt(i)
        return <div key={i} className="ld-slot" style={{ left: x, bottom: y }}><Carton /></div>
      })}
    </div>
  )
}

function Trailer() {
  const wheel = (cx) => (
    <g key={cx}>
      <circle cx={cx} cy="111" r="12" fill="#152635" />
      <g className="ld-wheel" data-origin={`${cx} 111`}>
        <circle cx={cx} cy="111" r="6.5" fill="#cdd5dd" />
        <path d={`M${cx - 6.5} 111h13M${cx} 104.500v13`} stroke="#51606f" strokeWidth="1.6" />
      </g>
    </g>
  )
  return (
    <svg viewBox={`0 0 ${TRUCK_W} 124`} width={TRUCK_W} height="124">
      {/* open trailer: inner wall, roof, front wall, rear post */}
      <rect x="3" y="7" width={TRAILER_W - 5} height="95" fill="#eef2f6" />
      {Array.from({ length: 8 }, (_, i) => <rect key={i} x={24 + i * 33} y="9" width="2" height="93" fill="#dbe3ec" />)}
      <path d="M3 40h280M3 70h280" stroke="#cdd8e4" strokeWidth="2" />
      <rect x="0" y="2" width={TRAILER_W} height="7" rx="2" fill="#14324f" />
      <rect x={TRAILER_W - 5} y="2" width="7" height="102" rx="2" fill="#14324f" />
      <rect x="0" y="2" width="4" height="102" fill="#14324f" />
      {/* deck + chassis */}
      <rect x="0" y="102" width={TRAILER_W + 2} height="6" fill="#3a4b5d" />
      <rect x="20" y="108" width="300" height="4" fill="#14324f" />
      <rect x="1" y="103" width="7" height="4" rx="1" fill="#d0453b" />
      <rect className="ld-reverse" x="10" y="103" width="6" height="4" rx="1" fill="#fff" opacity="0" />
      {/* cab */}
      <path d="M292 30h44q10 0 15 9l19 33q6 8 6 16v20h-84z" fill="#e8650f" />
      <path d="M302 38h30q7 0 11 6l15 27h-56z" fill="#cfe3f5" />
      <path d="M307 42h16l-12 24h-9z" fill="#fff" opacity=".55" />
      <path d="M330 38v70" stroke="#b84e08" strokeWidth="1.5" />
      <rect x="306" y="78" width="13" height="3" rx="1.5" fill="#fff" opacity=".8" />
      <rect x="368" y="86" width="8" height="10" rx="2" fill="#ffd35c" />
      <rect x="352" y="101" width="26" height="9" rx="2" fill="#14324f" />
      {[46, 76, 344].map(wheel)}
    </svg>
  )
}

export default function DockScene({ width, worker }) {
  const ref = useRef(null)

  useLayoutEffect(() => {
    const root = ref.current
    const $ = (selector) => root.querySelector(selector)
    const $$ = (selector) => [...root.querySelectorAll(selector)]
    let current = null
    let alive = true

    const ctx = gsap.context(() => {
      // lay out on a stage at least 900px wide and scale it down on small screens
      const W = root.clientWidth || width
      const stageW = Math.max(W, 900)
      const truckX = stageW - TRUCK_W - 12
      const palletX = truckX - 230
      const beltEnd = palletX - 86
      const pickX = beltEnd - 22                 // carton centre when it reaches the robot
      const base = palletX - 40
      gsap.set($('.ld-stage'), { width: stageW, scale: W / stageW, transformOrigin: 'left bottom' })
      gsap.set($$('.ld-part'), { width: beltEnd })
      gsap.set($('.ld-truck'), { left: truckX, x: 0 })
      gsap.set($('.ld-rig'), { left: palletX, x: 0, scaleX: 1, transformOrigin: '115px 100%' })
      gsap.set($('.ld-board'), { left: Math.max(8, beltEnd - 222) })
      gsap.set($('.ld-worker'), { left: beltEnd - 310, display: beltEnd < 330 ? 'none' : 'block' })
      gsap.set($('.ld-base'), { attr: { transform: `translate(${base} 0)` } })

      /* ---- robot arm: two links and a suction head following `tool` ---- */
      const tool = { x: pickX, y: 26 }
      const links = $$('.ld-link')
      const elbow = $('.ld-elbow')
      const head = $('.ld-head')
      const held = $('.ld-held')
      let carrying = false
      const drawArm = () => {
        const wx = tool.x
        const wy = tool.y - 7
        const ex = (base + wx) / 2 - 22
        const ey = Math.max(9, Math.min(SHOULDER_Y, wy) - 34)
        links.forEach((link) => link.setAttribute('d', `M${base} ${SHOULDER_Y}L${ex} ${ey}L${wx} ${wy}`))
        elbow.setAttribute('transform', `translate(${ex} ${ey})`)
        head.setAttribute('transform', `translate(${wx} ${wy})`)
        if (carrying) gsap.set(held, { x: tool.x - 20, y: tool.y })
      }
      drawArm()
      gsap.set(held, { opacity: 0 })

      /* ---- cartons on the belt ---- */
      const cartons = $$('.ld-onbelt')
      const count = Math.min(cartons.length, Math.ceil(beltEnd / GAP) + 2)
      const xAt = (p) => pickX - 20 - p * GAP
      const queue = cartons.slice(0, count).map((el, p) => ({ el, p }))
      cartons.forEach((el, i) => gsap.set(el, { display: i < count ? 'block' : 'none', x: xAt(i), opacity: 1 }))

      /* ---- pallets ---- */
      const station = $('.ld-station')
      const stationCartons = [...station.querySelectorAll('.ld-slot')]
      const loaded = $$('.ld-intruck')
      let filled = 3
      let inTruck = 0
      gsap.set(station, { y: 0, opacity: 1 })
      stationCartons.forEach((el, i) => gsap.set(el, { opacity: i < filled ? 1 : 0 }))
      gsap.set(loaded, { opacity: 0 })
      gsap.set($('.ld-curtain'), { scaleY: 0, transformOrigin: 'top center' })

      const loadText = $('.ld-loads')
      const stateText = $('.ld-state')
      const board = $('.ld-board')
      const setBoard = (state, text) => { board.dataset.state = state; stateText.textContent = text }
      loadText.textContent = '0'
      setBoard('go', 'LOADING')

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

      $$('.ld-wheel, .chk-wheel').forEach((w) => gsap.set(w, { svgOrigin: w.dataset.origin }))
      const truckWheels = $$('.ld-wheel')
      const forkWheels = $$('.chk-wheel')
      const forks = $('.chk-forks')
      const rig = $('.ld-rig')
      const truck = $('.ld-truck')
      const curtain = $('.ld-curtain')
      gsap.to($('.chk-lamp'), { opacity: 0.25, duration: 0.45, yoyo: true, repeat: -1 })
      gsap.to($('.ld-worker .dsp-arm'), { rotation: -28, svgOrigin: '32 34', duration: 0.9, yoyo: true, repeat: -1, ease: 'sine.inOut' })

      const cycle = () => {
        if (!alive) return
        const tl = gsap.timeline({ onComplete: cycle })
        current = tl
        const picked = queue.find((c) => c.p === 0)
        const index = filled
        const slot = slotAt(index)
        const dropX = palletX + slot.x + 20
        const dropY = 124 - 20 - slot.y - 28
        filled += 1
        const to = (vars, at) => tl.to(tool, { ...vars, onUpdate: drawArm }, at)

        /* ---- robot: pick from the belt, place on the pallet, swing back ---- */
        to({ x: pickX, y: 50, duration: 0.35, ease: 'power2.in' }, 0)
        tl.call(() => {
          carrying = true
          gsap.set(picked.el, { opacity: 0 })
          gsap.set(held, { opacity: 1, x: tool.x - 20, y: tool.y })
        }, null, 0.37)
        to({ y: TRANSIT_Y, duration: 0.35, ease: 'power2.out' }, 0.42)
        to({ x: dropX, duration: 0.55, ease: 'power1.inOut' }, 0.77)
        to({ y: dropY, duration: 0.35, ease: 'power2.in' }, 1.32)
        tl.call(() => {
          carrying = false
          gsap.set(held, { opacity: 0 })
          gsap.set(stationCartons[index], { opacity: 1 })
        }, null, 1.69)
        to({ y: TRANSIT_Y, duration: 0.25, ease: 'power2.out' }, 1.72)
        to({ x: pickX, y: 26, duration: 0.6, ease: 'power1.inOut' }, 1.97)

        /* ---- belt brings the next carton up ---- */
        picked.p = count - 1
        tl.set(picked.el, { x: xAt(picked.p), opacity: 1 }, 0.6)
        queue.forEach((c) => {
          if (c === picked) return
          c.p -= 1
          tl.to(c.el, { x: xAt(c.p), duration: 1.1, ease: 'power1.inOut' }, 0.7)
        })
        tl.fromTo($$('.ld-belt'), { backgroundPositionX: '0px' }, { backgroundPositionX: `${Math.round(GAP / 36) * 36}px`, duration: 1.1, ease: 'power1.inOut', immediateRender: false }, 0.7)

        if (filled < 6) return

        /* ---- forklift takes the full pallet into the truck ---- */
        filled = 0
        const slotLeft = inTruck === 0 ? TRAILER_W - 142 : 5
        const travel = truckX + slotLeft + 138 - (palletX + 230)
        const roll = (travel / (2 * Math.PI * 12)) * 360
        const truckSlot = loaded[inTruck]
        inTruck += 1
        const delivered = inTruck

        tl.to([station, forks], { y: -9, duration: 0.4, ease: 'sine.inOut' }, '+=0.2')
          .to(rig, { scaleX: -1, duration: 0.45, ease: 'power1.inOut' })
          .to(rig, { x: travel, duration: 1.4, ease: 'power1.inOut' })
          .to(forkWheels, { rotation: `+=${roll}`, duration: 1.4, ease: 'power1.inOut' }, '<')
          .to([station, forks], { y: -2, duration: 0.35, ease: 'sine.inOut' })
          .set(truckSlot, { opacity: 1 })
          .set(station, { opacity: 0 })
          .call(() => { loadText.textContent = String(delivered) })
          .to(forks, { y: 0, duration: 0.2 })
          .to(rig, { x: 0, duration: 1.3, ease: 'power1.inOut' })
          .to(forkWheels, { rotation: `-=${roll}`, duration: 1.3, ease: 'power1.inOut' }, '<')
          .to(rig, { scaleX: 1, duration: 0.45, ease: 'power1.inOut' })
          .set(stationCartons, { opacity: 0 })
          .set(station, { y: 0 })
          .to(station, { opacity: 1, duration: 0.3 })

        if (inTruck < 2) return

        /* ---- truck is full: close, leave, and an empty one backs in ---- */
        inTruck = 0
        const away = stageW - truckX + 20
        const turns = (away / (2 * Math.PI * 12)) * 360
        tl.to(curtain, { scaleY: 1, duration: 0.7, ease: 'power2.inOut' })
          .call(() => setBoard('stop', 'DEPARTING'))
          .to(truck, { x: away, duration: 2.2, ease: 'power2.in' }, '+=0.35')
          .to(truckWheels, { rotation: `+=${turns}`, duration: 2.2, ease: 'power2.in' }, '<')
          .set(loaded, { opacity: 0 })
          .call(() => { loadText.textContent = '0'; setBoard('stop', 'ARRIVING') })
          .set($('.ld-reverse'), { opacity: 1 })
          .to(truck, { x: 0, duration: 2.4, ease: 'power2.out' })
          .to(truckWheels, { rotation: `-=${turns}`, duration: 2.4, ease: 'power2.out' }, '<')
          .set($('.ld-reverse'), { opacity: 0 })
          .to(curtain, { scaleY: 0, duration: 0.6, ease: 'power2.inOut' })
          .call(() => setBoard('go', 'LOADING'))
      }
      cycle()
    }, ref)

    return () => { alive = false; current?.kill(); ctx.revert() }
  }, [width])

  return (
    <div className="bd-road dsp ld-scene" ref={ref}>
      <div className="ld-wall" style={{ backgroundImage: RACKING }} />
      <div className="dsp-floor" />
      <div className="ld-stage">
        <div className="ld-board" data-state="go">
          <span className="ld-lamp" />
          <div><b>DOCK 02</b><small className="ld-state">LOADING</small></div>
          <em><i className="ld-loads">0</i>/2</em>
        </div>

        <div className="dsp-legs ld-part" />
        <div className="dsp-rail ld-part" />
        <div className="dsp-belt ld-part ld-belt" />
        <div className="dsp-belt-hi ld-part ld-belt" />
        {Array.from({ length: 16 }, (_, i) => <Carton key={i} className="ld-onbelt" />)}
        <div className="ld-worker">{worker}</div>

        <div className="ld-truck">
          <Trailer />
          <Pallet className="ld-intruck first" />
          <Pallet className="ld-intruck second" />
          <div className="ld-curtain"><b>MGF</b></div>
        </div>

        <div className="ld-rig">
          <Pallet className="ld-station" />
          <div className="ld-fork"><Forklift /></div>
        </div>

        <svg className="ld-robot" width="100%" height="124">
          <g className="ld-base">
            <path d="M-17 104l5-14h24l5 14z" fill="#3a4b5d" />
            <rect x="-9" y="80" width="18" height="12" rx="4" fill="#14324f" />
          </g>
          <path className="ld-link" fill="none" stroke="#8a6500" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
          <path className="ld-link" fill="none" stroke="#f2b705" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
          <g className="ld-base"><circle cy={SHOULDER_Y} r="7" fill="#14324f" /><circle cy={SHOULDER_Y} r="2.500" fill="#cdd5dd" /></g>
          <g className="ld-elbow"><circle r="6.500" fill="#14324f" /><circle r="2.200" fill="#cdd5dd" /></g>
          <g className="ld-head"><circle r="4" fill="#14324f" /><rect x="-2" y="0" width="4" height="4" fill="#6b7d89" /><rect x="-13" y="3" width="26" height="4" rx="2" fill="#14324f" /></g>
        </svg>
        <Carton className="ld-held" />
      </div>
    </div>
  )
}
