# Glow Together Watch Club

Import and wire this project from GitHub:

https://github.com/chickneboinki/reel-friends-watch-party-e7b83903.git

STRICT EFFICIENCY & CREDIT RULES:

- Do NOT run any automated browser testing, Playwright tests, or test suites. Keep credit usage as low as possible.

- Run typechecks and builds only when necessary. Focus on lean, direct implementation.

BACKEND SETUP:

1. Enable Lovable Cloud (Database & Auth).

2. Wire up Email Auth (with auto-confirm enabled) and Google Sign-In.

3. Prompt me for the TMDB_API_KEY secret so TMDB metadata works.

4. Ensure the database tables (viewer_profiles, watch_progress, watch_parties, party_members, party_messages, profiles, user_roles) and RLS policies are connected.

FEATURE TO ADD — LIVE TV & 24/7 CHANNELS:

1. Create a dedicated `/live` route with head metadata and add "Live TV" to the header and mobile navigation in Shell.tsx.

2. Build a Live TV channel guide with category tabs: All, 24/7 Anime & Cartoons, News, Sports Highlights, Movies & Series, Space & Nature.

3. Channels must play natively inside our Custom Player via public, legal free-to-air HLS (.m3u8) feeds (e.g. Bloomberg TV, Sky News, Red Bull TV, NASA TV HD, Retro Cartoons 24/7, Anime Classics 24/7, FilmRise Classics).

4. Integrate with Custom Player features:

   - Cinema ambient glow enabled behind the video

   - Touch volume and brightness gestures

   - Sleep timer (15m, 30m, 45m, 1h)

   - Preserve fullscreen filters and picture settings

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://glow-together-watch-club.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/af3c5277-35bc-4c4e-81c1-42bf4212a4f7).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
