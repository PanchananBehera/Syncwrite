import { Router, Response } from "express";
import { prisma } from "../lib/prisma";
import { logEvent } from "../lib/audit";
import { requireAuth, AuthRequest } from "../middleware/auth";

const router = Router();
router.use(requireAuth);

function getParam(value: string | string[]): string {
  return Array.isArray(value) ? value[0] : value;
}

async function getDocumentAccess(docId: string, userId: string) {
  const doc = await prisma.document.findUnique({ where: { doc_id: docId } });
  if (!doc) return { doc: null, isOwner: false, permission: null };
  const isOwner = doc.owner_id === userId;
  const permission = await prisma.permission.findUnique({
    where: { doc_id_user_id: { doc_id: docId, user_id: userId } },
  });
  return { doc, isOwner, permission };
}

router.post("/", async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId;
  const title =
    typeof req.body?.title === "string" && req.body.title.trim()
      ? req.body.title.trim()
      : "Untitled Document";

  const doc = await prisma.document.create({
    data: { title, owner_id: userId },
  });

  await logEvent(userId, "CREATE_DOC", doc.doc_id, req.ip);
  return res.status(201).json(doc);
});

router.get("/", async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId;
  const search = req.query.q as string;

  const whereClause: any = {
    OR: [
      { owner_id: userId },
      { permissions: { some: { user_id: userId } } },
    ],
  };

  if (search) {
    whereClause.AND = {
      title: { contains: search, mode: "insensitive" },
    };
  }

  const docs = await prisma.document.findMany({
    where: whereClause,
    orderBy: { updated_at: "desc" },
    select: { doc_id: true, title: true, updated_at: true, owner_id: true },
  });

  return res.json(docs);
});

// FR: Documents shared with the current user (not owned by them)
router.get("/shared-with-me", async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId;

  const perms = await prisma.permission.findMany({ where: { user_id: userId } });
  const docIds = perms.map((p) => p.doc_id);
  if (docIds.length === 0) return res.json([]);

  const docs = await prisma.document.findMany({
    where: { doc_id: { in: docIds }, owner_id: { not: userId } },
    include: { owner: { select: { name: true, email: true } } },
    orderBy: { updated_at: "desc" },
  });

  const roleMap: Record<string, string> = {};
  perms.forEach((p) => (roleMap[p.doc_id] = p.role));

  return res.json(docs.map((d) => ({ ...d, myRole: roleMap[d.doc_id] })));
});

router.patch("/:id", async (req: AuthRequest, res: Response) => {
  const id = getParam(req.params.id);
  const { title } = req.body;
  const userId = req.user!.userId;

  if (!title) return res.status(400).json({ error: "Title is required" });

  const doc = await prisma.document.findUnique({ where: { doc_id: id } });
  if (!doc) return res.status(404).json({ error: "Document not found" });
  if (doc.owner_id !== userId)
    return res.status(403).json({ error: "Only the owner can rename" });

  const updated = await prisma.document.update({
    where: { doc_id: id },
    data: { title },
  });

  await logEvent(userId, "RENAME_DOC", id, req.ip);
  return res.json(updated);
});

router.delete("/:id", async (req: AuthRequest, res: Response) => {
  const id = getParam(req.params.id);
  const userId = req.user!.userId;

  const doc = await prisma.document.findUnique({ where: { doc_id: id } });
  if (!doc) return res.status(404).json({ error: "Document not found" });
  if (doc.owner_id !== userId)
    return res.status(403).json({ error: "Only the owner can delete" });

  await prisma.document.delete({ where: { doc_id: id } });

  await logEvent(userId, "DELETE_DOC", id, req.ip);
  return res.json({ message: "Document deleted successfully" });
});

router.post("/:id/share", async (req: AuthRequest, res: Response) => {
  const id = getParam(req.params.id);
  const { email, role } = req.body;
  const userId = req.user!.userId;

  if (role !== "VIEW" && role !== "EDIT") {
    return res.status(400).json({ error: "Role must be VIEW or EDIT" });
  }

  const doc = await prisma.document.findUnique({ where: { doc_id: id } });
  if (!doc) return res.status(404).json({ error: "Document not found" });
  if (doc.owner_id !== userId)
    return res.status(403).json({ error: "Only the owner can share" });

  const targetUser = await prisma.user.findUnique({ where: { email } });
  if (!targetUser) return res.status(404).json({ error: "User not found" });
  if (targetUser.user_id === userId)
    return res.status(400).json({ error: "Cannot share with yourself" });

  const permission = await prisma.permission.upsert({
    where: {
      doc_id_user_id: { doc_id: id, user_id: targetUser.user_id },
    },
    update: { role },
    create: { doc_id: id, user_id: targetUser.user_id, role },
  });

  await logEvent(userId, "SHARE_DOC", id, req.ip);
  return res.json(permission);
});

router.get("/:id/permissions", async (req: AuthRequest, res: Response) => {
  const id = getParam(req.params.id);
  const userId = req.user!.userId;

  const { doc, isOwner, permission } = await getDocumentAccess(id, userId);
  if (!doc) return res.status(404).json({ error: "Document not found" });
  if (!isOwner && !permission)
    return res.status(403).json({ error: "Access denied" });

  const permissions = await prisma.permission.findMany({
    where: { doc_id: id },
    include: { user: { select: { name: true, email: true } } },
  });

  return res.json({
    isOwner,
    myRole: isOwner ? "OWNER" : permission?.role,
    permissions,
  });
});

router.post("/:id/versions", async (req: AuthRequest, res: Response) => {
  const id = getParam(req.params.id);
  const { state } = req.body;
  const userId = req.user!.userId;

  if (!state || typeof state !== "string") {
    return res.status(400).json({ error: "Document state is required" });
  }

  const { doc, isOwner, permission } = await getDocumentAccess(id, userId);
  if (!doc) return res.status(404).json({ error: "Document not found" });
  if (!isOwner && permission?.role !== "EDIT") {
    return res.status(403).json({ error: "Only editors can save versions" });
  }

  const version = await prisma.version.create({
    data: {
      doc_id: id,
      created_by: userId,
      snapshot: Buffer.from(state, "base64"),
    },
  });

  await logEvent(userId, "SAVE_VERSION", id, req.ip);
  return res.status(201).json(version);
});

router.get("/:id/versions", async (req: AuthRequest, res: Response) => {
  const id = getParam(req.params.id);
  const userId = req.user!.userId;

  const { doc, isOwner, permission } = await getDocumentAccess(id, userId);
  if (!doc) return res.status(404).json({ error: "Document not found" });
  if (!isOwner && !permission)
    return res.status(403).json({ error: "Access denied" });

  const versions = await prisma.version.findMany({
    where: { doc_id: id },
    include: { creator: { select: { name: true } } },
    orderBy: { created_at: "desc" },
  });
  return res.json(versions.map((v) => ({ ...v, user: v.creator })));
});

router.post("/:id/versions/:vid/restore", async (req: AuthRequest, res: Response) => {
  const id = getParam(req.params.id);
  const vid = getParam(req.params.vid);
  const userId = req.user!.userId;

  const { doc, isOwner, permission } = await getDocumentAccess(id, userId);
  if (!doc) return res.status(404).json({ error: "Document not found" });
  if (!isOwner && permission?.role !== "EDIT")
    return res.status(403).json({ error: "Only editors can restore versions" });

  const version = await prisma.version.findUnique({ where: { version_id: vid } });
  if (!version || version.doc_id !== id)
    return res.status(404).json({ error: "Version not found" });

  return res.json({ state: Buffer.from(version.snapshot).toString("base64") });
});

export default router;
