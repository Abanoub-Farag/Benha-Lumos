export const validate = (schema) => {
  return (req, res, next) => {
    try {
      // Validate request body, params, query based on schema
      const validParts = {};
      
      if (schema.body) {
        validParts.body = schema.body.parse(req.body);
      }
      
      if (schema.params) {
        validParts.params = schema.params.parse(req.params);
      }
      
      if (schema.query) {
        validParts.query = schema.query.parse(req.query);
      }
      
      // Merge validated data back into request
      if (validParts.body) req.body = validParts.body;
      if (validParts.params) req.params = validParts.params;
      if (validParts.query) req.query = validParts.query;
      
      next();
    } catch (error) {
      const formattedErrors = error.errors
        ? error.errors.map(err => ({
            field: err.path ? err.path.filter(p => p !== 'body' && p !== 'params' && p !== 'query').join('.') || err.path.join('.') : '',
            message: err.message
          }))
        : [{ message: error.message }];

      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: formattedErrors
      });
    }
  };
};

export default validate;
