const { query } = require('../lib/handlers');
module.exports = (req, res) => query(req, res, process.env.MIRROR_ID === '2' ? 2 : 1);
