var express = require('express');
var bcrypt = require('bcryptjs');
var jwt = require('jsonwebtoken');
var User = require('../models/user');
var authMiddleware = require('../middleware/auth');
var validators = require('../utils/validators');
var activityLogger = require('../utils/activityLogger');

var router = express.Router();

function createToken(user) {
  return jwt.sign({
    sub: user.id,
    role: user.role,
    email: user.email,
    name: user.name
  }, process.env.JWT_SECRET || 'dev_jwt_secret_change_me', {
    expiresIn: '1d'
  });
}

function authResponse(user) {
  return {
    token: createToken(user),
    user: user.toJSON()
  };
}

router.post('/register', async function (req, res) {
  try {
    var validationErrors = validators.collectValidationErrors([
      {
        valid: validators.isNonEmptyString(req.body.name, 2, 80),
        message: 'Name must be between 2 and 80 characters.'
      },
      {
        valid: validators.isEmail(req.body.email),
        message: 'A valid email is required.'
      },
      {
        valid: validators.isStrongPassword(req.body.password),
        message: 'Password must be at least 6 characters.'
      }
    ]);

    if (validationErrors.length > 0) {
      return res.status(400).json({ message: 'Validation failed.', errors: validationErrors });
    }

    var normalizedEmail = req.body.email.trim().toLowerCase();
    var existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({ message: 'Email is already registered.' });
    }

    var assignedRole = 'user';
    if (process.env.ADMIN_EMAIL && process.env.ADMIN_EMAIL.trim().toLowerCase() === normalizedEmail) {
      assignedRole = 'admin';
    }

    var passwordHash = await bcrypt.hash(req.body.password, 10);
    var user = await User.create({
      name: req.body.name.trim(),
      email: normalizedEmail,
      passwordHash: passwordHash,
      role: assignedRole
    });

    await activityLogger.logActivity({
      actor: user.id,
      actorEmail: user.email,
      action: 'USER_REGISTERED',
      targetType: 'user',
      targetId: user.id,
      message: 'New user account created.',
      metadata: { role: user.role }
    });

    return res.status(201).json(authResponse(user));
  } catch (err) {
    return res.status(500).json({ message: 'Failed to register user.' });
  }
});

router.post('/login', async function (req, res) {
  try {
    var validationErrors = validators.collectValidationErrors([
      {
        valid: validators.isEmail(req.body.email),
        message: 'A valid email is required.'
      },
      {
        valid: validators.isStrongPassword(req.body.password || ''),
        message: 'Password must be at least 6 characters.'
      }
    ]);

    if (validationErrors.length > 0) {
      return res.status(400).json({ message: 'Validation failed.', errors: validationErrors });
    }

    var normalizedEmail = req.body.email.trim().toLowerCase();
    var user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    var isMatch = await bcrypt.compare(req.body.password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    await activityLogger.logActivity({
      actor: user.id,
      actorEmail: user.email,
      action: 'USER_LOGGED_IN',
      targetType: 'user',
      targetId: user.id,
      message: 'User logged in.'
    });

    return res.json(authResponse(user));
  } catch (err) {
    return res.status(500).json({ message: 'Failed to login user.' });
  }
});

router.post('/admin-login', async function (req, res) {
  try {
    var validationErrors = validators.collectValidationErrors([
      {
        valid: validators.isEmail(req.body.email),
        message: 'A valid email is required.'
      },
      {
        valid: validators.isStrongPassword(req.body.password || ''),
        message: 'Password must be at least 6 characters.'
      }
    ]);

    if (validationErrors.length > 0) {
      return res.status(400).json({ message: 'Validation failed.', errors: validationErrors });
    }

    var normalizedEmail = req.body.email.trim().toLowerCase();
    var user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    var isMatch = await bcrypt.compare(req.body.password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    if (user.role !== 'admin') {
      return res.status(403).json({ message: 'This account does not have admin access.' });
    }

    await activityLogger.logActivity({
      actor: user.id,
      actorEmail: user.email,
      action: 'ADMIN_LOGGED_IN',
      targetType: 'user',
      targetId: user.id,
      message: 'Admin logged in.'
    });

    return res.json(authResponse(user));
  } catch (err) {
    return res.status(500).json({ message: 'Failed to login admin user.' });
  }
});

router.get('/me', authMiddleware.authenticate, async function (req, res) {
  try {
    var user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    return res.json({ user: user.toJSON() });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch profile.' });
  }
});

router.put('/me', authMiddleware.authenticate, async function (req, res) {
  try {
    var user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    var updates = {};
    if (req.body.name !== undefined) {
      if (!validators.isNonEmptyString(req.body.name, 2, 80)) {
        return res.status(400).json({ message: 'Name must be between 2 and 80 characters.' });
      }
      updates.name = req.body.name.trim();
    }

    if (req.body.password !== undefined) {
      if (!validators.isStrongPassword(req.body.password)) {
        return res.status(400).json({ message: 'Password must be at least 6 characters.' });
      }
      updates.passwordHash = await bcrypt.hash(req.body.password, 10);
    }

    Object.assign(user, updates);
    await user.save();

    await activityLogger.logActivity({
      actor: user.id,
      actorEmail: user.email,
      action: 'USER_UPDATED_PROFILE',
      targetType: 'user',
      targetId: user.id,
      message: 'User updated profile details.'
    });

    return res.json({ user: user.toJSON() });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to update profile.' });
  }
});

module.exports = router;
