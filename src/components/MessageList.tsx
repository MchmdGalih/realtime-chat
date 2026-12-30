'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import type { ChatFeedItem } from '@/types/chat';

export interface MessageListProps {
  feed: ChatFeedItem[];
  totalMessages: number;
  onlineCount: number;
  currentUserId: string | null;
  currentUsername: string;
  searchQuery: string;
  onClearSearch: () => void;
  onOpenInfo: () => void;
}

const NEAR_BOTTOM_THRESHOLD_PX = 120;

const timeFormatter = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

function formatLocalTime(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return '--:--';
  }
  return timeFormatter.format(date);
}

/**
 * Menyorot kata kunci pencarian dan @mention user sendiri memakai JSX murni (anti-XSS).
 */
function renderMessageText(
  text: string,
  searchQuery: string,
  currentUsername: string,
): ReactNode {
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const mentionToken = currentUsername.trim() ? `@${currentUsername.trim()}` : '';
  const normalizedMention = mentionToken.toLowerCase();

  if (!normalizedQuery && !normalizedMention) {
    return text;
  }

  const patterns: Array<{ value: string; kind: 'search' | 'mention' }> = [];
  if (normalizedQuery) {
    patterns.push({ value: normalizedQuery, kind: 'search' });
  }
  if (normalizedMention) {
    patterns.push({ value: normalizedMention, kind: 'mention' });
  }

  const lowerText = text.toLowerCase();
  const nodes: ReactNode[] = [];
  let cursor = 0;
  let keyIdx = 0;

  while (cursor < text.length) {
    let bestIndex = -1;
    let bestMatch: { value: string; kind: 'search' | 'mention' } | null = null;

    for (const pattern of patterns) {
      const idx = lowerText.indexOf(pattern.value, cursor);
      if (idx !== -1 && (bestIndex === -1 || idx < bestIndex)) {
        bestIndex = idx;
        bestMatch = pattern;
      }
    }

    if (bestIndex === -1 || !bestMatch) {
      nodes.push(text.slice(cursor));
      break;
    }

    if (bestIndex > cursor) {
      nodes.push(text.slice(cursor, bestIndex));
    }

    const matchedText = text.slice(bestIndex, bestIndex + bestMatch.value.length);
    if (bestMatch.kind === 'search') {
      nodes.push(
        <mark
          key={`hl-${keyIdx}`}
          className="rounded-[4px] bg-butter px-0.5 text-ink"
        >
          {matchedText}
        </mark>,
      );
    } else {
      nodes.push(
        <span
          key={`mn-${keyIdx}`}
          className="rounded-[4px] border border-ink/25 bg-butter-soft px-1 font-semibold text-ink"
        >
          {matchedText}
        </span>,
      );
    }

    cursor = bestIndex + bestMatch.value.length;
    keyIdx += 1;
  }

  return nodes;
}

