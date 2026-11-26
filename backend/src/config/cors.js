export const createCorsOriginValidator = (configuredOrigin, nodeEnv = process.env.NODE_ENV) => {
  const configured = new URL(configuredOrigin);
  const isLoopback = (hostname) => hostname === 'localhost' || hostname === '127.0.0.1';

  return (origin, callback) => {
    if (!origin || origin === configured.origin) return callback(null, true);

    try {
      const request = new URL(origin);
      const allowLoopbackAlias = nodeEnv !== 'production'
        && isLoopback(configured.hostname)
        && isLoopback(request.hostname)
        && configured.protocol === request.protocol
        && configured.port === request.port;
      return callback(null, allowLoopbackAlias);
    } catch {
      return callback(null, false);
    }
  };
};

export default createCorsOriginValidator;
