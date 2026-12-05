import type { ApiRequest, ApiResponse } from '../../../server/backend.ts';
import { getQueryId, readJsonBody, sendJson, trackCartInterest } from '../../../server/backend.ts';

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const id = getQueryId(req);
  if (!Number.isInteger(id) || id < 1) {
    sendJson(res, 400, { error: 'Некорректный товар' });
    return;
  }

  const body = (await readJsonBody(req)) as Record<string, unknown> | undefined;
  const sessionId = typeof body?.sessionId === 'string' ? body.sessionId.trim() : '';
  if (!/^[a-zA-Z0-9_-]{8,64}$/.test(sessionId)) {
    sendJson(res, 400, { error: 'Некорректная сессия' });
    return;
  }

  try {
    const result = await trackCartInterest(id, sessionId);
    if (!result) {
      sendJson(res, 404, { error: `Товар с ID ${id} не найден в базе данных` });
      return;
    }
    sendJson(res, 200, { cartUserCount: result.cartUserCount });
  } catch (err) {
    console.error(err);
    const message = err instanceof Error ? err.message : 'Не удалось обновить счётчик';
    sendJson(res, 500, { error: message });
  }
}
