import type { ApiRequest, ApiResponse } from '../server/backend.ts';
import { listProducts, sendJson } from '../server/backend.ts';

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  try {
    const products = await listProducts();
    sendJson(res, 200, { products });
  } catch (err) {
    console.error(err);
    const message = err instanceof Error ? err.message : 'Не удалось загрузить товары';
    sendJson(res, 500, { error: message });
  }
}
