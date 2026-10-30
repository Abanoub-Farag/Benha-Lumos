export const authenticate = (req, res, next) => {
  // Auth middleware stub
  next();
};

export const authorize = (...roles) => {
  // RBAC authorization stub
  return (req, res, next) => {
    next();
  };
};

export default authenticate;
