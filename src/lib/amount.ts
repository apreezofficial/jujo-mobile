/** Format a numeric string with thousands commas while preserving optional decimals. */
export function formatAmountInput(raw: string, allowDecimal = true): string {
  const cleaned = raw.replace(allowDecimal ? /[^\d.]/g : /\D/g, '');
  if (!cleaned) return '';
  const dot = allowDecimal ? cleaned.indexOf('.') : -1;
  const intPart = (dot >= 0 ? cleaned.slice(0, dot) : cleaned).replace(
    /^0+(?=\d)/,
    '',
  );
  const decPart =
    dot >= 0
      ? cleaned
          .slice(dot + 1)
          .replace(/\./g, '')
          .slice(0, 2)
      : null;
  const formattedInt = intPart
    ? intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
    : dot >= 0
    ? '0'
    : '';
  return decPart !== null ? `${formattedInt}.${decPart}` : formattedInt;
}

/** Strip commas, currency symbols, and whitespace before numeric parsing or API submission. */
export function stripAmount(raw: string): string {
  return raw.replace(/[,₦\s]/g, '');
}
