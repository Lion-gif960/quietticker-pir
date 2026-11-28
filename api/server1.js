const { query } = require('../lib/handlers');
module.exports = (req, res) => query(req, res, 1);
