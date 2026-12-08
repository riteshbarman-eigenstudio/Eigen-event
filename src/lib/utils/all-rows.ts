type Page<T> = PromiseLike<{ data: T[] | null; error: { message: string } | null }>;

/**
 * The database returns a limited number of rows per request, silently dropping the rest,
 * so read until nothing more comes back. `page` must use a stable order.
 */
export async function allRows<T>(page: (from: number, to: number) => Page<T>) {
  const rows: T[] = [];
  for (;;) {
    const { data, error } = await page(rows.length, rows.length + 999);
    if (error) throw new Error(error.message);
    if (!data?.length) return rows;
    rows.push(...data);
  }
}
