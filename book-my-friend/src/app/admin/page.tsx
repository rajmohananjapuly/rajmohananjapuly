import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { adminCancelBooking, adminResolveReport, adminSetUserStatus, adminSetVerification } from "@/lib/actions";
import { Avatar } from "@/components/Avatar";
import { StatusBadge } from "@/components/StatusBadge";
import { formatINR } from "@/lib/pricing";
import { formatDateTime } from "@/lib/format";

export const metadata = { title: "Admin" };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string }> }) {
  await requireAdmin();
  const { tab = "overview", q = "" } = await searchParams;

  const [users, companions, bookings, paid, openReports, pendingVerifications] = await Promise.all([
    db.user.count(),
    db.companionProfile.count({ where: { isActive: true } }),
    db.booking.count(),
    db.booking.aggregate({ where: { paymentStatus: "PAID" }, _sum: { subtotal: true, platformFee: true } }),
    db.report.count({ where: { status: "OPEN" } }),
    db.companionProfile.count({ where: { verificationStatus: "PENDING" } }),
  ]);

  const tabs = [
    ["overview", "Overview"],
    ["verifications", `Verifications${pendingVerifications ? ` (${pendingVerifications})` : ""}`],
    ["reports", `Reports${openReports ? ` (${openReports})` : ""}`],
    ["users", "Users"],
    ["bookings", "Bookings"],
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-xs font-bold uppercase tracking-widest text-brand">Safety &amp; operations</div>
          <h1 className="text-3xl font-extrabold">Admin</h1>
        </div>
        <nav className="flex flex-wrap gap-2">
          {tabs.map(([key, label]) => (
            <Link key={key} href={`/admin?tab=${key}`} className={`chip ${tab === key ? "chip-active" : ""}`}>{label}</Link>
          ))}
        </nav>
      </div>

      {tab === "overview" && (
        <div className="mt-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            ["Users", String(users)],
            ["Active companions", String(companions)],
            ["Bookings", String(bookings)],
            ["Paid GMV", formatINR(paid._sum.subtotal ?? 0)],
            ["Platform fees", formatINR(paid._sum.platformFee ?? 0)],
            ["Open reports", String(openReports)],
          ].map(([k, v]) => (
            <div key={k} className="card p-4">
              <div className="text-xs uppercase tracking-wide text-muted">{k}</div>
              <div className="mt-1 text-2xl font-extrabold">{v}</div>
            </div>
          ))}
        </div>
      )}

      {tab === "verifications" && <Verifications />}
      {tab === "reports" && <Reports />}
      {tab === "users" && <Users q={q} />}
      {tab === "bookings" && <Bookings />}
    </div>
  );
}

async function Verifications() {
  const rows = await db.companionProfile.findMany({
    where: { verificationStatus: { in: ["PENDING", "REJECTED"] } },
    include: { user: true },
    orderBy: { createdAt: "desc" },
  });
  if (rows.length === 0) return <p className="card mt-6 p-6 text-sm text-muted">No verifications waiting.</p>;
  return (
    <ul className="mt-6 grid gap-3">
      {rows.map((c) => (
        <li key={c.id} className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
          <Avatar name={c.user.name} src={c.user.avatarUrl} size={48} />
          <div className="min-w-0 flex-1">
            <div className="font-semibold">{c.user.name} <span className="text-xs text-muted">· {c.city} · {c.user.email}</span></div>
            <div className="text-sm text-muted">{c.headline}</div>
            <div className="mt-1 text-xs text-muted">Status: {c.verificationStatus}</div>
          </div>
          {c.idDocumentUrl && (
            <a href={c.idDocumentUrl} target="_blank" rel="noreferrer" className="relative block h-20 w-28 overflow-hidden rounded-xl border border-border">
              <Image src={c.idDocumentUrl} alt="ID document" fill sizes="112px" className="object-cover" />
            </a>
          )}
          <form action={adminSetVerification} className="flex gap-2">
            <input type="hidden" name="companionId" value={c.id} />
            <button name="decision" value="VERIFIED" className="btn-primary px-3 py-1.5 text-xs">Approve</button>
            <button name="decision" value="REJECTED" className="btn-secondary px-3 py-1.5 text-xs">Reject</button>
          </form>
        </li>
      ))}
    </ul>
  );
}

