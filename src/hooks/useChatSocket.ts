'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type Pusher from 'pusher-js';
import type { PresenceChannel } from 'pusher-js';
import { createPusherClient, PUSHER_CHANNEL_NAME } from '@/lib/socket';
import {
  MAX_MESSAGE_LEN,
  MAX_USERNAME_LEN,
  MIN_USERNAME_LEN,
  type ChatFeedItem,
  type ChatMessage,
  type ChatUser,
  type ConnectionStatus,
  type MessageAckResponse,
  type TypingUser,
} from '@/types/chat';

const STORAGE_KEY = 'webchat:username';
const TYPING_DEBOUNCE_MS = 1500;

const USERNAME_CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/g;
const MESSAGE_CONTROL_CHARS_RE = /[\u0000-\u0009\u000B-\u001F\u007F]/g;

interface PresenceMemberInfo {
  username: string;
  color: string;
  joinedAt: string;
}

interface PresenceMembers {
  each: (cb: (member: { id: string; info: PresenceMemberInfo }) => void) => void;
  me?: { id: string; info: PresenceMemberInfo };
}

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

function createClientId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `user-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function membersToUsers(members: PresenceMembers): ChatUser[] {
  const list: ChatUser[] = [];
  members.each((member) => {
    list.push({
      id: member.id,
      username: member.info.username,
      color: member.info.color,
      joinedAt: member.info.joinedAt,
    });
  });
  return list;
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
    useState<ConnectionStatus>('connected');
  const [currentUser, setCurrentUser] = useState<ChatUser | null>(null);
  const [savedUsername, setSavedUsername] = useState<string>('');
  const [users, setUsers] = useState<ChatUser[]>([]);
  const [feed, setFeed] = useState<ChatFeedItem[]>([]);
  const [rawTypingUsers, setRawTypingUsers] = useState<TypingUser[]>([]);
  const [joinError, setJoinError] = useState<string>('');
  const [composerError, setComposerError] = useState<string>('');
  const [isJoining, setIsJoining] = useState<boolean>(false);
  const [isSending, setIsSending] = useState<boolean>(false);

  const pusherRef = useRef<Pusher | null>(null);
  const channelRef = useRef<PresenceChannel | null>(null);
  const currentUserRef = useRef<ChatUser | null>(null);
  const isTypingRef = useRef<boolean>(false);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef<boolean>(false);

  const clearTypingTimer = useCallback(() => {
    if (typingTimerRef.current !== null) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
  }, []);

  const postChatAction = useCallback(
    async (payload: Record<string, unknown>) => {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return response.json();
    },
    [],
  );

  const stopTyping = useCallback(() => {
    clearTypingTimer();
    if (!isTypingRef.current) {
      return;
    }
    isTypingRef.current = false;
    const user = currentUserRef.current;
    if (user) {
      void postChatAction({
        action: 'typing:stop',
        userId: user.id,
        username: user.username,
      }).catch(() => {});
    }
  }, [clearTypingTimer, postChatAction]);

  const notifyTyping = useCallback(() => {
    const user = currentUserRef.current;
    if (!user) {
      return;
    }

    if (!isTypingRef.current) {
      isTypingRef.current = true;
      void postChatAction({
        action: 'typing:start',
        userId: user.id,
        username: user.username,
      }).catch(() => {});
    }

    clearTypingTimer();
    typingTimerRef.current = setTimeout(() => {
      typingTimerRef.current = null;
      if (!isTypingRef.current) {
        return;
      }
      isTypingRef.current = false;
      const activeUser = currentUserRef.current;
      if (activeUser) {
        void postChatAction({
          action: 'typing:stop',
          userId: activeUser.id,
          username: activeUser.username,
        }).catch(() => {});
      }
    }, TYPING_DEBOUNCE_MS);
  }, [clearTypingTimer, postChatAction]);

  const disconnectPusher = useCallback(() => {
    clearTypingTimer();
    isTypingRef.current = false;
    if (channelRef.current) {
      channelRef.current.unbind_all();
      channelRef.current = null;
    }
    if (pusherRef.current) {
      pusherRef.current.unsubscribe(PUSHER_CHANNEL_NAME);
      pusherRef.current.disconnect();
      pusherRef.current = null;
    }
  }, [clearTypingTimer]);

  useEffect(() => {
    isMountedRef.current = true;
    const stored = readSavedUsername();
    if (stored) {
      setSavedUsername(stored);
    }

    return () => {
      isMountedRef.current = false;
      disconnectPusher();
    };
  }, [disconnectPusher]);

  const joinRoom = useCallback(
    async (rawUsername: string): Promise<boolean> => {
      const validation = validateLocalUsername(rawUsername);
      if (!validation.ok) {
        setJoinError(validation.error);
        return false;
      }

      disconnectPusher();
      setIsJoining(true);
      setJoinError('');
      setConnectionStatus('reconnecting');

      const userId = createClientId();

      let pusher: Pusher;
      try {
        pusher = createPusherClient({ username: validation.value, userId });
      } catch (err) {
        setIsJoining(false);
        setConnectionStatus('disconnected');
        setJoinError(
          err instanceof Error
            ? err.message
            : 'Konfigurasi Pusher belum tersedia.',
        );
        return false;
      }

      pusherRef.current = pusher;

      pusher.connection.bind('connected', () => {
        if (isMountedRef.current) {
          setConnectionStatus('connected');
        }
      });

      pusher.connection.bind('connecting', () => {
        if (isMountedRef.current) {
          setConnectionStatus('reconnecting');
        }
      });

      pusher.connection.bind('disconnected', () => {
        if (isMountedRef.current) {
          setConnectionStatus('disconnected');
        }
      });

      pusher.connection.bind('unavailable', () => {
        if (isMountedRef.current) {
          setConnectionStatus('disconnected');
        }
      });

      return new Promise<boolean>((resolve) => {
        const channel = pusher.subscribe(
          PUSHER_CHANNEL_NAME,
        ) as PresenceChannel;
        channelRef.current = channel;

        let settled = false;

        channel.bind('pusher:subscription_succeeded', (members: PresenceMembers) => {
          if (!isMountedRef.current) {
            return;
          }

          const me = members.me;
          const user: ChatUser = me
            ? {
                id: me.id,
                username: me.info.username,
                color: me.info.color,
                joinedAt: me.info.joinedAt,
              }
            : {
                id: userId,
                username: validation.value,
                color: '#2563EB',
                joinedAt: new Date().toISOString(),
              };

          currentUserRef.current = user;
          writeSavedUsername(user.username);
          setSavedUsername(user.username);
          setCurrentUser(user);
          setUsers(membersToUsers(members));
          setConnectionStatus('connected');
          setJoinError('');
          setComposerError('');
          setIsJoining(false);

          if (!settled) {
            settled = true;
            resolve(true);
          }
        });

        channel.bind('pusher:subscription_error', () => {
          if (!isMountedRef.current) {
            return;
          }
          setIsJoining(false);
          setConnectionStatus('disconnected');
          setJoinError('Gagal terhubung ke server Pusher. Periksa env variable.');
          if (!settled) {
            settled = true;
            resolve(false);
          }
        });

        channel.bind(
          'pusher:member_added',
          (member: { id: string; info: PresenceMemberInfo }) => {
            if (!isMountedRef.current) {
              return;
            }
            setUsers((prev) => {
              if (prev.some((u) => u.id === member.id)) {
                return prev;
              }
              return [
                ...prev,
                {
                  id: member.id,
                  username: member.info.username,
                  color: member.info.color,
                  joinedAt: member.info.joinedAt,
                },
              ];
            });
            setFeed((prev) => [
              ...prev,
              {
                kind: 'system',
                data: {
                  id: createClientId(),
                  text: `${member.info.username} bergabung ke chat`,
                  timestamp: new Date().toISOString(),
                },
              },
            ]);
          },
        );

        channel.bind(
          'pusher:member_removed',
          (member: { id: string; info: PresenceMemberInfo }) => {
            if (!isMountedRef.current) {
              return;
            }
            setUsers((prev) => prev.filter((u) => u.id !== member.id));
            setRawTypingUsers((prev) => prev.filter((u) => u.id !== member.id));
            setFeed((prev) => [
              ...prev,
              {
                kind: 'system',
                data: {
                  id: createClientId(),
                  text: `${member.info.username} keluar dari chat`,
                  timestamp: new Date().toISOString(),
                },
              },
            ]);
          },
        );

        channel.bind('chat:message', (message: ChatMessage) => {
          if (!isMountedRef.current) {
            return;
          }
          setRawTypingUsers((prev) =>
            prev.filter((u) => u.id !== message.socketId),
          );
          setFeed((prev) => {
            if (prev.some((item) => item.kind === 'message' && item.data.id === message.id)) {
              return prev;
            }
            return [...prev, { kind: 'message', data: message }];
          });
        });

        channel.bind('typing:start', (typingUser: TypingUser) => {
          if (!isMountedRef.current) {
            return;
          }
          setRawTypingUsers((prev) => {
            if (prev.some((u) => u.id === typingUser.id)) {
              return prev;
            }
            return [...prev, typingUser];
          });
        });

        channel.bind('typing:stop', (typingUser: TypingUser) => {
          if (!isMountedRef.current) {
            return;
          }
          setRawTypingUsers((prev) =>
            prev.filter((u) => u.id !== typingUser.id),
          );
        });
      });
    },
    [disconnectPusher],
  );

  const leaveRoom = useCallback(() => {
    stopTyping();
    disconnectPusher();
    currentUserRef.current = null;
    setCurrentUser(null);
    setUsers([]);
    setFeed([]);
    setRawTypingUsers([]);
    setJoinError('');
    setComposerError('');
    setIsJoining(false);
    setIsSending(false);
    setConnectionStatus('connected');
  }, [disconnectPusher, stopTyping]);

  const sendMessage = useCallback(
    async (rawText: string): Promise<boolean> => {
      const user = currentUserRef.current;
      if (!user) {
        setComposerError('Silakan bergabung ke chat terlebih dahulu.');
        return false;
      }

      const validation = validateLocalMessage(rawText);
      if (!validation.ok) {
        setComposerError(validation.error);
        return false;
      }

      setIsSending(true);
      setComposerError('');

      try {
        const res = (await postChatAction({
          action: 'message',
          userId: user.id,
          username: user.username,
          color: user.color,
          text: validation.value,
        })) as MessageAckResponse;

        if (!res?.ok) {
          if (isMountedRef.current) {
            setComposerError(res?.error || 'Gagal mengirim pesan.');
          }
          return false;
        }

        stopTyping();
        return true;
      } catch {
        if (isMountedRef.current) {
          setComposerError('Pesan gagal terkirim. Periksa koneksi internet.');
        }
        return false;
      } finally {
        if (isMountedRef.current) {
          setIsSending(false);
        }
      }
    },
    [postChatAction, stopTyping],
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
