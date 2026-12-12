// Strips MongoDB operator keys ($gt, $where…) and dotted keys from user input
// to block NoSQL injection. Mutates body/params in place and returns a cleaned
// copy of the read-only Express 5 query object.
function clean(value, depth = 0) {
  if (depth > 10 || value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((v) => clean(v, depth + 1));
  for (const key of Object.keys(value)) {
    if (key.startsWith("$") || key.includes(".")) delete value[key];
    else value[key] = clean(value[key], depth + 1);
  }
  return value;
}

module.exports = (req, _res, next) => {
  if (req.body) clean(req.body);
  if (req.params) clean(req.params);
  if (req.query) {
    const q = clean({ ...req.query });
    Object.defineProperty(req, "query", { value: q, writable: true, configurable: true, enumerable: true });
  }
  next();
};
