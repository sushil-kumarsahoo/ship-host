const jwt = require("jsonwebtoken");

function requireAuth(req, res, next) {
  const bearer = req.headers.authorization?.startsWith("Bearer ")
    ? req.headers.authorization.slice(7)
    : null;
  const token = req.cookies?.token || bearer;
  if (!token) {
    return res.status(401).json({ error: "unauthorized: missing token" });
  }

  try{
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    return next();
  } catch(error){
    console.log(error);
    return res.status(401).json({error: "unauthorized: invalid token"})
  }
}

module.exports = {requireAuth};