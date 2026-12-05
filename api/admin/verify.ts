import type { ApiRequest, ApiResponse } from '../../server/backend.ts';
import { authenticateAdminRequest, sendJson } from '../../server/backend.ts';

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const auth = authenticateAdminRequest(req);
  if ('error' in auth) {
    sendJson(res, auth.status, { error: auth.error });
    return;
  }

  sendJson(res, 200, { authenticated: true });
}
