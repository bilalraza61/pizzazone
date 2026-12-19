const jwt = require('jsonwebtoken');
const config = require('../config/env');

const generateToken = (id) => {
  return jwt.sign({ id }, config.jwtSecret, {
    algorithm: 'HS256',
    expiresIn: config.jwtExpire,
  });
};

module.exports = generateToken;
