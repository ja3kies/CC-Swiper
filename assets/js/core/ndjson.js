export function parseLines(text) {
  return text.split('\n').filter((line) => line.trim()).map((line) => JSON.parse(line));
}
