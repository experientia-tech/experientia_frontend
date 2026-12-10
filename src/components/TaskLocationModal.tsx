import { useState, type FormEvent } from 'react'
import { setTaskLocation } from '../api'
import { LocationMap, type LatLng } from './LocationMap'
import type { Campaign, Task } from '../types'
import { useUI } from '../ui'

interface TaskLocationModalProps {
  task: Task
  campaign: Campaign | null
  onClose: () => void
  onSaved: (task: Task) => void
}

/** Admins set or correct a task's location by hand. */
export function TaskLocationModal({ task, campaign, onClose, onSaved }: TaskLocationModalProps) {
  const { showError, showSuccess } = useUI()
  const current =
    task.latitude != null && task.longitude != null ? { lat: task.latitude, lng: task.longitude } : null
  const [pin, setPin] = useState<LatLng | null>(current)
  const [latInput, setLatInput] = useState(current ? current.lat.toFixed(6) : '')
  const [lngInput, setLngInput] = useState(current ? current.lng.toFixed(6) : '')
  const [busy, setBusy] = useState(false)

  const applyPin = (pos: LatLng) => {
    setPin(pos)
    setLatInput(pos.lat.toFixed(6))
    setLngInput(pos.lng.toFixed(6))
  }

  const applyTyped = () => {
    const lat = Number(latInput)
    const lng = Number(lngInput)
    if (latInput && lngInput && Number.isFinite(lat) && Number.isFinite(lng)) setPin({ lat, lng })
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const lat = Number(latInput)
    const lng = Number(lngInput)
    if (!latInput || !lngInput || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      showError('Click the map or enter a valid latitude and longitude')
      return
    }
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      showError('Latitude must be between -90 and 90, longitude between -180 and 180')
      return
    }
    setBusy(true)
    try {
      const updated = await setTaskLocation(task.id, lat, lng)
      showSuccess('Task location saved')
      onSaved(updated)
      onClose()
    } catch {
      /* api interceptor shows error */
    } finally {
      setBusy(false)
    }
  }

  const campaignCenter =
    campaign?.center_latitude != null && campaign?.center_longitude != null
      ? { lat: campaign.center_latitude, lng: campaign.center_longitude }
      : undefined

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel campaign-edit-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{current ? 'Edit task location' : 'Set task location'}</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <form className="modal-body stack" onSubmit={onSubmit}>
          <p className="muted small">
            {current
              ? 'This replaces the current location. '
              : 'No location was recorded for this task. '}
            Click the map where the work was done, or type the coordinates. Photos without GPS
            inside them take this location too. It is marked as set by admin.
          </p>
          <div className="form-row two">
            <label className="form-field">
              Latitude
              <input value={latInput} onChange={(e) => setLatInput(e.target.value)} onBlur={applyTyped} />
            </label>
            <label className="form-field">
              Longitude
              <input value={lngInput} onChange={(e) => setLngInput(e.target.value)} onBlur={applyTyped} />
            </label>
          </div>
          <LocationMap
            center={pin || campaignCenter}
            zoom={campaignCenter ? 12 : 5}
            value={pin}
            onChange={applyPin}
            height={260}
          />
          <div className="modal-actions">
            <button type="button" className="btn ghost" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button type="submit" className="btn primary" disabled={busy}>
              {busy ? 'Saving…' : 'Save location'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
