import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const getLiveGuide = createServerFn({ method: "POST" })
  .inputValidator(z.object({ channelIds: z.array(z.string().max(180)).max(61) }))
  .handler(async ({ data }) => {
    const { fetchLiveGuide } = await import("./live-epg.server");
    return fetchLiveGuide(data.channelIds);
  });