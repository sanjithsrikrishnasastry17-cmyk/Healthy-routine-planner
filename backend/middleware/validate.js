// Validates req[source] with a zod schema and stores parsed data in req.valid[source]
module.exports = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source] ?? {});
  if (!result.success) return next(result.error);
  req.valid = req.valid || {};
  req.valid[source] = result.data;
  return next();
};
