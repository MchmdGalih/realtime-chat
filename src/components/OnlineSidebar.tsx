'use client';

import { useEffect } from 'react';
import type { ChatUser, TypingUser } from '@/types/chat';

export interface OnlineSidebarProps {
  users: ChatUser[];
  totalCount: number;
  currentUserId: string | null;
  typingUsers: TypingUser[];
  searchQuery: string;
  isDesktopOpen: boolean;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  onMentionUser: (username: string) => void;
}

const joinTimeFormatter = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

function formatJoinTime(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return '--:--';
  }
  return joinTimeFormatter.format(date);
}

function getInitials(username: string): string {
  const parts = username.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return '?';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function OnlineSidebar({
  users,
  totalCount,
  currentUserId,
  typingUsers,
  searchQuery,
  isDesktopOpen,
  isMobileOpen,
  onCloseMobile,
  onMentionUser,
}: OnlineSidebarProps) {
  useEffect(() => {
    if (!isMobileOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseMobile();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMobileOpen, onCloseMobile]);

  const typingIds = new Set(typingUsers.map((user) => user.id));
  const hasQuery = searchQuery.trim().length > 0;

  const userList = (
    <div className="flex h-full flex-col bg-paper-card">
      <div className="flex h-14 shrink-0 items-center justify-between border-b-[1.5px] border-ink px-4">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-bold tracking-tight text-ink">
            Online
          </h2>
          <p className="truncate font-mono text-[10px] text-ink-muted">
            {hasQuery
              ? `${users.length} dari ${totalCount} cocok`
              : `${totalCount} aktif sekarang`}
          </p>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup daftar pengguna"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border-[1.5px] border-ink bg-paper-card text-ink transition hover:bg-butter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink md:hidden"
        >
          <svg
            aria-hidden="true"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.2}
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      </div>

      <ul className="flex-1 divide-y divide-ink/10 overflow-y-auto">
        {users.length === 0 ? (
          <li className="px-4 py-8 text-center font-mono text-[11px] text-ink-muted">
            {hasQuery
              ? 'Tidak ada pengguna yang cocok dengan pencarian.'
              : 'Belum ada pengguna lain online.'}
          </li>
        ) : (
          users.map((user) => {
            const isSelf = user.id === currentUserId;
            const isTyping = typingIds.has(user.id);
            const isHighlighted = isTyping || isSelf;
            const subtitle = isTyping
              ? 'Sedang mengetik...'
              : isSelf
                ? '(Anda) di room ini'
                : 'Klik untuk @mention';

            return (
              <li key={user.id}>
                <button
                  type="button"
                  disabled={isSelf}
                  onClick={() => {
                    if (!isSelf) {
                      onMentionUser(user.username);
                      onCloseMobile();
                    }
                  }}
                  className={`flex w-full items-center gap-2.5 px-3.5 py-3 text-left transition focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink ${
                    isHighlighted
                      ? 'bg-sky/75'
                      : 'bg-paper-card hover:bg-butter-soft/70'
                  } ${isSelf ? 'cursor-default' : 'cursor-pointer'}`}
                >
                  <span className="relative shrink-0">
                    <span
                      aria-hidden="true"
                      className="flex h-9 w-9 items-center justify-center rounded-full border-[1.5px] border-ink text-xs font-bold text-white"
                      style={{ backgroundColor: user.color }}
                    >
                      {getInitials(user.username)}
                    </span>
                    <span
                      aria-hidden="true"
                      className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-[1.5px] border-ink bg-online"
                    />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-[13px] font-bold text-ink">
                        {user.username}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-ink-muted">
                        {formatJoinTime(user.joinedAt)}
                      </span>
                    </span>
                    <span
                      className={`mt-0.5 block truncate font-mono text-[10px] ${
                        isTyping ? 'font-semibold text-ink' : 'text-ink-muted'
                      }`}
                    >
                      {subtitle}
                    </span>
                  </span>
                </button>
              </li>
            );
          })
        )}
      </ul>

      <div className="border-t border-dashed border-ink/20 bg-paper-base px-3.5 py-2 font-mono text-[10px] text-ink-muted">
        Klik nama lain untuk @mention cepat.
      </div>
    </div>
  );

  return (
    <>
      {/* Sidebar desktop di dalam split pane */}
      {isDesktopOpen && (
        <aside className="hidden w-56 shrink-0 border-r-[1.5px] border-ink md:block lg:w-64">
          {userList}
        </aside>
      )}

      {/* Drawer mobile (< md) */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 flex md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Daftar pengguna online"
        >
          <div
            className="fixed inset-0 bg-ink/35 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[84vw] flex-col border-r-2 border-ink bg-paper-card shadow-[4px_0_0_#141414]">
            {userList}
          </aside>
        </div>
      )}
    </>
  );
}
