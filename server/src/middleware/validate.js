const ApiError = require('../utils/ApiError');

/**
 * Builds a middleware that checks req[source] against a Zod schema.
 * On success the cleaned data is stored on req.validated[source].
 * On failure it returns 400 with a list of { field, message } errors.
 *
 * Usage: router.post('/', validate(createSchema), controller.create)
 */
function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source] ?? {});

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || source,
        message: issue.code === 'unrecognized_keys' ? `Unknown field(s): ${issue.keys.join(', ')}` : issue.message,
      }));
      return next(ApiError.badRequest('Validation failed', details));
    }

    req.validated = { ...req.validated, [source]: result.data };
    return next();
  };
}

module.exports = validate;
