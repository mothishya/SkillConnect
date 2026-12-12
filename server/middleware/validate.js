const AppError = require("../utils/AppError");

// Validates req.body / req.query / req.params against Zod schemas.
// Parsed body replaces req.body; parsed query is exposed as req.validatedQuery
// (Express 5 makes req.query read-only).
const validate = (schemas) => (req, _res, next) => {
  for (const key of ["params", "query", "body"]) {
    if (!schemas[key]) continue;
    const result = schemas[key].safeParse(req[key] ?? {});
    if (!result.success) {
      const details = result.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      }));
      return next(new AppError(details[0] ? `${details[0].field ? details[0].field + ": " : ""}${details[0].message}` : "Invalid input", 400, details));
    }
    if (key === "body") req.body = result.data;
    if (key === "query") req.validatedQuery = result.data;
    if (key === "params") req.validatedParams = result.data;
  }
  next();
};

module.exports = validate;
