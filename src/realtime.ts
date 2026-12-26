import { io, type Socket } from 'socket.io-client';
import type { MatchEvent } from './types/index.js';

export interface RealtimeConfig {
  /** A key of your project with the scope `stream:match_events`. */
  apiKey: string;
  baseUrl?: string;
}

type Room = { matchId: string } | { tournamentId: string };

/**
 * Live events of matches, as they happen. It connects by itself, and after a lost connection it
 * subscribes again; what happened in between is in `client.matches.listEvents`.
 */
export class TournamentSuiteRealtime {
  private readonly socket: Socket;
  private readonly rooms = new Map<string, Room>();

  constructor(config: RealtimeConfig) {
    const base = (config.baseUrl ?? 'https://ws.tournamentsuite.com').replace(/\/+$/, '');
    this.socket = io(`${base}/data-stream`, { auth: { apiKey: config.apiKey }, transports: ['websocket'] });
    this.socket.on('connect', () => {
      for (const room of this.rooms.values()) this.socket.emit('subscribe', room);
    });
  }

  subscribeMatch(matchId: string): void {
    this.subscribe(`match:${matchId}`, { matchId });
  }

  unsubscribeMatch(matchId: string): void {
    this.unsubscribe(`match:${matchId}`);
  }

  /** Every match of the tournament. */
  subscribeTournament(tournamentId: string): void {
    this.subscribe(`tournament:${tournamentId}`, { tournamentId });
  }

  unsubscribeTournament(tournamentId: string): void {
    this.unsubscribe(`tournament:${tournamentId}`);
  }

  /** Returns a function that removes the handler. */
  onEvent(handler: (event: MatchEvent) => void): () => void {
    return this.on('data:event', handler);
  }

  onConnect(handler: () => void): () => void {
    return this.on('connect', handler);
  }

  onDisconnect(handler: (reason: string) => void): () => void {
    return this.on('disconnect', handler);
  }

  /** The key was refused, or it lacks the scope. */
  onError(handler: (error: { message: string }) => void): () => void {
    const offs = [this.on('connect_error', handler), this.on('error', handler)];
    return () => offs.forEach((off) => off());
  }

  disconnect(): void {
    this.rooms.clear();
    this.socket.disconnect();
  }

  private subscribe(name: string, room: Room): void {
    this.rooms.set(name, room);
    if (this.socket.connected) this.socket.emit('subscribe', room);
  }

  private unsubscribe(name: string): void {
    const room = this.rooms.get(name);
    this.rooms.delete(name);
    if (room && this.socket.connected) this.socket.emit('unsubscribe', room);
  }

  private on<A extends unknown[]>(event: string, handler: (...args: A) => void): () => void {
    this.socket.on(event, handler as (...args: unknown[]) => void);
    return () => {
      this.socket.off(event, handler as (...args: unknown[]) => void);
    };
  }
}
