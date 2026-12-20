import "dotenv/config";
import { Server } from '@hocuspocus/server';
import * as Y from 'yjs';
import { prisma } from './lib/prisma';
import jwt from 'jsonwebtoken';

const SECRET = process.env.JWT_SECRET || 'dev_secret';

// ✅ Cloud-aware port (Render will inject this)
const PORT = Number(process.env.PORT) || 1234;

const server = new Server({
  port: PORT,

  async onAuthenticate({ token, documentName }) {
    if (!token) {
      console.log(`[collab] No token for doc "${documentName}" — allowing guest socket (DEV).`);
      return {
        id: 'guest-' + Math.random().toString(36).slice(2, 11),
        name: 'Guest',
        color: '#999999',
      };
    }

    try {
      const decoded = jwt.verify(token, SECRET) as { userId: string; email?: string };
      return {
        id: decoded.userId,
        name: decoded.email ? decoded.email.split('@')[0] : 'User',
        color: '#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0'),
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('[collab] Auth failed:', message);
      throw new Error('Invalid token');
    }
  },

  async onLoadDocument({ documentName }) {
    const doc = await prisma.document.findUnique({
      where: { doc_id: documentName },
      select: { yjs_state: true },
    });

    if (!doc || !doc.yjs_state) {
      const ydoc = new Y.Doc();
      return Y.encodeStateAsUpdate(ydoc);
    }

    return doc.yjs_state;
  },

  async onStoreDocument({ documentName, document }) {
    const state = Y.encodeStateAsUpdate(document);
    try {
      await prisma.document.update({
        where: { doc_id: documentName },
        data: {
          yjs_state: Buffer.from(state),
          updated_at: new Date(),
        },
      });
      console.log(`[collab] ✅ Saved document state: ${documentName}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`[collab] Failed to store document ${documentName}:`, message);
    }
  },

  async onConnect(data) {
    console.log(`[collab] 🔗 Client connected to doc: ${data.documentName}`);
  },
  async onDisconnect(data) {
    console.log(`[collab] ❌ Client disconnected from doc: ${data.documentName}`);
  },
});

server.listen();
console.log(`⚡ SyncWrite Collab Server running on port ${PORT}`);