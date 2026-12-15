# Import roadmap
## Continuation work (one item at a time)
- [x] Personal stream / M3U input: visit-only, authorized US English sources; import and clear checked in browser
- [x] Public read-only TV client API: catalog/search, stream metadata, real EPG; bounded reads and search/stream responses checked
- [x] Live feed cleanup: block 26 insecure feeds; no raw IP feeds found; five sampled broadcaster manifests responded as HLS
- [x] Watch-party sync: reset episode identity, discard stale clocks, preserve paused timing; focused timing tests passed
- [ ] Two-viewer watch-party latency and real provider episode transitions: awaiting signed-in viewers and playable source; not claimed verified
- [x] Standalone Android TV / Firestick source and GitHub APK workflow: private repository https://github.com/chickneboinki/birchos-firestick; source archive delivered separately, website untouched
- [ ] Firestick APK compilation: first SDK setup failure corrected in GitHub; further verification blocked because GitHub reports the connected account suspended. No successful APK artifact verified.
- [ ] Firestick connection and physical-device playback: awaiting website publication and a real Firestick check

- [x] Import the source, assets, and original service paths
- [x] Connect all eight Cloud tables and RLS policies
- [x] Configure email auto-confirm and managed Google sign-in
- [x] Save TMDB and admin keys; verify TMDB metadata
- [x] Add Live TV navigation, category guide, and native player controls
- [x] Verify six broadcaster media feeds; disable unavailable Sky News and NASA feeds
- [x] Fix the shared player render loop and pass focused regression checks
- [x] Check current compilation and direct page/service responses
- [x] Retain existing account fields without adding new profile data
- [ ] Existing records and users: awaiting per-table CSV/JSON and user exports from the original project
- [ ] NASA native playback: awaiting a usable public legal HLS feed (Sky News excluded by the US-only requirement)
- [ ] Visual playback, fullscreen/touch/sleep behavior, real email/Google sign-in, existing playback providers and imported-account ownership: awaiting manual verification and user exports
- [ ] Cutover: awaiting publication and external-caller review

# American English Live TV expansion
- [x] Vet US English news, entertainment, local news and free sports feeds from the supplied repositories (18 feeds; LocalTV repository unavailable)
- [x] Replace non-US/mixed-language entries and polish the channel guide
- [x] Verify feed responses, guide pages, compilation and focused catalog rules; visual playback remains a manual check

# Bulk US playlist import
- [x] Import metadata-identified US English feeds including Adult Swim and Cartoon Network without playback checks
- [x] Keep the large guide browseable with 60-feed batches and clearly label unverified feeds

# Reference-style program guide
- [ ] Add Food & Cooking, clean station names, and saved favorites
- [ ] Connect cached real program schedules with honest unavailable states
- [ ] Build preview, timeline grid, countdowns, and player program details
- [ ] Check compilation and direct schedule responses without broad testing

# Episode skip repair
- [x] Guard early outro/ad completion events and stale episode transitions across players
- [x] Run only focused playback regressions and one browser event check

# TV browsing and watch launch
- [ ] Expand movie, TV and anime collections with on-demand additional titles
- [ ] Add series automation settings on info pages and Custom Player 1 immersive watch launch
- [ ] Add directional focus and media-button controls to Custom Player 1
- [ ] Run focused rules and one browser check
- [ ] Fully native Firestick APK: separate Android repository prepared above; awaits GitHub build result, website publication and physical Firestick verification
