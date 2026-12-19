import { permanentRedirect } from "next/navigation";

/** The old Nova Chat lives on as AI Chat: keep old links and bookmarks working. */
export default function ChatPage() {
  permanentRedirect("/ai-chat");
}
