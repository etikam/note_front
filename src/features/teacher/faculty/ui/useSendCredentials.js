import { useState } from 'react'

import { sendTeacherCredentials } from '@/features/teacher/faculty/api/teachersApi'

/** Choix du canal + envoi des identifiants d'une fiche sans compte. */
export function useSendCredentials(teacher, onSent) {
  const [channel, setChannel] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const reset = () => {
    setChannel(null)
    setBusy(false)
    setError('')
    setResult(null)
  }
  const send = async () => {
    if (!teacher?.id || channel !== 'email') return
    setBusy(true)
    setError('')
    try {
      const data = await sendTeacherCredentials(teacher.id, channel)
      setResult(data)
      onSent?.(data)
    } catch (err) {
      setError(err?.message?.trim() || 'Envoi impossible pour le moment.')
    } finally {
      setBusy(false)
    }
  }
  return { channel, setChannel: (c) => { setChannel(c); setError('') }, busy, error, result, send, reset }
}

export function sendButtonLabel(state) {
  if (state.busy) return 'Envoi…'
  return state.channel ? 'Envoyer les identifiants' : 'Choisissez un canal'
}
