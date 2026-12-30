export const MIN_USERNAME_LEN = 2;
export const MAX_USERNAME_LEN = 24;
export const MAX_MESSAGE_LEN = 1000;

export interface ChatUser {
  id: string;
  username: string;
  color: string;
  joinedAt: string; // ISO string
}

export interface ChatMessage {
  id: string;
  socketId: string;
  username: string;
  color: string;
  text: string;
  timestamp: string; // ISO string dari server
}

export interface SystemMessage {
  id: string;
  text: string;
  timestamp: string;
}

export type ChatFeedItem =
  | { kind: 'message'; data: ChatMessage }
  | { kind: 'system'; data: SystemMessage };

export interface TypingUser {
  id: string;
  username: string;
}

export type ConnectionStatus = 'connected' | 'reconnecting' | 'disconnected';

export type JoinAckResponse =
  | { ok: true; user: ChatUser }
  | { ok: false; error: string };

export type MessageAckResponse =
  | { ok: true; message: ChatMessage }
  | { ok: false; error: string };
