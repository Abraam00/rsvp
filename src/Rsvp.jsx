import HouseholdRsvp from './HouseholdRsvp.jsx'
import { useEffect, useState } from 'react'
import { Check, Heart, Mail, PencilLine } from 'lucide-react'

const demo = import.meta.env.VITE_SAMPLE_PREVIEW === 'true'
const apiBase = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
const demoGuest = { name: 'Sample Guest', attendance: 'pending', note: '' }
const validToken = /^[A-Za-z0-9_-]{43}$/

async function inviteRequest(token, method, data, signal) {
  const res = await fetch(apiBase + '/api/invitation', {
    method, signal, cache: 'no-store', referrerPolicy: 'no-referrer',
    headers: { Authorization: 'Bearer ' + token, ...(data && { 'Content-Type': 'application/json' }) },
    ...(data && { body: JSON.stringify(data) })
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok || !json.name) throw Object.assign(new Error(json.message || 'We couldn’t open your invitation. Please try again in a moment.'), {status:res.status})
  return json
}

export function useGuest() {
  const token = new URLSearchParams(window.location.search).get('invite')
  const [guest, setGuest] = useState(demo ? demoGuest : null)
  const [loadError, setLoadError] = useState('')
  const [closed, setClosed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (demo || !validToken.test(token || '')) return
    const controller = new AbortController()
    let active = true
    const timer = setTimeout(() => controller.abort(), 100000)
    setClosed(false)
    setLoadError('')
    inviteRequest(token, 'GET', null, controller.signal).then(g => { if (active) setGuest(g) })
      .catch(err => { if (active) setClosed(err.status === 410); if (active) setLoadError(err.name === 'AbortError' || err.name === 'TypeError' ? 'The invitation service is taking a little longer. Please try again.' : err.message) })
      .finally(() => clearTimeout(timer))
    return () => { active = false; clearTimeout(timer); controller.abort() }
  }, [token, attempt])
  async function save(data) {
    try {
      const result = demo ? { ...demoGuest, ...data } : await inviteRequest(token, 'PUT', data, AbortSignal.timeout(100000))
      setGuest(result)
    } catch (err) {
      if (err.status === 410) { setClosed(true); setLoadError(err.message); setGuest(null) }
      throw err
    }
  }
  return { guest, token, loadError, closed, retry: () => setAttempt(n => n + 1), save }
}

export function Rsvp({ state }) {
  const { guest, token, loadError, closed, retry, save } = state
  const [editing, setEditing] = useState(false)
  const [attendance, setAttendance] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    setBusy(true); setError('')
    try { await save({ attendance, note }); setEditing(false) }
    catch (err) { setError(err.name === 'TimeoutError' || err.name === 'TypeError' ? 'We couldn’t confirm your reply. Check your connection and try again.' : err.message) }
    finally { setBusy(false) }
  }
  let content
  if (!guest) {
    const valid = validToken.test(token || '')
    content = <div className="reply-status" role="status"><Mail size={25} strokeWidth={1.3}/>
      <p>{!token ? 'Please open the personal link in your invitation text to send your reply.' : !valid ? 'This link looks incomplete. Please reopen the invitation in your text.' : loadError || 'Opening your personal RSVP. This may take a moment…'}</p>
      {loadError && !closed && <button className="text-button" onClick={retry}>Try again</button>}</div>
  } else if (guest.seats?.length) {
    content = <HouseholdRsvp guest={guest} save={state.save}/>
  } else if (guest.attendance !== 'pending' && !editing) {
    content = <div className="reply-status" aria-live="polite"><Check size={28} strokeWidth={1.4}/>
      <h3>{guest.attendance === 'yes' ? 'We’ll see you there!' : 'We’ll miss you!'}</h3>
      <p>{guest.name}, {guest.attendance === 'yes' ? 'we have you down as attending.' : 'thank you for letting us know.'}</p>
      <button className="text-button" onClick={() => { setAttendance(guest.attendance); setNote(guest.note || ''); setEditing(true); setError('') }}><PencilLine size={15}/> Edit my reply</button>
    </div>
  } else {
    content = <form onSubmit={submit} className="reply-form">
      <p className="guest-name">Dear {guest.name},</p>
      <fieldset disabled={busy}><legend>Will you be joining us?</legend>
        <div className="choices">{[['yes','Joyfully accept'],['no','Regretfully decline']].map(([value,label]) =>
          <label key={value} className={attendance === value ? 'chosen' : ''}><input type="radio" name="attendance" value={value} required checked={attendance === value} onChange={() => setAttendance(value)}/>{label}</label>
        )}</div>
      </fieldset>
      <label className="note-label" htmlFor="note">A note for us <span>(optional)</span></label>
      <textarea id="note" rows="3" maxLength={500} value={note} disabled={busy} onChange={e => setNote(e.target.value)} />
      <button className="primary" disabled={busy} type="submit"><Heart size={16}/>{busy ? 'Saving your reply…' : 'Send my RSVP'}</button>
      {error && <p role="alert">{error}</p>}
    </form>
  }
  return <section id="rsvp" className="section reply-section" aria-labelledby="reply-title">
    <div className="reply-card fade"><div className="eyebrow ruled">Kindly reply</div><h2 id="reply-title" tabIndex="-1">Will you <em>join us?</em></h2>
      {demo && <p className="demo-note">Sample invitation · Replies here are for preview only.</p>}
      {content}</div>
  </section>
}
