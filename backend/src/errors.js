class HttpError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const E = {
  badRequest: (message, details) => new HttpError(400, 'VALIDATION_ERROR', message, details),
  unauthorized: (message = 'Unauthorized') => new HttpError(401, 'UNAUTHORIZED', message),
  forbidden: (message = 'Forbidden') => new HttpError(403, 'FORBIDDEN', message),
  notFound: (message = 'Not found') => new HttpError(404, 'NOT_FOUND', message),
  conflict: (message = 'Conflict') => new HttpError(409, 'CONFLICT', message),
};

// OpenAPI "Error" semasi: { code, message, details }
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  const status = err.status || 500;
  const body = {
     code: err.code || (status === 400 ? 'VALIDATION_ERROR' : 'INTERNAL_ERROR'),
     message: status === 500 ? 'Internal server error' : err.message,
  };
  if (err.details) body.details = err.details;
  if (status === 500) console.error(err);
  res.status(status).json(body);
}

module.exports = { HttpError, E, errorHandler };
