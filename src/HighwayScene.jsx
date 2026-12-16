import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { Carton } from './CheckScene.jsx'

/* Shipment scene: the MGF truck drives along a highway (parallax scenery),
   passes distance signs, pulls up at the delivery hub, is marked delivered
   and sets off for the next destination. */

const uri = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`

const DESTINATIONS = ['CHENNAI', 'COIMBATORE', 'MADURAI', 'SALEM', 'BENGALURU', 'HYDERABAD']
const FULL_SPEED = 170        // px per second
const BRAKING = 260           // distance over which the truck slows down
const TRUCK_FRONT = 322       // front bumper, from the truck's left edge
const DEPOT_W = 230

// scenery tiles, repeated horizontally
const HILLS = uri(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="60" viewBox="0 0 600 60">
<path d="M0 60V42Q60 8 130 34T280 30Q350 2 430 32T600 42V60Z" fill="#d3e0ea"/>
<path d="M0 60V52Q90 30 180 48T360 46Q450 30 520 46T600 52V60Z" fill="#c3d5df"/></svg>`)

const TOWN = uri(`<svg xmlns="http://www.w3.org/2000/svg" width="760" height="56" viewBox="0 0 760 56">
<g fill="#b9c6d3"><path d="M20 56V26h34v30zM60 56V14h26v42zM190 56V30h60v26zM300 56V20h30v36zM336 56V34h40v22zM520 56V24h36v32z"/>
<path d="M100 56V36l18-10v10l18-10v10l18-10v30zM600 56V34l20-12v12l20-12v12l20-12v34z"/><path d="M162 56V8h8v48zM684 56V4h7v52z"/></g>
<g fill="#eef4f8"><path d="M26 32h5v5h-5zM40 32h5v5h-5zM26 43h5v5h-5zM66 20h5v5h-5zM75 20h5v5h-5zM66 32h5v5h-5zM75 44h5v5h-5zM200 36h8v6h-8zM216 36h8v6h-8zM232 36h8v6h-8zM308 26h5v6h-5zM318 26h5v6h-5zM528 30h6v5h-6zM542 30h6v5h-6zM528 42h6v5h-6z"/></g></svg>`)

const TREES = uri(`<svg xmlns="http://www.w3.org/2000/svg" width="520" height="62" viewBox="0 0 520 62">
<g fill="#7a5c41"><rect x="42" y="40" width="4" height="22"/><rect x="66" y="46" width="3" height="16"/><rect x="330" y="42" width="4" height="20"/></g>
<g fill="#7fa874"><circle cx="44" cy="32" r="14"/><circle cx="35" cy="40" r="9"/><circle cx="54" cy="40" r="10"/><circle cx="332" cy="34" r="13"/><circle cx="342" cy="43" r="9"/></g>
<g fill="#94b985"><circle cx="67" cy="42" r="9"/><circle cx="40" cy="28" r="7"/><circle cx="328" cy="30" r="6"/></g>
<g stroke="#8b98a5" stroke-width="2.500" fill="none"><path d="M190 62V6M178 11h24M181 18h18"/><path d="M450 62V16q0-7 10-7h8"/></g>
<rect x="466" y="7" width="9" height="4" rx="2" fill="#5d6b78"/>
<path d="M202 11Q330 30 460 12" stroke="#9aa6b1" stroke-width=".800" fill="none"/></svg>`)

