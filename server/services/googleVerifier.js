// Verifies a Google ID token (from Google Identity Services on the client) with Google's official library.
// It checks Google's signature, the issuer, the expiry and that the token was issued for OUR client ID.
const { OAuth2Client } = require('google-auth-library');
const config = require('../config/env');

let client = null;

const verify = async (idToken) => {
  if (!client) client = new OAuth2Client(config.googleClientId);
  const ticket = await client.verifyIdToken({ idToken, audience: config.googleClientId });
  return ticket.getPayload(); // { sub, email, email_verified, name, picture, ... }
};

module.exports = { verify };
