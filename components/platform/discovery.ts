export function escapeLike(input: string) {
  return input.replace(/[\\_%]/g, "\\$&");
}
export function interests(raw: string) {
  return [
    ...new Set(
      raw
        .split(/[,;\n]/)
        .map((t) => t.trim().toLowerCase())
        .filter((t) => t.length > 1 && t.length <= 60),
    ),
  ].slice(0, 8);
}
export function recentSearch(input: string, previous: string[]) {
  const term = input.trim().slice(0, 80);
  return term
    ? [
        term,
        ...previous.filter((v) => v.toLowerCase() !== term.toLowerCase()),
      ].slice(0, 8)
    : previous;
}