function HighwayTruck() {
  const wheel = (cx) => (
    <g key={cx}>
      <circle cx={cx} cy="82" r="13" fill="#152635" />
      <circle cx={cx} cy="82" r="7.500" fill="#cdd5dd" />
      <g className="hw-wheel" data-cx={cx}>
        <path d={`M${cx - 7} 82h14M${cx} 75v14M${cx - 5} 77l10 10M${cx + 5} 77l-10 10`} stroke="#51606f" strokeWidth="1.3" />
      </g>
      <circle cx={cx} cy="82" r="2.500" fill="#152635" />
    </g>
  )
  return (
    <svg viewBox="0 0 330 96" width="330" height="96">
      <ellipse cx="166" cy="94" rx="162" ry="2.500" fill="rgba(0,0,0,.25)" />
      <path className="hw-light" d="M322 72l80 -8v30l-80 -14z" fill="#ffe9a3" opacity=".35" />
      <g className="hw-body">
        {/* curtain-side trailer */}
        <rect x="4" y="4" width="230" height="66" rx="4" fill="#1d4a73" stroke="#14324f" strokeWidth="2" />
        {Array.from({ length: 6 }, (_, i) => <rect key={i} x={30 + i * 36} y="7" width="3" height="60" fill="#173d61" />)}
        <rect x="4" y="4" width="230" height="5" rx="2" fill="#cdd5dd" />
        <rect x="5" y="57" width="228" height="8" fill="#e8650f" />
        <rect x="70" y="18" width="98" height="33" rx="6" fill="#fff" />
        <text x="119" y="36" textAnchor="middle" fontSize="19" fontWeight="800" fill="#e8650f" fontFamily="Poppins, sans-serif" letterSpacing="1">MGF</text>
        <text x="119" y="46" textAnchor="middle" fontSize="6.500" fontWeight="700" fill="#14324f" fontFamily="Poppins, sans-serif" letterSpacing="1.400">MANUFACTURING</text>
        <rect x="4" y="70" width="262" height="6" fill="#14324f" />
        <rect x="2" y="60" width="5" height="9" rx="1" fill="#d0453b" />
        {/* side guard + fifth wheel */}
        <rect x="96" y="79" width="80" height="3" rx="1.500" fill="#8ea3b8" />
        <rect x="232" y="64" width="22" height="7" fill="#3a4b5d" />
        {/* tractor */}
        <rect x="237" y="14" width="5" height="50" rx="2" fill="#8ea3b8" />
        <path d="M246 76V18q0-6 7-6h36q11 0 16 9l14 27q4 6 4 13v15z" fill="#e8650f" />
        <path d="M246 18q0-6 7-6h36q8 0 12 4h-55z" fill="#ff8a3d" />
        <path d="M262 20h26q7 0 10 6l12 22h-48z" fill="#cfe3f5" />
        <path d="M268 23h13l-11 23h-8z" fill="#fff" opacity=".55" />
        <circle cx="291" cy="38" r="5" fill="#8a5a3b" /><path d="M283 48q2-8 8-8t9 8z" fill="#14324f" />
        <path d="M257 20v50M257 52h62" stroke="#b84e08" strokeWidth="1.300" fill="none" />
        <rect x="262" y="56" width="11" height="3" rx="1.500" fill="#fff" opacity=".85" />
        <rect x="319" y="32" width="6" height="14" rx="2" fill="#14324f" />
        <rect x="315" y="66" width="8" height="8" rx="2" fill="#ffd35c" />
        <rect x="296" y="74" width="29" height="8" rx="2" fill="#14324f" />
      </g>
      {[30, 58, 252, 300].map(wheel)}
    </svg>
  )
}

function Depot() {
  return (
    <svg viewBox={`0 0 ${DEPOT_W} 92`} width={DEPOT_W} height="92">
      <path d="M4 30L114 8l112 22z" fill="#8c9aa8" /><path d="M4 30L114 8l112 22" stroke="#5d6b78" strokeWidth="3" fill="none" />
      <rect x="10" y="30" width="210" height="62" fill="#e9e2d6" />
      {Array.from({ length: 13 }, (_, i) => <rect key={i} x={18 + i * 16} y="30" width="1.500" height="62" fill="#d8cfc0" />)}
      <rect x="28" y="34" width="174" height="17" rx="3" fill="#14324f" />
      {/* one dock door open, one closed */}
      <rect x="40" y="56" width="62" height="36" fill="#2b3d50" />
      <g fill="#d3a362" stroke="#8a6134"><rect x="48" y="76" width="18" height="16" /><rect x="67" y="76" width="18" height="16" /><rect x="57" y="60" width="18" height="16" /></g>
      <rect x="126" y="56" width="62" height="36" fill="#b9c4cf" />
      {[63, 70, 77, 84].map((y) => <rect key={y} x="126" y={y} width="62" height="1.500" fill="#8c9aa8" />)}
      <path d="M37 56h68M123 56h68" stroke="#e8650f" strokeWidth="4" />
    </svg>
  )
}

