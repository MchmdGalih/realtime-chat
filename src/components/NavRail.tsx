'use client';

export interface NavRailProps {
  onlineCount: number;
  isUsersOpen: boolean;
  isInfoOpen: boolean;
  onFocusChat: () => void;
  onToggleUsers: () => void;
  onToggleInfo: () => void;
  onLeave: () => void;
}

export function NavRail({
  onlineCount,
  isUsersOpen,
  isInfoOpen,
  onFocusChat,
  onToggleUsers,
  onToggleInfo,
  onLeave,
}: NavRailProps) {
  const isChatActive = !isInfoOpen;

  return (
    <nav
      aria-label="Navigasi utama"
      className="hidden w-[68px] shrink-0 flex-col items-center justify-between rounded-full border-[1.5px] border-ink bg-paper-card px-2 py-3 md:flex"
    >
      <div className="flex w-full flex-col items-center gap-2">
        <button
          type="button"
          onClick={onFocusChat}
          aria-label="Fokus ke percakapan"
          aria-pressed={isChatActive}
          className="group flex w-full flex-col items-center gap-1 rounded-2xl py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <span
            className={`flex h-10 w-10 items-center justify-center rounded-full border-[1.5px] transition ${
              isChatActive
                ? 'border-ink bg-ink text-white'
                : 'border-transparent bg-transparent text-ink-muted group-hover:border-ink/25 group-hover:bg-paper-base group-hover:text-ink'
            }`}
          >
            <svg
              aria-hidden="true"
              className="h-[18px] w-[18px]"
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
          </span>
          <span
            className={`font-mono text-[10px] leading-none ${
              isChatActive ? 'font-semibold text-ink' : 'text-ink-muted'
            }`}
          >
            Chat
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleUsers}
          aria-label={
            isUsersOpen
              ? 'Sembunyikan daftar pengguna online'
              : 'Tampilkan daftar pengguna online'
          }
          aria-pressed={isUsersOpen}
          className="group relative flex w-full flex-col items-center gap-1 rounded-2xl py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <span
            className={`relative flex h-10 w-10 items-center justify-center rounded-full border-[1.5px] transition ${
              isUsersOpen
                ? 'border-ink bg-sky text-ink'
                : 'border-transparent bg-transparent text-ink-muted group-hover:border-ink/25 group-hover:bg-paper-base group-hover:text-ink'
            }`}
          >
            <svg
              aria-hidden="true"
              className="h-[18px] w-[18px]"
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
            <span className="absolute -top-1 -right-1 flex min-w-[18px] items-center justify-center rounded-full border-[1.5px] border-ink bg-butter px-1 font-mono text-[9px] font-semibold leading-[14px] text-ink">
              {onlineCount}
            </span>
          </span>
          <span
            className={`font-mono text-[10px] leading-none ${
              isUsersOpen ? 'font-semibold text-ink' : 'text-ink-muted'
            }`}
          >
            Online
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleInfo}
          aria-label="Informasi room dan pintasan"
          aria-pressed={isInfoOpen}
          className="group flex w-full flex-col items-center gap-1 rounded-2xl py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <span
            className={`flex h-10 w-10 items-center justify-center rounded-full border-[1.5px] transition ${
              isInfoOpen
                ? 'border-ink bg-butter text-ink'
                : 'border-transparent bg-transparent text-ink-muted group-hover:border-ink/25 group-hover:bg-paper-base group-hover:text-ink'
            }`}
          >
            <svg
              aria-hidden="true"
              className="h-[18px] w-[18px]"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </span>
          <span
            className={`font-mono text-[10px] leading-none ${
              isInfoOpen ? 'font-semibold text-ink' : 'text-ink-muted'
            }`}
          >
            Info
          </span>
        </button>
      </div>

      <div className="flex w-full flex-col items-center border-t border-ink/15 pt-2.5">
        <button
          type="button"
          onClick={onLeave}
          aria-label="Keluar atau ganti nama"
          className="group flex w-full flex-col items-center gap-1 rounded-2xl py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full border-[1.5px] border-transparent text-ink-muted transition group-hover:border-ink group-hover:bg-[#FEE2E2] group-hover:text-ink">
            <svg
              aria-hidden="true"
              className="h-[18px] w-[18px]"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
              />
            </svg>
          </span>
          <span className="font-mono text-[10px] leading-none text-ink-muted group-hover:text-ink">
            Keluar
          </span>
        </button>
      </div>
    </nav>
  );
}
