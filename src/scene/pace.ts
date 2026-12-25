interface Scheduler {
  yield?: () => Promise<void>;
}

export function breathe(): Promise<void> {
  const { scheduler } = globalThis as { scheduler?: Scheduler };
  return scheduler?.yield ? scheduler.yield() : new Promise((resolve) => setTimeout(resolve, 0));
}

export const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
