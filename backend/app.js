var path = require('path');
require('dotenv').config({
  path: path.resolve(__dirname, '.env')
});

var express = require('express');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
var cors = require('cors');
var mongoose = require('mongoose');
var seedProducts = require('./utils/seedProducts');

var indexRouter = require('./routes/index');
var authRouter = require('./routes/auth');
var productsRouter = require('./routes/products');
var cartRouter = require('./routes/cart');
var ordersRouter = require('./routes/orders');
var adminRouter = require('./routes/admin');
var usersRouter = require('./routes/users');
var marketRouter = require('./routes/market');
var tradesRouter = require('./routes/trades');
var portfolioRouter = require('./routes/portfolio');

var app = express();

if (process.env.MONGODB_URI) {
  mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 5000
  }).catch(function (err) {
    console.error('MongoDB connection error:', err.message);
  });
}

mongoose.connection.on('connected', function () {
  console.log('MongoDB connected.');
  seedProducts.ensureSeedProducts().catch(function (err) {
    console.error('Product seed failed:', err.message);
  });
});

app.use(logger('dev'));
var configuredClientUrl = process.env.CLIENT_URL ? process.env.CLIENT_URL.trim() : '';
var localhostOriginPattern = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;
app.use(cors({
  origin: function (origin, callback) {
    if (!origin) {
      return callback(null, true);
    }

    if (!configuredClientUrl) {
      return callback(null, true);
    }

    if (origin === configuredClientUrl || localhostOriginPattern.test(origin)) {
      return callback(null, true);
    }

    return callback(new Error('CORS origin not allowed.'));
  }
}));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api', indexRouter);
app.use('/api/auth', authRouter);
app.use('/api/products', productsRouter);
app.use('/api/cart', cartRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/admin', adminRouter);
app.use('/api/users', usersRouter);
app.use('/api/market', marketRouter);
app.use('/api/trades', tradesRouter);
app.use('/api/portfolio', portfolioRouter);

app.use(function (req, res) {
  res.status(404).json({ message: 'Route not found.' });
});

app.use(function (err, req, res, next) {
  console.error(err);
  res.status(err.status || 500).json({
    message: err.message || 'Internal server error.'
  });
});

module.exports = app;
