"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { MAX_USERNAME_LEN, type ConnectionStatus } from "@/types/chat";

export interface JoinModalProps {
  defaultUsername: string;
  error: string;
  isJoining: boolean;
  connectionStatus: ConnectionStatus;
  onJoin: (username: string) => void | Promise<boolean>;
}

const STATUS_META: Record<
  ConnectionStatus,
  { label: string; dotClass: string; chipClass: string }
> = {
  connected: {
    label: "Terhubung",
    dotClass: "bg-online",
    chipClass: "bg-paper-card text-ink",
  },
  reconnecting: {
    label: "Menghubungkan...",
    dotClass: "bg-reconnecting animate-pulse",
    chipClass: "bg-butter-soft text-ink",
  },
  disconnected: {
    label: "Terputus",
    dotClass: "bg-danger",
    chipClass: "bg-[#FEE2E2] text-ink",
  },
};

export function JoinModal({
  defaultUsername,
  error,
  isJoining,
  connectionStatus,
  onJoin,
}: JoinModalProps) {
  const [username, setUsername] = useState(defaultUsername);
  const hasEditedRef = useRef(false);

  // Sinkronkan nilai awal dari localStorage hanya jika user belum mengetik manual.
  useEffect(() => {
    if (!hasEditedRef.current && defaultUsername) {
      setUsername(defaultUsername);
    }
  }, [defaultUsername]);

  const statusMeta = STATUS_META[connectionStatus];

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isJoining) {
      return;
    }
    void onJoin(username);
  };

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-8">
      <section className="w-full max-w-md overflow-hidden rounded-[28px] border-2 border-ink bg-paper-base shadow-[4px_4px_0_#141414]">
        <div className="flex items-center justify-between border-b-[1.5px] border-ink bg-sky px-5 py-2.5">
          <span className="font-mono text-[11px] font-semibold tracking-tight text-ink">
            webchat-dummy by xeesega.
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border border-ink px-2.5 py-0.5 font-mono text-[10px] font-semibold ${statusMeta.chipClass}`}
          >
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full border border-ink ${statusMeta.dotClass}`}
            />
            {statusMeta.label}
          </span>
        </div>

        <div className="p-6 sm:p-8">
          <div className="mb-6">
            <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-ink bg-butter text-ink shadow-[2px_2px_0_#141414]">
              <svg
                aria-hidden="true"
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M7 8h10M7 12h6m-5 8l-4 1 1.3-3.9A8 8 0 1119 12a8 8 0 01-11 7.39z"
                />
              </svg>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-[26px]">
              WebChat Publik
            </h1>
            <p className="mt-1.5 font-mono text-xs leading-relaxed text-ink-muted">
              Masukkan nama tampilan untuk langsung bergabung ke room publik
              secara real-time tanpa login.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="join-username"
                className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-wide text-ink"
              >
                Nama tampilan
              </label>
              <input
                id="join-username"
                name="username"
                type="text"
                value={username}
                onChange={(event) => {
                  hasEditedRef.current = true;
                  setUsername(event.target.value);
                }}
                maxLength={MAX_USERNAME_LEN}
                autoFocus
                autoComplete="off"
                placeholder="Contoh: Budi"
                disabled={isJoining}
                aria-invalid={error ? true : undefined}
                aria-describedby={
                  error ? "join-username-error" : "join-username-hint"
                }
                className="w-full rounded-full border-[1.5px] border-ink bg-paper-card px-5 py-3 font-mono text-sm text-ink placeholder:text-ink-subtle transition focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky disabled:cursor-not-allowed disabled:bg-paper-outer disabled:text-ink-subtle"
              />
              <p
                id="join-username-hint"
                className="mt-2 font-mono text-[11px] text-ink-muted"
              >
                Panjang 2–{MAX_USERNAME_LEN} karakter · nama yang sama
                diperbolehkan.
              </p>
              {error && (
                <p
                  id="join-username-error"
                  role="alert"
                  className="mt-2.5 rounded-2xl border-[1.5px] border-ink bg-[#FEE2E2] px-3.5 py-2 font-mono text-xs font-medium text-ink"
                >
                  {error}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isJoining}
              className="flex w-full items-center justify-center gap-2 rounded-full border-[1.5px] border-ink bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:bg-ink/90 active:translate-y-[1px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:bg-ink/45"
            >
              <span>{isJoining ? "Menghubungkan..." : "Masuk Chat"}</span>
              {!isJoining && (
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
                    d="M5 12h14m-6-6l6 6-6 6"
                  />
                </svg>
              )}
            </button>
          </form>

          <div className="mt-5 flex items-center justify-between border-t border-dashed border-ink/20 pt-3.5 font-mono text-[10px] text-ink-muted">
            <span>1 room publik · tanpa database</span>
            <span>maks. 100 pesan</span>
          </div>
        </div>
      </section>
    </main>
  );
}
