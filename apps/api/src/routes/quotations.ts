import type { FastifyInstance } from 'fastify';
import { and, desc, eq } from 'drizzle-orm';
import { quotationSchema, quotationTotal } from '@aff/shared';
import { db, schema } from '../db/client';
import { notFound } from '../lib/errors';
import { parse } from '../lib/validate';
import { getSetting, setSetting } from '../services/settings';

/** Quotations: simple estimates shared as PDF. They never block a date. */
export default async function quotationRoutes(app: FastifyInstance) {
  const pre = { preHandler: [app.authenticate, app.requireTenant] };
  const T = (req: { auth: { tenantId: string | null } }) => req.auth.tenantId!;
  const idParam = (req: { params: unknown }) => (req.params as { id: string }).id;
  const own = async (tenantId: string, id: string) => {
    const [q] = await db.select().from(schema.quotations).where(and(eq(schema.quotations.id, id), eq(schema.quotations.tenantId, tenantId)));
    if (!q) throw notFound('Quotation not found');
    return q;
  };
  const view = (q: typeof schema.quotations.$inferSelect) => ({ id: q.id, quoteNo: q.quoteNo, total: q.total, createdAt: q.createdAt, ...(q.data as object) });

  app.get('/api/quotations', pre, async (req) =>
    db
      .select({ id: schema.quotations.id, quoteNo: schema.quotations.quoteNo, partyName: schema.quotations.partyName, mobile: schema.quotations.mobile, quoteDate: schema.quotations.quoteDate, total: schema.quotations.total })
      .from(schema.quotations)
      .where(eq(schema.quotations.tenantId, T(req)))
      .orderBy(desc(schema.quotations.quoteDate), desc(schema.quotations.createdAt))
      .limit(300),
  );

  app.get('/api/quotations/:id', pre, async (req) => view(await own(T(req), idParam(req))));

  const save = async (tenantId: string, userId: string, body: ReturnType<typeof quotationSchema.parse>, id?: string) => {
    const total = quotationTotal(body).total;
    const fields = { partyName: body.partyName, mobile: body.mobile, quoteDate: body.quoteDate, total, data: body, updatedAt: new Date() };
    if (id) {
      await own(tenantId, id);
      const [row] = await db.update(schema.quotations).set(fields).where(eq(schema.quotations.id, id)).returning();
      return view(row);
    }
    return db.transaction(async (tx) => {
      const s = await getSetting<{ prefix?: string; next?: number }>(tenantId, 'quote-series', tx);
      const next = s.next ?? 1;
      await setSetting(tenantId, 'quote-series', { prefix: s.prefix ?? 'QT-', next: next + 1 }, tx);
      const quoteNo = `${s.prefix ?? 'QT-'}${String(next).padStart(4, '0')}`;
      const [row] = await tx.insert(schema.quotations).values({ ...fields, tenantId, quoteNo, createdBy: userId }).returning();
      return view(row);
    });
  };
  app.post('/api/quotations', pre, async (req) => save(T(req), req.auth.id, parse(quotationSchema, req.body)));
  app.put('/api/quotations/:id', pre, async (req) => save(T(req), req.auth.id, parse(quotationSchema, req.body), idParam(req)));
  app.delete('/api/quotations/:id', pre, async (req) => {
    const q = await own(T(req), idParam(req));
    await db.delete(schema.quotations).where(eq(schema.quotations.id, q.id));
    return { ok: true };
  });
}
