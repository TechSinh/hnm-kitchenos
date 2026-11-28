type Page<T> = { data: T[] | null; error: unknown; count: number | null };
export function loadCompletePages<T>(
  fetchPage: (from: number, to: number) => PromiseLike<Page<T>>,
  rowKey: (row: T) => string
): Promise<T[]>;
