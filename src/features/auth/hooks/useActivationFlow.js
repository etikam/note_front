import { useCallback, useMemo, useState } from 'react'

import { studentActivate, studentLookup, studentRequestOtp } from '@/features/auth/api/authApi'
import {
  validateDepartmentId,
  validateEmail,
  validateMatricule,
  validateOtp,
  validatePassword,
  validatePasswordMatch,
} from '@/features/auth/lib/validation'
import { useOtpResendTimer } from '@/features/auth/hooks/useOtpResendTimer'

/**
 * Activation du compte étudiant (matricule + département → code par e-mail → mot de passe).
 * Les enseignants n'activent rien : leur compte est créé actif et leurs identifiants leur sont envoyés.
 */
const PROFILE_TYPE = 'student'
const STEP = { LOOKUP: 1, OTP: 2, ACTIVATE: 3 }

const INITIAL_FORM = {
  matricule: '',
  department_id: '',
  email: '',
  otp: '',
  password: '',
  password_confirm: '',
}

export function useActivationFlow() {
  const [step, setStep] = useState(STEP.LOOKUP)
  const [formData, setFormData] = useState(INITIAL_FORM)
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const otpTimer = useOtpResendTimer(45)

  function clearFeedback() {
    setError('')
    setMessage('')
  }

  function updateField(field, value) {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const completedSteps = useMemo(() => {
    const set = new Set()
    if (step > STEP.LOOKUP) set.add(STEP.LOOKUP)
    if (step > STEP.OTP) set.add(STEP.OTP)
    if (isSuccess) {
      set.add(STEP.LOOKUP)
      set.add(STEP.OTP)
      set.add(STEP.ACTIVATE)
    }
    return set
  }, [step, isSuccess])

  const otpPayload = useCallback(
    () => ({
      matricule: formData.matricule.trim(),
      department_id: Number.parseInt(formData.department_id, 10),
      email: formData.email.trim(),
    }),
    [formData.matricule, formData.department_id, formData.email],
  )

  const submitLookup = useCallback(async () => {
    clearFeedback()
    const matriculeErr = validateMatricule(formData.matricule)
    if (matriculeErr) { setError(matriculeErr); return }
    const deptErr = validateDepartmentId(formData.department_id)
    if (deptErr) { setError(deptErr); return }

    setIsSubmitting(true)
    try {
      const data = await studentLookup({
        matricule: formData.matricule.trim(),
        department_id: Number.parseInt(formData.department_id, 10),
      })
      setProfile(data)
      setStep(STEP.OTP)
      setMessage('Profil identifié.')
    } catch (httpError) {
      setError(httpError.message || 'Profil introuvable.')
    } finally {
      setIsSubmitting(false)
    }
  }, [formData.matricule, formData.department_id])

  const submitOtp = useCallback(async () => {
    clearFeedback()
    const emailErr = validateEmail(formData.email)
    if (emailErr) { setError(emailErr); return }

    setIsSubmitting(true)
    try {
      await studentRequestOtp(otpPayload())
      setStep(STEP.ACTIVATE)
      setMessage('Code envoyé. Vérifiez votre boîte mail.')
      otpTimer.start()
    } catch (httpError) {
      setError(httpError.message || 'Impossible d’envoyer le code.')
    } finally {
      setIsSubmitting(false)
    }
  }, [formData.email, otpPayload, otpTimer])

  const resendOtp = useCallback(async () => {
    if (!otpTimer.canResend) return
    clearFeedback()
    setIsSubmitting(true)
    try {
      await studentRequestOtp(otpPayload())
      setMessage('Nouveau code envoyé.')
      otpTimer.start()
    } catch (httpError) {
      setError(httpError.message || 'Échec du renvoi.')
    } finally {
      setIsSubmitting(false)
    }
  }, [otpPayload, otpTimer])

  const submitActivation = useCallback(async () => {
    clearFeedback()
    const otpErr = validateOtp(formData.otp)
    const pwdErr = validatePassword(formData.password)
    const matchErr = validatePasswordMatch(formData.password, formData.password_confirm)
    if (otpErr) { setError(otpErr); return }
    if (pwdErr) { setError(pwdErr); return }
    if (matchErr) { setError(matchErr); return }

    setIsSubmitting(true)
    try {
      const data = await studentActivate({
        matricule: formData.matricule.trim(),
        otp: formData.otp,
        password: formData.password,
        password_confirm: formData.password_confirm,
      })
      setMessage(data.detail || 'Compte activé !')
      setIsSuccess(true)
    } catch (httpError) {
      setError(httpError.message || 'Échec de l’activation.')
    } finally {
      setIsSubmitting(false)
    }
  }, [formData.matricule, formData.otp, formData.password, formData.password_confirm])

  function goBack() {
    clearFeedback()
    if (step === STEP.ACTIVATE) setStep(STEP.OTP)
    else if (step === STEP.OTP) setStep(STEP.LOOKUP)
  }

  function reset() {
    setStep(STEP.LOOKUP)
    setFormData(INITIAL_FORM)
    setProfile(null)
    clearFeedback()
    setIsSuccess(false)
  }

  return {
    profileType: PROFILE_TYPE,
    step,
    formData,
    profile,
    error,
    message,
    isSubmitting,
    isSuccess,
    isStudent: true,
    completedSteps,
    otpTimer,

    updateField,
    submitLookup,
    submitOtp,
    resendOtp,
    submitActivation,
    goBack,
    reset,
  }
}
