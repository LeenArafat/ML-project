'use strict';

const fs = require('fs');
const path = require('path');
const Sequelize = require('sequelize');
const process = require('process');

const basename = path.basename(__filename);
const env = process.env.NODE_ENV || 'development';
const config = require(__dirname + '/../config/config.json')[env];

if (!config) {
  throw new Error(`Database configuration not found for ${env}`);
}

let sequelize;

const options = {
  dialect: 'mysql',
  logging: process.env.DB_LOGGING === 'true'
};

if (process.env.DB_SSL === 'true') {
  const caPath = process.env.DB_CA_CERT ||
    path.join(__dirname, '..', 'certs', 'tidb-ca.pem');

  options.dialectOptions = {
    ssl: {
      ca: fs.readFileSync(caPath, 'utf8'),
      rejectUnauthorized: true
    }
  };
}

if (process.env.DATABASE_URL) {
  sequelize = new Sequelize(process.env.DATABASE_URL, options);
} else if (process.env.DB_HOST) {
  sequelize = new Sequelize(
    process.env.DB_NAME || config.database,
    process.env.DB_USER || config.username,
    process.env.DB_PASSWORD || config.password,
    {
      ...options,
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 3306)
    }
  );
} else if (config.use_env_variable) {
  sequelize = new Sequelize(
    process.env[config.use_env_variable],
    config
  );
} else {
  sequelize = new Sequelize(
    config.database,
    config.username,
    config.password,
    config
  );
}

const db = {};

fs.readdirSync(__dirname)
  .filter(file =>
    file.indexOf('.') !== 0 &&
    file !== basename &&
    file.slice(-3) === '.js' &&
    file.indexOf('.test.js') === -1
  )
  .forEach(file => {
    const model = require(path.join(__dirname, file))(
      sequelize,
      Sequelize.DataTypes
    );
    db[model.name] = model;
  });

Object.keys(db).forEach(modelName => {
  if (db[modelName].associate) {
    db[modelName].associate(db);
  }
});

db.sequelize = sequelize;
db.Sequelize = Sequelize;

module.exports = db;
