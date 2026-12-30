'use client';

import { useEffect, useRef, useState } from 'react';
import type { ChatUser, ConnectionStatus } from '@/types/chat';

export interface ChatHeaderProps {
  currentUser: ChatUser;
  onlineCount: number;
  connectionStatus: ConnectionStatus;
  searchQuery: string;
  matchCount: number;
  onSearchChange: (value: string) => void;
  onToggleUsers: () => void;
  onOpenInfo: () => void;
}

const STATUS_META: Record<
  ConnectionStatus,
  { label: string; dotClass: string; chipClass: string }
> = {
  connected: {
    label: 'Terhubung',
    dotClass: 'bg-online',
    chipClass: 'bg-paper-card text-ink',
  },
  reconnecting: {
    label: 'Menghubungkan...',
    dotClass: 'bg-reconnecting animate-pulse',
    chipClass: 'bg-butter-soft text-ink',
  },
  disconnected: {
    label: 'Terputus',
    dotClass: 'bg-danger',
    chipClass: 'bg-[#FEE2E2] text-ink',
  },
};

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

export function ChatHeader({
  currentUser,
  onlineCount,
  connectionStatus,
  searchQuery,
  matchCount,
  onSearchChange,
  onToggleUsers,
  onOpenInfo,
}: ChatHeaderProps) {
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const mobileInputRef = useRef<HTMLInputElement | null>(null);
  const status = STATUS_META[connectionStatus];
  const hasQuery = searchQuery.trim().length > 0;

  useEffect(() => {
    if (isMobileSearchOpen) {
      mobileInputRef.current?.focus();
    }
  }, [isMobileSearchOpen]);

  return (
    <header className="shrink-0 bg-paper-base px-3 py-2.5 sm:px-4 sm:py-3">
      <div className="flex items-center justify-between gap-2.5 sm:gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleUsers}
            aria-label="Tampilkan daftar pengguna online"
            className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[1.5px] border-ink bg-paper-card text-ink transition hover:bg-sky focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink md:hidden"
          >
            <svg
              aria-hidden="true"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
            <span className="absolute -top-1 -right-1 flex min-w-[16px] items-center justify-center rounded-full border border-ink bg-butter px-1 font-mono text-[9px] font-semibold leading-[13px] text-ink">
              {onlineCount}
            </span>
          </button>

          <div className="relative shrink-0">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-full border-[1.5px] border-ink text-xs font-bold text-white sm:h-10 sm:w-10"
              style={{ backgroundColor: currentUser.color }}
            >
              {getInitials(currentUser.username)}
            </span>
            <span
              aria-hidden="true"
              className={`absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-[1.5px] border-ink ${status.dotClass}`}
            />
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-ink sm:text-[17px]">
              Halo, {currentUser.username}
            </p>
            <p className="truncate font-mono text-[10px] text-ink-muted sm:hidden">
              {status.label} · {onlineCount} online
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {/* Search pill kuning untuk tablet & desktop */}
          <div className="relative hidden items-center sm:flex">
            <input
              type="text"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Cari pesan / user..."
              aria-label="Cari pesan atau pengguna online"
              className="h-9 w-48 rounded-full border-[1.5px] border-ink bg-butter py-1.5 pr-16 pl-4 font-mono text-xs text-ink placeholder:text-ink/60 transition focus:w-60 focus:bg-butter-soft focus:outline-none focus:ring-2 focus:ring-ink/20 lg:w-64 lg:focus:w-72"
            />
            {hasQuery ? (
              <div className="absolute right-2.5 flex items-center gap-1">
                <span className="rounded-full bg-paper-card/85 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink">
                  {matchCount}
                </span>
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Hapus pencarian"
                  className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-ink bg-paper-card text-ink transition hover:bg-ink hover:text-white"
                >
                  <svg
                    aria-hidden="true"
                    className="h-3 w-3"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.5}
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ) : (
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute right-3.5 h-4 w-4 text-ink"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.2}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z"
                />
              </svg>
            )}
          </div>

          {/* Toggle search kuning di mobile */}
          <button
            type="button"
            onClick={() => setIsMobileSearchOpen((prev) => !prev)}
            aria-label="Cari pesan atau pengguna"
            aria-expanded={isMobileSearchOpen}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-full border-[1.5px] border-ink text-ink transition sm:hidden ${
              isMobileSearchOpen || hasQuery ? 'bg-butter' : 'bg-paper-card hover:bg-butter'
            }`}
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
                d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z"
              />
            </svg>
          </button>

          {/* Chip status koneksi / info cepat */}
          <button
            type="button"
            onClick={onOpenInfo}
            aria-label={`Status ${status.label}. Buka informasi room`}
            title={`Status: ${status.label} — klik untuk info room`}
            className={`inline-flex h-9 items-center gap-1.5 rounded-full border-[1.5px] border-ink px-2.5 font-mono text-[11px] font-semibold transition hover:bg-butter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${status.chipClass}`}
          >
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full border border-ink ${status.dotClass}`}
            />
            <span className="hidden lg:inline">{status.label}</span>
          </button>
        </div>
      </div>

      {/* Bar pencarian mobile yang bisa dibuka/tutup */}
      {isMobileSearchOpen && (
        <div className="relative mt-2.5 flex items-center sm:hidden">
          <input
            ref={mobileInputRef}
            type="text"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Cari pesan / user..."
            aria-label="Cari pesan atau pengguna online"
            className="h-9 w-full rounded-full border-[1.5px] border-ink bg-butter py-1.5 pr-20 pl-4 font-mono text-xs text-ink placeholder:text-ink/60 focus:bg-butter-soft focus:outline-none"
          />
          {hasQuery && (
            <div className="absolute right-2.5 flex items-center gap-1">
              <span className="rounded-full bg-paper-card px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink">
                {matchCount}
              </span>
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Hapus pencarian"
                className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-ink bg-paper-card text-ink"
              >
                <svg
                  aria-hidden="true"
                  className="h-3 w-3"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