async function Reports() {
  const rows = await db.report.findMany({
    include: { reporter: true, target: { include: { companionProfile: true } }, booking: true },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 50,
  });
  if (rows.length === 0) return <p className="card mt-6 p-6 text-sm text-muted">No reports yet.</p>;
  return (
    <ul className="mt-6 grid gap-3">
      {rows.map((r) => (
        <li key={r.id} className={`card p-4 ${r.status === "RESOLVED" ? "opacity-60" : ""}`}>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`sticker ${r.status === "OPEN" ? "bg-rose-100 text-rose-800" : "bg-border text-muted"}`}>{r.status}</span>
            <span className="font-semibold">{r.reason}</span>
            <span className="text-xs text-muted">· {formatDateTime(r.createdAt)}</span>
          </div>
          <p className="mt-2 text-sm">{r.details}</p>
          <div className="mt-2 text-xs text-muted">
            Reported by <strong>{r.reporter.name}</strong> about <strong>{r.target.name}</strong>
            {r.target.companionProfile ? " (companion)" : " (customer)"}
            {r.booking && <> · <Link href={`/bookings/${r.booking.id}`} className="text-brand underline">booking</Link></>}
            {r.resolution && <> · Resolution: {r.resolution}</>}
          </div>
          {r.status === "OPEN" && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <form action={adminResolveReport} className="flex flex-1 gap-2">
                <input type="hidden" name="reportId" value={r.id} />
                <input name="resolution" className="input py-1.5 text-xs" placeholder="Resolution note (optional)" />
                <button className="btn-secondary px-3 py-1.5 text-xs">Resolve</button>
              </form>
              {r.target.status === "ACTIVE" && (
                <form action={adminSetUserStatus}>
                  <input type="hidden" name="userId" value={r.target.id} />
                  <button name="status" value="SUSPENDED" className="btn-brand px-3 py-1.5 text-xs">Suspend {r.target.name.split(" ")[0]}</button>
                </form>
              )}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

async function Users({ q }: { q: string }) {
  const rows = await db.user.findMany({
    where: q ? { OR: [{ name: { contains: q } }, { email: { contains: q } }, { phone: { contains: q } }] } : undefined,
    include: { companionProfile: { select: { id: true, verificationStatus: true } }, _count: { select: { bookings: true, reportsReceived: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return (
    <div className="mt-6">
      <form className="mb-3 flex gap-2">
        <input type="hidden" name="tab" value="users" />
        <input name="q" defaultValue={q} className="input" placeholder="Search name, email or phone" />
        <button className="btn-secondary">Search</button>
      </form>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-background text-left text-xs uppercase tracking-wide text-muted">
            <tr><th className="p-3">User</th><th className="p-3">Role</th><th className="p-3">Bookings</th><th className="p-3">Reports</th><th className="p-3">Status</th><th className="p-3"></th></tr>
          </thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id} className="border-t border-border">
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <Avatar name={u.name} src={u.avatarUrl} size={32} />
                    <div>
                      <div className="font-semibold">{u.name}</div>
                      <div className="text-xs text-muted">{u.email}{u.phone ? ` · ${u.phone}` : ""} · {u.city}</div>
                    </div>
                  </div>
                </td>
                <td className="p-3">{u.role}{u.companionProfile ? ` · ${u.companionProfile.verificationStatus}` : ""}</td>
                <td className="p-3">{u._count.bookings}</td>
                <td className="p-3">{u._count.reportsReceived}</td>
                <td className="p-3"><span className={`sticker ${u.status === "ACTIVE" ? "bg-lime text-ink" : "bg-rose-100 text-rose-800"}`}>{u.status}</span></td>
                <td className="p-3 text-right">
                  {u.role !== "ADMIN" && (
                    <form action={adminSetUserStatus}>
                      <input type="hidden" name="userId" value={u.id} />
                      {u.status === "ACTIVE" ? (
                        <button name="status" value="SUSPENDED" className="btn-secondary px-3 py-1.5 text-xs">Suspend</button>
                      ) : (
                        <button name="status" value="ACTIVE" className="btn-primary px-3 py-1.5 text-xs">Reinstate</button>
                      )}
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

async function Bookings() {
  const rows = await db.booking.findMany({
    include: { customer: true, companion: { include: { user: true } }, category: true },
    orderBy: { createdAt: "desc" },
    take: 60,
  });
  return (
    <div className="card mt-6 overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-background text-left text-xs uppercase tracking-wide text-muted">
          <tr><th className="p-3">When</th><th className="p-3">Customer</th><th className="p-3">Companion</th><th className="p-3">Type</th><th className="p-3">Total</th><th className="p-3">Payment</th><th className="p-3">Status</th><th className="p-3"></th></tr>
        </thead>
        <tbody>
          {rows.map((b) => (
            <tr key={b.id} className="border-t border-border">
              <td className="p-3 whitespace-nowrap"><Link href={`/bookings/${b.id}`} className="text-brand underline">{formatDateTime(b.startAt)}</Link></td>
              <td className="p-3">{b.customer.name}</td>
              <td className="p-3">{b.companion.user.name}</td>
              <td className="p-3">{b.category.emoji} {b.category.name} · {b.hours}h</td>
              <td className="p-3">{formatINR(b.total)}</td>
              <td className="p-3">{b.paymentStatus}{b.paymentMethod ? ` · ${b.paymentMethod}` : ""}</td>
              <td className="p-3"><StatusBadge status={b.status} /></td>
              <td className="p-3 text-right">
                {["REQUESTED", "CONFIRMED", "IN_PROGRESS"].includes(b.status) && (
                  <form action={adminCancelBooking}>
                    <input type="hidden" name="bookingId" value={b.id} />
                    <button className="btn-secondary px-3 py-1.5 text-xs">Cancel &amp; refund</button>
                  </form>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
