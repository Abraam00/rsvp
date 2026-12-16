import { useEffect, useRef, useState } from 'react'
import { CalendarDays, Camera, Clock3, Heart, MapPin, MoveUpRight, Sprout } from 'lucide-react'
import { event as party } from './event.js'
import { Rsvp, useGuest } from './Rsvp.jsx'

const nav = [['story','Our story'], ['details','The celebration'], ['rsvp','RSVP']]
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function Envelope({ opened, onOpen }) {
  return <button type="button" className={'flatlay' + (opened ? ' opened' : '')} onClick={onOpen} aria-label={opened ? 'Read the invitation' : 'Break the gold seal and open the invitation'}>
    <span className="envelope-art" aria-hidden="true">
      <span className="envelope-base"/>
      <span className="inner-card"><i>A &amp; M</i><small>March 6, 2027</small></span>
      <span className="pocket"/><span className="left-fold"/><span className="right-fold"/><span className="bottom-fold"/>
      <span className="flap-shadow"><span className="envelope-flap"/></span>
      <span className="wax"><span className="wax-face"><Sprout size={20} strokeWidth={1.4}/><span>A&amp;M</span></span></span>
    </span>
  </button>
}

function Photo() {
  const [failed, setFailed] = useState(false)
  return <figure className="portrait-frame"><div className="portrait-inner">
    {party.photo && !failed ? <img src={import.meta.env.BASE_URL + party.photo} alt={party.photoAlt} onError={() => setFailed(true)}/> :
      <div className="photo-placeholder"><span className="photo-mono" aria-hidden="true">A<span>&amp;</span>M</span><span><Camera size={15}/> Our photo, coming soon</span></div>}
    </div><figcaption>Abraam <i>&amp;</i> Maria</figcaption></figure>
}

export default function App() {
  const [opened, setOpened] = useState(false)
  const [opening, setOpening] = useState(false)
  const timeout = useRef(null)
  const title = useRef(null)
  const guestState = useGuest()
  const scrolling = useRef(null)
  const scrollTo = id => {
    const el = document.getElementById(id)
    if (!el) return
    scrolling.current?.abort()
    el.querySelector('h1, h2')?.focus({ preventScroll: true })
    const start = window.scrollY
    const end = Math.min(document.documentElement.scrollHeight - window.innerHeight,
      Math.max(0, start + el.getBoundingClientRect().top - 14))
    const distance = end - start
    if (reduced() || Math.abs(distance) < 2) {
      window.scrollTo(0, end)
      return
    }
    const controller = new AbortController()
    scrolling.current = controller
    const stop = () => controller.abort()
    for (const event of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
      window.addEventListener(event, stop, {passive:true, signal:controller.signal})
    }
    const began = performance.now()
    const duration = Math.min(1700, 950 + Math.abs(distance) * .3)
    function step(now) {
      if (controller.signal.aborted) return
      const progress = Math.min(1, (now - began) / duration)
      const eased = (1 - Math.cos(Math.PI * progress)) / 2
      window.scrollTo(0, start + distance * eased)
      if (progress < 1) requestAnimationFrame(step)
      else stop()
    }
    requestAnimationFrame(step)
  }
  function openEnvelope() {
    if (timeout.current !== null) return
    setOpening(true)
    timeout.current = setTimeout(() => setOpened(true), reduced() ? 0 : 2400)
  }
  useEffect(() => () => { clearTimeout(timeout.current); scrolling.current?.abort() }, [])
  useEffect(() => {
    if (!opened) return
    title.current?.focus({ preventScroll: true })
    if (reduced() || !window.IntersectionObserver) return
    const thresholds = Array.from({ length: 21 }, (_, i) => i / 20)
    const obs = new IntersectionObserver(entries => {
      for (const e of entries) {
        // Cap against the viewport for tall sections on phones.
        const portion = e.intersectionRect.height / Math.min(e.target.clientHeight || 1, window.innerHeight)
        e.target.style.setProperty('--reveal', String(Math.min(1, 0.22 + portion * 1.25)))
        e.target.style.setProperty('--rise', Math.max(0, 14 - portion * 22) + 'px')
      }
    }, { threshold: thresholds })
    document.querySelectorAll('.fade').forEach(el => obs.observe(el))
    return () => obs.disconnect()
  }, [opened])
  const maps = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(party.venue + ', ' + party.address + ', ' + party.town)
  if (!opened) return <main className="envelope-intro">
    <Envelope opened={opening} onOpen={openEnvelope}/>
  </main>
  return <div className="revealed-invitation">
    <a className="skip" href="#story">Skip to invitation</a>
    <header className="mast"><div className="mast-inner">
      <a className="brand" href="#story" aria-label="Abraam and Maria, invitation home">A<span>&amp;</span>M</a>
      <nav aria-label="Invitation sections">{nav.map(([id,label]) =>
        <button type="button" key={id} className={id === 'rsvp' ? 'nav-reply' : ''} onClick={() => scrollTo(id)}>{label}</button>
      )}</nav>
    </div></header>
    <main>
      <div className="inside">
        <section id="story" className="section story" aria-labelledby="story-title"><div className="story-inner fade">
          <Photo/><div className="story-copy"><div className="eyebrow ruled">Our story</div><h1 ref={title} id="story-title" tabIndex="-1">From miles apart<br/>to <em>forever.</em></h1>
          {party.story.map(text => <p key={text}>{text}</p>)}</div>
        </div></section>
        <section id="details" className="section details" aria-labelledby="details-title"><div className="details-inner fade">
          <div className="eyebrow ruled">The celebration</div><h2 id="details-title" tabIndex="-1">An evening <em>by the sea.</em></h2>
          <p>Together with our families, we invite you to celebrate our engagement.</p>
          <div className="event-grid">
            <div><CalendarDays/><h3>The date</h3><p>{party.date}</p></div>
            <div><Clock3/><h3>The time</h3><p>{party.time}<small>Eastern time</small></p></div>
            <div><MapPin/><h3>The venue</h3><p>{party.venue}<small>{party.address}<br/>{party.town} {party.zip}</small></p><a href={maps} target="_blank" rel="noreferrer">Directions <MoveUpRight size={14}/></a></div>
          </div>
          <p className="age-note"><Heart size={17}/><span>We look forward to sharing this evening with guests <strong>ages 16 and up</strong>. Thank you for making arrangements for your little ones.</span></p>
        </div></section>
        <Rsvp state={guestState}/>
      </div>
    </main>
    <footer><span className="foot-names">Abraam <em>&amp;</em> Maria</span><span>March 6, 2027</span></footer>
  </div>
}
