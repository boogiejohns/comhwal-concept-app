/* ===== 설정(접근성) + 사용 분석 + 음성 — 한 곳에서 ===== */

/* ---------- 설정 (COGA 개인화) ---------- */
export type Settings = { fontScale: number; sound: boolean; contrast: boolean; motion: boolean }
const SKEY = 'cbt_settings'
export const defaultSettings: Settings = { fontScale: 1, sound: true, contrast: false, motion: true }

export function loadSettings(): Settings {
  try { return { ...defaultSettings, ...JSON.parse(localStorage.getItem(SKEY) || '{}') } } catch { return { ...defaultSettings } }
}
export function saveSettings(s: Settings) {
  try { localStorage.setItem(SKEY, JSON.stringify(s)) } catch { /* */ }
  applySettings(s)
}
let SOUND_ON = true
export function applySettings(s: Settings) {
  const r = document.documentElement
  r.setAttribute('data-contrast', s.contrast ? '1' : '0')
  r.setAttribute('data-motion', s.motion ? '1' : '0')
  SOUND_ON = s.sound
  const frame = document.getElementById('appframe') as HTMLElement | null
  if (frame) frame.style.zoom = String(s.fontScale)
}

/* ---------- 음성 (TTS) ---------- */
let _voice: SpeechSynthesisVoice | null = null
function pickVoice() {
  try {
    const vs = speechSynthesis.getVoices().filter((v) => /ko|kor/i.test(v.lang || ''))
    if (!vs.length) return null
    const score = (v: SpeechSynthesisVoice) => {
      const n = ((v.name || '') + (v.voiceURI || '')).toLowerCase(); let s = 0
      if (/natural|neural|online/.test(n)) s += 12; if (/google/.test(n)) s += 7; if (v.localService === false) s += 4
      return s
    }
    return vs.sort((a, b) => score(b) - score(a))[0]
  } catch { return null }
}
if (typeof speechSynthesis !== 'undefined') { try { speechSynthesis.onvoiceschanged = () => { _voice = pickVoice() } } catch { /* */ } }
export function speak(t: string) {
  if (!SOUND_ON || typeof speechSynthesis === 'undefined') return
  try {
    speechSynthesis.cancel()
    if (!_voice) _voice = pickVoice()
    const u = new SpeechSynthesisUtterance(String(t).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())
    u.lang = 'ko-KR'; if (_voice) u.voice = _voice; u.rate = 0.95; u.pitch = 1.06
    speechSynthesis.speak(u)
  } catch { /* */ }
}

/* ---------- 사용 분석 (개발자용 · 익명) ---------- */
const AKEY = 'cbt_analytics'
export const ANALYTICS_ENDPOINT: string = '' /* ← 서버 URL 넣으면 모든 사용자 이벤트 자동 수집(여러 기기 집계). 비우면 기기별 저장. */
type Ev = { t: number; s: string; e: string; [k: string]: unknown }
function devId() { try { let id = localStorage.getItem('cbt_dev'); if (!id) { id = 'u' + Math.random().toString(36).slice(2, 10); localStorage.setItem('cbt_dev', id) } return id } catch { return 'u0' } }
let _ev: Ev[] | null = null
function load(): Ev[] { if (_ev) return _ev; try { _ev = JSON.parse(localStorage.getItem(AKEY) || '[]') } catch { _ev = [] } return _ev! }
const SESSION = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)
export function track(e: string, data?: Record<string, unknown>) {
  try {
    const ev: Ev = { t: Date.now(), s: SESSION, e, ...(data || {}) }
    const a = load(); a.push(ev); if (a.length > 3000) _ev = a.slice(-3000)
    localStorage.setItem(AKEY, JSON.stringify(_ev))
    if (ANALYTICS_ENDPOINT) {
      const body = JSON.stringify({ u: devId(), ...ev })
      if (navigator.sendBeacon) navigator.sendBeacon(ANALYTICS_ENDPOINT, body)
      else fetch(ANALYTICS_ENDPOINT, { method: 'POST', body, keepalive: true }).catch(() => { })
    }
  } catch { /* */ }
}
export function getEvents(): Ev[] { return load() }
export function hasRemote(): boolean { return !!ANALYTICS_ENDPOINT }
export async function fetchRemoteEvents(): Promise<Ev[]> {
  if (!ANALYTICS_ENDPOINT) throw new Error('ANALYTICS_ENDPOINT가 설정되지 않았어요')
  const url = ANALYTICS_ENDPOINT + (ANALYTICS_ENDPOINT.includes('?') ? '&' : '?') + 'mode=events'
  const r = await fetch(url)
  if (!r.ok) throw new Error('서버 응답 오류 ' + r.status)
  const j = await r.json()
  return Array.isArray(j) ? j : (j.events || [])
}
export function clearEvents() { _ev = []; try { localStorage.setItem(AKEY, '[]') } catch { /* */ } }
export function activeMsTotal() { let t = liveActive(); load().forEach((e) => { if (e.e === 'session_end') t += (e.ms as number) || 0 }); return t }

/* 세션 사용시간 */
let _visAt = Date.now(), _active = 0
function liveActive() { return _active + (document.hidden ? 0 : Date.now() - _visAt) }
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.hidden) _active += Date.now() - _visAt; else _visAt = Date.now() })
  window.addEventListener('pagehide', () => { if (!document.hidden) _active += Date.now() - _visAt; track('session_end', { ms: _active }) })
  track('session_start')
}
