export const validate = (schemas) => (req, res, next) => {
  if (schemas.params) Object.assign(req.params, schemas.params.parse(req.params));
  if (schemas.query)
    Object.defineProperty(req, 'query', {
      value: schemas.query.parse(req.query),
      writable: true,
      configurable: true,
    });
  if (schemas.body) req.body = schemas.body.parse(req.body);
  next(); // si parse() échoue, la ZodError part dans errorHandler
};