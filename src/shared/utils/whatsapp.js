const digitsOnly = (value) => String(value ?? "").replace(/[^\d]/g, "");

export const normalizeWhatsAppPhone = (value) => digitsOnly(value);

export const buildWhatsAppUrl = ({ phone, text }) => {
  const encodedText = encodeURIComponent(String(text ?? "").trim());
  const number = normalizeWhatsAppPhone(phone);
  return number
    ? `https://wa.me/${number}?text=${encodedText}`
    : `https://wa.me/?text=${encodedText}`;
};

export const openWhatsApp = ({
  phone,
  text,
  open = (url) => window.open(url, "_blank", "noopener,noreferrer"),
}) => {
  if (!String(text ?? "").trim()) return false;
  open(buildWhatsAppUrl({ phone, text }));
  return true;
};
