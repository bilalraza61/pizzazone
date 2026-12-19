const AppError = require('../utils/AppError');
const { str, isPhone, EMAIL_RE, passwordProblem } = require('../utils/validate');

// Returns clean registration data or throws AppError(400)
const validateRegister = (body = {}) => {
  const { password, confirmPassword } = body;
  const name = str(body.name, 60);
  const email = str(body.email, 254)?.toLowerCase();
  const phone = body.phone === undefined || body.phone === null ? '' : str(body.phone, 20);

  if (!name || !email || typeof password !== 'string') throw AppError.badRequest('Please provide all required fields');
  if (name.length < 2) throw AppError.badRequest('Name must be at least 2 characters');
  if (!EMAIL_RE.test(email)) throw AppError.badRequest('Please provide a valid email');
  if (phone === null || (phone && !isPhone(phone))) throw AppError.badRequest('Please provide a valid phone number');
  const pwError = passwordProblem(password);
  if (pwError) throw AppError.badRequest(pwError);
  // confirmPassword is optional (the client checks it), but must match when sent
  if (confirmPassword !== undefined && password !== confirmPassword) throw AppError.badRequest('Passwords do not match');

  return { name, email, phone, password };
};

const validateLogin = (body = {}) => {
  const email = str(body.email, 254)?.toLowerCase();
  const { password } = body;
  if (!email || typeof password !== 'string' || !password || password.length > 200) {
    throw AppError.badRequest('Please provide email and password');
  }
  return { email, password };
};

const validateProfileUpdate = (body = {}) => {
  const update = {};
  if (body.name !== undefined) {
    const name = str(body.name, 60);
    if (!name || name.length < 2) throw AppError.badRequest('Name must be 2–60 characters');
    update.name = name;
  }
  if (body.phone !== undefined) {
    const phone = str(body.phone, 20);
    if (phone === null || (phone && !isPhone(phone))) throw AppError.badRequest('Please provide a valid phone number');
    update.phone = phone;
  }
  return update;
};

module.exports = { validateRegister, validateLogin, validateProfileUpdate };
