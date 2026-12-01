const jwt = require("jsonwebtoken");
const redis = require("../config/cache.config");
// create Auth Middleware
const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const bearerToken =
      authHeader && authHeader.startsWith("Bearer ")
        ? authHeader.slice(7).trim()
        : null;
    
    const token = req.cookies?.token || bearerToken;
    
    if (!token) {
      return res.status(401).json({
        Message: "No Token Provided",
      });
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // check if the token is blacklisted or not from redis
    const isBlackListed = await redis.get(`blacklist:${token}`);
    if (isBlackListed) {
      return res.status(401).json({
        Message: "Token is blacklisted. Please login again.",
      });
    }

    // Now set this decoded part to user
    req.user = decoded;
    req.token = token; // logout ke liye
    next();
  } catch (error) {
    return res.status(401).json({
      Message: "401 Unauthorized Access!",
      Error: error.message,
    });
  }
};

module.exports = authMiddleware;
