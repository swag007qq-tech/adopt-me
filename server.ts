import http from 'node:http';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import {
  attemptAdminLogin,
  attemptAdminSetup,
  authenticateAdminRequest,
  createProduct,
  deleteProduct,
  getAdminConfiguredStatus,
  listProducts,
  parseProductInput,
  revokeSessionToken,
  trackCartInterest,
  updateProduct,
} from './server/backend.ts';
import type { ApiRequest, TokenPayload } from './server/backend.ts';
import type { CatalogSlot } from './src/data/products.ts';

dotenv.config();

const PORT = 3000;

interface AuthenticatedRequest extends Request {
  adminTokenPayload?: TokenPayload;
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const auth = authenticateAdminRequest(req as ApiRequest);
  if ('error' in auth) {
    res.status(auth.status).json({ error: auth.error });
    return;
  }
  req.adminTokenPayload = auth.payload;
  next();
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  let wss: WebSocketServer | null = null;

  const broadcastProductsSync = async (productsOverride?: CatalogSlot[]): Promise<void> => {
    if (!wss || wss.clients.size === 0) return;
    try {
      const products = productsOverride ?? (await listProducts());
      const payload = JSON.stringify({ type: 'products:sync', products });
      for (const client of wss.clients) {
        if (client.readyState === WebSocket.OPEN) {
          try {
            client.send(payload);
          } catch {
            // Ignore individual socket send errors
          }
        }
      }
    } catch {
      // Ignore broadcast errors
    }
  };

  app.get('/api/products', async (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const products = await listProducts();
      res.json({ products });
    } catch (err) {
      console.error(err);
      const message = err instanceof Error ? err.message : 'Не удалось загрузить товары';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/products/:id/cart-track', async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      res.status(400).json({ error: 'Некорректный товар' });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const sessionId = typeof body?.sessionId === 'string' ? body.sessionId.trim() : '';
    if (!/^[a-zA-Z0-9_-]{8,64}$/.test(sessionId)) {
      res.status(400).json({ error: 'Некорректная сессия' });
      return;
    }

    try {
      const result = await trackCartInterest(id, sessionId);
      if (!result) {
        res.status(404).json({ error: `Товар с ID ${id} не найден в базе данных` });
        return;
      }
      if (result.changed) {
        void broadcastProductsSync();
      }
      res.json({ cartUserCount: result.cartUserCount });
    } catch (err) {
      console.error(err);
      const message = err instanceof Error ? err.message : 'Не удалось обновить счётчик';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/admin/status', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ configured: getAdminConfiguredStatus() });
  });

  app.post('/api/admin/setup', (req: Request, res: Response) => {
    const result = attemptAdminSetup(req as ApiRequest, req.body);
    res.status(result.status).json(result.payload);
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const result = attemptAdminLogin(req as ApiRequest, req.body);
    res.status(result.status).json(result.payload);
  });

  app.get('/api/admin/verify', requireAdmin, (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ authenticated: true });
  });

  app.post('/api/admin/logout', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    if (req.adminTokenPayload) {
      revokeSessionToken(req.adminTokenPayload);
    }
    res.json({ ok: true });
  });

  app.post('/api/admin/products', requireAdmin, async (req: Request, res: Response) => {
    const parsed = parseProductInput(req.body);
    if ('error' in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    try {
      const result = await createProduct(parsed);
      void broadcastProductsSync(result.products);
      res.status(201).json(result);
    } catch (err) {
      console.error(err);
      const message = err instanceof Error ? err.message : 'Не удалось добавить товар';
      res.status(500).json({ error: message });
    }
  });

  app.put('/api/admin/products/:id', requireAdmin, async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      res.status(400).json({ error: 'Некорректный идентификатор товара' });
      return;
    }
    const parsed = parseProductInput(req.body);
    if ('error' in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    try {
      const result = await updateProduct(id, parsed);
      if (!result) {
        res.status(404).json({ error: `Товар с ID ${id} не найден в таблице adopt_me_products` });
        return;
      }
      void broadcastProductsSync(result.products);
      res.json(result);
    } catch (err) {
      console.error(err);
      const message = err instanceof Error ? err.message : 'Не удалось обновить товар';
      res.status(500).json({ error: message });
    }
  });

  app.delete('/api/admin/products/:id', requireAdmin, async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      res.status(400).json({ error: 'Некорректный идентификатор товара' });
      return;
    }
    try {
      const products = await deleteProduct(id);
      if (!products) {
        res.status(404).json({ error: `Товар с ID ${id} не найден в таблице adopt_me_products` });
        return;
      }
      void broadcastProductsSync(products);
      res.json({ products });
    } catch (err) {
      console.error(err);
      const message = err instanceof Error ? err.message : 'Не удалось удалить товар';
      res.status(500).json({ error: message });
    }
  });

  const server = http.createServer(app);
  const aliveClients = new WeakSet<WebSocket>();
  wss = new WebSocketServer({ server, path: '/ws', maxPayload: 64 * 1024 });

  wss.on('connection', async (socket: WebSocket) => {
    aliveClients.add(socket);
    try {
      const products = await listProducts();
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: 'products:sync', products }));
      }
    } catch {
      // Ignore immediate sync error
    }

    socket.on('pong', () => {
      aliveClients.add(socket);
    });

    socket.on('message', async (rawData) => {
      try {
        const text = typeof rawData === 'string' ? rawData : rawData.toString('utf8');
        if (text.length > 2048) return;
        const msg = JSON.parse(text) as { type?: unknown };
        if (msg.type === 'sync:request' && socket.readyState === WebSocket.OPEN) {
          const products = await listProducts();
          if (socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({ type: 'products:sync', products }));
          }
        } else if (msg.type === 'ping' && socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({ type: 'pong' }));
        }
      } catch {
        // Ignore malformed socket frames
      }
    });
  });

  const heartbeatInterval = setInterval(() => {
    if (!wss) return;
    for (const client of wss.clients) {
      if (!aliveClients.has(client)) {
        client.terminate();
        continue;
      }
      aliveClients.delete(client);
      if (client.readyState === WebSocket.OPEN) {
        client.ping();
      }
    }
  }, 25000);

  wss.on('close', () => {
    clearInterval(heartbeatInterval);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { maxAge: '7d' }));
    app.get('*', (req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
