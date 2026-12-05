import type { ApiRequest, ApiResponse } from '../../server/backend.ts';
import { getAdminConfiguredStatus, sendJson } from '../../server/backend.ts';

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  sendJson(res, 200, { configured: getAdminConfiguredStatus() });
}
