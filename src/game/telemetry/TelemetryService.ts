import { TelemetryEvent, TelemetryEventType } from '../../types';

type TelemetryListener = (event: TelemetryEvent) => void;

export class TelemetryService {
  private static instance: TelemetryService;
  private events: TelemetryEvent[] = [];
  private listeners: Set<TelemetryListener> = new Set();

  private constructor() {}

  public static getInstance(): TelemetryService {
    if (!TelemetryService.instance) {
      TelemetryService.instance = new TelemetryService();
    }
    return TelemetryService.instance;
  }

  public record(eventType: TelemetryEventType, payload?: Record<string, unknown>): TelemetryEvent {
    const event: TelemetryEvent = {
      eventType,
      timestamp: Date.now(),
      payload,
    };
    this.events.push(event);

    // Notify listeners
    this.listeners.forEach((listener) => {
      try {
        listener(event);
      } catch (e) {
        console.error('Error in telemetry listener:', e);
      }
    });

    console.log(`[TELEMETRY] ${eventType}`, payload || '');
    return event;
  }

  public logEvent(eventType: TelemetryEventType, payload?: Record<string, unknown>): TelemetryEvent {
    return this.record(eventType, payload);
  }

  public getEvents(): readonly TelemetryEvent[] {
    return [...this.events];
  }

  public subscribe(listener: TelemetryListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public clear(): void {
    this.events = [];
  }
}
