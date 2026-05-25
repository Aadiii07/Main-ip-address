const { body } = require('express-validator');

const registerRules = [
  body('name').trim().isLength({ min: 2 }).withMessage('Name is required (min 2 chars)'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
];

const loginRules = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
];

const validateRegister = (bodyData) => {
  const errors = [];
  if (!bodyData.name || bodyData.name.trim().length < 2) errors.push('Name is required (min 2 chars)');
  if (!bodyData.email || !/^\S+@\S+\.\S+$/.test(bodyData.email)) errors.push('Valid email is required');
  if (!bodyData.password || bodyData.password.length < 8) errors.push('Password must be at least 8 characters');
  return errors;
};

const validateLogin = (bodyData) => {
  const errors = [];
  if (!bodyData.email) errors.push('Email is required');
  if (!bodyData.password) errors.push('Password is required');
  return errors;
};

module.exports = { registerRules, loginRules, validateRegister, validateLogin };
