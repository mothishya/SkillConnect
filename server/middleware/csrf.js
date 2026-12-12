const crypto = require("crypto");
const AppError = require("../utils/AppError");
const { cookieOptions } = require("../utils/tokens");

// Double-submit CSRF protection that also works cross-site (Vercel → Render):
// GET /auth/csrf returns a token in the JSON body and stores the same value in an
// HttpOnly cookie. Mutating requests must echo it in the X-CSRF-Token header.
// Other origins cannot read the JSON (CORS) so they cannot forge the header.
const SAFE = new Set(["GET", "HEAD", "OPTIONS"]);

const issueCsrfToken = (req, res) => {
  let token = req.cookies && req.cookies.csrfToken;
  if (!token || token.length !== 64) {
    token = crypto.randomBytes(32).toString("hex");
    res.cookie("csrfToken", token, { ...cookieOptions(), maxAge: 7 * 24 * 60 * 60 * 1000 });
  }
  return token;
};

const verifyCsrf = (req, _res, next) => {
  if (SAFE.has(req.method)) return next();
  const cookieToken = req.cookies && req.cookies.csrfToken;
  const headerToken = req.get("x-csrf-token");
  if (
    !cookieToken ||
    !headerToken ||
    cookieToken.length !== headerToken.length ||
    !crypto.timingSafeEqual(Buffer.from(cookieToken), Buffer.from(headerToken))
  ) {
    return next(new AppError("Security token missing or invalid. Refresh the page and try again.", 403));
  }
  next();
};

module.exports = { issueCsrfToken, verifyCsrf };
