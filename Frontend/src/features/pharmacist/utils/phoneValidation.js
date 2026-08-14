export const COUNTRY_PHONE_CONFIG = {
  "1": { name: "USA/Canada", length: 10 },
  "7": { name: "Russia", length: 10 },
  "20": { name: "Egypt", length: 10 },
  "27": { name: "South Africa", length: 9 },
  "30": { name: "Greece", length: 10 },
  "31": { name: "Netherlands", length: 9 },
  "32": { name: "Belgium", length: 9 },
  "33": { name: "France", length: 9 },
  "34": { name: "Spain", length: 9 },
  "36": { name: "Hungary", length: 9 },
  "39": { name: "Italy", length: 10 },
  "40": { name: "Romania", length: 9 },
  "41": { name: "Switzerland", length: 9 },
  "43": { name: "Austria", length: 10 },
  "44": { name: "United Kingdom", length: 10 },
  "45": { name: "Denmark", length: 8 },
  "46": { name: "Sweden", length: 9 },
  "47": { name: "Norway", length: 8 },
  "48": { name: "Poland", length: 9 },
  "49": { name: "Germany", length: 10 },
  "51": { name: "Peru", length: 9 },
  "52": { name: "Mexico", length: 10 },
  "54": { name: "Argentina", length: 10 },
  "55": { name: "Brazil", length: 11 },
  "56": { name: "Chile", length: 9 },
  "57": { name: "Colombia", length: 10 },
  "58": { name: "Venezuela", length: 10 },
  "60": { name: "Malaysia", length: 9 },
  "61": { name: "Australia", length: 9 },
  "62": { name: "Indonesia", length: 10 },
  "63": { name: "Philippines", length: 10 },
  "64": { name: "New Zealand", length: 9 },
  "65": { name: "Singapore", length: 8 },
  "66": { name: "Thailand", length: 9 },
  "81": { name: "Japan", length: 10 },
  "82": { name: "South Korea", length: 9 },
  "84": { name: "Vietnam", length: 9 },
  "86": { name: "China", length: 11 },
  "90": { name: "Turkey", length: 10 },
  "91": { name: "India", length: 10 },
  "92": { name: "Pakistan", length: 10 },
  "93": { name: "Afghanistan", length: 9 },
  "94": { name: "Sri Lanka", length: 9 },
  "95": { name: "Myanmar", length: 9 },
  "98": { name: "Iran", length: 10 },
  "212": { name: "Morocco", length: 9 },
  "234": { name: "Nigeria", length: 10 },
  "351": { name: "Portugal", length: 9 },
  "353": { name: "Ireland", length: 9 },
  "358": { name: "Finland", length: 9 },
  "380": { name: "Ukraine", length: 9 },
  "880": { name: "Bangladesh", length: 10 },
  "961": { name: "Lebanon", length: 7 },
  "962": { name: "Jordan", length: 9 },
  "963": { name: "Syria", length: 9 },
  "964": { name: "Iraq", length: 10 },
  "965": { name: "Kuwait", length: 8 },
  "966": { name: "Saudi Arabia", length: 9 },
  "967": { name: "Yemen", length: 9 },
  "968": { name: "Oman", length: 8 },
  "971": { name: "UAE", length: 9 },
  "972": { name: "Israel", length: 9 },
  "977": { name: "Nepal", length: 10 },
  "994": { name: "Azerbaijan", length: 9 }
};

export function validatePhoneNumber(phone) {
  const raw = String(phone ?? "").trim();
  if (!raw) {
    return { valid: true };
  }

  if (!raw.startsWith("+")) {
    return { valid: false, message: "Contact number must start with '+' and include a country code." };
  }

  const phoneRegex = /^\+[0-9\s\-()]+$/;
  if (!phoneRegex.test(raw)) {
    return { valid: false, message: "Contact number contains invalid characters." };
  }

  const digits = raw.replace(/\D/g, "");

  const sortedPrefixes = Object.keys(COUNTRY_PHONE_CONFIG).sort((a, b) => b.length - a.length);
  let matchedPrefix = null;

  for (const prefix of sortedPrefixes) {
    if (digits.startsWith(prefix)) {
      matchedPrefix = prefix;
      break;
    }
  }

  if (!matchedPrefix) {
    if (digits.length < 7 || digits.length > 15) {
      return { valid: false, message: "Invalid international contact number length (must be 7-15 digits total)." };
    }
    return { valid: true };
  }

  const config = COUNTRY_PHONE_CONFIG[matchedPrefix];
  const localDigitsLength = digits.length - matchedPrefix.length;

  if (localDigitsLength !== config.length) {
    return {
      valid: false,
      message: `For ${config.name} (+${matchedPrefix}), there must be exactly ${config.length} digits after the country code. (You entered ${localDigitsLength} digits)`
    };
  }

  return { valid: true };
}
