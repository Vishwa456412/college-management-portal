const User = require('../models/User');

/**
 * Ensures the admin account configured via ADMIN_EMAIL / ADMIN_PASSWORD /
 * ADMIN_NAME exists and matches the current environment values.
 *
 * - Creates the admin when it is missing (fresh production database).
 * - Synchronizes the password hash when ADMIN_PASSWORD changes (stale hash fix).
 * - Re-activates / re-promotes the account if needed.
 * - Never logs or returns the plaintext password.
 */
const ensureAdmin = async ({ email, password, name } = {}) => {
  const adminEmail = String(email || '').trim().toLowerCase();
  const adminPassword = password || '';
  const adminName = String(name || '').trim() || 'System Admin';

  if (!adminEmail || !adminPassword) {
    return {
      status: 'skipped',
      reason: 'ADMIN_EMAIL and ADMIN_PASSWORD must be set to bootstrap the admin account.'
    };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) {
    throw new Error('ADMIN_EMAIL must be a valid email address.');
  }
  if (adminPassword.length < 6) {
    throw new Error('ADMIN_PASSWORD must be at least 6 characters long.');
  }

  const admin = await User.findOne({ email: adminEmail });

  if (!admin) {
    await User.create({
      name: adminName,
      email: adminEmail,
      password: adminPassword, // hashed by the User model pre-save hook
      role: 'admin',
      isActive: true
    });
    return { status: 'created', email: adminEmail };
  }

  const passwordMatches = await admin.comparePassword(adminPassword);
  let changed = false;

  if (!passwordMatches) {
    admin.password = adminPassword; // hashed by the User model pre-save hook
    changed = true;
  }
  if (admin.name !== adminName) {
    admin.name = adminName;
    changed = true;
  }
  if (admin.role !== 'admin') {
    admin.role = 'admin';
    changed = true;
  }
  if (!admin.isActive) {
    admin.isActive = true;
    changed = true;
  }

  if (changed) {
    await admin.save();
    return { status: passwordMatches ? 'updated' : 'password-synced', email: adminEmail };
  }

  return { status: 'unchanged', email: adminEmail };
};

module.exports = ensureAdmin;
