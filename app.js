/* SurTaal — free music PWA
   Do sources: (1) YouTube — sirf official IFrame Player API (koi download/extraction nahi, player kabhi
   hide nahi hota, background/screen-off play nahi). (2) Audius — free/legal open API, HTML <audio> se,
   isliye background play + Web Audio EQ sirf Audius gaanon par. */
(function () {
  'use strict';

  /* =================== helpers =================== */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const _ta = document.createElement('textarea');
  const decode = s => { _ta.innerHTML = s || ''; return _ta.value; };
  const now = () => Date.now();
  const uid = () => Math.random().toString(36).slice(2, 10) + now().toString(36).slice(-4);
  const fmt = sec => { sec = Math.max(0, Math.floor(sec || 0)); const m = Math.floor(sec / 60), s = sec % 60; if (m >= 60) { const h = Math.floor(m / 60); return h + ':' + String(m % 60).padStart(2, '0') + ':' + String(s).padStart(2, '0'); } return m + ':' + String(s).padStart(2, '0'); };
  const fmtLong = sec => { sec = Math.floor(sec || 0); const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60); return h ? `${h} ghante ${m} min` : `${m} min`; };
  const initials = n => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  const hashColor = (s, pal) => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return pal[h % pal.length]; };
  const debounce = (f, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms); }; };
  const shuffleArr = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  const API_KEY = (window.YT_API_KEY || '').trim();
  const API = 'https://www.googleapis.com/youtube/v3/';
  const H6 = 6 * 3600e3, D7 = 7 * 24 * 3600e3;

  /* =================== icons =================== */
  const P = {
    home: 'M12 3l9 8h-3v9h-5v-6h-2v6H6v-9H3z',
    search: 'M15.5 14h-.79l-.28-.27A6.47 6.47 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
    library: 'M4 3h2v18H4zm4 0h2v18H8zm5.2.6l1.9-.6 5.6 17.4-1.9.6z',
    plus: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z',
    play: 'M8 5v14l11-7z',
    pause: 'M6 19h4V5H6v14zm8-14v14h4V5h-4z',
    next: 'M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z',
    prev: 'M6 6h2v12H6zm3.5 6l8.5 6V6z',
    shuffle: 'M10.59 9.17L5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41l-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z',
    repeat: 'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z',
    repeatOne: 'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4zm-4-2V9h-1l-2 1v1h1.5v4H13z',
    heart: 'M16.5 3c-1.74 0-3.41.81-4.5 2.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l1.45-1.32C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3zm-4.4 15.55l-.1.1-.1-.1C7.14 14.24 4 11.39 4 8.5 4 6.5 5.5 5 7.5 5c1.54 0 3.04.99 3.57 2.36h1.87C13.46 5.99 14.96 5 16.5 5c2 0 3.5 1.5 3.5 3.5 0 2.89-3.14 5.74-7.9 10.05z',
    heartFill: 'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z',
    more: 'M12 8a2 2 0 100-4 2 2 0 000 4zm0 2a2 2 0 100 4 2 2 0 000-4zm0 6a2 2 0 100 4 2 2 0 000-4z',
    share: 'M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11A2.99 2.99 0 0021 5a3 3 0 10-5.91.7L8.04 9.81A2.99 2.99 0 003 12a3 3 0 005.04 2.19l7.12 4.16c-.05.21-.08.43-.08.65a2.92 2.92 0 102.92-2.92z',
    back: 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z',
    down: 'M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z',
    queue: 'M3 6h12v2H3zm0 4h12v2H3zm0 4h8v2H3zm14-4v6.18A3 3 0 1019 19v-7h3v-2z',
    close: 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
    check: 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z',
    addCircle: 'M13 7h-2v4H7v2h4v4h2v-4h4v-2h-4V7zm-1-5C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z',
    added: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z',
    grid: 'M3 3h8v8H3zm10 0h8v8h-8zM3 13h8v8H3zm10 0h8v8h-8z',
    list: 'M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z',
    sort: 'M3 18h6v-2H3v2zM3 6v2h18V6H3zm0 7h12v-2H3v2z',
    settings: 'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 00.12-.61l-1.92-3.32a.488.488 0 00-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 00-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 00-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6A3.6 3.6 0 1112 8.4a3.6 3.6 0 010 7.2z',
    clock: 'M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z',
    chart: 'M5 9.2h3V19H5zM10.6 5h2.8v14h-2.8zm5.6 8H19v6h-2.8z',
    user: 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
    music: 'M12 3v10.55A4 4 0 1014 17V7h4V3h-6z',
    install: 'M19 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V5a2 2 0 00-2-2zm-2 10h-4v4h-2v-4H7v-2h4V7h2v4h4v2z',
    eq: 'M10 20h4V4h-4v16zm-6 0h4v-8H4v8zM16 9v11h4V9h-4z',
    info: 'M11 7h2v2h-2zm0 4h2v6h-2zm1-9C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z',
    trash: 'M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z',
    edit: 'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 000-1.41l-2.34-2.34a1 1 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
    logout: 'M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z',
    lang: 'M12.87 15.07l-2.54-2.51.03-.03A17.52 17.52 0 0014.07 6H17V4h-7V2H8v2H1v2h11.17C11.5 7.92 10.44 9.75 9 11.35 8.07 10.32 7.3 9.19 6.69 8h-2c.73 1.63 1.73 3.17 2.98 4.56l-5.09 5.02L4 19l5-5 3.11 3.11.76-2.04zM18.5 10h-2L12 22h2l1.12-3h4.75L21 22h2l-4.5-12zm-2.62 7l1.62-4.33L19.12 17h-3.24z',
    data: 'M2 22h20V2z',
    timer: 'M15 1H9v2h6V1zm-4 13h2V8h-2v6zm8.03-6.61l1.42-1.42c-.43-.51-.9-.99-1.41-1.41l-1.42 1.42A8.96 8.96 0 0012 4a9 9 0 109 9c0-2.12-.74-4.07-1.97-5.61zM12 20c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z',
    google: 'M21.35 11.1H12v2.98h5.35c-.23 1.4-1.64 4.1-5.35 4.1-3.22 0-5.85-2.67-5.85-5.96S8.78 6.26 12 6.26c1.83 0 3.06.78 3.76 1.45l2.57-2.47C16.68 3.7 14.55 2.75 12 2.75 6.89 2.75 2.75 6.89 2.75 12S6.89 21.25 12 21.25c5.33 0 8.87-3.75 8.87-9.03 0-.61-.07-1.07-.15-1.53z'
  };
  const ic = (n, extra = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" ${extra}><path d="${P[n]}"/></svg>`;

  /* =================== static data =================== */
  const LANGS = [
    { k: 'Hindi', n: 'हिं', c: '#e13300', q: 'latest hindi songs' },
    { k: 'English', n: 'En', c: '#1e3264', q: 'top english pop songs' },
    { k: 'Punjabi', n: 'ਪੰ', c: '#8d67ab', q: 'latest punjabi songs' },
    { k: 'Tamil', n: 'த', c: '#e8115b', q: 'latest tamil songs' },
    { k: 'Telugu', n: 'తె', c: '#148a08', q: 'latest telugu songs' },
    { k: 'Malayalam', n: 'മ', c: '#bc5900', q: 'latest malayalam songs' },
    { k: 'Bengali', n: 'বা', c: '#0d73ec', q: 'latest bengali songs' },
    { k: 'Kannada', n: 'ಕ', c: '#477d95', q: 'latest kannada songs' },
    { k: 'Bhojpuri', n: 'भो', c: '#af2896', q: 'latest bhojpuri songs' }
  ];
  const ARTISTS = [
    ['Arijit Singh', 'Hindi'], ['Pritam', 'Hindi'], ['Atif Aslam', 'Hindi'], ['A.R. Rahman', 'Tamil'],
    ['Vishal Mishra', 'Hindi'], ['Shreya Ghoshal', 'Hindi'], ['Khesari Lal Yadav', 'Bhojpuri'], ['Pawan Singh', 'Bhojpuri'],
    ['Shilpi Raj', 'Bhojpuri'], ['Karishma Kakkar', 'Bhojpuri'], ['Ankush Raja', 'Bhojpuri'], ['Samar Singh', 'Bhojpuri'],
    ['Diljit Dosanjh', 'Punjabi'], ['Anirudh Ravichander', 'Tamil'], ['Taylor Swift', 'English'], ['Ed Sheeran', 'English'],
    ['The Weeknd', 'English'], ['Kishore Kumar', 'Hindi'], ['Armaan Malik', 'Hindi'], ['Jasleen Royal', 'Hindi']
  ].map(([name, lang]) => ({ name, lang }));
  const artistLang = n => (ARTISTS.find(a => a.name === n) || {}).lang;
  const STRIPS = ['#f59b23', '#1ed760', '#ff6437', '#9cf0e1', '#e91429', '#ffc864', '#509bf5', '#f037a5', '#b49bc8', '#cdf564'];
  const MINI_BG = ['#5b4a3a', '#3a4a5b', '#4a3a5b', '#3a5b4a', '#5b3a44', '#4f5b3a', '#2f4f5f', '#5f3f2f'];
  const TILES = [
    { t: 'Bollywood', q: 'bollywood hit songs', c: '#e13300', g: '🎬' },
    { t: 'Bhojpuri', q: 'bhojpuri superhit songs', c: '#af2896', g: '🥁' },
    { t: 'Punjabi', q: 'punjabi hit songs', c: '#8d67ab', g: '🎤' },
    { t: 'Romantic', q: 'romantic hindi songs', c: '#dc148c', g: '❤️' },
    { t: 'Party', q: 'party songs hindi', c: '#509bf5', g: '🎉' },
    { t: 'Sad', q: 'sad songs hindi', c: '#477d95', g: '🌧️' },
    { t: 'Bhakti', q: 'bhakti songs', c: '#e8115b', g: '🪔' },
    { t: 'Lo-fi', q: 'hindi lofi songs', c: '#27856a', g: '🎧' },
    { t: 'Old is Gold', q: 'old hindi songs kishore kumar lata', c: '#bc5900', g: '📻' },
    { t: 'Workout', q: 'workout gym songs', c: '#777777', g: '💪' },
    { t: 'Tamil', q: 'tamil hit songs', c: '#e8115b', g: '🌴' },
    { t: 'Telugu', q: 'telugu hit songs', c: '#148a08', g: '🌶️' },
    { t: 'Indie', q: 'hindi indie songs', c: '#1e3264', g: '🎸' },
    { t: 'English Pop', q: 'top english pop songs', c: '#0d73ec', g: '🌍' }
  ];

  /* =================== state =================== */
  const LS = 'surtaal_state_v1';
  const DEF = () => ({
    onboarded: false, langs: [], artists: [], followed: [], liked: [], playlists: [], history: [],
    settings: { dataSaver: false, autoplay: true, gapless: true },
    opened: {}, listenSec: 0, recentSearches: [], libView: 'list', libSort: 'recent', fbWanted: false, updated: 0
  });
  let S = DEF();
  try { const raw = JSON.parse(localStorage.getItem(LS) || 'null'); if (raw) S = Object.assign(DEF(), raw, { settings: Object.assign(DEF().settings, raw.settings || {}) }); } catch (e) { /* fresh */ }
  function save(sync = true) {
    S.updated = now();
    if (S.history.length > 500) S.history.length = 500;
    try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) { pruneCache(); try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e2) { /* storage full */ } }
    if (sync) scheduleSync();
  }

  /* =================== cache =================== */
  const CK = 'stc:';
  function cacheGet(k, ttl, allowStale) {
    try { const o = JSON.parse(localStorage.getItem(CK + k) || 'null'); if (!o) return null; if (allowStale || now() - o.t < ttl) return o.v; } catch (e) { }
    return null;
  }
  function cacheSet(k, v) {
    const s = JSON.stringify({ t: now(), v });
    try { localStorage.setItem(CK + k, s); } catch (e) { pruneCache(); try { localStorage.setItem(CK + k, s); } catch (e2) { } }
  }
  function pruneCache(all) {
    const items = [];
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(CK)) { let t = 0; try { t = JSON.parse(localStorage.getItem(k)).t; } catch (e) { } items.push([k, t]); } }
    items.sort((a, b) => a[1] - b[1]);
    const n = all ? items.length : Math.ceil(items.length / 2);
    items.slice(0, n).forEach(([k]) => localStorage.removeItem(k));
  }

  /* =================== YouTube Data API =================== */
  class ApiError extends Error { constructor(kind, msg) { super(msg); this.kind = kind; } }
  function friendlyError(e) {
    const k = e && e.kind;
    if (k === 'quota') return '<b>Aaj ka YouTube quota khatam ho gaya.</b> Search kal (IST dopahar ~1:30 ke baad) phir chalega. Tab tak Liked Songs, playlists aur pehle dekhe gaane chala sakte ho.';
    if (k === 'key') return '<b>YouTube API key kaam nahi kar rahi.</b> config.js me key check karein (YouTube Data API v3 enabled ho aur referrer restriction sahi ho).';
    if (k === 'net') return '<b>Internet nahi mil raha.</b> Connection check karke dobara try karein.';
    if (k === 'au' || k === 'aunet') return '<b>Audius se gaane nahi mil paaye.</b> Internet check karein ya thodi der baad try karein.';
    return '<b>Kuch gadbad ho gayi.</b> Thodi der baad try karein.';
  }
  async function apiGet(path, params) {
    if (!API_KEY) throw new ApiError('key', 'no key');
    const u = new URL(API + path);
    Object.entries(Object.assign({}, params, { key: API_KEY })).forEach(([k, v]) => u.searchParams.set(k, v));
    let r, j;
    try { r = await fetch(u.toString()); j = await r.json(); } catch (e) { throw new ApiError('net', String(e)); }
    if (!r.ok || j.error) {
      const reason = (((j.error || {}).errors || [])[0] || {}).reason || '';
      if (/quota|dailyLimit|rateLimit/i.test(reason)) throw new ApiError('quota', reason);
      if (/key|forbidden|Referer|accessNotConfigured|blocked/i.test(reason) || r.status === 400 || r.status === 403) throw new ApiError('key', reason);
      throw new ApiError('other', reason || String(r.status));
    }
    return j;
  }
  function parseSong(id, rawTitle, channel) {
    let t = decode(rawTitle), artist = decode(channel || '').replace(/\s*-\s*Topic$/i, '').replace(/VEVO$/i, '').trim();
    const dash = t.match(/^(.{2,40}?)\s[-–—]\s(.+)$/);
    if (dash) { artist = dash[1].trim(); t = dash[2]; }
    t = t.split(/\s[|｜]\s|\|/)[0];
    t = t.replace(/[([][^)\]]*(official|video|lyric|audio|full song|4k|hd|visuali[sz]er|music)[^)\]]*[)\]]/gi, '').replace(/\s{2,}/g, ' ').trim();
    if (!t) t = decode(rawTitle);
    return { id, title: t, artist: artist || 'Unknown', thumb: `https://i.ytimg.com/vi/${id}/mqdefault.jpg` };
  }
  const inflight = new Map();
  function once(key, fn) { if (inflight.has(key)) return inflight.get(key); const p = fn().finally(() => inflight.delete(key)); inflight.set(key, p); return p; }
  async function ytSearch(q, max = 20) {
    const key = 's:' + q.toLowerCase().trim() + ':' + max;
    const c = cacheGet(key, H6); if (c) return c;
    return once(key, async () => {
      try {
        const j = await apiGet('search', { part: 'snippet', type: 'video', videoCategoryId: '10', regionCode: 'IN', videoEmbeddable: 'true', maxResults: String(max), q, safeSearch: 'none' });
        const items = (j.items || []).filter(i => i.id && i.id.videoId).map(i => parseSong(i.id.videoId, i.snippet.title, i.snippet.channelTitle));
        cacheSet(key, items); return items;
      } catch (e) { const stale = cacheGet(key, 0, true); if (stale) return stale; throw e; }
    });
  }
  function artistPhotoCached(name) { return cacheGet('a:' + name, D7); }
  async function artistPhoto(name) {
    const c = artistPhotoCached(name); if (c !== null) return c;
    return once('a:' + name, async () => {
      try {
        const j = await apiGet('search', { part: 'snippet', type: 'channel', maxResults: '1', q: name, regionCode: 'IN' });
        const th = (((j.items || [])[0] || {}).snippet || {}).thumbnails || {};
        const url = ((th.high || th.medium || th.default) || {}).url || '';
        cacheSet('a:' + name, url); return url;
      } catch (e) { const st = cacheGet('a:' + name, 0, true); return st || ''; }
    });
  }
  const DK = 'surtaal_dur';
  let DUR = {}; try { DUR = JSON.parse(localStorage.getItem(DK) || '{}'); } catch (e) { }
  function parseISO(d) { const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(d || ''); return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0; }
  async function fetchDurations(ids) {
    const need = ids.filter(id => !DUR[id] || now() - DUR[id][1] > D7);
    for (let i = 0; i < need.length; i += 50) {
      const chunk = need.slice(i, i + 50);
      try { const j = await apiGet('videos', { part: 'contentDetails', id: chunk.join(',') }); (j.items || []).forEach(it => { DUR[it.id] = [parseISO(it.contentDetails.duration), now()]; }); } catch (e) { break; }
    }
    const keys = Object.keys(DUR); if (keys.length > 3000) keys.sort((a, b) => DUR[a][1] - DUR[b][1]).slice(0, 1000).forEach(k => delete DUR[k]);
    try { localStorage.setItem(DK, JSON.stringify(DUR)); } catch (e) { }
    return ids.reduce((s, id) => s + ((DUR[id] || [0])[0]), 0);
  }
  async function videoById(id) {
    const c = cacheGet('v:' + id, D7); if (c) return c;
    const j = await apiGet('videos', { part: 'snippet', id });
    const it = (j.items || [])[0]; if (!it) throw new ApiError('other', 'not found');
    const s = parseSong(id, it.snippet.title, it.snippet.channelTitle); cacheSet('v:' + id, s); return s;
  }

  /* =================== Audius API (free, no key) =================== */
  const AU_APP = 'SurTaal';
  let auHost = null;
  const isAu = s => !!s && s.src === 'au';
  async function auBase() {
    if (auHost) return auHost;
    const c = cacheGet('au:host', H6); if (c) return (auHost = c);
    try {
      const j = await (await fetch('https://api.audius.co')).json();
      const hosts = (j.data || []).filter(h => /^https:\/\//.test(h));
      auHost = hosts[Math.floor(Math.random() * hosts.length)] || 'https://api.audius.co';
    } catch (e) { auHost = 'https://api.audius.co'; }
    cacheSet('au:host', auHost); return auHost;
  }
  async function auGet(path, params) {
    const base = await auBase();
    const u = new URL(base + '/v1' + path);
    Object.entries(Object.assign({}, params, { app_name: AU_APP })).forEach(([k, v]) => u.searchParams.set(k, v));
    let r, j;
    try { r = await fetch(u.toString()); j = await r.json(); } catch (e) { auHost = null; cacheSet('au:host', ''); throw new ApiError('aunet', String(e)); }
    if (!r.ok) throw new ApiError('au', String(r.status));
    return (j && j.data) || [];
  }
  function auSong(t) {
    const art = t.artwork || {};
    return {
      id: 'au_' + t.id, src: 'au', aid: t.id, title: decode(t.title || 'Untitled'),
      artist: decode((t.user || {}).name || 'Audius artist'),
      thumb: art['480x480'] || art['150x150'] || 'icons/icon-192.png', dur: t.duration || 0,
      link: t.permalink ? 'https://audius.co' + t.permalink : 'https://audius.co'
    };
  }
  const auOk = t => t && t.id && t.is_streamable !== false && !t.is_stream_gated && !t.is_delete;
  function auCached(key, fn) {
    const c = cacheGet(key, H6); if (c) return Promise.resolve(c);
    return once(key, async () => {
      try { const v = await fn(); cacheSet(key, v); return v; }
      catch (e) { const st = cacheGet(key, 0, true); if (st) return st; throw e; }
    });
  }
  const auSearch = (q, limit = 25) => auCached('au:s:' + q.toLowerCase().trim() + ':' + limit,
    async () => (await auGet('/tracks/search', { query: q, limit: String(limit) })).filter(auOk).map(auSong));
  const auTrending = (limit = 25) => auCached('au:t:' + limit,
    async () => (await auGet('/tracks/trending', { time: 'week', limit: String(limit) })).filter(auOk).map(auSong));
  const auStreamUrl = s => `${auHost || 'https://api.audius.co'}/v1/tracks/${encodeURIComponent(s.aid)}/stream?app_name=${AU_APP}`;

  /* =================== lazy photos & sections =================== */
  function setPhoto(el, url) {
    el.dataset.done = '1';
    if (!url) return;
    const img = new Image(); img.alt = ''; img.loading = 'lazy'; img.referrerPolicy = 'no-referrer';
    img.onload = () => { $$('.ini', el).forEach(x => x.remove()); el.appendChild(img); };
    img.src = url;
  }
  const photoIO = 'IntersectionObserver' in window ? new IntersectionObserver(ents => {
    ents.forEach(en => { if (!en.isIntersecting) return; const el = en.target; photoIO.unobserve(el); artistPhoto(el.dataset.aphoto).then(u => setPhoto(el, u)); });
  }, { rootMargin: '120px' }) : null;
  const secIO = 'IntersectionObserver' in window ? new IntersectionObserver(ents => {
    ents.forEach(en => { if (!en.isIntersecting) return; secIO.unobserve(en.target); fillSection(en.target); });
  }, { rootMargin: '200px' }) : null;
  function hydrate(root) {
    $$('[data-aphoto]:not([data-done])', root).forEach(el => {
      const c = artistPhotoCached(el.dataset.aphoto);
      if (c !== null) setPhoto(el, c); else if (photoIO) photoIO.observe(el); else artistPhoto(el.dataset.aphoto).then(u => setPhoto(el, u));
    });
    $$('[data-lazy]:not([data-filled])', root).forEach(el => { if (secIO) secIO.observe(el); else fillSection(el); });
  }

  /* =================== list registry (event delegation) =================== */
  const LISTS = {}; let listSeq = 0;
  function regList(songs, ctx) { const id = 'L' + (++listSeq); LISTS[id] = { songs, ctx }; if (listSeq > 400) delete LISTS['L' + (listSeq - 400)]; return id; }

  /* =================== UI helpers =================== */
  const isLiked = id => S.liked.some(s => s.id === id);
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2600); }
  const AU_BADGE = '<span class="au-badge" title="Audius — background play + EQ">Audius</span>';
  function songRow(s, lid, i, opts = {}) {
    const cur = Q.cur(); const playing = cur && cur.id === s.id;
    return `<div class="song${playing ? ' playing' : ''}">
      <button class="sbtn" data-act="playlist" data-list="${lid}" data-i="${i}" aria-label="${esc(s.title)} chalaayein">
        ${opts.num ? `<span class="snum">${i + 1}</span>` : ''}
        <img class="sthumb" src="${esc(s.thumb)}" alt="" loading="lazy">
        <span class="smeta"><span class="stitle">${esc(s.title)}</span><span class="sartist">${isAu(s) ? AU_BADGE : ''}${isLiked(s.id) ? `<span class="liked-dot">${ic('heartFill')}</span>` : ''}${esc(s.artist)}</span></span>
      </button>
      ${opts.remove ? `<button class="icon-btn dim" data-act="q-remove" data-i="${opts.remove}" aria-label="Queue se hatayein">${ic('close')}</button>` :
        `<button class="icon-btn dim" data-act="song-more" data-list="${lid}" data-i="${i}" aria-label="${esc(s.title)} ke options">${ic('more')}</button>`}
    </div>`;
  }
  function songCard(s, lid, i) {
    return `<button class="card" data-act="playlist" data-list="${lid}" data-i="${i}" aria-label="${esc(s.title)} — ${esc(s.artist)}">
      <div class="cimg"><img src="${esc(s.thumb)}" alt="" loading="lazy"></div>
      <div class="ct">${esc(s.title)}</div><div class="cs">${isAu(s) ? AU_BADGE : ''}${esc(s.artist)}</div></button>`;
  }
  function mixCover(name) {
    const c = hashColor(name, STRIPS);
    return `<div class="mixcover" data-aphoto="${esc(name)}"><span class="ini initials">${esc(initials(name))}</span>
      <span class="logo">${ic('music')}</span><span class="strip" style="background:${c}">${esc(name)} Mix</span></div>`;
  }
  function plCover(pl) {
    const th = (pl.songs || []).slice(0, 4).map(s => s.thumb);
    if (!th.length) return `<div class="pl-cover"><span class="ph">${ic('music')}</span></div>`;
    if (th.length < 4) return `<div class="pl-cover one"><img src="${esc(th[0])}" alt=""></div>`;
    return `<div class="pl-cover">${th.map(t => `<img src="${esc(t)}" alt="">`).join('')}</div>`;
  }
  const likedCover = () => `<div class="liked-cover">${ic('heartFill')}</div>`;
  const artistCircle = name => `<div class="mixcover" data-aphoto="${esc(name)}"><span class="ini initials">${esc(initials(name))}</span></div>`;
  function avatarHTML() {
    const u = fbUser;
    if (u && u.photoURL) return `<span class="avatar"><img src="${esc(u.photoURL)}" alt="" referrerpolicy="no-referrer"></span>`;
    const n = (u && u.displayName) || 'Sur';
    return `<span class="avatar">${esc(n[0].toUpperCase())}</span>`;
  }
  const userName = () => (fbUser && fbUser.displayName) || 'Music Lover';

  /* =================== navigation stack & back button =================== */
  /* Har screen/overlay ek history entry hai: [sentinel st:-1] [root st:0] [layer1 st:1] ...
     Back (Android ya browser) hamesha sirf upar wali layer hatata hai. Root par: dusre tab se Home,
     Home par "Dobara back dabayein" — 2 second me dobara dabane par exit. Tabs history nahi badhate. */
  const layers = []; // {type:'page',page} | {type:'np'|'queue'|'drawer'|'sheet'|'modal'}
  const NAV_SID = uid();
  const IS_APP = !!window.SurTaalAndroid;
  let afterPop = [], navIgnore = 0, lastRootBack = 0;
  const navState = st => ({ st, sid: NAV_SID });
  history.replaceState(navState(-1), '');
  history.pushState(navState(0), '');
  function pushLayer(l) {
    if (l.type === 'page') l.scroll = window.scrollY;
    layers.push(l); history.pushState(navState(layers.length), '');
  }
  function goBack(cb) { if (!layers.length) { cb && cb(); return; } afterPop.push(cb); history.back(); }
  function goBackTo(depth, cb) { const n = layers.length - depth; if (n <= 0) { cb && cb(); return; } afterPop.push(cb); history.go(-n); }
  function hideLayerUI(l) {
    if (l.type === 'np') $('#np').classList.add('hidden');
    else if (l.type === 'queue') $('#queue').classList.add('hidden');
    else if (l.type === 'drawer') $('#drawerWrap').classList.add('hidden');
    else if (l.type === 'sheet') $('#sheetWrap').classList.add('hidden');
    else if (l.type === 'modal') $('#modalWrap').classList.add('hidden');
  }
  function popLayersTo(target) {
    let pagePopped = null;
    while (layers.length > target) { const l = layers.pop(); hideLayerUI(l); if (l.type === 'page') pagePopped = l; }
    if (pagePopped) { renderMain(); window.scrollTo(0, pagePopped.scroll || 0); }
  }
  function rearmRoot() { history.pushState(navState(0), ''); }
  function exitApp() {
    if (IS_APP) { try { window.SurTaalAndroid.exitApp(); return; } catch (e) { } }
    history.back(); // browser: SurTaal se pichhle page par
  }
  /* back on a root screen (no overlay/page left) */
  function rootBack(fromPop) {
    const rearm = () => { if (fromPop) rearmRoot(); };
    if (!S.onboarded) {
      if (onbFromSettings) { onbFromSettings = false; S.onboarded = true; save(false); renderMain(); rearm(); return; }
      if (onbStep === 2) { onbStep = 1; renderOnboarding(); window.scrollTo(0, 0); rearm(); return; }
    } else if (tab !== 'home') { tab = 'home'; renderMain(); window.scrollTo(0, 0); rearm(); return; }
    const t = now();
    if (t - lastRootBack < 2000) { lastRootBack = 0; exitApp(); return; }
    lastRootBack = t; toast('Dobara back dabayein exit ke liye'); rearm();
  }
  /* Android app ka back button yahi hook call karta hai (history entries par Chrome ke skip-rule se bachne ke liye) */
  window.SurTaalBack = () => { if (layers.length) goBack(); else rootBack(false); return true; };
  window.addEventListener('popstate', e => {
    if (navIgnore) { navIgnore--; return; }
    const st = e.state, mine = st && st.sid === NAV_SID && typeof st.st === 'number';
    const target = mine ? st.st : -1;
    if (target > layers.length) { navIgnore++; history.go(layers.length - target); return; } // forward button: ignore
    popLayersTo(Math.max(0, target));
    placeHost();
    if (target < 0) rootBack(true);
    const cbs = afterPop; afterPop = []; cbs.forEach(f => f && f());
  });
  const topOf = type => layers.some(l => l.type === type);
  function topPage() { for (let i = layers.length - 1; i >= 0; i--) if (layers[i].type === 'page') return layers[i].page; return null; }
  function closeType(type, cb) { const i = layers.map(l => l.type).lastIndexOf(type); if (i < 0) { cb && cb(); return; } goBackTo(i, cb); }
  /* overlays (NP/queue/sheet...) jo top page ke upar hain unhe band karo, page stack rehne do */
  function closeOverlays(cb) { let i = layers.length; while (i > 0 && layers[i - 1].type !== 'page') i--; goBackTo(i, cb); }

  /* =================== player & queue =================== */
  const Q = {
    list: [], order: [], pos: -1, ctx: { name: '', type: '' }, shuffle: false, repeat: 'off',
    cur() { return this.pos >= 0 && this.order.length ? this.list[this.order[this.pos]] : null; },
    upNext() { return this.order.slice(this.pos + 1).map(i => this.list[i]); }
  };
  let yt = null, ytReady = false, pendingId = null, isPlaying = false, lastRecorded = null, seeking = false, sleepTimer = null, sleepEnd = 0, sleepAfterSong = false, cueOnly = false;

  /* =================== Audius audio engine (HTML <audio>) + Web Audio EQ =================== */
  function mkAudio(cors) {
    const a = document.createElement('audio');
    if (cors) a.crossOrigin = 'anonymous';
    a.preload = 'auto'; a.setAttribute('playsinline', ''); a.hidden = true;
    document.body.appendChild(a);
    ['playing', 'pause', 'ended', 'error'].forEach(ev => a.addEventListener(ev, e => onAuEvent(ev, a, e)));
    return a;
  }
  const audioEQ = mkAudio(true);    // CORS mode: Web Audio EQ ke liye
  const audioPlain = mkAudio(false); // fallback: agar CORS fail ho to bina EQ
  let auEl = null, auTry = { id: null, n: 0 }, auNoEqId = null, auNoEqToast = null;
  const EQ_BANDS = [60, 120, 250, 500, 1000, 2000, 4000, 8000, 12000, 16000];
  const EQ_PRESETS = {
    'Flat': [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    'Bass Boost': [7, 6, 4, 2, 0, 0, 0, 0, 0, 0],
    'Bollywood/Vocal': [-1, -1, 0, 2, 4, 4, 3, 1, 0, -1],
    'Treble': [0, 0, 0, 0, 0, 1, 3, 5, 6, 6],
    'Pop': [-1, 1, 3, 4, 3, 0, -1, -1, 1, 2],
    'Rock': [5, 4, 2, -1, -2, -1, 2, 4, 5, 5]
  };
  const EQK = 'surtaal_eq_v1';
  let EQ = { on: false, preset: 'Flat', gains: EQ_PRESETS.Flat.slice() };
  try { const r = JSON.parse(localStorage.getItem(EQK) || 'null'); if (r && Array.isArray(r.gains) && r.gains.length === EQ_BANDS.length) EQ = { on: !!r.on, preset: r.preset || 'Custom', gains: r.gains.map(x => Math.max(-12, Math.min(12, +x || 0))) }; } catch (e) { }
  const saveEQ = () => { try { localStorage.setItem(EQK, JSON.stringify(EQ)); } catch (e) { } };
  let actx = null, eqNodes = null, eqOut = null, eqSrc = null, eqBroken = '';
  function ensureEQGraph() {
    if (eqSrc) return true;
    if (eqBroken) return false;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { eqBroken = 'Is browser me Web Audio nahi hai — EQ nahi chal sakta.'; return false; }
    try {
      actx = new AC();
      eqSrc = actx.createMediaElementSource(audioEQ);
      eqNodes = EQ_BANDS.map((f, i) => {
        const b = actx.createBiquadFilter();
        b.type = i === 0 ? 'lowshelf' : i === EQ_BANDS.length - 1 ? 'highshelf' : 'peaking';
        b.frequency.value = f; b.Q.value = 1.1; b.gain.value = 0; return b;
      });
      eqOut = actx.createGain();
      let n = eqSrc; eqNodes.forEach(b => { n.connect(b); n = b; }); n.connect(eqOut); eqOut.connect(actx.destination);
      applyEQ(); return true;
    } catch (e) { eqBroken = 'EQ shuru nahi ho paaya — gaane bina EQ chalenge.'; return false; }
  }
  function applyEQ() {
    if (!eqNodes) return;
    const on = EQ.on;
    eqNodes.forEach((b, i) => { b.gain.value = on ? EQ.gains[i] : 0; });
    const mx = on ? Math.max(0, ...EQ.gains) : 0;
    eqOut.gain.value = Math.pow(10, -mx * 0.5 / 20); // boost par clipping se bachao
  }
  function resumeCtx() { if (actx && actx.state === 'suspended') actx.resume().catch(() => { }); }
  function eqStatus() {
    const c = Q.cur();
    if (eqBroken) return eqBroken;
    if (c && isAu(c) && auNoEqId === c.id) return 'Is gaane ka stream CORS allow nahi kar raha — ye bina EQ chal raha hai.';
    if (c && !isAu(c)) return 'EQ sirf Audius gaanon par chalta hai (YouTube player ki audio badli nahi ja sakti).';
    return '';
  }
  function stopAu() {
    [audioEQ, audioPlain].forEach(a => { try { a.pause(); } catch (e) { } if (a.getAttribute('src')) { a.removeAttribute('src'); try { a.load(); } catch (e) { } } });
    auEl = null;
  }
  function stopYT() { pendingId = null; if (ytReady && yt.pauseVideo) { try { yt.pauseVideo(); } catch (e) { } } }
  function auLoad(c, at, plain) {
    stopYT();
    if (auTry.id !== c.id) auTry = { id: c.id, n: 0 };
    const usePlain = plain || auNoEqId === c.id;
    const el = usePlain ? audioPlain : audioEQ, other = usePlain ? audioEQ : audioPlain;
    try { other.pause(); } catch (e) { }
    if (other.getAttribute('src')) { other.removeAttribute('src'); try { other.load(); } catch (e) { } }
    auEl = el;
    if (EQ.on && !usePlain) ensureEQGraph();
    resumeCtx();
    el.src = auStreamUrl(c);
    if (at) { const set = () => { el.removeEventListener('loadedmetadata', set); try { el.currentTime = at; } catch (e) { } }; el.addEventListener('loadedmetadata', set); }
    if (cueOnly) { cueOnly = false; isPlaying = false; updatePlayUI(); return; }
    let pr; try { pr = el.play(); } catch (e) { }
    if (pr && pr.catch) pr.catch(err => { if (err && err.name === 'NotAllowedError') { isPlaying = false; updatePlayUI(); toast('▶ dabakar chalayein'); } });
  }
  function onAuEvent(ev, el) {
    if (el !== auEl) return;
    const c = Q.cur(); if (!isAu(c)) return;
    if (ev === 'playing') {
      isPlaying = true; auTry.n = 0;
      if (lastRecorded !== c.id + ':' + Q.pos) { lastRecorded = c.id + ':' + Q.pos; S.history.unshift({ s: c, t: now() }); save(); }
      if (el === audioPlain && auNoEqId === c.id && auNoEqToast !== c.id) { auNoEqToast = c.id; if (EQ.on) toast('Is gaane par EQ nahi chal sakta (CORS) — bina EQ chal raha hai'); if (topOf('np')) renderNP(); }
      updatePlayUI();
    } else if (ev === 'pause') { if (!el.ended) { isPlaying = false; updatePlayUI(); } }
    else if (ev === 'ended') { isPlaying = false; onEnded(); }
    else if (ev === 'error') {
      if (!el.getAttribute('src')) return;
      const at = el.currentTime || 0; auTry.n++;
      // 1) dobara try (signed stream link 5 min me expire hota hai) 2) CORS ke bina 3) agla gaana
      if (auTry.n === 1) { auLoad(c, at); return; }
      if (auTry.n === 2 && el === audioEQ) { auNoEqId = c.id; auLoad(c, at, true); return; }
      isPlaying = false; updatePlayUI();
      toast('Ye Audius gaana chal nahi paaya — agla gaana');
      setTimeout(() => next(true), 900);
    }
  }
  /* generic controls: current gaane ke source ke hisaab se */
  const curT = () => { const c = Q.cur(); if (isAu(c)) return auEl ? (auEl.currentTime || 0) : 0; return ytReady && yt.getCurrentTime ? (yt.getCurrentTime() || 0) : 0; };
  const curD = () => { const c = Q.cur(); if (isAu(c)) return auEl && isFinite(auEl.duration) && auEl.duration > 0 ? auEl.duration : (c.dur || 0); return ytReady && yt.getDuration ? (yt.getDuration() || 0) : 0; };
  function seekTo(t) { const c = Q.cur(); if (isAu(c)) { if (auEl) try { auEl.currentTime = Math.max(0, t); } catch (e) { } } else if (ytReady) yt.seekTo(Math.max(0, t), true); }
  function playNow() {
    const c = Q.cur(); if (!c) return;
    if (isAu(c)) { resumeCtx(); if (!auEl || !auEl.getAttribute('src')) { auLoad(c, 0); return; } const pr = auEl.play(); if (pr && pr.catch) pr.catch(() => { }); }
    else if (ytReady) yt.playVideo(); else loadYT();
  }
  function pauseNow() { const c = Q.cur(); if (isAu(c)) { if (auEl) auEl.pause(); } else if (ytReady) yt.pauseVideo(); }

  /* Android app bridge: background service sirf Audius ke liye */
  function nativeSync() {
    if (!IS_APP) return;
    const c = Q.cur(), au = !!(c && isAu(c)), playing = au && isPlaying;
    const key = [playing, au, c && c.id].join('|'); if (key === nativeSync.k) return; nativeSync.k = key;
    try { window.SurTaalAndroid.setAudioState(playing, au, c ? c.title : '', c ? c.artist : ''); } catch (e) { }
  }
  window.SurTaalNative = cmd => {
    if (cmd === 'toggle') togglePlay(); else if (cmd === 'play') playNow(); else if (cmd === 'pause') pauseNow();
    else if (cmd === 'next') next(false); else if (cmd === 'prev') prev();
    return true;
  };
  /* YouTube policy: app background me jaaye to YouTube gaana ruk jaaye (official player, no background play) */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && IS_APP && Q.cur() && !isAu(Q.cur()) && ytReady && isPlaying) { try { yt.pauseVideo(); } catch (e) { } }
  });

  let ytLoading = false;
  function loadYT() {
    if (window.YT && window.YT.Player) { createPlayer(); return; }
    if (ytLoading) return; ytLoading = true;
    window.onYouTubeIframeAPIReady = createPlayer;
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.async = true;
    s.onerror = () => { ytLoading = false; toast('YouTube player load nahi hua — internet check karein'); };
    document.head.appendChild(s);
  }
  function createPlayer() {
    if (yt) return;
    yt = new YT.Player('ytPlayer', {
      width: '100%', height: '100%',
      playerVars: { playsinline: 1, rel: 0, modestbranding: 1, controls: 1, fs: 0, origin: location.origin },
      events: {
        onReady: () => { ytReady = true; if (pendingId) { const id = pendingId; pendingId = null; loadInPlayer(id); } },
        onStateChange: onYTState,
        onError: onYTError
      }
    });
  }
  function loadInPlayer(id) {
    if (!ytReady) { pendingId = id; loadYT(); return; }
    if (cueOnly) { yt.cueVideoById(id); cueOnly = false; } else yt.loadVideoById(id);
    applyQuality();
  }
  function applyQuality() { if (ytReady && S.settings.dataSaver && yt.setPlaybackQuality) { try { yt.setPlaybackQuality('small'); } catch (e) { } } }
  function onYTState(e) {
    if (isAu(Q.cur())) return;
    const st = e.data;
    isPlaying = st === 1;
    if (st === 1) {
      applyQuality();
      const c = Q.cur();
      if (c && lastRecorded !== c.id + ':' + Q.pos) { lastRecorded = c.id + ':' + Q.pos; S.history.unshift({ s: c, t: now() }); save(); }
    }
    if (st === 0) onEnded();
    updatePlayUI();
  }
  function onYTError(e) {
    const c = Q.cur(); if (isAu(c)) return;
    const code = e && e.data;
    toast(code === 101 || code === 150 ? `"${c ? c.title : 'Ye gaana'}" yahan embed nahi ho sakta — agla gaana` : 'Ye gaana chal nahi paaya — agla gaana');
    setTimeout(() => next(true), 900);
  }
  function onEnded() {
    if (sleepAfterSong) { sleepAfterSong = false; toast('Sleep timer: shubh ratri 🌙'); return; }
    if (Q.repeat === 'one') { seekTo(0); playNow(); return; }
    next(true);
  }
  function startQueue(songs, idx, ctx) {
    if (!songs || !songs.length) return;
    Q.list = songs.slice(); Q.ctx = ctx || { name: '', type: '' };
    const base = songs.map((_, i) => i);
    if (Q.shuffle) { const rest = shuffleArr(base.filter(i => i !== idx)); Q.order = [idx, ...rest]; Q.pos = 0; }
    else { Q.order = base; Q.pos = idx; }
    playCurrent();
  }
  function playCurrent() {
    const c = Q.cur(); if (!c) return;
    if (isAu(c)) auLoad(c, 0);
    else { stopAu(); loadInPlayer(c.id); }
    updateNowUI();
  }
  async function next(auto) {
    if (Q.pos < Q.order.length - 1) { Q.pos++; playCurrent(); return; }
    if (Q.repeat === 'all' && Q.order.length) { Q.pos = 0; playCurrent(); return; }
    if (S.settings.autoplay && Q.cur()) {
      const added = await addSimilar(); if (added) { Q.pos++; playCurrent(); return; }
    }
    if (auto) { toast('Queue khatam'); } else toast('Aage koi gaana nahi');
  }
  function prev() {
    if (curT() > 3) { seekTo(0); return; }
    if (Q.pos > 0) { Q.pos--; playCurrent(); } else seekTo(0);
  }
  async function addSimilar() {
    const c = Q.cur(); if (!c) return 0;
    try {
      const res = isAu(c) ? [...await auSearch(c.artist, 15).catch(() => []), ...await auTrending(25)] : await ytSearch(c.artist + ' songs', 15);
      const have = new Set(Q.list.map(s => s.id));
      const fresh = res.filter(s => !have.has(s.id)).slice(0, 10);
      fresh.forEach(s => { Q.list.push(s); Q.order.push(Q.list.length - 1); });
      if (fresh.length) toast(`Autoplay: ${c.artist} jaise aur gaane`);
      return fresh.length;
    } catch (e) { toast('Autoplay ke liye gaane nahi mil paaye'); return 0; }
  }
  function togglePlay() {
    if (!Q.cur()) return;
    if (isAu(Q.cur())) { if (auEl && auEl.getAttribute('src') && !auEl.paused) pauseNow(); else playNow(); return; }
    if (!ytReady) { loadYT(); return; }
    const st = yt.getPlayerState ? yt.getPlayerState() : -1;
    if (st === 1 || st === 3) yt.pauseVideo(); else yt.playVideo();
  }
  function addToQueue(s, playNext) {
    if (!Q.cur()) { startQueue([s], 0, { name: s.title, type: 'Gaana' }); return; }
    Q.list.push(s); const li = Q.list.length - 1;
    if (playNext) Q.order.splice(Q.pos + 1, 0, li);
    else Q.order.push(li);
    toast('Queue me jod diya');
    if (topOf('queue')) renderQueue();
  }
  function setShuffle(on) {
    Q.shuffle = on;
    if (Q.cur()) {
      const curIdx = Q.order[Q.pos];
      const rest = Q.order.slice(Q.pos + 1);
      const played = Q.order.slice(0, Q.pos);
      Q.order = [...played, curIdx, ...(on ? shuffleArr(rest) : rest.slice().sort((a, b) => a - b))];
    }
    toast(on ? 'Shuffle on' : 'Shuffle off');
  }
  function cycleRepeat() { Q.repeat = Q.repeat === 'off' ? 'all' : Q.repeat === 'all' ? 'one' : 'off'; toast({ off: 'Repeat off', all: 'Repeat: poori queue', one: 'Repeat: yahi gaana' }[Q.repeat]); }

  /* ----- sleep timer ----- */
  function setSleep(min) {
    clearTimeout(sleepTimer); sleepTimer = null; sleepEnd = 0; sleepAfterSong = false;
    if (min === 'end') { sleepAfterSong = true; toast('Ye gaana khatam hote hi ruk jayega'); return; }
    if (!min) { toast('Sleep timer band'); return; }
    sleepEnd = now() + min * 60e3;
    sleepTimer = setTimeout(() => { pauseNow(); sleepEnd = 0; toast('Sleep timer: shubh ratri 🌙'); }, min * 60e3);
    toast(`${min} min baad music ruk jayega`);
  }
  const sleepLabel = () => sleepAfterSong ? 'Gaana khatam hone par' : sleepEnd ? `${Math.ceil((sleepEnd - now()) / 60e3)} min baaki` : 'Band';

  /* ----- now-playing UI sync ----- */
  function updateNowUI() {
    const c = Q.cur();
    const mini = $('#mini');
    if (!c) { mini.classList.add('hidden'); placeHost(); return; }
    mini.classList.remove('hidden');
    mini.style.background = hashColor(c.artist, MINI_BG);
    $('#miniTitle').textContent = c.title;
    $('#miniArtist').textContent = c.artist;
    updateLikeUI();
    updatePlayUI();
    if (topOf('np')) renderNP();
    if (topOf('queue')) renderQueue();
    $$('#main .song').forEach(r => { const b = $('.sbtn', r); const L = b && LISTS[b.dataset.list]; const s = L && L.songs[+b.dataset.i]; r.classList.toggle('playing', !!(s && s.id === c.id)); });
    $('#mini .mini-player-slot').innerHTML = isAu(c) ? `<img src="${esc(c.thumb)}" alt="">` : '';
    setMediaSession(c);
    placeHost();
    nativeSync();
  }
  function updatePlayUI() {
    const lbl = isPlaying ? 'Pause' : 'Play';
    const mp = $('#miniPlay'); mp.innerHTML = ic(isPlaying ? 'pause' : 'play'); mp.setAttribute('aria-label', lbl);
    const bp = $('#npPlay'); if (bp) { bp.innerHTML = ic(isPlaying ? 'pause' : 'play'); bp.setAttribute('aria-label', lbl); }
    $$('.bigplay[data-act=toggle]').forEach(b => { b.innerHTML = ic(isPlaying ? 'pause' : 'play'); b.setAttribute('aria-label', lbl); });
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
    nativeSync();
  }
  function updateLikeUI() {
    const c = Q.cur(); const l = c && isLiked(c.id);
    const ml = $('#miniLike'); ml.innerHTML = ic(l ? 'heartFill' : 'heart'); ml.classList.toggle('green', !!l); ml.setAttribute('aria-label', l ? 'Liked Songs se hatayein' : 'Liked Songs me jodein');
    const nl = $('#npLike'); if (nl) { nl.innerHTML = ic(l ? 'heartFill' : 'heart'); nl.classList.toggle('green', !!l); nl.setAttribute('aria-label', l ? 'Liked Songs se hatayein' : 'Liked Songs me jodein'); }
  }
  function toggleLike(s) {
    const i = S.liked.findIndex(x => x.id === s.id);
    if (i >= 0) { S.liked.splice(i, 1); toast('Liked Songs se hata diya'); }
    else { S.liked.unshift(Object.assign({}, s, { addedAt: now() })); toast('Liked Songs me jod diya 💚'); }
    save(); updateLikeUI();
  }

  /* ----- YouTube host placement (official player, kabhi hide nahi) ----- */
  function placeHost() {
    const host = $('#ytHost');
    const c = Q.cur();
    host.style.cssText = '';
    host.classList.remove('mini', 'np', 'queue', 'off');
    if (!c || isAu(c)) { host.classList.add('off'); return; }
    const npI = layers.map(l => l.type).lastIndexOf('np'), qI = layers.map(l => l.type).lastIndexOf('queue');
    let target = null, cls = 'mini';
    if (qI > npI && qI >= 0) { target = $('#queue .q-slot'); cls = 'queue'; }
    else if (npI >= 0) { target = $('#np .np-art'); cls = 'np'; }
    host.classList.add(cls);
    if (target) {
      const r = target.getBoundingClientRect();
      host.style.top = r.top + 'px'; host.style.left = r.left + 'px'; host.style.width = r.width + 'px'; host.style.height = r.height + 'px';
    }
  }
  window.addEventListener('resize', debounce(placeHost, 80));

  /* ----- progress tick ----- */
  setInterval(() => {
    const pc = Q.cur(); if (!pc) return;
    if (!isAu(pc) && (!ytReady || !yt.getCurrentTime)) return;
    const t = curT(), d = curD();
    $('#miniProg').style.width = d ? (t / d * 100) + '%' : '0';
    if (isPlaying) S.listenSec = (S.listenSec || 0) + 0.5;
    if (topOf('np') && !seeking) {
      const r = $('#npSeek'); if (r) { r.max = Math.max(1, Math.floor(d)); r.value = Math.floor(t); r.style.setProperty('--p', d ? (t / d * 100) + '%' : '0%'); }
      const a = $('#npCur'), b = $('#npDur'); if (a) a.textContent = fmt(t); if (b) b.textContent = fmt(d);
    }
    if (!isAu(pc) && S.settings.gapless && isPlaying && d > 10 && d - t < 0.6 && Q.repeat !== 'one' && !sleepAfterSong && Q.pos < Q.order.length - 1) { Q.pos++; playCurrent(); }
    if ('mediaSession' in navigator && navigator.mediaSession.setPositionState && d && isPlaying && Math.floor(t) % 5 === 0) {
      try { navigator.mediaSession.setPositionState({ duration: d, position: Math.min(t, d), playbackRate: 1 }); } catch (e) { }
    }
  }, 500);
  setInterval(() => { if (isPlaying) save(false); }, 30000);

  /* ----- Media Session ----- */
  function setMediaSession(c) {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: c.title, artist: c.artist, album: Q.ctx.name || 'SurTaal',
        artwork: isAu(c) ? [{ src: c.thumb, sizes: '480x480', type: 'image/jpeg' }]
          : [{ src: `https://i.ytimg.com/vi/${c.id}/mqdefault.jpg`, sizes: '320x180', type: 'image/jpeg' }, { src: `https://i.ytimg.com/vi/${c.id}/hqdefault.jpg`, sizes: '480x360', type: 'image/jpeg' }]
      });
    } catch (e) { }
  }
  if ('mediaSession' in navigator) {
    const h = (a, f) => { try { navigator.mediaSession.setActionHandler(a, f); } catch (e) { } };
    h('play', playNow);
    h('pause', pauseNow);
    h('previoustrack', prev);
    h('nexttrack', () => next(false));
    h('seekto', d => seekTo(d.seekTime));
    h('seekbackward', d => seekTo(curT() - (d.seekOffset || 10)));
    h('seekforward', d => seekTo(curT() + (d.seekOffset || 10)));
  }

  /* =================== share =================== */
  const shareUrl = id => location.origin + location.pathname + '#play=' + id;
  async function share(title, text, url) {
    try { if (navigator.share) { await navigator.share({ title, text, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url ? `${text} ${url}` : text); toast('Link copy ho gaya'); } catch (e) { prompt('Ye link copy karein:', url || text); }
  }
  const shareSong = s => share(s.title, `🎵 ${s.title} — ${s.artist} | SurTaal par suno`, isAu(s) ? s.link : shareUrl(s.id));

  /* =================== render: main =================== */
  let tab = 'home', homeFilter = 'all', searchQ = '', libFilter = 'all';
  const main = $('#main');
  function setNav() {
    $$('#nav button').forEach(b => {
      const on = b.dataset.tab === tab && !topPage();
      b.classList.toggle('on', on);
      const n = { home: 'home', search: 'search', library: 'library', create: 'plus' }[b.dataset.tab];
      $('.ni', b).innerHTML = ic(n);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
  }
  function renderMain() {
    document.body.classList.toggle('no-nav', !S.onboarded);
    if (!S.onboarded) { renderOnboarding(); return; }
    const p = topPage();
    if (p) renderPage(p);
    else if (tab === 'search') renderSearch();
    else if (tab === 'library') renderLibrary();
    else renderHome();
    setNav();
    hydrate(main);
  }

  /* ----- onboarding ----- */
  let onbStep = 1, onbFromSettings = false;
  function renderOnboarding() {
    if (onbStep === 1) {
      main.innerHTML = `<div class="onb">
        <h1>Kaunsi languages ke gaane pasand hain?<span class="en">Choose the music languages you like</span></h1>
        <div class="count" aria-live="polite">${S.langs.length} selected</div>
        <div class="langs">${LANGS.map(l => `<button class="lang${S.langs.includes(l.k) ? ' sel' : ''}" style="background:${l.c}" data-act="onb-lang" data-k="${l.k}" aria-pressed="${S.langs.includes(l.k)}">
          ${l.k}<span class="native" aria-hidden="true">${l.n}</span><span class="tick">${ic('check')}</span></button>`).join('')}</div>
        <div class="onb-foot"><button class="btn white" data-act="onb-next" ${S.langs.length ? '' : 'disabled'}>${onbFromSettings ? 'Save karein' : 'Aage chalein'}</button></div></div>`;
    } else {
      main.innerHTML = `<div class="onb">
        <h1>Apne pasandida artists chuno<span class="en">Choose artists you like</span></h1>
        <div class="count" aria-live="polite">${S.artists.length} selected</div>
        <div class="artists">${ARTISTS.map(a => `<button class="artist${S.artists.includes(a.name) ? ' sel' : ''}" data-act="onb-artist" data-k="${esc(a.name)}" aria-pressed="${S.artists.includes(a.name)}">
          <span class="ac" data-aphoto="${esc(a.name)}"><span class="ini">${esc(initials(a.name))}</span></span><span>${esc(a.name)}</span></button>`).join('')}</div>
        <div class="onb-foot"><button class="btn ghost" data-act="onb-back">Peeche</button><button class="btn white" data-act="onb-done">${S.artists.length ? 'Ho gaya' : 'Skip karein'}</button></div></div>`;
    }
    hydrate(main);
  }

  /* ----- home ----- */
  function greeting() { const h = new Date().getHours(); return h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; }
  function recentSongs(n = 12) { const seen = new Set(), out = []; for (const h of S.history) { if (!seen.has(h.s.id)) { seen.add(h.s.id); out.push(h.s); if (out.length >= n) break; } } return out; }
  function renderHome() {
    const langs = S.langs.length ? S.langs : ['Hindi'];
    const showLangs = homeFilter === 'all' ? langs : [homeFilter];
    const artists = (S.artists.length ? S.artists : ARTISTS.filter(a => langs.includes(a.lang)).map(a => a.name).slice(0, 6))
      .filter(a => homeFilter === 'all' || artistLang(a) === homeFilter);
    const quick = [];
    quick.push(`<button data-act="open" data-page="liked"><span class="qimg">${likedCover()}</span><span>Liked Songs</span></button>`);
    S.playlists.slice(0, 2).forEach(p => quick.push(`<button data-act="open" data-page="playlist" data-id="${p.id}"><span class="qimg">${plCover(p)}</span><span>${esc(p.name)}</span></button>`));
    artists.slice(0, Math.max(0, 8 - quick.length)).forEach(a => quick.push(`<button data-act="open" data-page="mix" data-id="${esc(a)}"><span class="qimg" data-aphoto="${esc(a)}"><span class="ini mixcover"><span class="initials" style="font-size:20px">${esc(initials(a))}</span></span></span><span>${esc(a)} Mix</span></button>`));
    const rec = recentSongs(); const rl = regList(rec, { name: 'Recents', type: 'Recents' });
    main.innerHTML = `
      <div class="topbar">
        <button class="avatar-btn" data-act="drawer" aria-label="Profile aur settings kholein">${avatarHTML()}</button>
        <div class="chips" role="tablist" aria-label="Filter">
          <button class="pill${homeFilter === 'all' ? ' on' : ''}" data-act="hfilter" data-k="all" role="tab" aria-selected="${homeFilter === 'all'}">Sab</button>
          ${langs.map(l => `<button class="pill${homeFilter === l ? ' on' : ''}" data-act="hfilter" data-k="${l}" role="tab" aria-selected="${homeFilter === l}">${l}</button>`).join('')}
        </div>
      </div>
      <h2 class="h2" style="margin-top:12px">${greeting()}${fbUser && fbUser.displayName ? ', ' + esc(fbUser.displayName.split(' ')[0]) : ''} 👋</h2>
      <div class="quick" aria-label="Start listening">${quick.slice(0, 8).join('')}</div>
      ${artists.length ? `<h2 class="h2">Artists you like</h2><div class="hscroll">${artists.map(a => `<button class="card" data-act="open" data-page="mix" data-id="${esc(a)}" aria-label="${esc(a)} Mix kholein"><div class="cimg">${mixCover(a)}</div><div class="cs">${esc(a)} aur unke jaise artists</div></button>`).join('')}</div>` : ''}
      ${rec.length ? `<h2 class="h2">Recents</h2><div class="hscroll">${rec.map((s, i) => songCard(s, rl, i)).join('')}</div>` : ''}
      <h2 class="h2 au-h">Audius <span class="au-tag">background + EQ</span></h2>
      <p class="sub pad au-sub">Free, legal indie music — screen band hone par bhi chalta hai, EQ ke saath.</p>
      <div class="hscroll" data-lazy="au-trend">${skelCards()}</div>
      ${showLangs.map(l => `<h2 class="h2">Trending ${esc(l)}</h2><div class="hscroll" data-lazy="trend" data-k="${esc(l)}">${skelCards()}</div>`).join('')}
      <p class="sub" style="text-align:center;margin:28px 16px 0">SurTaal · YouTube gaane official player se (background mein nahi chalte) · Audius gaane background + EQ ke saath</p>`;
  }
  const skelCards = () => Array.from({ length: 4 }, () => `<div class="card"><div class="cimg skel"></div><div class="ct skel" style="height:14px;width:80%;border-radius:4px"></div></div>`).join('');
  async function fillSection(el) {
    el.dataset.filled = '1';
    if (el.dataset.lazy === 'au-trend') {
      try {
        const songs = await auTrending(25);
        const lid = regList(songs, { name: 'Audius Trending', type: 'Audius' });
        el.innerHTML = songs.length ? songs.map((s, i) => songCard(s, lid, i)).join('') : '<div class="empty">Kuch nahi mila</div>';
      } catch (e) { el.outerHTML = `<div class="notice">${friendlyError(e)}</div>`; }
      return;
    }
    if (el.dataset.lazy === 'trend') {
      const L = LANGS.find(x => x.k === el.dataset.k) || LANGS[0];
      try {
        const songs = await ytSearch(L.q, 20);
        const lid = regList(songs, { name: 'Trending ' + L.k, type: 'Playlist' });
        el.innerHTML = songs.length ? songs.map((s, i) => songCard(s, lid, i)).join('') : '<div class="empty">Kuch nahi mila</div>';
      } catch (e) { el.outerHTML = `<div class="notice">${friendlyError(e)}</div>`; }
    }
  }

  /* ----- search ----- */
  let searchResults = null, searchErr = null, searching = false, searchSrc = 'yt', auBrowse = null, auBrowseErr = null;
  function renderSearch() {
    let body = '';
    const srcTabs = `<div class="chips pad src-tabs" role="tablist" aria-label="Music source">
        <button class="pill${searchSrc === 'yt' ? ' on' : ''}" data-act="search-src" data-k="yt" role="tab" aria-selected="${searchSrc === 'yt'}">YouTube</button>
        <button class="pill${searchSrc === 'au' ? ' on' : ''}" data-act="search-src" data-k="au" role="tab" aria-selected="${searchSrc === 'au'}">Audius (background + EQ)</button></div>
      <p class="sub pad src-note">${searchSrc === 'au' ? 'Audius: free indie music · screen band / app background me bhi chalta hai · EQ kaam karta hai' : 'YouTube gaane background mein nahi chalte (official player). Background ke liye Audius try karein.'}</p>`;
    if (searching) body = `<div class="songs">${Array.from({ length: 6 }, () => `<div class="song"><div class="sthumb skel"></div><div class="smeta"><div class="skel" style="height:14px;width:70%;border-radius:4px"></div></div></div>`).join('')}</div>`;
    else if (searchErr) body = `<div class="notice">${friendlyError(searchErr)}</div>`;
    else if (searchResults) {
      const lid = regList(searchResults, { name: `"${searchQ}"`, type: 'Search' });
      const artistHit = searchSrc === 'au' ? null : ARTISTS.find(a => a.name.toLowerCase() === searchQ.toLowerCase()) || (searchResults[0] && searchResults.filter(s => s.artist === searchResults[0].artist).length >= 3 ? { name: searchResults[0].artist } : null);
      body = (artistHit ? `<div class="songs"><div class="song artist-row"><button class="sbtn" data-act="open" data-page="artist" data-id="${esc(artistHit.name)}" aria-label="${esc(artistHit.name)} artist page"><span class="sthumb" data-aphoto="${esc(artistHit.name)}" style="overflow:hidden;border-radius:50%"><span class="ini mixcover"><span class="initials" style="font-size:18px">${esc(initials(artistHit.name))}</span></span></span><span class="smeta"><span class="stitle">${esc(artistHit.name)}</span><span class="sartist">Artist</span></span></button></div></div>` : '')
        + (searchResults.length ? `<div class="songs">${searchResults.map((s, i) => songRow(s, lid, i)).join('')}</div>` : `<div class="empty">"${esc(searchQ)}" ke liye kuch nahi mila. Kuch aur try karein.</div>`);
    } else if (searchSrc === 'au') {
      if (!auBrowse && !auBrowseErr) { auTrending(25).then(v => { auBrowse = v; }).catch(e => { auBrowseErr = e; }).then(() => { if (tab === 'search' && !topPage() && searchSrc === 'au' && !searchResults) renderMain(); }); }
      const al = auBrowse && regList(auBrowse, { name: 'Audius Trending', type: 'Audius' });
      body = (S.recentSearches.length ? `<h2 class="h2" style="margin-top:16px">Recent searches</h2><div class="chips pad" style="flex-wrap:wrap">${S.recentSearches.map(q => `<button class="pill" data-act="search-q" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>` : '')
        + `<h2 class="h2">Audius par trending</h2>`
        + (auBrowseErr ? `<div class="notice">${friendlyError(auBrowseErr)}</div>` : auBrowse ? `<div class="songs">${auBrowse.map((s, i) => songRow(s, al, i)).join('')}</div>` : `<div class="songs">${Array.from({ length: 6 }, () => `<div class="song"><div class="sthumb skel"></div><div class="smeta"><div class="skel" style="height:14px;width:70%;border-radius:4px"></div></div></div>`).join('')}</div>`);
    } else {
      body = (S.recentSearches.length ? `<h2 class="h2" style="margin-top:16px">Recent searches</h2><div class="chips pad" style="flex-wrap:wrap">${S.recentSearches.map(q => `<button class="pill" data-act="search-q" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>` : '')
        + `<h2 class="h2">Sab browse karein</h2><div class="tiles">${TILES.map(t => `<button class="tile" style="background:${t.c}" data-act="search-q" data-q="${esc(t.q)}" data-t="${esc(t.t)}">${esc(t.t)}<span class="tglyph" aria-hidden="true">${t.g}</span></button>`).join('')}</div>`;
    }
    main.innerHTML = `<div class="topbar"><button class="avatar-btn" data-act="drawer" aria-label="Profile aur settings kholein">${avatarHTML()}</button><h1 class="h1">Search</h1></div>
      <form class="pad" id="searchForm" role="search" style="margin:8px 0 4px">
        <label class="searchbox">${ic('search')}<span class="sr-only">Search</span>
          <input id="searchInput" type="search" enterkeyhint="search" placeholder="Kya sunna hai?" value="${esc(searchQ)}" autocomplete="off" aria-label="Gaane ya artist search karein">
          ${searchQ ? `<button type="button" class="icon-btn" style="width:40px;height:40px;color:#121212" data-act="search-clear" aria-label="Search saaf karein">${ic('close')}</button>` : ''}
        </label></form>${srcTabs}${body}`;
  }
  async function doSearch(q) {
    q = (q || '').trim(); if (!q) return;
    searchQ = q; searching = true; searchErr = null; searchResults = null;
    S.recentSearches = [q, ...S.recentSearches.filter(x => x.toLowerCase() !== q.toLowerCase())].slice(0, 8); save(false);
    if (tab === 'search' && !topPage()) renderMain();
    const src = searchSrc;
    let res = null, err = null;
    try { res = src === 'au' ? await auSearch(q, 25) : await ytSearch(q, 25); } catch (e) { err = e; }
    if (src !== searchSrc || q !== searchQ) return; // beech me source/query badal gaya
    searchResults = res; searchErr = err;
    searching = false;
    if (tab === 'search' && !topPage()) renderMain();
  }

  /* ----- library ----- */
  function renderLibrary() {
    const items = [];
    if (libFilter !== 'artists') {
      items.push({ key: 'liked', name: 'Liked Songs', sub: `Playlist · ${S.liked.length} gaane`, cover: likedCover(), page: 'liked', id: '', added: 0, pinned: true });
      S.playlists.forEach(p => items.push({ key: 'pl:' + p.id, name: p.name, sub: `Playlist · ${p.songs.length} gaane`, cover: plCover(p), page: 'playlist', id: p.id, added: p.created || 0 }));
    }
    if (libFilter !== 'playlists') S.followed.forEach(a => items.push({ key: 'ar:' + a, name: a, sub: 'Artist', cover: artistCircle(a), page: 'artist', id: a, added: 0, round: true }));
    const op = k => S.opened[k] || 0;
    const sorters = { recent: (a, b) => op(b.key) - op(a.key), alpha: (a, b) => a.name.localeCompare(b.name), added: (a, b) => b.added - a.added };
    const pinned = items.filter(i => i.pinned), rest = items.filter(i => !i.pinned).sort(sorters[S.libSort]);
    const all = [...pinned, ...rest];
    const sortName = { recent: 'Recents', alpha: 'A se Z', added: 'Recently added' }[S.libSort];
    const grid = S.libView === 'grid';
    const listHTML = grid
      ? `<div class="libgrid">${all.map(i => `<button class="card${i.round ? ' round' : ''}" data-act="open" data-page="${i.page}" data-id="${esc(i.id)}"><div class="cimg">${i.cover}</div><div class="ct">${esc(i.name)}</div><div class="cs">${esc(i.sub)}</div></button>`).join('')}</div>`
      : `<div class="songs">${all.map(i => `<div class="song${i.round ? ' artist-row' : ''}"><button class="sbtn" data-act="open" data-page="${i.page}" data-id="${esc(i.id)}"><span class="sthumb" style="overflow:hidden;${i.round ? 'border-radius:50%' : ''}">${i.cover}</span><span class="smeta"><span class="stitle">${esc(i.name)}</span><span class="sartist">${esc(i.sub)}</span></span></button></div>`).join('')}</div>`;
    const rec = recentSongs(10); const rl = regList(rec, { name: 'Recents', type: 'Recents' });
    main.innerHTML = `<div class="topbar"><button class="avatar-btn" data-act="drawer" aria-label="Profile aur settings kholein">${avatarHTML()}</button><h1 class="h1">Your Library</h1><span class="spacer"></span>
        <button class="icon-btn" data-act="search-tab" aria-label="Search">${ic('search')}</button><button class="icon-btn" data-act="create" aria-label="Nayi playlist banayein">${ic('plus')}</button></div>
      <div class="chips pad">${[['all', 'Sab'], ['playlists', 'Playlists'], ['artists', 'Artists']].map(([k, n]) => `<button class="pill${libFilter === k ? ' on' : ''}" data-act="lfilter" data-k="${k}" aria-pressed="${libFilter === k}">${n}</button>`).join('')}</div>
      <div class="lib-tools"><button class="row sub" style="min-height:48px;gap:6px;font-weight:600;color:#fff" data-act="lsort" aria-label="Sort badlein: abhi ${sortName}">${ic('sort')} ${sortName}</button><span class="spacer"></span>
        <button class="icon-btn" data-act="lview" aria-label="${grid ? 'List view' : 'Grid view'}">${ic(grid ? 'list' : 'grid')}</button></div>
      ${all.length ? listHTML : '<div class="empty">Abhi kuch nahi. Artists follow karein ya playlist banayein.</div>'}
      ${rec.length && libFilter === 'all' ? `<h2 class="h2">Recently played</h2><div class="songs">${rec.map((s, i) => songRow(s, rl, i)).join('')}</div>` : ''}`;
  }

  /* ----- pages: liked / playlist / mix / artist / settings / stats / recents ----- */
  function openPage(page) {
    if (['liked', 'playlist', 'artist', 'mix'].includes(page.kind)) { S.opened[page.kind === 'liked' ? 'liked' : page.kind === 'playlist' ? 'pl:' + page.id : page.kind === 'artist' ? 'ar:' + page.id : 'mx:' + page.id] = now(); save(false); }
    pushLayer({ type: 'page', page }); renderMain(); window.scrollTo(0, 0);
  }
  function renderPage(p) {
    if (p.kind === 'settings') return renderSettings();
    if (p.kind === 'stats') return renderStats();
    if (p.kind === 'recents') return renderRecents();
    let title = '', cover = '', round = false, artistsLine = '', songs = null, ctxType = 'Playlist', addBtn = '', moreBtn = '', loadingQ = null, note = '';
    if (p.kind === 'liked') { title = 'Liked Songs'; cover = likedCover(); songs = S.liked; artistsLine = userName(); }
    else if (p.kind === 'playlist') {
      const pl = S.playlists.find(x => x.id === p.id); if (!pl) { main.innerHTML = '<div class="empty">Playlist nahi mili</div>'; return; }
      title = pl.name; cover = plCover(pl); songs = pl.songs; artistsLine = userName();
      moreBtn = `<button class="icon-btn dim" data-act="pl-more" data-id="${pl.id}" aria-label="Playlist options">${ic('more')}</button>`;
      addBtn = `<button class="icon-btn dim" data-act="search-tab" aria-label="Gaane jodein">${ic('addCircle')}</button>`;
    } else if (p.kind === 'mix') {
      title = p.id + ' Mix'; cover = mixCover(p.id); ctxType = 'Mix'; loadingQ = p.id + ' songs';
      addBtn = `<button class="icon-btn dim" data-act="save-mix" data-id="${esc(p.id)}" aria-label="Mix ko playlist ke roop me save karein">${ic('addCircle')}</button>`;
    } else if (p.kind === 'artist') {
      title = p.id; cover = artistCircle(p.id); round = true; ctxType = 'Artist'; loadingQ = p.id + ' songs';
      const f = S.followed.includes(p.id);
      addBtn = `<button class="follow" data-act="follow" data-id="${esc(p.id)}" aria-pressed="${f}">${f ? 'Following' : 'Follow'}</button>`;
    }
    if (loadingQ) {
      const c = cacheGet('s:' + loadingQ.toLowerCase() + ':25', H6);
      if (c) songs = c;
      else if (!p.loading) {
        p.loading = true;
        ytSearch(loadingQ, 25).then(() => { if (topPage() === p) renderMain(); }).catch(e => { p.err = e; if (topPage() === p) renderMain(); });
      }
      if (p.err && !songs) note = `<div class="notice">${friendlyError(p.err)}</div>`;
    }
    const lid = songs ? regList(songs, { name: title, type: ctxType, page: p }) : null;
    if (songs && !artistsLine) { const cnt = {}; songs.forEach(s => cnt[s.artist] = (cnt[s.artist] || 0) + 1); artistsLine = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]).join(', '); }
    const isCur = songs && Q.cur() && Q.ctx.page === p;
    main.innerHTML = `<div class="phead"><button class="icon-btn back" data-act="back" aria-label="Wapas">${ic('back')}</button>
        <div class="pcover${round ? ' round' : ''}">${cover}</div>
        <h1 class="ptitle">${esc(title)}</h1>
        ${artistsLine ? `<div class="partists ellip">${esc(artistsLine)}</div>` : ''}
        <div class="pmeta"><span class="mini-logo">${ic('music')}</span> SurTaal · <span>${songs ? songs.length + ' gaane' : '…'}</span><span id="pdur"></span></div></div>
      <div class="pactions">${addBtn}<button class="icon-btn dim" data-act="share-page" aria-label="Share karein">${ic('share')}</button>${moreBtn}
        <span class="spacer"></span>
        <button class="icon-btn${Q.shuffle ? ' green dotted' : ' dim'}" data-act="shuffle" aria-pressed="${Q.shuffle}" aria-label="Shuffle">${ic('shuffle')}</button>
        <button class="bigplay" data-act="${isCur ? 'toggle' : 'play-page'}" data-list="${lid || ''}" aria-label="${isCur && isPlaying ? 'Pause' : 'Play'}" ${songs && songs.length ? '' : 'disabled'}>${ic(isCur && isPlaying ? 'pause' : 'play')}</button></div>
      ${note}
      ${songs ? (songs.length ? `<div class="songs">${songs.map((s, i) => songRow(s, lid, i)).join('')}</div>` : `<div class="empty">${p.kind === 'liked' ? 'Dil wala button dabao, gaane yahan aa jayenge 💚' : 'Is playlist me abhi koi gaana nahi.'}<br><br><button class="btn white" data-act="search-tab">Gaane dhoondhein</button></div>`)
        : (note ? '' : `<div class="songs">${Array.from({ length: 6 }, () => `<div class="song"><div class="sthumb skel"></div><div class="smeta"><div class="skel" style="height:14px;width:70%;border-radius:4px"></div></div></div>`).join('')}</div>`)}`;
    if (songs && songs.length) fetchDurations(songs.filter(s => !isAu(s)).map(s => s.id)).then(sec => sec + songs.reduce((a, s) => a + (isAu(s) ? (s.dur || 0) : 0), 0)).then(sec => { const el = $('#pdur'); if (el && sec && topPage() === p) el.textContent = ' · ' + fmtLong(sec); });
  }
  function renderRecents() {
    const rows = S.history.slice(0, 100);
    const songs = rows.map(h => h.s); const lid = regList(songs, { name: 'Recents', type: 'Recents' });
    main.innerHTML = `<div class="topbar"><button class="icon-btn" data-act="back" aria-label="Wapas">${ic('back')}</button><h1 class="h1">Recents</h1></div>
      ${rows.length ? `<div class="songs">${rows.map((h, i) => songRow(h.s, lid, i)).join('')}</div>` : '<div class="empty">Abhi tak kuch nahi suna. Chalo shuru karte hain!</div>'}`;
  }
  function renderStats() {
    const since = now() - 28 * 864e5;
    const hist = S.history.filter(h => h.t >= since);
    const byA = {}, byS = {};
    hist.forEach(h => { byA[h.s.artist] = (byA[h.s.artist] || 0) + 1; const k = h.s.id; byS[k] = byS[k] || { s: h.s, n: 0 }; byS[k].n++; });
    const topA = Object.entries(byA).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const topS = Object.values(byS).sort((a, b) => b.n - a.n).slice(0, 10).map(x => x.s);
    const lid = regList(topS, { name: 'Top gaane', type: 'Playlist' });
    main.innerHTML = `<div class="topbar"><button class="icon-btn" data-act="back" aria-label="Wapas">${ic('back')}</button><h1 class="h1">Listening stats</h1></div>
      <p class="sub pad">Pichhle 4 hafte · sirf is device/account ki history se</p>
      <div class="bigstat" style="margin-top:12px"><div><b>${hist.length}</b><span>gaane chalaaye</span></div><div><b>${Object.keys(byA).length}</b><span>artists</span></div><div><b>${Math.round((S.listenSec || 0) / 60)}</b><span>minute suna (kul)</span></div></div>
      <h2 class="h2">Top artists</h2>
      ${topA.length ? `<div class="statgrid">${topA.map(([a, n], i) => {
        const anyS = hist.find(h => h.s.artist === a).s; const ph = artistPhotoCached(a);
        return `<button class="statcard" data-act="open" data-page="artist" data-id="${esc(a)}"><img src="${esc(ph || anyS.thumb)}" alt="" loading="lazy"><span class="rank">#${i + 1}</span><span class="nm">${esc(a)}<small>${n} plays</small></span></button>`;
      }).join('')}</div>` : '<div class="empty">Kuch gaane suno, phir yahan aapke top artists dikhenge.</div>'}
      ${topS.length ? `<h2 class="h2">Top gaane</h2><div class="songs">${topS.map((s, i) => songRow(s, lid, i, { num: true })).join('')}</div>` : ''}`;
  }
  function renderSettings() {
    const sw = (k, on, t, d) => `<button class="set-row" data-act="setting" data-k="${k}" role="switch" aria-checked="${on}"><span class="st"><b>${t}</b><span>${d}</span></span><span class="switch" aria-checked="${on}"></span></button>`;
    const row = (act, t, d, extra = '') => `<button class="set-row" data-act="${act}"><span class="st"><b>${t}</b><span>${d}</span></span>${extra}</button>`;
    const st = S.settings;
    main.innerHTML = `<div class="topbar"><button class="icon-btn" data-act="back" aria-label="Wapas">${ic('back')}</button><h1 class="h1">Settings</h1></div>
      <div class="set-sec">
        <h3>Account</h3>
        ${fbUser ? row('signout', esc(fbUser.displayName || fbUser.email || 'Signed in'), 'Sync on — Liked Songs, playlists aur history cloud me. Sign out karne ke liye tap karein.') : row('signin', 'Google se sign in (optional)', 'Apna data dusre phone par bhi sync karein. Bina sign-in ke sab is phone par save rehta hai.')}
        <h3>Playback</h3>
        ${sw('dataSaver', st.dataSaver, 'Data saver', 'Kam quality me stream — mobile data bachata hai')}
        ${sw('autoplay', st.autoplay, 'Autoplay', 'Queue khatam hone par milte-julte gaane (usi artist ke) chalte rahenge')}
        ${sw('gapless', st.gapless, 'Gapless playback', 'Gaanon ke beech ka gap kam karta hai')}
        ${row('sleep', 'Sleep timer', sleepLabel())}
        ${row('eq', 'Equaliser', (EQ.on ? `On · ${esc(EQ.preset)}` : 'Off') + ' · sirf Audius gaanon par', `<span class="pill" style="min-height:28px;font-size:12px">${EQ.on ? 'On' : 'Off'}</span>`)}
        <h3>Content</h3>
        ${row('langs', 'Music languages', S.langs.join(', ') || 'Koi nahi')}
        <h3>Storage</h3>
        ${row('clear-history', 'History saaf karein', `${S.history.length} entries · Recents aur stats reset ho jayenge`)}
        ${row('clear-cache', 'Cache saaf karein', 'Search aur artist photos ka cache hata dega (Liked/playlists safe rahenge)')}
        <h3>About</h3>
        ${row('about', 'SurTaal ke baare me', 'Version 1.1.0 · free, bina ads ke app')}
      </div>`;
  }

  /* =================== overlays =================== */
  function renderNP() {
    const c = Q.cur(); if (!c) return;
    const l = isLiked(c.id);
    const np = $('#np');
    np.style.setProperty('--np-c', hashColor(c.artist, MINI_BG));
    np.innerHTML = `<div class="np-top"><button class="icon-btn" data-act="close-np" aria-label="Now Playing band karein">${ic('down')}</button>
        <div class="ctx"><small>Playing from ${esc(Q.ctx.type || 'SurTaal')}</small><b class="ellip" style="display:block">${esc(Q.ctx.name || c.title)}</b></div>
        <button class="icon-btn" data-act="cur-more" aria-label="Gaane ke options">${ic('more')}</button></div>
      <div class="np-art${isAu(c) ? ' au-art' : ''}" aria-hidden="true">${isAu(c) ? `<img src="${esc(c.thumb)}" alt="">` : ''}</div>
      <div class="np-row"><div style="flex:1;min-width:0"><div class="np-title">${esc(c.title)}</div><div class="np-artist"><button data-act="open-artist-cur">${esc(c.artist)}</button></div></div>
        <button class="icon-btn${l ? ' green' : ''}" id="npLike" data-act="like-cur" aria-label="${l ? 'Liked Songs se hatayein' : 'Liked Songs me jodein'}">${ic(l ? 'heartFill' : 'heart')}</button></div>
      <div class="seek"><input type="range" id="npSeek" min="0" max="1" value="0" step="1" aria-label="Seek"><div class="times"><span id="npCur">0:00</span><span id="npDur">0:00</span></div></div>
      <div class="controls">
        <button class="icon-btn sm${Q.shuffle ? ' green dotted' : ''}" data-act="shuffle" aria-pressed="${Q.shuffle}" aria-label="Shuffle">${ic('shuffle')}</button>
        <button class="icon-btn" data-act="prev" aria-label="Pichhla gaana">${ic('prev')}</button>
        <button class="playbig" id="npPlay" data-act="toggle" aria-label="${isPlaying ? 'Pause' : 'Play'}">${ic(isPlaying ? 'pause' : 'play')}</button>
        <button class="icon-btn" data-act="next" aria-label="Agla gaana">${ic('next')}</button>
        <button class="icon-btn sm${Q.repeat !== 'off' ? ' green dotted' : ''}" data-act="repeat" aria-label="Repeat: ${Q.repeat}">${ic(Q.repeat === 'one' ? 'repeatOne' : 'repeat')}</button></div>
      <div class="np-bottom"><button class="icon-btn sm" data-act="share-cur" aria-label="Share karein">${ic('share')}</button>
        ${sleepEnd || sleepAfterSong ? `<button class="pill" data-act="sleep">${ic('timer', 'style="width:16px;height:16px"')} ${sleepLabel()}</button>` : ''}
        ${isAu(c) ? `<button class="pill${EQ.on ? ' on' : ''}" data-act="open-eq" aria-label="Equaliser">${ic('eq', 'style="width:16px;height:16px"')} EQ</button>` : ''}
        <button class="icon-btn sm" data-act="open-queue" aria-label="Queue dekhein">${ic('queue')}</button></div>
      <p class="legal-mini">${isAu(c) ? `${AU_BADGE} Audius se stream · background aur screen-off play + EQ supported.${auNoEqId === c.id ? ' (Is gaane par EQ nahi — CORS)' : ''}` : 'YouTube gaane background mein nahi chalte — video YouTube ke official player me chal raha hai, app band/screen off hone par ruk jayega.'}</p>`;
    requestAnimationFrame(placeHost);
  }
  $('#np').addEventListener('scroll', () => requestAnimationFrame(placeHost), { passive: true });
  $('#queue').addEventListener('scroll', () => requestAnimationFrame(placeHost), { passive: true });
  function openNP() { if (!Q.cur()) return; if (topOf('np')) return; $('#np').classList.remove('hidden'); pushLayer({ type: 'np' }); renderNP(); }
  function renderQueue() {
    const c = Q.cur();
    const up = Q.order.slice(Q.pos + 1);
    const songs = up.map(i => Q.list[i]);
    const lid = regList(songs, { name: Q.ctx.name, type: 'queue' });
    $('#queue').innerHTML = `<div class="np-top"><button class="icon-btn" data-act="close-queue" aria-label="Queue band karein">${ic('down')}</button><div class="ctx"><b>Queue</b></div><span style="width:48px"></span></div>
      ${c ? `<div class="qh">Abhi chal raha hai</div><div class="q-now"><div class="q-slot" aria-hidden="true">${isAu(c) ? `<img src="${esc(c.thumb)}" alt="">` : ''}</div><div style="min-width:0"><div class="stitle ellip" style="color:var(--green);font-weight:700">${esc(c.title)}</div><div class="sub ellip">${esc(c.artist)}</div></div></div>` : ''}
      ${[c, ...songs].some(x => x && !isAu(x)) ? '<p class="sub pad q-note">YouTube gaane background mein nahi chalte. Audius gaane chalte rahenge.</p>' : ''}
      <div class="qh">Aage aane wale${Q.ctx.name ? ': ' + esc(Q.ctx.name) : ''}</div>
      ${songs.length ? `<div class="songs">${songs.map((s, i) => songRow(s, lid, i, { remove: String(Q.pos + 1 + i) })).join('')}</div>` : `<div class="empty">${S.settings.autoplay ? 'Queue khatam hone par autoplay milte-julte gaane chalayega.' : 'Queue khaali hai.'}</div>`}
      <div class="controls" style="padding:8px 12px">
        <button class="icon-btn sm${Q.shuffle ? ' green dotted' : ''}" data-act="shuffle" aria-pressed="${Q.shuffle}" aria-label="Shuffle">${ic('shuffle')}</button>
        <button class="icon-btn" data-act="prev" aria-label="Pichhla gaana">${ic('prev')}</button>
        <button class="playbig" data-act="toggle" aria-label="Play/Pause">${ic(isPlaying ? 'pause' : 'play')}</button>
        <button class="icon-btn" data-act="next" aria-label="Agla gaana">${ic('next')}</button>
        <button class="icon-btn sm${Q.repeat !== 'off' ? ' green dotted' : ''}" data-act="repeat" aria-label="Repeat: ${Q.repeat}">${ic(Q.repeat === 'one' ? 'repeatOne' : 'repeat')}</button></div>`;
    requestAnimationFrame(placeHost);
  }
  function openQueue() { if (topOf('queue')) return; $('#queue').classList.remove('hidden'); pushLayer({ type: 'queue' }); renderQueue(); }

  function openDrawer() {
    $('#drawer').innerHTML = `<button class="me" data-act="d-stats">${avatarHTML()}<span><b style="display:block;font-size:18px">${esc(userName())}</b><span class="sub">Profile aur stats dekhein</span></span></button>
      <button class="menu-item" data-act="d-stats">${ic('chart')} Listening stats</button>
      <button class="menu-item" data-act="d-recents">${ic('clock')} Recents</button>
      <button class="menu-item" data-act="d-settings">${ic('settings')} Settings aur privacy</button>
      ${installEvt ? `<button class="menu-item" data-act="install">${ic('install')} App install karein</button>` : ''}
      ${fbUser ? `<button class="menu-item" data-act="signout">${ic('logout')} Sign out</button>` : `<button class="menu-item" data-act="signin">${ic('google')} <span>Google se sign in<br><span class="mi-sub">Optional — sync ke liye</span></span></button>`}
      <button class="menu-item" data-act="about">${ic('info')} About SurTaal</button>`;
    $('#drawerWrap').classList.remove('hidden'); pushLayer({ type: 'drawer' });
    if (!fbUser) initFirebase().catch(() => { }); // pehle se load, taaki sign-in popup turant khule
  }
  function openSheet(html, label) {
    const sh = $('#sheet'); sh.innerHTML = `<div class="grab" aria-hidden="true"></div>${html}`; sh.setAttribute('aria-label', label || 'Options');
    if (topOf('sheet')) return; $('#sheetWrap').classList.remove('hidden'); pushLayer({ type: 'sheet' });
    setTimeout(() => { const b = $('button', sh); b && b.focus({ preventScroll: true }); }, 50);
  }
  function openModal(html, label) {
    const m = $('#modal'); m.innerHTML = html; m.setAttribute('aria-label', label || 'Dialog');
    $('#modalWrap').classList.remove('hidden'); pushLayer({ type: 'modal' });
    setTimeout(() => { const i = $('input', m); if (i) { i.focus(); i.select(); } }, 60);
  }

  function openEQ() {
    const fl = f => f >= 1000 ? (f / 1000) + 'k' : String(f);
    const note = eqStatus();
    openSheet(`<div class="shead"><b style="font-size:18px">Equaliser</b><span class="sub" style="margin-left:auto">Audius gaanon ke liye</span></div>
      <button class="set-row eq-row" id="eqSwitch" data-act="eq-toggle" role="switch" aria-checked="${EQ.on}"><span class="st"><b>EQ ${EQ.on ? 'on' : 'off'}</b><span>${esc(EQ.on ? EQ.preset : 'Original sound')}</span></span><span class="switch" aria-checked="${EQ.on}"></span></button>
      ${note ? `<p class="notice eq-note">${esc(note)}</p>` : ''}
      <div class="chips pad eq-presets" style="flex-wrap:wrap">${Object.keys(EQ_PRESETS).map(k => `<button class="pill${EQ.on && EQ.preset === k ? ' on' : ''}" data-act="eq-preset" data-k="${esc(k)}">${esc(k)}</button>`).join('')}</div>
      <div class="eq-bands">${EQ_BANDS.map((f, i) => `<label class="eq-band"><span class="eq-f">${fl(f)}Hz</span><input type="range" class="eq-range" data-i="${i}" min="-12" max="12" step="1" value="${EQ.gains[i]}" aria-label="${fl(f)} Hz"><span class="eq-v" id="eqv${i}">${(EQ.gains[i] > 0 ? '+' : '') + EQ.gains[i]} dB</span></label>`).join('')}</div>
      <p class="sub pad" style="font-size:12px;margin-top:6px">Settings is phone par save rehti hain. YouTube gaanon par EQ nahi lagta.</p>`, 'Equaliser');
  }

  let sheetSong = null, sheetCtx = null;
  function songSheet(s, ctx) {
    sheetSong = s; sheetCtx = ctx || null;
    const l = isLiked(s.id);
    const inPl = ctx && ctx.page && ctx.page.kind === 'playlist';
    openSheet(`<div class="shead"><img src="${esc(s.thumb)}" alt=""><div style="min-width:0"><div class="stitle ellip" style="font-weight:700">${esc(s.title)}</div><div class="sub ellip">${esc(s.artist)}</div></div></div>
      <button class="menu-item" data-act="sh-like">${ic(l ? 'heartFill' : 'heart', l ? 'style="fill:var(--green)"' : '')} ${l ? 'Liked Songs se hatayein' : 'Like karein'}</button>
      <button class="menu-item" data-act="sh-addpl">${ic('addCircle')} Playlist me jodein</button>
      ${inPl ? `<button class="menu-item" data-act="sh-rmpl">${ic('trash')} Is playlist se hatayein</button>` : ''}
      <button class="menu-item" data-act="sh-queue">${ic('queue')} Queue me jodein</button>
      <button class="menu-item" data-act="sh-playnext">${ic('next')} Agla chalayein</button>
      <button class="menu-item" data-act="sh-goqueue">${ic('queue')} Queue par jaayein</button>
      <button class="menu-item" data-act="sh-artist">${ic('user')} Artist par jaayein</button>
      <button class="menu-item" data-act="sh-share">${ic('share')} Share karein</button>`, 'Gaane ke options');
  }
  function addToPlaylistSheet(s) {
    sheetSong = s;
    openSheet(`<div class="shead"><b style="font-size:18px">Playlist me jodein</b></div>
      <button class="menu-item" data-act="new-pl-with">${ic('plus')} Nayi playlist</button>
      ${S.playlists.map(p => `<button class="menu-item" data-act="add-to-pl" data-id="${p.id}"><span class="sthumb" style="width:44px;height:44px;border-radius:4px;overflow:hidden;flex:none">${plCover(p)}</span><span class="ellip">${esc(p.name)}<br><span class="mi-sub">${p.songs.length} gaane</span></span></button>`).join('')}`, 'Playlist chunein');
  }
  function createModal(withSong, renameId) {
    const pl = renameId && S.playlists.find(p => p.id === renameId);
    openModal(`<h3>${pl ? 'Playlist ka naya naam' : 'Apni playlist ka naam do'}</h3>
      <form id="plForm" data-with="${withSong ? '1' : ''}" data-rename="${renameId || ''}"><input type="text" id="plName" maxlength="60" value="${esc(pl ? pl.name : 'Meri playlist #' + (S.playlists.length + 1))}" aria-label="Playlist ka naam">
      <div class="mbtns"><button type="button" class="btn ghost" data-act="modal-cancel">Cancel</button><button type="submit" class="btn green">${pl ? 'Save' : 'Banao'}</button></div></form>`, 'Playlist banayein');
  }
  function about() {
    openModal(`<h3>SurTaal 🎵</h3><p class="sub" style="line-height:1.55;text-align:center">Version 1.0.0<br>Free music app — bina ads, bina Premium.<br>Saare gaane <b>YouTube ke official IFrame player</b> se chalte hain; SurTaal kuch download ya store nahi karta, aur YouTube ke ads/branding ko chhedta nahi. Screen band hone par music ruk sakta hai (YouTube ka niyam).<br><br>Aapka data is phone ke localStorage me rehta hai. Google sign-in optional hai.</p>
      <div class="mbtns"><button class="btn white" data-act="modal-cancel">Theek hai</button></div>`, 'About');
  }

  /* =================== Firebase (optional sync) =================== */
  let fbUser = null, fbApp = null, fbFailed = false, syncTimer = null, fbLoading = null;
  function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
  function initFirebase() {
    if (fbLoading) return fbLoading;
    fbLoading = (async () => {
      const cfg = window.SURTAAL_FIREBASE; if (!cfg || !cfg.apiKey) throw new Error('no firebase config');
      const base = 'https://www.gstatic.com/firebasejs/10.12.2/';
      await loadScript(base + 'firebase-app-compat.js');
      await Promise.all([loadScript(base + 'firebase-auth-compat.js'), loadScript(base + 'firebase-firestore-compat.js')]);
      fbApp = firebase.apps.length ? firebase.app() : firebase.initializeApp(cfg);
      firebase.auth().onAuthStateChanged(u => {
        fbUser = u || null;
        if (u) { S.fbWanted = true; save(false); pullSync(); }
        if (!layers.length || topPage()) renderMain();
      });
      try { await firebase.auth().getRedirectResult(); } catch (e) { }
      return fbApp;
    })();
    fbLoading.catch(() => { fbLoading = null; });
    return fbLoading;
  }
  async function signIn() {
    try {
      await initFirebase();
      const p = new firebase.auth.GoogleAuthProvider();
      try { await firebase.auth().signInWithPopup(p); }
      catch (e) {
        if (/popup|operation-not-supported|web-storage/i.test(e.code || '')) await firebase.auth().signInWithRedirect(p);
        else throw e;
      }
      toast('Sign in ho gaya — sync on ✅');
    } catch (e) { toast('Google sign-in abhi nahi ho paaya. Data is phone par safe hai.'); }
  }
  async function signOut() { try { await firebase.auth().signOut(); } catch (e) { } fbUser = null; S.fbWanted = false; save(false); toast('Sign out ho gaya'); renderMain(); }
  const userDoc = () => firebase.firestore().collection('music_users').doc(fbUser.uid);
  function slim() { return { langs: S.langs, artists: S.artists, followed: S.followed, liked: S.liked, playlists: S.playlists, history: S.history.slice(0, 300), recentSearches: S.recentSearches, listenSec: S.listenSec, settings: S.settings, onboarded: S.onboarded, updated: S.updated }; }
  function mergeRemote(r) {
    const byId = (a, b) => { const m = new Map(); [...a, ...b].forEach(x => { if (x && x.id && !m.has(x.id)) m.set(x.id, x); }); return [...m.values()]; };
    S.liked = byId(S.liked, r.liked || []);
    const pm = new Map(); [...(r.playlists || []), ...S.playlists].forEach(p => { const o = pm.get(p.id); if (!o || (p.updated || 0) >= (o.updated || 0)) pm.set(p.id, p); }); S.playlists = [...pm.values()];
    S.followed = [...new Set([...S.followed, ...(r.followed || [])])];
    const hk = new Set(); S.history = [...S.history, ...(r.history || [])].filter(h => { const k = h.s && h.s.id + ':' + h.t; if (!k || hk.has(k)) return false; hk.add(k); return true; }).sort((a, b) => b.t - a.t).slice(0, 500);
    if (!S.langs.length && r.langs) S.langs = r.langs;
    if (!S.artists.length && r.artists) S.artists = r.artists;
    S.listenSec = Math.max(S.listenSec || 0, r.listenSec || 0);
    S.onboarded = S.onboarded || !!r.onboarded;
  }
  async function pullSync() {
    if (!fbUser || fbFailed) return;
    try { const d = await userDoc().get(); if (d.exists && d.data().state) mergeRemote(JSON.parse(d.data().state)); save(false); await pushSync(); if (!layers.length || topPage()) renderMain(); }
    catch (e) { fbFailed = true; }
  }
  async function pushSync() {
    if (!fbUser || fbFailed) return;
    try { await userDoc().set({ state: JSON.stringify(slim()), updatedAt: Date.now() }, { merge: true }); } catch (e) { fbFailed = true; }
  }
  function scheduleSync() { if (!fbUser || fbFailed) return; clearTimeout(syncTimer); syncTimer = setTimeout(pushSync, 3000); }

  /* =================== install prompt & SW =================== */
  let installEvt = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });
  if ('serviceWorker' in navigator && location.protocol === 'https:') window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));

  /* =================== events =================== */
  function songFrom(el) { const L = LISTS[el.dataset.list]; return L ? { s: L.songs[+el.dataset.i], L } : null; }
  function switchTab(t) {
    const go = () => { tab = t; renderMain(); window.scrollTo(0, 0); if (t === 'search' && !searchResults) setTimeout(() => { const i = $('#searchInput'); i && i.focus(); }, 50); };
    if (layers.length) goBackTo(0, go); else go();
  }

  document.addEventListener('click', async e => {
    const el = e.target.closest('[data-act],[data-close],[data-tab]');
    if (!el) return;
    if (el.dataset.close) { goBack(); return; }
    if (el.dataset.tab) { if (el.dataset.tab === 'create') createModal(false); else switchTab(el.dataset.tab); return; }
    const a = el.dataset.act;
    switch (a) {
      /* onboarding */
      case 'onb-lang': { const k = el.dataset.k; S.langs = S.langs.includes(k) ? S.langs.filter(x => x !== k) : [...S.langs, k]; save(false); renderOnboarding(); break; }
      case 'onb-next': if (onbFromSettings) { onbFromSettings = false; S.onboarded = true; save(); homeFilter = 'all'; renderMain(); toast('Languages update ho gayi'); } else { onbStep = 2; renderOnboarding(); window.scrollTo(0, 0); } break;
      case 'onb-back': onbStep = 1; renderOnboarding(); break;
      case 'onb-artist': { const k = el.dataset.k; S.artists = S.artists.includes(k) ? S.artists.filter(x => x !== k) : [...S.artists, k]; save(false); el.classList.toggle('sel'); el.setAttribute('aria-pressed', S.artists.includes(k)); $('.onb .count').textContent = S.artists.length + ' selected'; $('[data-act=onb-done]').textContent = S.artists.length ? 'Ho gaya' : 'Skip karein'; break; }
      case 'onb-done': S.onboarded = true; S.followed = [...new Set([...S.followed, ...S.artists])]; save(); tab = 'home'; renderMain(); window.scrollTo(0, 0); toast('Swagat hai SurTaal par 🎶'); break;

      /* navigation */
      case 'drawer': openDrawer(); break;
      case 'back': goBack(); break;
      case 'open': openPage({ kind: el.dataset.page, id: el.dataset.id }); break;
      case 'search-tab': switchTab('search'); break;
      case 'create': createModal(false); break;
      case 'hfilter': homeFilter = el.dataset.k; renderMain(); break;
      case 'lfilter': libFilter = el.dataset.k; renderMain(); break;
      case 'lsort': S.libSort = { recent: 'alpha', alpha: 'added', added: 'recent' }[S.libSort] || 'recent'; save(false); renderMain(); break;
      case 'lview': S.libView = S.libView === 'grid' ? 'list' : 'grid'; save(false); renderMain(); break;
      case 'search-q': { const q = el.dataset.q; if (tab !== 'search' || topPage()) switchTab('search'); setTimeout(() => doSearch(q), 0); break; }
      case 'search-src': { const k = el.dataset.k; if (k === searchSrc) break; searchSrc = k; searchResults = null; searchErr = null; if (k === 'au' && auBrowseErr) auBrowseErr = null; if (searchQ) doSearch(searchQ); else renderMain(); break; }
      case 'search-clear': searchQ = ''; searchResults = null; searchErr = null; searching = false; renderMain(); setTimeout(() => $('#searchInput') && $('#searchInput').focus(), 30); break;

      /* playback */
      case 'playlist': { const r = songFrom(el); if (!r || !r.s) break; if (r.L.ctx && r.L.ctx.type === 'queue') { Q.pos = Q.pos + 1 + (+el.dataset.i); playCurrent(); break; } startQueue(r.L.songs, +el.dataset.i, r.L.ctx); break; }
      case 'play-page': { const L = LISTS[el.dataset.list]; if (L && L.songs.length) { startQueue(L.songs, Q.shuffle ? Math.floor(Math.random() * L.songs.length) : 0, L.ctx); renderMain(); } break; }
      case 'toggle': togglePlay(); break;
      case 'next': next(false); break;
      case 'prev': prev(); break;
      case 'shuffle': setShuffle(!Q.shuffle); if (topOf('np')) renderNP(); if (topOf('queue')) renderQueue(); if (topPage()) renderMain(); break;
      case 'repeat': cycleRepeat(); if (topOf('np')) renderNP(); if (topOf('queue')) renderQueue(); break;
      case 'like-cur': if (Q.cur()) toggleLike(Q.cur()); break;
      case 'share-cur': if (Q.cur()) shareSong(Q.cur()); break;
      case 'cur-more': if (Q.cur()) songSheet(Q.cur(), Q.ctx); break;
      case 'open-artist-cur': { const c = Q.cur(); if (c && !isAu(c)) closeOverlays(() => openPage({ kind: 'artist', id: c.artist })); else if (c) closeOverlays(() => { searchSrc = 'au'; switchTab('search'); setTimeout(() => doSearch(c.artist), 0); }); break; }
      case 'close-np': closeType('np'); break;
      case 'close-queue': closeType('queue'); break;
      case 'open-queue': openQueue(); break;
      case 'q-remove': { const p = +el.dataset.i; if (p > Q.pos && p < Q.order.length) { Q.order.splice(p, 1); renderQueue(); toast('Queue se hata diya'); } break; }

      /* song sheet */
      case 'song-more': { const r = songFrom(el); if (r && r.s) songSheet(r.s, r.L.ctx); break; }
      case 'sh-like': { const s = sheetSong; goBack(() => { toggleLike(s); if (topPage()) renderMain(); }); break; }
      case 'sh-addpl': { const s = sheetSong; goBack(() => addToPlaylistSheet(s)); break; }
      case 'sh-rmpl': { const s = sheetSong, pg = sheetCtx && sheetCtx.page; goBack(() => { const pl = pg && S.playlists.find(p => p.id === pg.id); if (pl) { pl.songs = pl.songs.filter(x => x.id !== s.id); pl.updated = now(); save(); renderMain(); toast('Playlist se hata diya'); } }); break; }
      case 'sh-queue': { const s = sheetSong; goBack(() => addToQueue(s, false)); break; }
      case 'sh-playnext': { const s = sheetSong; goBack(() => { addToQueue(s, true); }); break; }
      case 'sh-goqueue': goBack(() => { if (Q.cur()) openQueue(); else toast('Abhi queue khaali hai'); }); break;
      case 'sh-artist': { const s = sheetSong; if (isAu(s)) closeOverlays(() => { searchSrc = 'au'; switchTab('search'); setTimeout(() => doSearch(s.artist), 0); }); else closeOverlays(() => openPage({ kind: 'artist', id: s.artist })); break; }
      case 'sh-share': { const s = sheetSong; goBack(() => shareSong(s)); break; }
      case 'add-to-pl': { const s = sheetSong, id = el.dataset.id; goBack(() => { const pl = S.playlists.find(p => p.id === id); if (!pl) return; if (pl.songs.some(x => x.id === s.id)) { toast('Ye gaana pehle se playlist me hai'); return; } pl.songs.push(s); pl.updated = now(); save(); toast(`"${pl.name}" me jod diya`); if (topPage()) renderMain(); }); break; }
      case 'new-pl-with': goBack(() => createModal(true)); break;
      case 'modal-cancel': goBack(); break;

      /* page actions */
      case 'follow': { const n = el.dataset.id; if (S.followed.includes(n)) { S.followed = S.followed.filter(x => x !== n); toast('Unfollow kar diya'); } else { S.followed.unshift(n); toast(`${n} ko follow kar liya`); } save(); renderMain(); break; }
      case 'save-mix': { const n = el.dataset.id; const songs = cacheGet('s:' + (n + ' songs').toLowerCase() + ':25', 0, true) || []; if (!songs.length) { toast('Gaane load hone do, phir save karein'); break; } const pl = { id: uid(), name: n + ' Mix', songs: songs.slice(), created: now(), updated: now() }; S.playlists.unshift(pl); save(); toast('Your Library me save ho gaya'); break; }
      case 'share-page': { const p = topPage(); if (!p) break; const L = Object.values(LISTS).reverse().find(x => x.ctx && x.ctx.page === p); const first = L && L.songs[0]; const name = p.kind === 'liked' ? 'Liked Songs' : p.kind === 'playlist' ? ((S.playlists.find(x => x.id === p.id) || {}).name || 'Playlist') : p.kind === 'mix' ? p.id + ' Mix' : p.id; share(name, `🎶 ${name} — SurTaal par suno${first ? ': ' + first.title : ''}`, first ? (isAu(first) ? first.link : shareUrl(first.id)) : location.origin + location.pathname); break; }
      case 'pl-more': { const id = el.dataset.id; openSheet(`<button class="menu-item" data-act="pl-rename" data-id="${id}">${ic('edit')} Naam badlein</button><button class="menu-item" data-act="pl-delete" data-id="${id}">${ic('trash')} Playlist delete karein</button>`, 'Playlist options'); break; }
      case 'pl-rename': { const id = el.dataset.id; goBack(() => createModal(false, id)); break; }
      case 'pl-delete': { const id = el.dataset.id; goBack(() => { const pl = S.playlists.find(p => p.id === id); if (pl && confirm(`"${pl.name}" delete karein?`)) { S.playlists = S.playlists.filter(p => p.id !== id); save(); goBack(); toast('Playlist delete ho gayi'); } }); break; }

      /* drawer */
      case 'd-stats': goBackTo(0, () => openPage({ kind: 'stats' })); break;
      case 'd-recents': goBackTo(0, () => openPage({ kind: 'recents' })); break;
      case 'd-settings': goBackTo(0, () => openPage({ kind: 'settings' })); break;
      case 'install': { const ev = installEvt; goBack(async () => { if (ev) { ev.prompt(); try { await ev.userChoice; } catch (e) { } installEvt = null; } }); break; }
      case 'signin': signIn(); if (topOf('drawer')) goBack(); break;
      case 'signout': if (topOf('drawer')) goBack(signOut); else if (confirm('Sign out karein? Data is phone par rahega.')) signOut(); break;
      case 'about': if (topOf('drawer')) goBack(about); else about(); break;

      /* settings */
      case 'setting': { const k = el.dataset.k; S.settings[k] = !S.settings[k]; save(); if (k === 'dataSaver') { applyQuality(); toast(S.settings.dataSaver ? 'Data saver on — kam quality' : 'Data saver off'); } renderMain(); break; }
      case 'sleep': openSheet(`<div class="shead"><b style="font-size:18px">Sleep timer</b><span class="sub" style="margin-left:auto">${sleepLabel()}</span></div>
          ${[5, 15, 30, 45, 60].map(m => `<button class="menu-item" data-act="sleep-set" data-m="${m}">${m} minute</button>`).join('')}
          <button class="menu-item" data-act="sleep-set" data-m="end">Gaana khatam hone par</button>
          <button class="menu-item" data-act="sleep-set" data-m="0">Timer band karein</button>`, 'Sleep timer'); break;
      case 'sleep-set': { const m = el.dataset.m; goBack(() => { setSleep(m === 'end' ? 'end' : +m); if (topPage() && topPage().kind === 'settings') renderMain(); if (topOf('np')) renderNP(); }); break; }
      case 'eq': case 'open-eq': openEQ(); break;
      case 'eq-toggle': EQ.on = !EQ.on; saveEQ(); if (EQ.on && auEl !== audioPlain) ensureEQGraph(); resumeCtx(); applyEQ(); openEQ(); if (topPage() && topPage().kind === 'settings') renderMain(); toast(EQ.on ? 'EQ on (Audius gaanon par)' : 'EQ off'); break;
      case 'eq-preset': { const k = el.dataset.k; if (!EQ_PRESETS[k]) break; EQ.preset = k; EQ.gains = EQ_PRESETS[k].slice(); if (!EQ.on) { EQ.on = true; if (auEl !== audioPlain) ensureEQGraph(); resumeCtx(); } saveEQ(); applyEQ(); openEQ(); if (topPage() && topPage().kind === 'settings') renderMain(); break; }
      case 'langs': onbFromSettings = true; onbStep = 1; S.onboarded = false; goBackTo(0, () => { renderMain(); window.scrollTo(0, 0); }); break;
      case 'clear-history': if (confirm('Poori listening history saaf karein?')) { S.history = []; S.listenSec = 0; save(); renderMain(); toast('History saaf ho gayi'); } break;
      case 'clear-cache': pruneCache(true); toast('Cache saaf ho gaya'); break;
    }
  });

  /* mini player */
  $('#miniOpen').addEventListener('click', openNP);
  $('#miniPlay').addEventListener('click', togglePlay);
  $('#miniLike').addEventListener('click', () => { if (Q.cur()) toggleLike(Q.cur()); });

  /* forms */
  document.addEventListener('submit', e => {
    if (e.target.id === 'searchForm') { e.preventDefault(); const v = $('#searchInput').value; $('#searchInput').blur(); doSearch(v); }
    if (e.target.id === 'plForm') {
      e.preventDefault();
      const name = ($('#plName').value || '').trim() || 'Meri playlist';
      const ren = e.target.dataset.rename, withSong = e.target.dataset.with && sheetSong;
      if (ren) { const pl = S.playlists.find(p => p.id === ren); goBack(() => { if (pl) { pl.name = name; pl.updated = now(); save(); renderMain(); toast('Naam badal diya'); } }); return; }
      const pl = { id: uid(), name, songs: withSong ? [sheetSong] : [], created: now(), updated: now() };
      S.playlists.unshift(pl); save();
      goBack(() => { if (withSong) { toast(`"${name}" bani aur gaana jud gaya`); if (topPage()) renderMain(); } else { if (layers.length) goBackTo(0, () => openPage({ kind: 'playlist', id: pl.id })); else openPage({ kind: 'playlist', id: pl.id }); } });
    }
  });

  /* seek */
  document.addEventListener('input', e => {
    if (e.target.classList && e.target.classList.contains('eq-range')) {
      const i = +e.target.dataset.i, v = Math.max(-12, Math.min(12, +e.target.value || 0));
      EQ.gains[i] = v; EQ.preset = 'Custom';
      if (!EQ.on) { EQ.on = true; if (auEl !== audioPlain) ensureEQGraph(); resumeCtx(); const sw = $('#eqSwitch'); if (sw) { sw.setAttribute('aria-checked', 'true'); $('.switch', sw).setAttribute('aria-checked', 'true'); } }
      applyEQ(); saveEQ();
      const lb = $('#eqv' + i); if (lb) lb.textContent = (v > 0 ? '+' : '') + v + ' dB';
      $$('#sheet [data-act=eq-preset]').forEach(b => b.classList.remove('on'));
      return;
    }
    if (e.target.id === 'npSeek') { seeking = true; const r = e.target; r.style.setProperty('--p', (r.value / (r.max || 1) * 100) + '%'); const c = $('#npCur'); if (c) c.textContent = fmt(r.value); }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'npSeek') { seekTo(+e.target.value); seeking = false; }
  });

  /* keyboard: Escape closes top layer, space toggles */
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && layers.length && layers[layers.length - 1].type !== 'page') goBack();
  });

  /* =================== share links: #play=VIDEOID =================== */
  async function handleHash() {
    const m = /[#&]play=([A-Za-z0-9_-]{11})/.exec(location.hash);
    if (!m) return;
    history.replaceState(navState(layers.length), '', location.pathname + location.search);
    const id = m[1];
    let s;
    try { s = await videoById(id); } catch (e) { s = { id, title: 'Shared gaana', artist: 'SurTaal', thumb: `https://i.ytimg.com/vi/${id}/mqdefault.jpg` }; }
    cueOnly = true;
    startQueue([s], 0, { name: 'Shared link', type: 'Share' });
    toast('Shared gaana ready — ▶ dabakar chalayein');
  }
  window.addEventListener('hashchange', handleHash);

  /* =================== boot =================== */
  renderMain();
  loadYT();
  handleHash();
  if (S.fbWanted) setTimeout(() => initFirebase().catch(() => { }), 1500);
})();
