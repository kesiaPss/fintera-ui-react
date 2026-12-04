// Honduran identity (DNI) and tax (RTN) number helpers shared by every form
// that captures them: 13 digits grouped 4-4-5, and 14 digits grouped 4-4-5-1.
export const IDENTITY_DIGITS = 13;
export const RTN_DIGITS = 14;

export const onlyDigits = (value) => String(value ?? "").replace(/\D/g, "");

const group = (digits, ...sizes) => {
  let out = "";
  let offset = 0;
  sizes.forEach((size) => {
    const part = digits.slice(offset, offset + size);
    if (part) out += `${out ? "-" : ""}${part}`;
    offset += size;
  });
  return out;
};

export const formatIdentity = (raw) =>
  group(onlyDigits(raw), 4, 4, 5);

export const formatRTN = (raw) => group(onlyDigits(raw), 4, 4, 5, 1);

export const isValidIdentity = (raw) =>
  onlyDigits(raw).length === IDENTITY_DIGITS;

export const isValidRTN = (raw) => onlyDigits(raw).length === RTN_DIGITS;
