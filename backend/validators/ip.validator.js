const { param, body } = require('express-validator');

const ipParamRules = [
  param('ip')
    .trim()
    .custom((value) => {
      if (!value) return true;
      return /^(\d{1,3}\.){3}\d{1,3}$/.test(value);
    })
    .withMessage('Invalid IP address format'),
];

const analyzeBodyRules = [
  body('ip')
    .optional()
    .trim()
    .matches(/^(\d{1,3}\.){3}\d{1,3}$/)
    .withMessage('Invalid IP address'),
];

const domainParamRules = [
  param('domain')
    .trim()
    .matches(/^[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9](?:\.[a-zA-Z]{2,})+$/)
    .withMessage('Invalid domain name'),
];

module.exports = { ipParamRules, analyzeBodyRules, domainParamRules };
