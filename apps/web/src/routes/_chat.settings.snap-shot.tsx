import { createFileRoute, redirect } from "@tanstack/react-router";

// SnapShots is a desktop-only capability with six rows, so it lives on the Chat page
// now. The route stays so old links and bookmarks still land on those rows.
export const Route = createFileRoute("/_chat/settings/snap-shot")({
  beforeLoad: () => {
    throw redirect({ to: "/settings/chat", hash: "snap-shot", replace: true });
  },
});
