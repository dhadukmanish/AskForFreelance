import type { FastifyInstance } from 'fastify';
import { and, asc, count, eq } from 'drizzle-orm';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { db, schema } from '../db/client';
import { env } from '../lib/env';
import { badRequest, notFound } from '../lib/errors';

const MAX_PER_BOOKING = 40;
const MAX_BYTES = 8 * 1024 * 1024;
const idParam = (req: { params: unknown }) => (req.params as { id: string }).id;
const filePath = (tenantId: string, id: string) => path.join(env.UPLOAD_DIR, 'photos', tenantId, `${id}.img`);

/** jpeg / png / webp by magic bytes — the content-type header alone is not trusted. */
function sniff(b: Buffer): string | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length > 8 && b.readUInt32BE(0) === 0x89504e47) return 'image/png';
  if (b.length > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

/** Remove the files of a booking's photos (rows go with the booking via cascade). */
export async function removeBookingPhotoFiles(tenantId: string, bookingId: string) {
  const rows = await db.select({ id: schema.bookingPhotos.id }).from(schema.bookingPhotos).where(eq(schema.bookingPhotos.bookingId, bookingId));
  await Promise.all(rows.map((r) => unlink(filePath(tenantId, r.id)).catch(() => undefined)));
}

export default async function photoRoutes(app: FastifyInstance) {
  const pre = { preHandler: [app.authenticate, app.requireTenant] };
  const T = (req: { auth: { tenantId: string | null } }) => req.auth.tenantId!;
  app.addContentTypeParser(['image/jpeg', 'image/png', 'image/webp'], { parseAs: 'buffer', bodyLimit: MAX_BYTES }, (_req, body, done) => done(null, body));

  const ownBooking = async (tenantId: string, id: string) => {
    const [b] = await db.select({ id: schema.bookings.id }).from(schema.bookings).where(and(eq(schema.bookings.id, id), eq(schema.bookings.tenantId, tenantId)));
    if (!b) throw notFound('Booking not found');
    return b;
  };
  const ownPhoto = async (tenantId: string, id: string) => {
    const [p] = await db.select().from(schema.bookingPhotos).where(and(eq(schema.bookingPhotos.id, id), eq(schema.bookingPhotos.tenantId, tenantId)));
    if (!p) throw notFound('Photo not found');
    return p;
  };

  app.get('/api/bookings/:id/photos', pre, async (req) => {
    await ownBooking(T(req), idParam(req));
    return db
      .select({ id: schema.bookingPhotos.id, createdAt: schema.bookingPhotos.createdAt })
      .from(schema.bookingPhotos)
      .where(eq(schema.bookingPhotos.bookingId, idParam(req)))
      .orderBy(asc(schema.bookingPhotos.createdAt));
  });

  app.post('/api/bookings/:id/photos', { ...pre, bodyLimit: MAX_BYTES }, async (req) => {
    const tenantId = T(req);
    const b = await ownBooking(tenantId, idParam(req));
    const body = req.body;
    if (!Buffer.isBuffer(body) || !body.length) throw badRequest('Send an image');
    const mime = sniff(body);
    if (!mime) throw badRequest('Only JPG, PNG or WEBP photos');
    const [{ n }] = await db.select({ n: count() }).from(schema.bookingPhotos).where(eq(schema.bookingPhotos.bookingId, b.id));
    if (n >= MAX_PER_BOOKING) throw badRequest(`Max ${MAX_PER_BOOKING} photos per booking`);
    const [row] = await db.insert(schema.bookingPhotos).values({ tenantId, bookingId: b.id, mime, bytes: body.length, createdBy: req.auth.id }).returning();
    try {
      await mkdir(path.dirname(filePath(tenantId, row.id)), { recursive: true });
      await writeFile(filePath(tenantId, row.id), body);
    } catch (e) {
      await db.delete(schema.bookingPhotos).where(eq(schema.bookingPhotos.id, row.id));
      throw e;
    }
    return { id: row.id, createdAt: row.createdAt };
  });

  app.get('/api/photos/:id', pre, async (req, reply) => {
    const p = await ownPhoto(T(req), idParam(req));
    const buf = await readFile(filePath(p.tenantId, p.id)).catch(() => null);
    if (!buf) throw notFound('Photo file missing');
    return reply.header('Content-Type', p.mime).header('Cache-Control', 'private, max-age=604800').send(buf);
  });

  app.delete('/api/photos/:id', pre, async (req) => {
    const p = await ownPhoto(T(req), idParam(req));
    await db.delete(schema.bookingPhotos).where(eq(schema.bookingPhotos.id, p.id));
    await unlink(filePath(p.tenantId, p.id)).catch(() => undefined);
    return { ok: true };
  });
}
