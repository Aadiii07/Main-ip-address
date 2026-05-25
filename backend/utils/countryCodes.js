const CALLING_CODES = {
  US: '+1',
  IN: '+91',
  GB: '+44',
  AU: '+61',
  CA: '+1',
  DE: '+49',
  FR: '+33',
  JP: '+81',
  CN: '+86',
  BR: '+55',
  NL: '+31',
  SG: '+65',
};

const getCallingCode = (countryCode) =>
  countryCode ? CALLING_CODES[countryCode.toUpperCase()] || null : null;

module.exports = { getCallingCode };
