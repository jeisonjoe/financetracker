const CURRENCY_CONFIG = {
  INR: { locale: "en-IN", symbol: "₹" },
  USD: { locale: "en-US", symbol: "$" },
  EUR: { locale: "de-DE", symbol: "€" },
  GBP: { locale: "en-GB", symbol: "£" },
};

const FX_RATES_TO_USD = {
  USD: 1,
  INR: 0.0119,
  EUR: 1.08,
  GBP: 1.27,
};

export function convertCurrency(amount, fromCurrency = "INR", toCurrency = "INR") {
  const numeric = Number(amount) || 0;
  const from = String(fromCurrency || "INR").toUpperCase();
  const to = String(toCurrency || "INR").toUpperCase();
  if (from === to) return numeric;
  const fromRate = FX_RATES_TO_USD[from] ?? 1;
  const toRate = FX_RATES_TO_USD[to] ?? 1;
  return Math.round(((numeric * fromRate) / toRate) * 100) / 100;
}

export function getCurrencySymbol(currency = "INR") {
  return CURRENCY_CONFIG[currency]?.symbol || "₹";
}

export function formatAmountParts(amount, currency = "INR") {
  const numeric = Number(amount) || 0;
  const config = CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.INR;
  const abs = Math.abs(numeric);
  const [wholeRaw, decimal] = abs.toFixed(2).split(".");
  const formattedWhole = new Intl.NumberFormat(config.locale, {
    maximumFractionDigits: 0,
  }).format(Number(wholeRaw));

  return {
    sign: numeric < 0 ? "-" : "",
    symbol: config.symbol,
    whole: formattedWhole,
    decimal,
  };
}

export function cFormat(
  number,
  { currency = "INR", withSymbol = true, decimals } = {}
) {
  const numeric = Number(number) || 0;
  const config = CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.INR;
  const minDigits = decimals !== undefined ? decimals : 0;
  const maxDigits = decimals !== undefined ? decimals : 2;
  const formatted = new Intl.NumberFormat(config.locale, {
    style: "decimal",
    minimumFractionDigits: minDigits,
    maximumFractionDigits: maxDigits,
  }).format(Math.abs(numeric));

  const prefix = numeric < 0 ? "-" : "";
  return withSymbol ? `${prefix}${config.symbol}${formatted}` : `${prefix}${formatted}`;
}

export function cFormatCompact(
  number,
  { currency = "INR", withSymbol = true } = {}
) {
  const numeric = Number(number) || 0;
  const abs = Math.abs(numeric);
  const config = CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.INR;
  const prefix = numeric < 0 ? "-" : "";
  const sym = withSymbol ? config.symbol : "";

  if (currency === "INR") {
    if (abs >= 1e7) return `${prefix}${sym}${(abs / 1e7).toFixed(abs >= 1e8 ? 0 : 1)}Cr`;
    if (abs >= 1e5) return `${prefix}${sym}${(abs / 1e5).toFixed(abs >= 1e6 ? 0 : 1)}L`;
    if (abs >= 1e3) return `${prefix}${sym}${(abs / 1e3).toFixed(abs >= 1e4 ? 0 : 1)}k`;
    return `${prefix}${sym}${Math.round(abs)}`;
  }

  if (abs >= 1e6) return `${prefix}${sym}${(abs / 1e6).toFixed(abs >= 1e7 ? 0 : 1)}M`;
  if (abs >= 1e3) return `${prefix}${sym}${(abs / 1e3).toFixed(abs >= 1e4 ? 0 : 1)}k`;
  return `${prefix}${sym}${Math.round(abs)}`;
}
