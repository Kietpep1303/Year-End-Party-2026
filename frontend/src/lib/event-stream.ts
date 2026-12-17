// The one connection that is not a fetch: a server-sent event stream (EventSource), listening to the events named `event`
// (others, such as keep-alive pings, are ignored). The browser reconnects by itself; `onOpen` and `onDrop` tell the caller
// when the link is up or down. Returns the function that closes it.

export type EventStreamHandlers<T> = {
  onMessage: (data: T) => void;
  onOpen?: () => void;
  onDrop?: () => void;
};

export function openEventStream<T>(url: string, event: string, { onMessage, onOpen, onDrop }: EventStreamHandlers<T>): () => void {
  const source = new EventSource(url);
  source.onopen = () => onOpen?.();
  source.onerror = () => onDrop?.();
  source.addEventListener(event, (message: MessageEvent<string>) => {
    try {
      onMessage(JSON.parse(message.data) as T);
    } catch {
      // A broken frame: nothing to apply.
    }
  });
  return () => source.close();
}
