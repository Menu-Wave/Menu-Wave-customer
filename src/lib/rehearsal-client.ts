export async function readFixture<T>(resource: string, value: string): Promise<T> {
  const response = await fetch(`/_rehearsal/api/${resource}?${new URLSearchParams({ value })}`);
  if (!response.ok) throw new Error("Synthetic fixture unavailable");
  return response.json();
}
