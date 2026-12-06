// Fonctions utilitaires pour écrire la documentation OpenAPI plus court
export const json = (schema) => ({ 'application/json': { schema } });
export const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
export const res = (name) => ({ $ref: `#/components/responses/${name}` });
export const param = (name) => ({ $ref: `#/components/parameters/${name}` });
export const ok = (description, schema) => ({ description, content: json(schema) });
export const body = (name) => ({ required: true, content: json(ref(name)) });
export const secured = [{ bearerAuth: [] }];

export const E400 = res('BadRequest');
export const E401 = res('Unauthorized');
export const E403 = res('Forbidden');
export const E404 = res('NotFound');
export const E409 = res('Conflict');

export const list = (name) => ({
  type: 'object',
  properties: { data: { type: 'array', items: ref(name) }, pagination: ref('Pagination') },
});

export const str = (example, extra = {}) => ({ type: 'string', example, ...extra });
export const int = (example) => ({ type: 'integer', example });
export const dateTime = { type: 'string', format: 'date-time' };