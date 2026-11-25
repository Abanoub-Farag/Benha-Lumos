export const validate = (schema) => {
  return (req, res, next) => {
    try {
      // Validate request body, params, query based on schema
      // In Zod v4, ZodObject properties are accessed via .shape, not directly on the object.
      // The schemas are defined as z.object({ body: ..., params: ..., query: ... })
      // so we access them via schema.shape.body, schema.shape.params, schema.shape.query.
      const validParts = {};
      const shape = schema.shape || {};

      if (shape.body) {
        validParts.body = shape.body.parse(req.body);
      }

      if (shape.params) {
        validParts.params = shape.params.parse(req.params);
      }

      if (shape.query) {
        validParts.query = shape.query.parse(req.query);
      }

      // Merge validated data back into request
      if (validParts.body !== undefined) req.body = validParts.body;
      if (validParts.params !== undefined) req.params = validParts.params;
      if (validParts.query !== undefined) req.query = validParts.query;

      next();
    } catch (error) {
      const formattedErrors = (error.issues || error.errors || []).map(err => ({
            field: err.path
              ? err.path.filter(p => p !== 'body' && p !== 'params' && p !== 'query').join('.') || err.path.join('.')
              : '',
            message: err.message
          }));

      if (formattedErrors.length === 0) {
        formattedErrors.push({ message: error.message || 'Validation failed' });
      }

      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: formattedErrors
      });
    }
  };
};

export default validate;
