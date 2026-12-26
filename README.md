# SurTaal 🎵 — Free Music PWA

**Live:** https://lavlesh-vaishy.github.io/SurTaal/ · **Android APK:** [Releases](https://github.com/lavlesh-vaishy/SurTaal/releases/latest)

Hindi, Bhojpuri, Punjabi, Tamil, Telugu, English aur bahut saari languages ke gaane — ek saaf, dark, mobile-first app me.
Saare gaane **YouTube ke official IFrame Player** se chalte hain. Koi ads add nahi kiye, koi Premium nahi, koi download nahi.

*A free, installable music web app (PWA). All playback goes through YouTube's official IFrame Player API.*

---

## Features / Khaasiyat

- **Back button (v1.1)** — Android/browser back ek-ek screen peeche jaata hai (Home → artist → playlist → Now Playing → wapas), pehle sheets/menu/drawer/queue band hote hain, Home par "Dobara back dabayein exit ke liye" (2 second me dobara = exit). Tabs history nahi badhate.
- **Do sources (v1.1)** — YouTube (official player) + Audius (background + EQ). Search me source tab, Home par Audius section, Audius gaanon par badge; queue dono mila sakti hai.

- **Onboarding** — pasandida languages (Hindi, English, Punjabi, Tamil, Telugu, Malayalam, Bengali, Kannada, Bhojpuri) aur artists chuniye. Artist photos sirf screen par dikhne par load hoti hain aur 7 din cache rehti hain (API quota bachane ke liye).
- **Home** — filter chips, *Start listening*, "Artists you like" mixes, Recents, har language ka Trending.
- **Search** — "Kya sunna hai?" search bar, category tiles (Bollywood, Bhojpuri, Romantic, Party, Lo-fi…), recent searches. Results 6 ghante cache.
- **Your Library** — Liked Songs, apni playlists, followed artists, recently played; grid/list view aur sort.
- **Playlist / Mix / Artist pages** — cover, artists, total duration, save/follow, share, shuffle, green play button, har gaane par ⋮ menu (Share, Like, Add to playlist, Add to Queue, Go to Queue, Go to artist).
- **Now Playing** — official YouTube player (≥200×200) cover ki jagah, like, prev/play/next, shuffle, repeat (off / all / one), seek bar with time. Queue screen.
- **Profile drawer** — Listening stats (top artists, top songs — sirf aapki local history se), Recents, Settings.
- **Settings** — Data saver (kam quality), Autoplay similar songs (default ON, same artist se), Gapless toggle, Sleep timer, Languages, History/Cache clear, About. Equaliser: 10-band Web Audio EQ (Flat, Bass Boost, Bollywood/Vocal, Treble, Pop, Rock + sliders) — sirf Audius gaanon par.
- **Lock-screen controls** (Media Session API), **Android back button** panels band karta hai, **share links** `#play=VIDEOID`.
- **Storage** — sab kuch phone ke `localStorage` me. Optional **Google sign-in** (Firebase) se Firestore `music_users/{uid}` me sync; permission na mile to chup-chaap local par chalta rehta hai.

## Install / Kaise install karein

**Phone (Android, Chrome):** https://lavlesh-vaishy.github.io/SurTaal/ kholo → Chrome ka **⋮** menu → **Install app** / **Add to Home screen**.
**iPhone (Safari):** Share button → **Add to Home Screen**.
**Android APK:** [Releases page](https://github.com/lavlesh-vaishy/SurTaal/releases/latest) se `SurTaal.apk` download karein → open karein → "Install unknown apps" allow karein. (Debug-signed build; ye WebView wrapper upar wali website hi kholta hai.)

*Open the site in Chrome → ⋮ → Install app (or Add to Home screen). Or grab the APK from Releases.*

## Legal note / Zaroori baat

- Playback **sirf** YouTube ke official IFrame Player API se hota hai. Player kabhi chhupaya nahi jata, YouTube ke ads/branding ko chheda nahi jata, aur **koi audio/video download ya store nahi hota** (service worker sirf app shell cache karta hai).
- YouTube ke niyamon ki wajah se **YouTube gaane screen band hone par ya app background me jaane par ruk jaate hain.**
- **Audius** (free, legal indie music, open API) ke gaane HTML `<audio>` se chalte hain — ye background/screen-off me bhi chalte hain (Android app me "SurTaal chal raha hai" notification ke saath) aur EQ inhi par lagta hai.
- Jo gaane owner ne embed ke liye band kiye hain (error 101/150), unhe app apne aap skip karke agla gaana chalata hai.
- SurTaal YouTube ya Google se affiliated nahi hai. Use YouTube Terms of Service ke under hota hai.

*Playback uses only YouTube's official embedded player — no downloading, no ad blocking, the player is never hidden. Music may stop when the screen turns off or the app goes to the background.*

## Setup (developers)

No build step — plain HTML/CSS/JS.

- `config.js` → `window.YT_API_KEY` (YouTube Data API v3). Google Cloud Console me key ko **HTTP referrer** `https://lavlesh-vaishy.github.io/*` se restrict karein. Free quota ~10,000 units/day (ek search = 100 units), isliye app searches ko 6 ghante aur artist photos ko 7 din cache karta hai.
- `config.js` → `window.SURTAAL_FIREBASE` (optional sync). Firebase Console → Authentication → **Google** provider enable karein aur **Authorized domains** me `lavlesh-vaishy.github.io` jodein.
- Firestore rules:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /music_users/{uid}/{doc=**} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

Agar aapke project me pehle se rules hain (jaise tit-nev app ke), to sirf `match /music_users/...` wala block unke andar jodein — baaki rules mat hataiye.

## Android APK build

`android/` me ek chhota Kotlin WebView app hai (JavaScript + DOM storage on, back button WebView history me peeche jata hai). `.github/workflows/apk.yml` har push par `./gradlew assembleDebug` chalata hai, APK ko artifact banata hai aur **Release v1.0.0** me `SurTaal.apk` attach karta hai.

Note: Google sign-in Android WebView ke andar Google block karta hai — APK me app bina sign-in (local storage) ke poora chalta hai; sync ke liye Chrome wala installed PWA use karein.

## Files

| File | Kaam |
|---|---|
| `index.html` | App shell |
| `styles.css` | Dark theme (#121212 / #1DB954) |
| `app.js` | Saara app logic |
| `config.js` | API key + Firebase config |
| `manifest.json`, `sw.js`, `icons/` | PWA install + offline shell |
| `android/`, `.github/workflows/apk.yml` | Android APK |
