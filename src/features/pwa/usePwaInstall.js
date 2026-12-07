import { useCallback, useSyncExternalStore } from 'react'

import { getInstallState, promptInstall, subscribe } from '@/features/pwa/pwa'

/** État d'installation : ``prompt`` (invite native dispo), ``ios`` (guide manuel), ``installed``, ``unavailable``. */
export function usePwaInstall() {
  const state = useSyncExternalStore(subscribe, getInstallState, () => 'unavailable')
  const install = useCallback(() => promptInstall(), [])
  return { state, install, canInstall: state === 'prompt' || state === 'ios' }
}
