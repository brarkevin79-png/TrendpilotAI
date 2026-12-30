import { queryOptions } from "@tanstack/react-query";
import { getWorkspace } from "@/lib/server-fns";

export const workspaceQuery = queryOptions({
  queryKey: ["workspace"],
  queryFn: () => getWorkspace(),
  staleTime: 10_000,
});

export const PLATFORM_LABEL = { YouTube: "YouTube Shorts", Instagram: "Instagram Reels" };