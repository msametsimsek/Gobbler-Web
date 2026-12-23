/** Serialize durable local writes; failed writes never publish an unpersisted change. */
export function createDemoCommitQueue<T>(
  read: () => T,
  persist: (next: T) => Promise<void>,
  publish: (next: T) => void,
) {
  let tail: Promise<void> = Promise.resolve();
  return (update: (current: T) => T): Promise<void> => {
    const task = tail
      .catch(() => undefined)
      .then(async () => {
        const next = update(read());
        await persist(next);
        publish(next);
      });
    tail = task;
    return task;
  };
}
