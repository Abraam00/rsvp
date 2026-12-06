import { useState } from 'react'

export default function HouseholdRsvp({guest, save}) {
  const [editing, setEditing] = useState(guest.attendance === 'pending')
  const [answers, setAnswers] = useState(guest.seats)
  const [note, setNote] = useState(guest.note || '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  function change(key, fields) {
    setAnswers(rows => rows.map(row => row.key === key ? {...row,...fields} : row))
  }
  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await save({seats:answers.map(({key, attendance}) => ({key,attendance})), note})
      setEditing(false)
    } catch (err) { setError(err.message || 'Please try again.') }
    finally { setBusy(false) }
  }
  if (!editing) return <div className="reply-status" aria-live="polite">
    <h3>Thank you for your reply</h3>
    {guest.seats.map(seat => <p key={seat.key}>{seat.name} · {seat.attendance === 'yes' ? 'Attending' : 'Declined'}</p>)}
    <button className="text-button" onClick={() => {setAnswers(guest.seats); setEditing(true)}}>Edit our reply</button>
  </div>
  return <form className="reply-form" onSubmit={submit}>
    <p className="guest-name">Dear {guest.name},</p>
    <p className="household-intro">Please reply for each person on your invitation.</p>
    {answers.map(seat => <fieldset key={seat.key} disabled={busy}>
      <legend>{seat.name}</legend>
      <div className="choices">{[['yes','Joyfully accept'],['no','Regretfully decline']].map(([value,label]) =>
        <label key={value} className={seat.attendance === value ? 'chosen' : ''}>
          <input type="radio" name={seat.key} required checked={seat.attendance === value} value={value}
            onChange={() => change(seat.key,{attendance:value})}/>{label}
        </label>)}</div>
    </fieldset>)}
    <label className="note-label" htmlFor="household-note">A note for us <span>(optional)</span></label>
    <textarea id="household-note" rows="3" maxLength={500} disabled={busy} value={note} onChange={e => setNote(e.target.value)}/>
    <button className="primary" disabled={busy}>{busy ? 'Saving…' : 'Send our RSVP'}</button>
    {error && <p role="alert">{error}</p>}
  </form>
}
