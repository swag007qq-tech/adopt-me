import type { ApiRequest, ApiResponse } from '../../server/backend.ts';
import { attemptAdminLogin, readJsonBody, sendJson } from '../../server/backend.ts';

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const body = await readJsonBody(req);
  const result = attemptAdminLogin(req, body);
  sendJson(res, result.status, result.payload);
}
