'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { MAX_MESSAGE_LEN } from '@/types/chat';

export interface ComposerInsertRequest {
  id: number;
  text: string;
}

export interface MessageComposerProps {
  disabled: boolean;
  isSending: boolean;
  error: string;
  pendingInsert?: ComposerInsertRequest | null;
  focusSignal?: number;
  onSend: (text: string) => void | Promise<boolean>;
  onTyping: () => void;
  onStopTyping: () => void;
}

const MAX_TEXTAREA_HEIGHT_PX = 140;
const COUNTER_THRESHOLD = 800;

const QUICK_EMOJIS = [
  '👋', '😊', '😂', '🥰', '😎', '🤔',
  '👍', '🙌', '👏', '🔥', '✨', '🎉',
  '❤️', '💯', '🙏', '👀', '😅', '😮',
  '😢', '🤝', '🚀', '☕', '📌', '✅',
];

export function MessageComposer({
  disabled,
  isSending,
  error,
  pendingInsert,
  focusSignal,
  onSend,
  onTyping,
  onStopTyping,
}: MessageComposerProps) {
  const [text, setText] = useState('');
  const [isEmojiOpen, setIsEmojiOpen] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const emojiWrapperRef = useRef<HTMLDivElement | null>(null);
  const lastInsertIdRef = useRef<number | null>(null);

  const resizeTextarea = (el: HTMLTextAreaElement) => {
    el.style.height = 'auto';
    const nextHeight = Math.min(el.scrollHeight, MAX_TEXTAREA_HEIGHT_PX);
    el.style.height = `${nextHeight}px`;
    el.style.overflowY =
      el.scrollHeight > MAX_TEXTAREA_HEIGHT_PX ? 'auto' : 'hidden';
  };

  const insertAtCursor = useCallback(
    (snippet: string) => {
      if (disabled) {
        return;
      }

      const el = textareaRef.current;
      setText((prev) => {
        const start = el?.selectionStart ?? prev.length;
        const end = el?.selectionEnd ?? prev.length;
        const before = prev.slice(0, start);
        const after = prev.slice(end);
        const nextValue = `${before}${snippet}${after}`.slice(0, MAX_MESSAGE_LEN);

        requestAnimationFrame(() => {
          const target = textareaRef.current;
          if (target) {
            const nextCursor = Math.min(start + snippet.length, nextValue.length);
            target.focus();
            target.setSelectionRange(nextCursor, nextCursor);
            resizeTextarea(target);
          }
        });

        return nextValue;
      });

      onTyping();
    },
    [disabled, onTyping],
  );

  // Sisipkan teks (@mention) saat user mengklik pengguna lain di OnlineSidebar.
  useEffect(() => {
    if (!pendingInsert || lastInsertIdRef.current === pendingInsert.id) {
      return;
    }
    lastInsertIdRef.current = pendingInsert.id;
    insertAtCursor(pendingInsert.text);
  }, [pendingInsert, insertAtCursor]);

  // Fokuskan composer ketika user memilih item Chat di NavRail.
  useEffect(() => {
    if (!focusSignal) {
      return;
    }
    textareaRef.current?.focus();
  }, [focusSignal]);

  // Tutup popover emoji saat klik di luar atau tekan Escape.
  useEffect(() => {
    if (!isEmojiOpen) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (
        emojiWrapperRef.current &&
        !emojiWrapperRef.current.contains(event.target as Node)
      ) {
        setIsEmojiOpen(false);
      }
    };

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setIsEmojiOpen(false);
        textareaRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isEmojiOpen]);

  const resetTextarea = () => {
    setText('');
    const el = textareaRef.current;
    if (el) {
      el.style.height = 'auto';
      el.style.overflowY = 'hidden';
    }
  };

  const submitMessage = async () => {
    if (disabled || isSending || text.trim().length === 0) {
      return;
    }

    setIsEmojiOpen(false);
    const result = await onSend(text);
    if (result !== false) {
      resetTextarea();
      onStopTyping();
      requestAnimationFrame(() => {
        textareaRef.current?.focus();
      });
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitMessage();
  };

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    const nextValue = event.target.value;
    setText(nextValue);
    resizeTextarea(event.target);

    if (nextValue.trim().length > 0) {
      onTyping();
    } else {
      onStopTyping();
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key === 'Enter' &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      void submitMessage();
    }
  };

  const showCounter = text.length >= COUNTER_THRESHOLD;
  const counterToneClass =
    text.length >= MAX_MESSAGE_LEN
      ? 'font-semibold text-danger'
      : text.length >= 950
        ? 'font-semibold text-[#B45309]'
        : 'text-ink-muted';
  const canSend = !disabled && !isSending && text.trim().length > 0;

  return (
    <footer className="shrink-0 border-t-[1.5px] border-ink bg-paper-card px-3 py-3 sm:px-5">
      <div className="mx-auto max-w-4xl">
        {error && (
          <p
            role="alert"
            className="mb-2 rounded-2xl border-[1.5px] border-ink bg-[#FEE2E2] px-3.5 py-1.5 font-mono text-xs font-medium text-ink"
          >
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="flex items-end gap-2.5">
          <div className="relative flex flex-1 items-end rounded-[28px] border-[1.5px] border-ink bg-paper-base pl-4 pr-1.5 transition focus-within:bg-white focus-within:ring-2 focus-within:ring-sky">
            <textarea
              ref={textareaRef}
              value={text}
              onChange={handleChange}
              onKeyDown={handleKeyDown}
              rows={1}
              maxLength={MAX_MESSAGE_LEN}
              disabled={disabled || isSending}
              placeholder={
                disabled
                  ? 'Menunggu koneksi ke server...'
                  : 'Tulis pesan...'
              }
              aria-label="Tulis pesan"
              className="max-h-[140px] flex-1 resize-none overflow-hidden bg-transparent py-2.5 pr-2 font-mono text-[13px] leading-5 text-ink placeholder:text-ink-subtle focus:outline-none disabled:cursor-not-allowed disabled:text-ink-subtle"
            />

            <div ref={emojiWrapperRef} className="relative mb-1.5 shrink-0">
              <button
                type="button"
                disabled={disabled || isSending}
                onClick={() => setIsEmojiOpen((prev) => !prev)}
                aria-label="Pilih emoji"
                aria-expanded={isEmojiOpen}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-40 ${
                  isEmojiOpen
                    ? 'border-ink bg-butter text-ink'
                    : 'border-transparent text-ink-muted hover:border-ink/30 hover:bg-butter-soft hover:text-ink'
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
                  <circle cx="12" cy="12" r="9" />
                  <path strokeLinecap="round" d="M8.5 14.5c.8 1.3 2.1 2 3.5 2s2.7-.7 3.5-2" />
                  <circle cx="9" cy="10" r="1" fill="currentColor" stroke="none" />
                  <circle cx="15" cy="10" r="1" fill="currentColor" stroke="none" />
                </svg>
              </button>

              {isEmojiOpen && (
                <div
                  role="dialog"
                  aria-label="Pilih emoji cepat"
                  className="absolute right-0 bottom-11 z-30 w-56 rounded-2xl border-[1.5px] border-ink bg-paper-card p-2.5 shadow-[3px_3px_0_#141414]"
                >
                  <p className="mb-1.5 px-1 font-mono text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                    Emoji cepat
                  </p>
                  <div className="grid grid-cols-6 gap-1">
                    {QUICK_EMOJIS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => {
                          insertAtCursor(emoji);
                          setIsEmojiOpen(false);
                        }}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-base transition hover:bg-butter-soft focus-visible:outline-2 focus-visible:outline-ink"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={!canSend}
            aria-label={isSending ? 'Mengirim pesan' : 'Kirim pesan'}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-[1.5px] border-ink bg-ink text-white transition hover:bg-ink/85 active:translate-y-[1px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:border-ink/30 disabled:bg-ink/25 disabled:text-white/80"
          >
            {isSending ? (
              <span
                aria-hidden="true"
                className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
              />
            ) : (
              <svg
                aria-hidden="true"
                className="h-[18px] w-[18px] translate-x-[1px]"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.2}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"
                />
              </svg>
            )}
          </button>
        </form>

        <div className="mt-1.5 flex items-center justify-between gap-2 px-1 font-mono text-[10px] text-ink-muted">
          <span>Enter kirim · Shift+Enter baris baru</span>
          {showCounter && (
            <span className={counterToneClass}>
              {text.length}/{MAX_MESSAGE_LEN}
            </span>
          )}
        </div>
      </div>
    </footer>
  );
}
