'use client';

import { useEffect } from 'react';
import { MAX_MESSAGE_LEN, type ConnectionStatus } from '@/types/chat';

export interface RoomInfoModalProps {
  isOpen: boolean;
  onlineCount: number;
  messageCount: number;
  connectionStatus: ConnectionStatus;
  currentUsername: string;
  onClose: () => void;
  onLeave: () => void;
}

const STATUS_LABEL: Record<
  ConnectionStatus,
  { text: string; dotClass: string }
> = {
  connected: { text: 'Terhubung', dotClass: 'bg-online' },
  reconnecting: { text: 'Menghubungkan...', dotClass: 'bg-reconnecting animate-pulse' },
  disconnected: { text: 'Terputus', dotClass: 'bg-danger' },
};

export function RoomInfoModal({
  isOpen,
  onlineCount,
  messageCount,
  connectionStatus,
  currentUsername,
  onClose,
  onLeave,
}: RoomInfoModalProps) {
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const status = STATUS_LABEL[connectionStatus];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="room-info-title"
    >
      <div
        className="fixed inset-0 bg-ink/35 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <section className="relative z-10 w-full max-w-md overflow-hidden rounded-[24px] border-2 border-ink bg-paper-base shadow-[4px_4px_0_#141414]">
        <div className="flex items-center justify-between border-b-[1.5px] border-ink bg-sky px-5 py-2.5">
          <span className="font-mono text-[11px] font-semibold text-ink">
            info://room-publik
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup informasi room"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border-[1.5px] border-ink bg-paper-card text-ink transition hover:bg-butter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            <svg
              aria-hidden="true"
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div>
            <h2
              id="room-info-title"
              className="text-lg font-bold tracking-tight text-ink"
            >
              #publik — WebChat Publik
            </h2>
            <p className="mt-1 font-mono text-xs text-ink-muted">
              Masuk sebagai <span className="font-semibold text-ink">{currentUsername}</span>
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-2xl border-[1.5px] border-ink bg-paper-card p-3">
              <p className="font-mono text-[10px] uppercase tracking-wide text-ink-muted">
                Online
              </p>
              <p className="mt-1 text-lg font-bold text-ink">{onlineCount}</p>
            </div>
            <div className="rounded-2xl border-[1.5px] border-ink bg-paper-card p-3">
              <p className="font-mono text-[10px] uppercase tracking-wide text-ink-muted">
                Pesan
              </p>
              <p className="mt-1 text-lg font-bold text-ink">
                {messageCount}
                <span className="font-mono text-[11px] font-normal text-ink-muted">
                  /100
                </span>
              </p>
            </div>
            <div className="rounded-2xl border-[1.5px] border-ink bg-paper-card p-3">
              <p className="font-mono text-[10px] uppercase tracking-wide text-ink-muted">
                Koneksi
              </p>
              <p className="mt-1.5 flex items-center gap-1.5 font-mono text-[11px] font-semibold text-ink">
                <span className={`h-2 w-2 shrink-0 rounded-full border border-ink ${status.dotClass}`} />
                <span className="truncate">{status.text}</span>
              </p>
            </div>
          </div>

          <div className="rounded-2xl border-[1.5px] border-ink bg-paper-card p-3.5">
            <h3 className="text-xs font-bold uppercase tracking-wide text-ink">
              Pintasan &amp; Cara Pakai
            </h3>
            <ul className="mt-2 space-y-1.5 font-mono text-xs text-ink-muted">
              <li className="flex items-center justify-between gap-2">
                <span>Kirim pesan</span>
                <kbd className="rounded-md border border-ink bg-butter-soft px-1.5 py-0.5 text-[10px] font-semibold text-ink">
                  Enter
                </kbd>
              </li>
              <li className="flex items-center justify-between gap-2">
                <span>Baris baru</span>
                <kbd className="rounded-md border border-ink bg-butter-soft px-1.5 py-0.5 text-[10px] font-semibold text-ink">
                  Shift + Enter
                </kbd>
              </li>
              <li className="flex items-center justify-between gap-2">
                <span>Tutup modal / reset cari</span>
                <kbd className="rounded-md border border-ink bg-butter-soft px-1.5 py-0.5 text-[10px] font-semibold text-ink">
                  Esc
                </kbd>
              </li>
              <li className="flex items-center justify-between gap-2">
                <span>Mention pengguna lain</span>
                <span className="text-[11px] font-semibold text-ink">
                  Klik nama
                </span>
              </li>
            </ul>
          </div>

          <p className="rounded-xl border border-dashed border-ink/35 bg-butter-soft px-3 py-2 font-mono text-[11px] leading-relaxed text-ink">
            Riwayat chat disimpan sementara di memori server (maks. 100 pesan, batas {MAX_MESSAGE_LEN} karakter per pesan) dan otomatis terhapus saat server restart.
          </p>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-full border-[1.5px] border-ink bg-paper-card px-4 py-2 text-xs font-semibold text-ink transition hover:bg-butter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onLeave();
              }}
              className="flex-1 rounded-full border-[1.5px] border-ink bg-ink px-4 py-2 text-xs font-semibold text-white transition hover:bg-ink/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              Keluar / Ganti Nama
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
