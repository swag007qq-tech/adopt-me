import type { ApiRequest, ApiResponse } from '../../server/backend.ts';
import {
  authenticateAdminRequest,
  createProduct,
  parseProductInput,
  readJsonBody,
  sendJson,
} from '../../server/backend.ts';

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const auth = authenticateAdminRequest(req);
  if ('error' in auth) {
    sendJson(res, auth.status, { error: auth.error });
    return;
  }

  const body = await readJsonBody(req);
  const parsed = parseProductInput(body);
  if ('error' in parsed) {
    sendJson(res, 400, { error: parsed.error });
    return;
  }

  try {
    const result = await createProduct(parsed);
    sendJson(res, 201, result);
  } catch (err) {
    console.error(err);
    const message = err instanceof Error ? err.message : 'Не удалось добавить товар';
    sendJson(res, 500, { error: message });
  }
}
