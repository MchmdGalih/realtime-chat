'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { getSocket } from '@/lib/socket';
import {
  MAX_MESSAGE_LEN,
  MAX_USERNAME_LEN,
  MIN_USERNAME_LEN,
  type ChatFeedItem,
  type ChatMessage,
  type ChatUser,
  type ConnectionStatus,
  type JoinAckResponse,
  type MessageAckResponse,
  type SystemMessage,
  type TypingUser,
} from '@/types/chat';

const STORAGE_KEY = 'webchat:username';
const TYPING_DEBOUNCE_MS = 1500;
const ACK_TIMEOUT_MS = 5000;

const USERNAME_CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/g;
const MESSAGE_CONTROL_CHARS_RE = /[\u0000-\u0009\u000B-\u001F\u007F]/g;

function validateLocalUsername(raw: string):
  | { ok: true; value: string }
  | { ok: false; error: string } {
  const value = raw
    .replace(USERNAME_CONTROL_CHARS_RE, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (value.length === 0) {
    return { ok: false, error: 'Nama tampilan wajib diisi.' };
  }

  if (value.length < MIN_USERNAME_LEN) {
    return {
      ok: false,
      error: `Nama tampilan minimal ${MIN_USERNAME_LEN} karakter.`,
    };
  }

  if (value.length > MAX_USERNAME_LEN) {
    return {
      ok: false,
      error: `Nama tampilan maksimal ${MAX_USERNAME_LEN} karakter.`,
    };
  }

  return { ok: true, value };
}

function validateLocalMessage(raw: string):
  | { ok: true; value: string }
  | { ok: false; error: string } {
  const value = raw
    .replace(/\r\n|\r/g, '\n')
    .replace(MESSAGE_CONTROL_CHARS_RE, '')
    .trim();

  if (value.length === 0) {
    return { ok: false, error: 'Pesan tidak boleh kosong.' };
  }

  if (value.length > MAX_MESSAGE_LEN) {
    return {
      ok: false,
      error: `Pesan maksimal ${MAX_MESSAGE_LEN} karakter.`,
    };
  }

  return { ok: true, value };
}

function readSavedUsername(): string {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return '';
    }
    return stored
      .replace(USERNAME_CONTROL_CHARS_RE, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, MAX_USERNAME_LEN);
  } catch {
    return '';
  }
}

function writeSavedUsername(username: string): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, username);
  } catch {
    // Abaikan error penyimpanan (mis. private browsing / kuota penuh).
  }
}

export interface UseChatSocketReturn {
  connectionStatus: ConnectionStatus;
  currentUser: ChatUser | null;
  savedUsername: string;
  users: ChatUser[];
  feed: ChatFeedItem[];
  typingUsers: TypingUser[];
  joinError: string;
  composerError: string;
  isJoining: boolean;
  isSending: boolean;
  joinRoom: (rawUsername: string) => Promise<boolean>;
  leaveRoom: () => void;
  sendMessage: (rawText: string) => Promise<boolean>;
  notifyTyping: () => void;
  stopTyping: () => void;
  clearJoinError: () => void;
  clearComposerError: () => void;
}

