import { useState } from "react";
import { Plus, Play, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { MAX_PLAYLIST_BYTES, parsePersonalStreams, publicStreamUrl, type PersonalStream } from "@/lib/personal-streams";

export function PersonalStreams({ onWatch, onClear }: { onWatch: (stream: PersonalStream) => void; onClear: () => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [playlistUrl, setPlaylistUrl] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [streams, setStreams] = useState<PersonalStream[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const importStreams = async () => {
    setError(""); setBusy(true);
    try {
      if (!confirmed) throw new Error("Confirm these are authorized US English streams first.");
      let source = text;
      if (playlistUrl.trim()) {
        const response = await fetch(publicStreamUrl(playlistUrl), { signal: AbortSignal.timeout(10_000), credentials: "omit", referrerPolicy: "no-referrer" });
        if (!response.ok || !response.body) throw new Error("Playlist could not load. Paste its contents or upload the file instead.");
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        source = ""; let bytes = 0;
        try {
          for (;;) {
            const part = await reader.read();
            if (part.done) break;
            bytes += part.value.byteLength;
            if (bytes > MAX_PLAYLIST_BYTES) { await reader.cancel(); throw new Error("Keep playlists under 1 MB."); }
            source += decoder.decode(part.value, { stream: true });
          }
          source += decoder.decode();
        } finally { reader.releaseLock(); }
      }
      setStreams(parsePersonalStreams(source, confirmed));
      setOpen(false); setText(""); setPlaylistUrl("");
    } catch (cause) { setError(cause instanceof TypeError ? "Playlist blocked or unreachable. Paste its contents or upload the file instead." : cause instanceof Error ? cause.message : "Could not import streams."); }
    finally { setBusy(false); }
  };
  return <section aria-label="Personal streams" className="my-4 rounded-xl border border-border p-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-display font-semibold">Personal streams</h2><p className="text-xs text-muted-foreground">This visit only · separate from the public directory · availability unverified</p></div>
      <Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button variant="outline" size="sm"><Plus className="size-4" />Add stream or playlist</Button></DialogTrigger>
        <DialogContent className="max-h-[90vh] overflow-y-auto"><DialogTitle>Add personal streams</DialogTitle><DialogDescription>Use authorized free US English broadcaster streams. HTTPS only; no passwords or raw IP addresses. Playlist links load directly from your browser and may be blocked by the broadcaster.</DialogDescription>
          <label className="grid gap-2 text-sm">Stream URL or M3U contents<Textarea aria-label="Stream URL or M3U contents" rows={6} value={text} onChange={event => setText(event.target.value)} /></label>
          <label className="grid gap-2 text-sm">Or playlist URL<Input aria-label="Playlist URL" type="url" value={playlistUrl} onChange={event => setPlaylistUrl(event.target.value)} /></label>
          <label className="grid gap-2 text-sm">Or upload M3U file<Input aria-label="Upload M3U file" type="file" accept=".m3u,.m3u8,text/plain" onChange={async event => {
            const file = event.target.files?.[0]; if (!file) return;
            if (file.size > MAX_PLAYLIST_BYTES) { setError("Keep playlists under 1 MB."); return; }
            try { setText(await file.text()); setPlaylistUrl(""); setError(""); } catch { setError("Could not read that file."); }
          }} /></label>
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} />I confirm these are authorized free US English streams.</label>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button disabled={busy} onClick={() => void importStreams()}>{busy ? "Importing…" : "Import streams"}</Button>
        </DialogContent>
      </Dialog>
    </div>
    {streams.length > 0 && <><div className="mt-3 grid max-h-64 gap-2 overflow-y-auto sm:grid-cols-2">{streams.map(stream => <Button key={stream.id} variant="secondary" className="justify-start truncate" onClick={() => onWatch(stream)}><Play className="size-4 shrink-0" /><span className="truncate">{stream.name}</span></Button>)}</div><Button variant="ghost" size="sm" className="mt-2" onClick={() => { setStreams([]); onClear(); }}><Trash2 className="size-4" />Clear personal streams</Button></>}
  </section>;
}