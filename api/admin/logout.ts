import type { ApiRequest, ApiResponse } from '../../server/backend.ts';
import { authenticateAdminRequest, revokeSessionToken, sendJson } from '../../server/backend.ts';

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

  revokeSessionToken(auth.payload);
  sendJson(res, 200, { ok: true });
}
