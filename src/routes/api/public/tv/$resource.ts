import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { tvCatalog, tvStream } from "@/lib/tv-api";

// Anonymous read-only access is intentional: only the existing public broadcaster
// directory is exposed, never accounts, private parties, tokens or arbitrary URLs.
export const Route = createFileRoute("/api/public/tv/$resource")({
  server: { handlers: {
    GET: async ({ request, params }) => {
      const headers = { "Cache-Control": "public, max-age=60", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS" };
      const search = new URL(request.url).searchParams;
      try {
        const resource = z.enum(["channels", "search", "stream", "epg"]).parse(params.resource);
        if (resource === "channels" || resource === "search") return Response.json(tvCatalog(search), { headers });
        if (resource === "stream") {
          const id = z.string().min(1).max(180).parse(search.get("id"));
          const stream = tvStream(id);
          return Response.json(stream ?? { error: "Channel unavailable" }, { status: stream ? 200 : 404, headers });
        }
        const ids = z.array(z.string().min(1).max(180)).min(1).max(60).parse((search.get("ids") ?? "").split(","));
        if (ids.some(id => !tvStream(id))) return Response.json({ error: "Unknown or unavailable channel" }, { status: 404, headers });
        const { fetchLiveGuide } = await import("@/lib/live-epg.server");
        const guide = await fetchLiveGuide(ids);
        return Response.json(guide, { headers: { ...headers, "Cache-Control": "public, max-age=900" } });
      } catch { return Response.json({ error: "Invalid request. Use channels/search with q, category, offset and limit (1–60); stream with id; epg with ids (up to 60)." }, { status: 400, headers: { ...headers, "Cache-Control": "no-store" } }); }
    },
    OPTIONS: () => new Response(null, { status: 204, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS" } }),
  } },
});