export default function HighwayScene({ width, worker }) {
  const ref = useRef(null)

  useLayoutEffect(() => {
    const root = ref.current
    const $ = (selector) => root.querySelector(selector)
    const $$ = (selector) => [...root.querySelectorAll(selector)]
    let tick = null

    const ctx = gsap.context(() => {
      // small screens: keep a 800px wide stage for the truck and hub, scaled to fit
      const W = root.clientWidth || width
      const stageW = Math.max(W, 800)
      const truckX = Math.round(stageW * 0.16)
      const stopX = truckX + TRUCK_FRONT - 40        // where the hub stands when the truck has arrived
      const trip = Math.max(2000, stageW + 500)
      gsap.set($('.hw-stage'), { width: stageW, scale: W / stageW, transformOrigin: 'left bottom' })
      gsap.set($('.hw-truck'), { left: truckX })
      gsap.set($('.hw-badge'), { left: truckX + 70, autoAlpha: 0, y: 10 })

      const layers = [['.hw-clouds', 0.04], ['.hw-hills', 0.1], ['.hw-town', 0.25], ['.hw-trees', 0.55], ['.hw-rail', 1], ['.hw-dash', 1.15]]
        .map(([selector, factor]) => ({ el: $(selector), factor }))
      const wheels = $$('.hw-wheel')
      const body = $('.hw-body')
      const puffs = $('.hw-puffs')
      const depot = $('.hw-depot')
      const badge = $('.hw-badge')
      const signs = $$('.hw-sign')
      const eta = $('.hw-eta')
      const km = $('.hw-km')
      const fill = $('.hw-bar i')
      const stateText = $('.hw-state')
      const board = $('.hw-board')

      let city = 0
      let travelled = 0
      let remaining = trip * 0.4     // first delivery comes early
      let speed = FULL_SPEED
      let waiting = 0                // seconds left at the hub
      let leaving = null             // distance driven since leaving the hub
      let time = 0

      const kmLeft = () => Math.ceil((remaining / trip) * 120)
      const nameCity = () => {
        eta.textContent = DESTINATIONS[city]
        $('.hw-depot-name').textContent = `${DESTINATIONS[city]} HUB`
      }
      const signX = signs.map((_, i) => stageW * 0.62 + i * (stageW * 0.5 + 300))
      // a sign shows how far the hub will be when the truck drives past it
      const signText = (sign, x) => {
        let ahead = leaving === null ? remaining - (x - truckX - TRUCK_FRONT) : 0
        let next = city
        if (ahead <= 0) {               // past this hub: it points to the following one
          next = (city + 1) % DESTINATIONS.length
          ahead = Math.max(trip * 0.2, trip + ahead)
        }
        sign.querySelector('b').textContent = DESTINATIONS[next]
        sign.querySelector('span').textContent = `${Math.max(1, Math.ceil((ahead / trip) * 120))} km`
      }
      const setState = (state, text) => { board.dataset.state = state; stateText.textContent = text }
      nameCity()
      signs.forEach((sign, i) => signText(sign, signX[i]))
      setState('go', 'IN TRANSIT')

      const render = () => {
        layers.forEach(({ el, factor }) => { el.style.backgroundPositionX = `${-travelled * factor}px` })
        const turn = (travelled / 13) * (180 / Math.PI)
        wheels.forEach((w) => w.setAttribute('transform', `rotate(${turn % 360} ${w.dataset.cx} 82)`))
        const pace = speed / FULL_SPEED
        body.setAttribute('transform', `translate(0 ${Math.sin(time * 17) * 0.7 * pace})`)
        puffs.style.opacity = pace

        const hubX = leaving === null ? stopX + remaining : stopX - leaving
        depot.style.transform = `translateX(${hubX}px)`
        signs.forEach((sign, i) => {
          sign.style.transform = `translateX(${signX[i]}px)`
          // a sign never stands in front of the hub
          sign.style.opacity = signX[i] + 90 > hubX - 20 && signX[i] < hubX + DEPOT_W ? 0 : 1
        })
        km.textContent = leaving === null ? `${kmLeft()} km` : '0 km'
        fill.style.width = `${leaving === null ? (1 - remaining / trip) * 100 : 100}%`
      }
      render()

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

      gsap.utils.toArray('.hw-puff').forEach((p, i) => {
        gsap.fromTo(p, { x: 0, y: 0, scale: 0.6, opacity: 0.6 }, { x: -44, y: -16, scale: 2.4, opacity: 0, duration: 1.4, ease: 'power1.out', repeat: -1, delay: i * 0.46, transformOrigin: 'center' })
      })
      gsap.to($('.hw-worker .dsp-arm'), { rotation: -125, svgOrigin: '32 34', duration: 0.45, yoyo: true, repeat: -1, ease: 'sine.inOut' })

      tick = (_, deltaMs) => {
        const dt = Math.min(deltaMs, 50) / 1000
        time += dt

        if (waiting > 0) {
          speed = 0
          waiting -= dt
          if (waiting <= 0) {
            leaving = 0
            setState('go', 'DEPARTING')
            gsap.to(badge, { autoAlpha: 0, y: -8, duration: 0.3 })
          }
        } else if (leaving === null) {
          // cruising, then braking into the hub
          const wanted = remaining < BRAKING ? Math.max(14, FULL_SPEED * Math.sqrt(remaining / BRAKING)) : FULL_SPEED
          speed = Math.min(wanted, speed + 110 * dt)
          const step = Math.min(remaining, speed * dt)
          remaining -= step
          travelled += step
          if (remaining <= 0) {
            waiting = 3.6
            setState('done', 'DELIVERED')
            gsap.to(badge, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'back.out(2.2)' })
          }
        } else {
          speed = Math.min(FULL_SPEED, speed + 110 * dt)
          travelled += speed * dt
          leaving += speed * dt
          // hub is off screen: plan the next delivery
          if (leaving > stopX + DEPOT_W + 20) {
            leaving = null
            remaining = trip
            city = (city + 1) % DESTINATIONS.length
            nameCity()
            setState('go', 'IN TRANSIT')
          }
        }

        signs.forEach((sign, i) => {
          signX[i] -= speed * dt
          if (signX[i] < -110) {
            signX[i] = Math.max(stageW, Math.max(...signX) + stageW * 0.5) + 40
            signText(sign, signX[i])
          }
        })
        render()
      }
      gsap.ticker.add(tick)
    }, ref)

    return () => { if (tick) gsap.ticker.remove(tick); ctx.revert() }
  }, [width])

  return (
    <div className="bd-road hw" ref={ref}>
      <div className="hw-sun" />
      <div className="hw-clouds" />
      <div className="hw-hills" style={{ backgroundImage: HILLS }} />
      <div className="hw-town" style={{ backgroundImage: TOWN }} />
      <div className="hw-trees" style={{ backgroundImage: TREES }} />
      <div className="hw-verge" />
      <div className="hw-rail" />
      <div className="hw-road"><div className="hw-dash" /></div>

      <div className="hw-stage">
        <div className="hw-depot">
          <Depot />
          <b className="hw-depot-name" />
          <div className="hw-worker">{worker}</div>
        </div>
        {[0, 1].map((i) => <div key={i} className="hw-sign"><div><b /><span /></div><i /></div>)}
        <div className="hw-truck">
          <div className="hw-puffs"><i className="hw-puff" /><i className="hw-puff" /><i className="hw-puff" /></div>
          <HighwayTruck />
        </div>
        <div className="hw-badge"><Carton /><span>DELIVERED ✓</span></div>
      </div>

      <div className="hw-board" data-state="go">
        <div><small className="hw-state">IN TRANSIT</small><b className="hw-eta" /></div>
        <em className="hw-km" />
        <span className="hw-bar"><i /></span>
      </div>
    </div>
  )
}
