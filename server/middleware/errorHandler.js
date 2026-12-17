import { HttpError } from './HttpError.js';

export function errorHandler(err, _req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof HttpError) {
    const body = {
      error: {
        status: err.status,
        message: err.message,
      },
    };
    if (err.details !== undefined) {
      body.error.details = err.details;
    }
    return res.status(err.status).json(body);
  }

  if (
    err?.type === 'entity.parse.failed' ||
    (err instanceof SyntaxError && err.status === 400 && 'body' in err)
  ) {
    return res.status(400).json({
      error: {
        status: 400,
        message: 'Invalid JSON',
      },
    });
  }

  if (err?.name === 'ValidationError') {
    const details = Object.values(err.errors || {}).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    return res.status(400).json({
      error: {
        status: 400,
        message: 'Validation failed',
        details,
      },
    });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({
      error: {
        status: 400,
        message: 'Invalid id',
      },
    });
  }

  if (err?.code === 11000) {
    const fields = Object.keys(err.keyValue || {});
    const details = fields.map((field) => ({
      field,
      message: `${field} must be unique`,
    }));
    return res.status(409).json({
      error: {
        status: 409,
        message: 'Duplicate value',
        ...(details.length > 0 ? { details } : {}),
      },
    });
  }

  console.error('Unhandled error:', err);
  return res.status(500).json({
    error: {
      status: 500,
      message: 'Internal server error',
    },
  });
}
