const PARTICLES = new Set(["de", "del", "la", "las", "los", "y", "da", "das"]);

export const shortSellerName = (name) => {
  const parts = String(name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length <= 2) return parts.join(" ");

  let surnameIndex = 1;
  while (
    surnameIndex < parts.length - 1 &&
    PARTICLES.has(parts[surnameIndex].toLowerCase())
  ) {
    surnameIndex += 1;
  }

  return parts.slice(0, surnameIndex + 1).join(" ");
};
