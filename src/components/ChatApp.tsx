"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChatHeader } from "@/components/ChatHeader";
import { JoinModal } from "@/components/JoinModal";
import {
  MessageComposer,
  type ComposerInsertRequest,
} from "@/components/MessageComposer";
import { MessageList } from "@/components/MessageList";
import { NavRail } from "@/components/NavRail";
import { OnlineSidebar } from "@/components/OnlineSidebar";
import { RoomInfoModal } from "@/components/RoomInfoModal";
import { TypingIndicator } from "@/components/TypingIndicator";
import { useChatSocket } from "@/hooks/useChatSocket";

const STRIP_STATUS_LABEL = {
  connected: "ONLINE",
  reconnecting: "RECONNECTING",
  disconnected: "OFFLINE",
} as const;

export function ChatApp() {
  const {
    connectionStatus,
    currentUser,
    savedUsername,
    users,
    feed,
    typingUsers,
    joinError,
    composerError,
    isJoining,
    isSending,
    joinRoom,
    leaveRoom,
    sendMessage,
    notifyTyping,
    stopTyping,
  } = useChatSocket();

  const [isDesktopUsersOpen, setIsDesktopUsersOpen] = useState(true);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [pendingInsert, setPendingInsert] =
    useState<ComposerInsertRequest | null>(null);
  const [focusSignal, setFocusSignal] = useState(0);
  const insertCounterRef = useRef(0);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const totalMessages = useMemo(
    () =>
      feed.reduce((acc, item) => acc + (item.kind === "message" ? 1 : 0), 0),
    [feed],
  );

  const filteredUsers = useMemo(() => {
    if (!normalizedQuery) {
      return users;
    }
    return users.filter((user) =>
      user.username.toLowerCase().includes(normalizedQuery),
    );
  }, [users, normalizedQuery]);

  const filteredFeed = useMemo(() => {
    if (!normalizedQuery) {
      return feed;
    }
    return feed.filter((item) => {
      if (item.kind === "system") {
        return false;
      }
      return (
        item.data.text.toLowerCase().includes(normalizedQuery) ||
        item.data.username.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [feed, normalizedQuery]);

  const matchCount = useMemo(() => {
    if (!normalizedQuery) {
      return 0;
    }
    return filteredFeed.length + filteredUsers.length;
  }, [normalizedQuery, filteredFeed.length, filteredUsers.length]);

  const closeMobileDrawer = useCallback(() => {
    setIsMobileDrawerOpen(false);
  }, []);

  const toggleMobileDrawer = useCallback(() => {
    setIsMobileDrawerOpen((prev) => !prev);
  }, []);

  const toggleDesktopUsers = useCallback(() => {
    setIsDesktopUsersOpen((prev) => !prev);
  }, []);

  const closeInfo = useCallback(() => {
    setIsInfoOpen(false);
  }, []);

  const toggleInfo = useCallback(() => {
    setIsInfoOpen((prev) => !prev);
  }, []);

  const openInfo = useCallback(() => {
    setIsInfoOpen(true);
  }, []);

  const handleFocusChat = useCallback(() => {
    setIsInfoOpen(false);
    setFocusSignal((prev) => prev + 1);
  }, []);

  const handleClearSearch = useCallback(() => {
    setSearchQuery("");
  }, []);

  const handleMentionUser = useCallback((username: string) => {
    insertCounterRef.current += 1;
    setPendingInsert({
      id: insertCounterRef.current,
      text: `@${username} `,
    });
  }, []);

  const handleLeave = useCallback(() => {
    setIsMobileDrawerOpen(false);
    setIsInfoOpen(false);
    setSearchQuery("");
    setPendingInsert(null);
    leaveRoom();
  }, [leaveRoom]);

  // Tekan Escape untuk mengosongkan pencarian saat tidak ada modal/drawer terbuka.
  useEffect(() => {
    if (!normalizedQuery || isInfoOpen || isMobileDrawerOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSearchQuery("");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [normalizedQuery, isInfoOpen, isMobileDrawerOpen]);

  if (currentUser === null) {
    return (
      <JoinModal
        defaultUsername={savedUsername}
        error={joinError}
        isJoining={isJoining}
        connectionStatus={connectionStatus}
        onJoin={joinRoom}
      />
    );
  }

  return (
    <div className="flex h-dvh w-full items-center justify-center overflow-hidden p-0 md:p-4 lg:p-6">
      <div className="flex h-full w-full max-w-[1380px] flex-col overflow-hidden bg-paper-base md:rounded-[28px] md:border-2 md:border-ink md:shadow-[0_14px_40px_rgba(20,20,20,0.08)]">
        {/* Strip aksen biru langit di bagian paling atas frame (gaya SwiftDocs) */}
        <div className="flex h-7 shrink-0 items-center justify-between border-b-[1.5px] border-ink bg-sky px-4 font-mono text-[10px] font-semibold text-ink sm:h-8 sm:px-5">
          <span className="tracking-tight">webchat-dummy by xeesega.</span>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline">{users.length} online</span>
            <span className="tracking-wider">
              {STRIP_STATUS_LABEL[connectionStatus]}
            </span>
          </div>
        </div>

        {/* Workspace utama di dalam frame */}
        <div className="flex min-h-0 flex-1 gap-3 p-2 sm:p-3">
          <NavRail
            onlineCount={users.length}
            isUsersOpen={isDesktopUsersOpen}
            isInfoOpen={isInfoOpen}
            onFocusChat={handleFocusChat}
            onToggleUsers={toggleDesktopUsers}
            onToggleInfo={toggleInfo}
            onLeave={handleLeave}
          />

          <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
            <ChatHeader
              currentUser={currentUser}
              onlineCount={users.length}
              connectionStatus={connectionStatus}
              searchQuery={searchQuery}
              matchCount={matchCount}
              onSearchChange={setSearchQuery}
              onToggleUsers={toggleMobileDrawer}
              onOpenInfo={openInfo}
            />

            <main className="relative flex min-h-0 flex-1 overflow-hidden rounded-2xl border-[1.5px] border-ink bg-paper-card sm:rounded-[22px]">
              <OnlineSidebar
                users={filteredUsers}
                totalCount={users.length}
                currentUserId={currentUser.id}
                typingUsers={typingUsers}
                searchQuery={searchQuery}
                isDesktopOpen={isDesktopUsersOpen}
                isMobileOpen={isMobileDrawerOpen}
                onCloseMobile={closeMobileDrawer}
                onMentionUser={handleMentionUser}
              />

              <section
                aria-label="Area percakapan"
                className="flex min-h-0 min-w-0 flex-1 flex-col"
              >
                <MessageList
                  feed={filteredFeed}
                  totalMessages={totalMessages}
                  onlineCount={users.length}
                  currentUserId={currentUser.id}
                  currentUsername={currentUser.username}
                  searchQuery={searchQuery}
                  onClearSearch={handleClearSearch}
                  onOpenInfo={openInfo}
                />
                <TypingIndicator typingUsers={typingUsers} />
                <MessageComposer
                  disabled={connectionStatus === "disconnected"}
                  isSending={isSending}
                  error={composerError}
                  pendingInsert={pendingInsert}
                  focusSignal={focusSignal}
                  onSend={sendMessage}
                  onTyping={notifyTyping}
                  onStopTyping={stopTyping}
                />
              </section>
            </main>
          </div>
        </div>
      </div>

      <RoomInfoModal
        isOpen={isInfoOpen}
        onlineCount={users.length}
        messageCount={totalMessages}
        connectionStatus={connectionStatus}
        currentUsername={currentUser.username}
        onClose={closeInfo}
        onLeave={handleLeave}
      />
    </div>
  );
}
