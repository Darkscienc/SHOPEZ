var express = require('express');
var bcrypt = require('bcryptjs');
var User = require('../models/user');
var CartItem = require('../models/cartItem');
var Order = require('../models/order');
var Trade = require('../models/trade');
var Portfolio = require('../models/portfolio');
var authMiddleware = require('../middleware/auth');
var validators = require('../utils/validators');
var activityLogger = require('../utils/activityLogger');

var router = express.Router();

router.use(authMiddleware.authenticate);
router.use(authMiddleware.requireRole('admin'));

router.get('/', async function (req, res) {
  try {
    var users = await User.find({}).sort({ createdAt: -1 });
    return res.json({ users: users });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch users.' });
  }
});

router.post('/', async function (req, res) {
  try {
    var role = typeof req.body.role === 'string' ? req.body.role.trim().toLowerCase() : 'user';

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
      },
      {
        valid: role === 'user' || role === 'admin',
        message: 'Role must be user or admin.'
      }
    ]);

    if (validationErrors.length > 0) {
      return res.status(400).json({ message: 'Validation failed.', errors: validationErrors });
    }

    var normalizedEmail = req.body.email.trim().toLowerCase();
    var duplicate = await User.findOne({ email: normalizedEmail });
    if (duplicate) {
      return res.status(409).json({ message: 'Email already exists.' });
    }

    var user = await User.create({
      name: req.body.name.trim(),
      email: normalizedEmail,
      passwordHash: await bcrypt.hash(req.body.password, 10),
      role: role
    });

    await activityLogger.logActivity({
      actor: req.user.id,
      actorEmail: req.user.email,
      action: 'ADMIN_CREATED_USER',
      targetType: 'user',
      targetId: user.id,
      message: 'Admin created user account.',
      metadata: { role: user.role }
    });

    return res.status(201).json({ user: user });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to create user.' });
  }
});

router.get('/:id', async function (req, res) {
  try {
    var user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    return res.json({ user: user });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch user.' });
  }
});

router.put('/:id', async function (req, res) {
  try {
    var user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (req.body.name !== undefined) {
      if (!validators.isNonEmptyString(req.body.name, 2, 80)) {
        return res.status(400).json({ message: 'Name must be between 2 and 80 characters.' });
      }
      user.name = req.body.name.trim();
    }

    if (req.body.email !== undefined) {
      if (!validators.isEmail(req.body.email)) {
        return res.status(400).json({ message: 'A valid email is required.' });
      }
      var normalizedEmail = req.body.email.trim().toLowerCase();
      var duplicate = await User.findOne({ email: normalizedEmail, _id: { $ne: user._id } });
      if (duplicate) {
        return res.status(409).json({ message: 'Email already exists.' });
      }
      user.email = normalizedEmail;
    }

    if (req.body.role !== undefined) {
      var role = String(req.body.role).trim().toLowerCase();
      if (role !== 'user' && role !== 'admin') {
        return res.status(400).json({ message: 'Role must be user or admin.' });
      }
      user.role = role;
    }

    if (req.body.password !== undefined) {
      if (!validators.isStrongPassword(req.body.password)) {
        return res.status(400).json({ message: 'Password must be at least 6 characters.' });
      }
      user.passwordHash = await bcrypt.hash(req.body.password, 10);
    }

    await user.save();

    await activityLogger.logActivity({
      actor: req.user.id,
      actorEmail: req.user.email,
      action: 'ADMIN_UPDATED_USER',
      targetType: 'user',
      targetId: user.id,
      message: 'Admin updated user account.'
    });

    return res.json({ user: user });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to update user.' });
  }
});

router.delete('/:id', async function (req, res) {
  try {
    var user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    await Promise.all([
      CartItem.deleteMany({ user: user.id }),
      Order.deleteMany({ user: user.id }),
      Trade.deleteMany({ user: user.id }),
      Portfolio.deleteMany({ user: user.id })
    ]);
    await user.deleteOne();

    await activityLogger.logActivity({
      actor: req.user.id,
      actorEmail: req.user.email,
      action: 'ADMIN_DELETED_USER',
      targetType: 'user',
      targetId: req.params.id,
      message: 'Admin deleted user account.'
    });

    return res.json({ message: 'User deleted successfully.' });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to delete user.' });
  }
});

module.exports = router;
