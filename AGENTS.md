<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Preserve the target TanStack runtime and generated Cloud integrations when importing source; this avoids reverting framework pins or backend bindings.
- Define live catalog composition and sleep durations in `src/lib/live-tv.ts`, with bulk playlist snapshots in `src/lib/live-tv-imported.ts`, and use CustomPlayer; this keeps large imports separate from playback logic.
- Store the Live TV channel and category in validated URL search state; this makes guides shareable and preserves navigation history.
- Keep Live TV channel search in validated URL state and explicitly label curated feeds with country/language metadata; this keeps the US English-only catalog auditable without trusting playlist membership.
- Keep Live TV public and restrict its catalog to identifiable free broadcaster/distributor HLS feeds; this avoids paid-channel restreams and third-party unlockers.
- Accounts sign in with username + password only (username maps to a synthetic email; real email is optional metadata, auto-confirm on); the owner wants no email requirement.

- Render bulk Live TV catalogs incrementally and label unchecked playlist entries without claiming live availability; this keeps mobile browsing fast and feed status honest.
- Keep real XMLTV parsing and 15-minute source caching in `live-epg.server.ts`, expose bounded public reads through `live-epg.functions.ts`, and share pure timing helpers in `live-epg.ts`; this avoids large browser downloads and fabricated schedules.
- Render the schedule grid in `components/live/ChannelGuide.tsx` and persist channel favorites only in browser storage after hydration; this keeps public viewing independent of account data.
- Validate outro and completion timing in `playback-automation.ts` for both WatchView and relay paths; remount episode players and retain a transition cooldown to reject stale completion events.
- Keep personal streams visit-scoped and separate from the directory; parse bounded playlists in `personal-streams.ts` and require authorized US English confirmation to avoid falsely certifying user sources.
- Serve bounded anonymous TV reads through `api/public/tv/$resource.ts` using `tv-api.ts`; expose only known public broadcaster metadata, never proxy caller URLs or expose credentials.
- Keep feed restrictions shared between the guide and public API through `playableChannel`; insecure listings stay visible but cannot be tuned.
- Reset party player clocks on full media/episode/audio identity changes and use `party-sync.ts` for paused estimates and host cooldowns; this prevents old-episode clocks from overwriting shared state.
- Keep the native TV client in the separate `chickneboinki/birchos-firestick` repository with its own Android build workflow; this preserves the web-only TanStack runtime and prevents Android dependencies entering the website.