export function useChatSocket(): UseChatSocketReturn {
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>('reconnecting');
  const [currentUser, setCurrentUser] = useState<ChatUser | null>(null);
  const [savedUsername, setSavedUsername] = useState<string>('');
  const [users, setUsers] = useState<ChatUser[]>([]);
  const [feed, setFeed] = useState<ChatFeedItem[]>([]);
  const [rawTypingUsers, setRawTypingUsers] = useState<TypingUser[]>([]);
  const [joinError, setJoinError] = useState<string>('');
  const [composerError, setComposerError] = useState<string>('');
  const [isJoining, setIsJoining] = useState<boolean>(false);
  const [isSending, setIsSending] = useState<boolean>(false);

  const socketRef = useRef<Socket | null>(null);
  const activeUsernameRef = useRef<string>('');
  const currentUserIdRef = useRef<string | null>(null);
  const isTypingRef = useRef<boolean>(false);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef<boolean>(false);

  const clearTypingTimer = useCallback(() => {
    if (typingTimerRef.current !== null) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
  }, []);

  const stopTyping = useCallback(() => {
    clearTypingTimer();
    if (!isTypingRef.current) {
      return;
    }
    isTypingRef.current = false;
    const socket = socketRef.current;
    if (socket?.connected) {
      socket.emit('typing:stop');
    }
  }, [clearTypingTimer]);

  const notifyTyping = useCallback(() => {
    if (!currentUserIdRef.current) {
      return;
    }
    const socket = socketRef.current;
    if (!socket?.connected) {
      return;
    }

    if (!isTypingRef.current) {
      isTypingRef.current = true;
      socket.emit('typing:start');
    }

    clearTypingTimer();
    typingTimerRef.current = setTimeout(() => {
      typingTimerRef.current = null;
      if (!isTypingRef.current) {
        return;
      }
      isTypingRef.current = false;
      const activeSocket = socketRef.current;
      if (activeSocket?.connected) {
        activeSocket.emit('typing:stop');
      }
    }, TYPING_DEBOUNCE_MS);
  }, [clearTypingTimer]);

  // Baca nama terakhir dari localStorage hanya di client untuk menghindari hydration mismatch.
  useEffect(() => {
    const stored = readSavedUsername();
    if (stored) {
      setSavedUsername(stored);
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    const socket = getSocket();
    socketRef.current = socket;
    const manager = socket.io;

    setConnectionStatus(socket.connected ? 'connected' : 'reconnecting');

    const handleConnect = () => {
      if (!isMountedRef.current) {
        return;
      }
      setConnectionStatus('connected');

      const activeUsername = activeUsernameRef.current;
      if (activeUsername) {
        socket.timeout(ACK_TIMEOUT_MS).emit(
          'user:join',
          { username: activeUsername },
          (err: Error | null, res?: JoinAckResponse) => {
            if (
              !isMountedRef.current ||
              activeUsernameRef.current !== activeUsername
            ) {
              return;
            }
            if (err) {
              setComposerError('Gagal menyambung ulang sesi chat.');
              return;
            }
            if (!res?.ok) {
              activeUsernameRef.current = '';
              currentUserIdRef.current = null;
              setCurrentUser(null);
              setJoinError(res?.error || 'Sesi chat tidak dapat dipulihkan.');
            }
          },
        );
      }
    };

    const handleDisconnect = () => {
      clearTypingTimer();
      isTypingRef.current = false;
      if (!isMountedRef.current) {
        return;
      }
      setConnectionStatus('disconnected');
    };

    const handleConnectError = () => {
      if (!isMountedRef.current) {
        return;
      }
      setConnectionStatus('reconnecting');
    };

    const handleReconnectAttempt = () => {
      if (!isMountedRef.current) {
        return;
      }
      setConnectionStatus('reconnecting');
    };

    const handleReconnectFailed = () => {
      if (!isMountedRef.current) {
        return;
      }
      setConnectionStatus('disconnected');
    };

    const handleUserJoined = (user: ChatUser) => {
      if (!isMountedRef.current) {
        return;
      }
      currentUserIdRef.current = user.id;
      activeUsernameRef.current = user.username;
      setCurrentUser(user);
      setJoinError('');
    };

    const handleChatHistory = (history: ChatMessage[]) => {
      if (!isMountedRef.current) {
        return;
      }
      setFeed(history.map((data) => ({ kind: 'message', data })));
    };

    const handleChatMessage = (message: ChatMessage) => {
      if (!isMountedRef.current) {
        return;
      }
      setFeed((prev) => {
        const exists = prev.some(
          (item) => item.kind === 'message' && item.data.id === message.id,
        );
        if (exists) {
          return prev;
        }
        return [...prev, { kind: 'message', data: message }];
      });
    };

    const handleChatSystem = (systemMessage: SystemMessage) => {
      if (!isMountedRef.current) {
        return;
      }
      setFeed((prev) => {
        const exists = prev.some(
          (item) => item.kind === 'system' && item.data.id === systemMessage.id,
        );
        if (exists) {
          return prev;
        }
        return [...prev, { kind: 'system', data: systemMessage }];
      });
    };

    const handleUsersUpdate = (nextUsers: ChatUser[]) => {
      if (!isMountedRef.current) {
        return;
      }
      setUsers(nextUsers);
    };

    const handleTypingUpdate = (nextTyping: TypingUser[]) => {
      if (!isMountedRef.current) {
        return;
      }
      setRawTypingUsers(nextTyping);
    };

    const handleChatError = (payload: { message?: string }) => {
      if (!isMountedRef.current) {
        return;
      }
      const message =
        typeof payload?.message === 'string' && payload.message.trim().length > 0
          ? payload.message
          : 'Terjadi kesalahan pada server chat.';

      if (currentUserIdRef.current) {
        setComposerError(message);
      } else {
        setJoinError(message);
      }
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);
    socket.on('user:joined', handleUserJoined);
    socket.on('chat:history', handleChatHistory);
    socket.on('chat:message', handleChatMessage);
    socket.on('chat:system', handleChatSystem);
    socket.on('users:update', handleUsersUpdate);
    socket.on('typing:update', handleTypingUpdate);
    socket.on('chat:error', handleChatError);
    manager.on('reconnect_attempt', handleReconnectAttempt);
    manager.on('reconnect_failed', handleReconnectFailed);

    if (!socket.connected) {
      socket.connect();
    }

    return () => {
      isMountedRef.current = false;
      clearTypingTimer();
      if (isTypingRef.current) {
        isTypingRef.current = false;
        if (socket.connected) {
          socket.emit('typing:stop');
        }
      }

      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
      socket.off('user:joined', handleUserJoined);
      socket.off('chat:history', handleChatHistory);
      socket.off('chat:message', handleChatMessage);
      socket.off('chat:system', handleChatSystem);
      socket.off('users:update', handleUsersUpdate);
      socket.off('typing:update', handleTypingUpdate);
      socket.off('chat:error', handleChatError);
      manager.off('reconnect_attempt', handleReconnectAttempt);
      manager.off('reconnect_failed', handleReconnectFailed);

      // Hindari memutus handshake yang masih berjalan saat siklus dev React Strict Mode.
      if (socket.connected) {
        socket.disconnect();
      }
    };
  }, [clearTypingTimer]);

  const joinRoom = useCallback(async (rawUsername: string): Promise<boolean> => {
    const validation = validateLocalUsername(rawUsername);
    if (!validation.ok) {
      setJoinError(validation.error);
      return false;
    }

    const socket = socketRef.current ?? getSocket();
    socketRef.current = socket;

    if (!socket.connected) {
      socket.connect();
      setJoinError('Sedang menghubungkan ke server. Silakan coba lagi sebentar.');
      return false;
    }

    setIsJoining(true);
    setJoinError('');

    return new Promise<boolean>((resolve) => {
      socket.timeout(ACK_TIMEOUT_MS).emit(
        'user:join',
        { username: validation.value },
        (err: Error | null, res?: JoinAckResponse) => {
          if (isMountedRef.current) {
            setIsJoining(false);
          }

          if (err) {
            if (isMountedRef.current) {
              setJoinError('Permintaan bergabung kehabisan waktu. Coba lagi.');
            }
            resolve(false);
            return;
          }

          if (!res?.ok) {
            if (isMountedRef.current) {
              setJoinError(res?.error || 'Gagal bergabung ke room chat.');
            }
            resolve(false);
            return;
          }

          activeUsernameRef.current = res.user.username;
          currentUserIdRef.current = res.user.id;
          writeSavedUsername(res.user.username);

          if (isMountedRef.current) {
            setSavedUsername(res.user.username);
            setCurrentUser(res.user);
            setJoinError('');
            setComposerError('');
          }

          resolve(true);
        },
      );
    });
  }, []);

  const leaveRoom = useCallback(() => {
    stopTyping();

    const socket = socketRef.current;
    if (socket?.connected) {
      socket.emit('user:leave');
    }

    activeUsernameRef.current = '';
    currentUserIdRef.current = null;
    setCurrentUser(null);
    setFeed([]);
    setRawTypingUsers([]);
    setJoinError('');
    setComposerError('');
    setIsJoining(false);
    setIsSending(false);
  }, [stopTyping]);

  const sendMessage = useCallback(
    async (rawText: string): Promise<boolean> => {
      if (!currentUserIdRef.current) {
        setComposerError('Silakan bergabung ke chat terlebih dahulu.');
        return false;
      }

      const validation = validateLocalMessage(rawText);
      if (!validation.ok) {
        setComposerError(validation.error);
        return false;
      }

      const socket = socketRef.current;
      if (!socket?.connected) {
        setComposerError('Koneksi terputus. Pesan belum dapat dikirim.');
        return false;
      }

      setIsSending(true);
      setComposerError('');

      return new Promise<boolean>((resolve) => {
        socket.timeout(ACK_TIMEOUT_MS).emit(
          'chat:message',
          { text: validation.value },
          (err: Error | null, res?: MessageAckResponse) => {
            if (isMountedRef.current) {
              setIsSending(false);
            }

            if (err) {
              if (isMountedRef.current) {
                setComposerError('Pesan gagal terkirim karena koneksi lambat.');
              }
              resolve(false);
              return;
            }

            if (!res?.ok) {
              if (isMountedRef.current) {
                setComposerError(res?.error || 'Gagal mengirim pesan.');
              }
              resolve(false);
              return;
            }

            stopTyping();
            if (isMountedRef.current) {
              setComposerError('');
            }
            resolve(true);
          },
        );
      });
    },
    [stopTyping],
  );

  const clearJoinError = useCallback(() => setJoinError(''), []);
  const clearComposerError = useCallback(() => setComposerError(''), []);

  const typingUsers = useMemo(
    () => rawTypingUsers.filter((user) => user.id !== currentUser?.id),
    [rawTypingUsers, currentUser?.id],
  );

  return {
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
    clearJoinError,
    clearComposerError,
  };
}
