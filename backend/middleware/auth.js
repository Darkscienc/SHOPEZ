var jwt = require('jsonwebtoken');
var User = require('../models/user');

function getBearerToken(req) {
  var header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return null;
  }

  return header.slice(7).trim();
}

async function authenticate(req, res, next) {
  try {
    var token = getBearerToken(req);
    if (!token) {
      return res.status(401).json({ message: 'Authentication token is required.' });
    }

    var decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev_jwt_secret_change_me');
    var user = await User.findById(decoded.sub).select('name email role');
    if (!user) {
      return res.status(401).json({ message: 'Invalid token user.' });
    }

    req.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    };

    return next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token.' });
  }
}

function requireRole(roles) {
  var allowedRoles = Array.isArray(roles) ? roles : [roles];

  return function (req, res, next) {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication is required.' });
    }

    if (allowedRoles.indexOf(req.user.role) === -1) {
      return res.status(403).json({ message: 'You do not have permission for this action.' });
    }

    return next();
  };
}

module.exports = {
  authenticate: authenticate,
  requireRole: requireRole
};
