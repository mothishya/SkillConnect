// Express 5 forwards rejected promises automatically; this wrapper keeps
// controllers explicit and compatible if the project is moved to Express 4.
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
