import type { ApiRequest, ApiResponse } from '../../../server/backend.ts';
import {
  authenticateAdminRequest,
  deleteProduct,
  getQueryId,
  parseProductInput,
  readJsonBody,
  sendJson,
  updateProduct,
} from '../../../server/backend.ts';

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'PUT' && req.method !== 'DELETE') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const auth = authenticateAdminRequest(req);
  if ('error' in auth) {
    sendJson(res, auth.status, { error: auth.error });
    return;
  }

  const id = getQueryId(req);
  if (!Number.isInteger(id) || id < 1) {
    sendJson(res, 400, { error: 'Некорректный идентификатор товара' });
    return;
  }

  if (req.method === 'DELETE') {
    try {
      const products = await deleteProduct(id);
      if (!products) {
        sendJson(res, 404, { error: `Товар с ID ${id} не найден в таблице adopt_me_products` });
        return;
      }
      sendJson(res, 200, { products });
    } catch (err) {
      console.error(err);
      const message = err instanceof Error ? err.message : 'Не удалось удалить товар';
      sendJson(res, 500, { error: message });
    }
    return;
  }

  const body = await readJsonBody(req);
  const parsed = parseProductInput(body);
  if ('error' in parsed) {
    sendJson(res, 400, { error: parsed.error });
    return;
  }

  try {
    const result = await updateProduct(id, parsed);
    if (!result) {
      sendJson(res, 404, { error: `Товар с ID ${id} не найден в таблице adopt_me_products` });
      return;
    }
    sendJson(res, 200, result);
  } catch (err) {
    console.error(err);
    const message = err instanceof Error ? err.message : 'Не удалось обновить товар';
    sendJson(res, 500, { error: message });
  }
}