export function MessageList({
  feed,
  totalMessages,
  onlineCount,
  currentUserId,
  currentUsername,
  searchQuery,
  onClearSearch,
  onOpenInfo,
}: MessageListProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isNearBottomRef = useRef<boolean>(true);
  const prevLengthRef = useRef<number>(0);
  const hasQuery = searchQuery.trim().length > 0;

  const handleScroll = () => {
    const el = containerRef.current;
    if (!el) {
      return;
    }
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    isNearBottomRef.current = distanceFromBottom <= NEAR_BOTTOM_THRESHOLD_PX;
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el || hasQuery) {
      return;
    }

    if (feed.length === 0) {
      prevLengthRef.current = 0;
      isNearBottomRef.current = true;
      return;
    }

    const isInitialLoad = prevLengthRef.current === 0 && feed.length > 0;
    const hasNewItems = feed.length > prevLengthRef.current;
    const lastItem = feed[feed.length - 1];
    const isOwnMessage =
      lastItem?.kind === 'message' && lastItem.data.socketId === currentUserId;

    if (hasNewItems && (isInitialLoad || isOwnMessage || isNearBottomRef.current)) {
      el.scrollTo({
        top: el.scrollHeight,
        behavior: isInitialLoad ? 'auto' : 'smooth',
      });
    }

    prevLengthRef.current = feed.length;
  }, [feed, currentUserId, hasQuery]);

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-paper-card">
      {/* Sub-header area percakapan bergaya SwiftDocs */}
      <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b-[1.5px] border-ink bg-paper-card px-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[1.5px] border-ink bg-sky font-mono text-sm font-bold text-ink"
          >
            #
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-bold tracking-tight text-ink sm:text-[15px]">
              Room Publik
            </h1>
            <p className="truncate font-mono text-[10px] text-ink-muted">
              {hasQuery
                ? `Filter aktif · "${searchQuery.trim()}"`
                : `${onlineCount} online · ${totalMessages}/100 riwayat`}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {hasQuery && (
            <button
              type="button"
              onClick={onClearSearch}
              className="rounded-full border-[1.5px] border-ink bg-paper-base px-2.5 py-1 font-mono text-[10px] font-semibold text-ink transition hover:bg-butter"
            >
              Reset
            </button>
          )}
          <button
            type="button"
            onClick={onOpenInfo}
            aria-label="Informasi dan pintasan room"
            title="Info room & pintasan"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border-[1.5px] border-ink bg-butter text-ink transition hover:bg-butter-soft active:translate-y-[1px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            <svg
              aria-hidden="true"
              className="h-4 w-4"
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <circle cx="12" cy="5" r="2" />
              <circle cx="12" cy="12" r="2" />
              <circle cx="12" cy="19" r="2" />
            </svg>
          </button>
        </div>
      </div>

      {/* Feed pesan */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 py-4 sm:px-6"
      >
        {feed.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-4 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border-[1.5px] border-ink bg-butter-soft text-ink">
              <svg
                aria-hidden="true"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                {hasQuery ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M7 8h10M7 12h6m-5 8l-4 1 1.3-3.9A8 8 0 1119 12a8 8 0 01-11 7.39z"
                  />
                )}
              </svg>
            </div>
            <p className="text-sm font-bold text-ink">
              {hasQuery
                ? 'Tidak ada pesan yang cocok'
                : 'Belum ada pesan di ruang ini'}
            </p>
            <p className="mt-1 max-w-xs font-mono text-[11px] leading-relaxed text-ink-muted">
              {hasQuery
                ? `Coba kata kunci lain selain "${searchQuery.trim()}".`
                : 'Jadilah yang pertama menyapa semua orang yang sedang online.'}
            </p>
            {hasQuery && (
              <button
                type="button"
                onClick={onClearSearch}
                className="mt-3 rounded-full border-[1.5px] border-ink bg-butter px-4 py-1.5 font-mono text-[11px] font-semibold text-ink transition hover:bg-butter-soft"
              >
                Tampilkan semua pesan
              </button>
            )}
          </div>
        ) : (
          <div className="mx-auto flex max-w-4xl flex-col gap-3.5">
            {feed.map((item) => {
              if (item.kind === 'system') {
                return (
                  <div
                    key={`sys-${item.data.id}`}
                    className="flex justify-center py-0.5"
                  >
                    <span className="rounded-full border border-dashed border-ink/35 bg-paper-base px-3 py-1 text-center font-mono text-[10px] text-ink-muted">
                      {item.data.text}
                    </span>
                  </div>
                );
              }

              const msg = item.data;
              const isOwn = msg.socketId === currentUserId;
              const timeLabel = formatLocalTime(msg.timestamp);
              const content = renderMessageText(
                msg.text,
                searchQuery,
                currentUsername,
              );

              if (isOwn) {
                return (
                  <div key={`msg-${msg.id}`} className="flex flex-col items-end">
                    <div className="max-w-[85%] rounded-2xl rounded-br-[4px] border-[1.5px] border-ink bg-sky-soft px-4 py-2.5 text-ink sm:max-w-[72%]">
                      <p className="whitespace-pre-wrap break-words font-mono text-[13px] leading-relaxed">
                        {content}
                      </p>
                    </div>
                    <span className="mt-1 px-1 font-mono text-[10px] text-ink-muted">
                      Anda · {timeLabel}
                    </span>
                  </div>
                );
              }

              return (
                <div key={`msg-${msg.id}`} className="flex flex-col items-start">
                  <div className="max-w-[85%] rounded-2xl rounded-bl-[4px] border-[1.5px] border-ink bg-paper-card px-4 py-2.5 text-ink sm:max-w-[72%]">
                    <p className="whitespace-pre-wrap break-words font-mono text-[13px] leading-relaxed">
                      {content}
                    </p>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 px-1 font-mono text-[10px] text-ink-muted">
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full border border-ink/40"
                      style={{ backgroundColor: msg.color }}
                    />
                    <span
                      className="max-w-[180px] truncate font-semibold"
                      style={{ color: msg.color }}
                    >
                      {msg.username}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{timeLabel}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
