export const maxImageBytes = 2 * 1024 * 1024;

const signatures = [
  { extension: "png", type: "image/png", bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { extension: "jpg", type: "image/jpeg", bytes: [0xff, 0xd8, 0xff] },
];

/** PNG or JPEG, judged by the file's first bytes rather than its name. */
export function detectImage(data: Uint8Array) {
  const match = signatures.find((s) => s.bytes.every((byte, i) => data[i] === byte));
  return match ? { extension: match.extension, type: match.type } : null;
}
