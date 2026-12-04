# Musée 2046 — The Archive of Humanity

*La Nuit de l'Info 2026 · Sujet 1 : « votre musée des réussites de l'Humanité »*

You typed a prompt into an obscure AI and woke up in 2046. You came back with memories of what humanity built, and they're already fading. Musée 2046 is the museum you saw there: an immersive 3D archive covering 2006 to 2046.

## The experience

1. **Welcome page**: a galaxy you can push around with the mouse, the title decrypting itself, a year counter rolling from 2026 to 2046, and the story of the brief. *Enter the museum* sends you flying through the stars into the hall.
2. **The Portal Hall**: a domed observatory with a reflective floor and four portals. Each portal is a **live window into its world**, rendered in real time, so you can see the decade before you go in. You can walk into a portal, click it, press `1`–`4`, or use the timeline gates.
3. **Portal travel**: the camera dives through the portal, the swirl speeds up, a hyperspace tunnel in the decade's colours takes over with a sound swell, and you come out in the room at the same place you were looking through.
4. **Four worlds, four rooms**

| Room | Years | World | Content |
|---|---|---|---|
| 01 | 2006–2015 | **The Neon Network**: a night city of glowing towers, data packets moving between rooftops, a broadcast spire | Documented, sourced |
| 02 | 2016–2025 | **The Cosmic Observatory**: a floating platform under a living nebula, aurora, radio dishes, a ringed planet | Documented, sourced |
| 03 | 2026–2035 | **The Solarpunk Garden**: golden-hour hills, wind turbines, solar fields, a greenhouse commons | Speculative, labelled |
| 04 | 2036–2046 | **The Horizon Sea**: an animated sunset ocean, a glass pier, crystal archives, rising lanterns | Speculative, labelled |

Inside each room, every chapter has its own 3D sculpture on a pedestal that morphs when you change chapter. Each room also has a **guided tour** (it plays the chapters automatically), a **world map** of event locations, source links, and **Nova**, the guide robot.

## Controls

| | |
|---|---|
| Walk | `W A S D` / `Z Q S D` / arrows, `Shift` to run |
| Look | drag, or *Lock mouse to look* |
| Hall | `1`–`4` open a portal, `Enter` when near a portal or the casino table, `C` casino, `R` random room |
| Room | `[` `]` change chapter, `T` guided tour, `M` map, `Esc` back to hall |

## Casino du Temps (casino challenge)

A blackjack table stands in the main hall. Walk up to it or press `C`. Everything uses **play chips only, no real money**.

- **Credits**: you start with **5,000 chips**. Exploring earns more: **+500** per new room, **+100** per new chapter, **+300** per completed guided tour, **+100** per right answer in the family quiz.
- **Roulette du Temps**: 41 pockets, one per year from 2006 to 2046. **2026, the present, is the green zero**. The other years are red and black, alternating outward from 2026. Each spin asks “which year?” about a museum chapter. You can bet on the exact year (35:1), red/black, past/future (1:1) or the room (3:1). If the present wins, even bets get half back (*la partage*).
- **Blackjack des Époques**: a 2-deck shoe, 3:2 blackjack, dealer stands on 17. Every card also shows a museum piece. A piece you haven't seen yet is locked, and Nova points you to its room.
- **The AI is part of the game, not decoration**:
  - *Blackjack*: Nova computes the **expected value of stand / hit / double** from the cards actually left in the shoe, the bust odds, the dealer's bust distribution and the **Hi-Lo true count**. From these it gives bet advice and scores how often you made the optimal choice.
  - *Roulette*: a **knowledge model** estimates how likely you are to know each year. It starts from a prior (did you visit that chapter?) and updates a Beta posterior from your answers. It feeds a **Kelly-criterion** stake suggestion and adaptive, spaced-repetition question picking (chapters you saw but haven't mastered come back).
- Easter eggs: a themed **404** (“4 + 0 + 4 = 8, not a blackjack”), the **Konami code** (↑↑↓↓←→←→BA) pays a 2,046-chip jackpot, a **random-room** mini roulette, synthesized casino sounds and Nova in a bow tie.

## Traversée sous la Manche (Getlink challenge)

Click **Channel crossing** in the hall. Pick the 2½-minute demo or the 35-minute real-time trip. The whole app reacts as the train moves from Folkestone to Coquelles:

| Event | Effect |
|---|---|
| British border control | the interface switches to **English** |
| Tunnel | **night mode** + **offline mode** (banner, source links paused) |
| Remous (turbulence) | the screen **shakes** (vibration on phones; a static border if reduced motion is on) |
| Family break | an offline **bilingual quiz**, with questions shown in FR and EN |
| Leaving the tunnel | day mode and network back |
| Back on the French side | the interface switches back to **French** |

Jury buttons (⚡) trigger any event on demand, and the dots on the journey bar jump straight to it. Day/night and FR/EN can also be toggled at any time from the top bar.

**Really offline**: the production build is a **PWA**. A service worker precaches the app, fonts and textures; every texture is procedural and every sound is synthesized. Once you've opened it, the museum, casino and games run with no network at all. Nova's voice uses the device's local speech voices. Real network loss is detected too (`online`/`offline` events).

## Nova, the guide

Nova talks: a speech bubble with a typewriter effect, plus a voice via the Web Speech API (FR or EN, can be muted). Nova greets you, comments on each portal as you get near it, reads every chapter in the rooms, coaches you in the casino and narrates the crossing.

## Accessibility & honesty

- Real events link to their source record. Every future scenario is labelled *imagined* throughout.
- Everything works from the keyboard, with visible focus states and ARIA labels on the map pins and controls.
- `prefers-reduced-motion` shortens the transitions and stops the decorative loops.
- All sound is synthesized live with the Web Audio API (no audio files), and there's a mute button on every screen.

## Run it

```bash
npm install
npm run dev      # http://localhost:5180
npm run build    # static site + service worker in dist/ (deploy anywhere)
npm run preview  # http://localhost:5181, try it offline after the first load
```

Static hosts need an SPA fallback so that `/decade/...` URLs work (e.g. `_redirects`: `/* /index.html 200`).

## Built with

One persistent WebGL canvas hosts both the hall and the rooms, so shaders compiled for the portal windows are reused when you step through: no loading hitch. The hall is a classical gallery (marble floor with reflections, coffered skylight, paintings, columns, velvet ropes) with **day/night lighting** that follows the theme. The worlds are now alive: rain, flying cars and a wet street in the city, meteors in the cosmos, wind-blown grass, clouds and birds in the garden, and clouds and birds over the ocean.

React 19 · three.js · @react-three/fiber · drei (MeshPortalMaterial, Sparkles, Grid, reflector) · postprocessing (bloom, vignette) · Motion · Galaxy & DecryptedText from React Bits · custom GLSL for the skies, the nebula, the ocean, the aurora and the portal vortex.
