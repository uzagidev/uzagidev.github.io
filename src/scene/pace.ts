interface Scheduler {
  yield?: () => Promise<void>;
}

/** Nhường luồng chính cho trình duyệt giữa hai việc nặng, để logo và thao tác cuộn không bị khựng. */
export function breathe(): Promise<void> {
  const { scheduler } = globalThis as { scheduler?: Scheduler };
  return scheduler?.yield ? scheduler.yield() : new Promise((resolve) => setTimeout(resolve, 0));
}

export const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
