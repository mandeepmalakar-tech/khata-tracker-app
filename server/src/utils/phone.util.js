const normalizePhone = (phone = "") => {
  const digits = String(phone).replace(/\D/g, ""); // number/null bhi safe

  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2); // +91 / 91
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);  // 0 prefix

  return digits;
};

module.exports = normalizePhone;