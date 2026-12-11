export function cn(...inputs: Array<string | false | null | undefined>): string {
  const parts: string[] = [];
  for (const item of inputs) {
    if (typeof item === 'string' && item.length > 0) {
      parts.push(item);
    }
  }
  return parts.join(' ');
}
