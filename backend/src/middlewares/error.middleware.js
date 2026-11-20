export const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  if (err.code === 'P2025') {
    statusCode = 404;
    message = 'Resource not found';
  }

  const response = {
    success: false,
    message
  };

  if (err.errors) {
    response.errors = err.errors;
  }

  if (err.data !== undefined) {
    response.data = err.data;
  }

  res.status(statusCode).json(response);
};

export default errorHandler;
