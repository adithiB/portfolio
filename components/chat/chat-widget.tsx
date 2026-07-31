"use client";

import { useId, useState } from "react";

import { ChatLauncher } from "@/components/chat/chat-launcher";
import { ChatPanel } from "@/components/chat/chat-panel";
import { useChat } from "@/lib/chat/use-chat";

/**
 * "Ask about my work" — spec §10. Mounted once in the root layout so the
 * launcher and panel are reachable from every route, the same way
 * SiteHeader and SiteFooter are.
 */
export function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const { entries, status, send } = useChat();
  const panelId = useId();

  return (
    <>
      <ChatLauncher isOpen={isOpen} onToggle={() => setIsOpen((open) => !open)} panelId={panelId} />
      <ChatPanel
        id={panelId}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        entries={entries}
        status={status}
        onSend={send}
      />
    </>
  );
}
