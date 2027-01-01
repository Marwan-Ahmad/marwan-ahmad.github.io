import React, { useEffect, useState } from 'react'

// A public web stream identifier, never an account password or API secret.
// Keep enhanced measurement's history tracking off: this site uses hash routes.
const id = import.meta.env.VITE_GA4_ID || 'G-0WFT0WB680'
const ready = /^G-[A-Z0-9]+$/.test(id) && location.hostname === 'marwan-ahmad.github.io'
const preference = 'portfolio-analytics-v1'
const disabled = 'ga-disable-' + id
const noAds = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' }
let started = false
let lastPage = ''
let allowed = false

function savedChoice() {
  try { return localStorage.getItem(preference) } catch { return null }
}
function tag() { window.dataLayer.push(arguments) }
function start() {
  if (!ready || started) return
  started = true
  allowed = true
  window[disabled] = false
  window.dataLayer = window.dataLayer || []
  tag('consent', 'default', { ...noAds, analytics_storage: 'granted' })
  let source = ''
  try { source = new URL(document.referrer).origin + '/' } catch { /* Direct visit */ }
  tag('set', {
    allow_google_signals: false, allow_ad_personalization_signals: false,
    page_referrer: source, cookie_domain: location.hostname
  })
}
function loadTag() {
  tag('js', new Date())
  tag('config', id)
  const script = document.createElement('script')
  script.async = true
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id
  document.head.appendChild(script)
}
function stop() {
  if (!started) return
  allowed = false
  window[disabled] = true
  tag('consent', 'update', { ...noAds, analytics_storage: 'denied' })
  for (const name of ['_ga', '_ga_' + id.slice(2)]) {
    for (const domain of ['', '; Domain=' + location.hostname]) {
      document.cookie = name + '=; Max-Age=0; Path=/' + domain
    }
  }
  location.reload()
}
function view(project) {
  if (!allowed) return
  const route = project ? '/projects/' + project.id : '/'
  const url = location.origin + route
  if (url === lastPage) return
  const context = { page_title: document.title, page_location: url }
  if (lastPage) context.page_referrer = lastPage
  tag('set', context)
  // Config sends the initial view. Only subsequent hash routes need an event.
  if (!lastPage) loadTag()
  else tag('event', 'page_view', { ...context, send_to: id })
  if (project) tag('event', 'project_view', { project_id: project.id, project_name: project.title, send_to: id })
  lastPage = url
}
function recordClick(e) {
  if (!allowed) return
  const link = e.target.closest?.('a[href]')
  if (!link) return
  let name
  if (link.origin === location.origin && link.pathname === '/Marwan-Ahmad.pdf') name = 'cv_download'
  if (link.hostname === 'github.com') name = 'github_click'
  if (link.hostname === 'www.linkedin.com') name = 'linkedin_click'
  if (name) tag('event', name, { send_to: id, transport_type: 'beacon' })
}

export default function Analytics({project}) {
  const [choice, setChoice] = useState(savedChoice)
  const [open, setOpen] = useState(!choice)
  useEffect(() => {
    if (!ready) return
    function sync(e) {
      if (e.key !== preference && e.key !== null) return
      const next = savedChoice()
      setChoice(next)
      setOpen(!next)
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  useEffect(() => {
    if (!ready) return
    if (choice !== 'allow') { stop(); return }
    start()
    document.addEventListener('click', recordClick, true)
    return () => document.removeEventListener('click', recordClick, true)
  }, [choice])
  useEffect(() => {
    if (ready && choice === 'allow') {
      // Wait for the portfolio's route effect to set the title first.
      queueMicrotask(() => view(project))
    }
  }, [choice, project])
  if (!ready) return null
  function choose(value) {
    try { localStorage.setItem(preference, value) } catch { /* Session only */ }
    setChoice(value)
    setOpen(false)
  }
  return <>
    <button className="analytics-settings" onClick={() => setOpen(true)}>Cookie settings</button>
    {open && <aside className="analytics-choice" aria-label="Optional analytics">
      <b>Allow analytics cookies?</b>
      <p>Google Analytics helps me measure visits, project views, CV download clicks and external links. No ads. You can change your choice in the footer. <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noreferrer">Google’s data use</a></p>
      <div><button onClick={() => choose('deny')}>Decline</button><button onClick={() => choose('allow')}>Allow</button></div>
    </aside>}
  </>
}
