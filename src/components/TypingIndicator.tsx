'use client';

import type { TypingUser } from '@/types/chat';

export interface TypingIndicatorProps {
  typingUsers: TypingUser[];
}

function formatTypingText(users: TypingUser[]): string {
  if (users.length === 0) {
    return '';
  }
  if (users.length === 1) {
    return `${users[0].username} sedang mengetik...`;
  }
  if (users.length === 2) {
    return `${users[0].username} dan ${users[1].username} sedang mengetik...`;
  }
  const remaining = users.length - 2;
  return `${users[0].username}, ${users[1].username}, dan ${remaining} lainnya sedang mengetik...`;
}

export function TypingIndicator({ typingUsers }: TypingIndicatorProps) {
  const label = formatTypingText(typingUsers);

  return (
    <div
      aria-live="polite"
      className="flex h-7 shrink-0 items-center bg-paper-card px-4 font-mono text-[11px] text-ink-muted sm:px-6"
    >
      <div className="mx-auto flex w-full max-w-4xl items-center gap-2">
        {label && (
          <>
            <span aria-hidden="true" className="inline-flex items-center gap-0.5">
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink [animation-delay:-0.2s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink [animation-delay:-0.1s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink" />
            </span>
            <span className="truncate">{label}</span>
          </>
        )}
      </div>
    </div>
  );
}
