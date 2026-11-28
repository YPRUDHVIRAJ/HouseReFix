try {
  const response = await fetch('/api/admin/session', { cache: 'no-store' })
  const session = response.ok ? await response.json() : null
  if (session?.authenticated !== true) {
    window.location.replace('/')
  } else {
    document.body.classList.remove('auth-pending')
    await import('./script.js?v=20261127-1')

    const logoutButton = document.getElementById('logoutBtn')
    logoutButton?.addEventListener('click', async () => {
      logoutButton.disabled = true
      try {
        const logoutResponse = await fetch('/api/admin/logout', { method: 'POST' })
        if (!logoutResponse.ok) throw new Error('Sign-out failed.')
        window.location.replace('/')
      } catch {
        logoutButton.disabled = false
        window.alert('Unable to sign out. Please try again.')
      }
    })
  }
} catch {
  window.location.replace('/')
}
