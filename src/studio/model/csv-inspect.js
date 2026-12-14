export function inspectCsvText(text) {
  const lines = String(text || "")
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0);
  const header = (lines[0] || "").split(",").map((col) => col.trim().toLowerCase());
  return {
    rows: Math.max(0, lines.length - 1),
    cols: header.length,
    hasSolar: header.some((h) => h.includes("solar")),
  };
}
