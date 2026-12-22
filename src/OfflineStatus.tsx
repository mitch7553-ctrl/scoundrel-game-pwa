import { useEffect, useState } from 'react'

interface InstallEvent extends Event {
  prompt(): Promise<unknown>
}

async function prepareOfflinePlay() {
  if (!('serviceWorker' in navigator)) return false
  const registration = await navigator.serviceWorker.register(
    `${import.meta.env.BASE_URL}sw.js`
  )
  // An existing active worker can continue serving the previous build during an update.
  if (registration.active) return true
  const worker = registration.installing ?? registration.waiting
  if (!worker) return false

  return new Promise<boolean>(resolve => {
    const checkState = () => {
      if (worker.state === 'activated' || worker.state === 'redundant') {
        worker.removeEventListener('statechange', checkState)
        resolve(worker.state === 'activated')
      }
    }
    worker.addEventListener('statechange', checkState)
    checkState()
  })
}

export default function OfflineStatus() {
  const [status, setStatus] = useState('Preparing offline play…')
  const [installer, setInstaller] = useState<InstallEvent | null>(null)
  useEffect(() => {
    function offerInstall(event: Event) {
      setInstaller(event as InstallEvent)
    }
    function installed() {
      setInstaller(null)
    }
    window.addEventListener('beforeinstallprompt', offerInstall)
    window.addEventListener('appinstalled', installed)
    prepareOfflinePlay()
      .then(ready => setStatus(ready ? 'Ready to play offline' : 'Offline setup failed. Reload online to retry.'))
      .catch(() => setStatus('Offline setup failed. Reload online to retry.'))
    return () => {
      window.removeEventListener('beforeinstallprompt', offerInstall)
      window.removeEventListener('appinstalled', installed)
    }
  }, [])

  return <div className="offline-controls">
    <span role="status">{status}</span>
    {installer && status === 'Ready to play offline' && (
      <button className="button button-outline" type="button" onClick={() => {
        installer.prompt().catch(() => setStatus('Ready offline. Install from your browser menu.'))
        setInstaller(null)
      }}>Install Scoundrel</button>
    )}
  </div>
}
