import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin/authz";
import { logAdminAction } from "@/lib/admin/audit";
import { parseDateRange } from "@/lib/admin/date-range";
import {
  EXPORT_ROW_LIMIT,
  exportTransactions,
  parseTransactionFilters,
  transactionsToCsv,
} from "@/lib/admin/queries/finance";

/**
 * CSV of the transactions the finance page shows (same range and filters), SUPER_ADMIN only.
 * It contains customer names and emails, so every export is written to the audit log.
 */
export async function GET(req: Request) {
  const actor = await requireAdminApi(req, "SUPER_ADMIN");
  if (actor instanceof NextResponse) return actor;

  const params = Object.fromEntries(new URL(req.url).searchParams);
  const range = parseDateRange(params);
  const filters = parseTransactionFilters(params);

  try {
    const rows = await exportTransactions(filters, range);

    await logAdminAction({
      actor,
      action: "ADMIN_FINANCE_EXPORT",
      entityType: "Transaction",
      entityId: "export",
      metadata: {
        from: range.from,
        to: range.to,
        filters: { ...filters, page: undefined },
        rows: rows.length,
        truncated: rows.length >= EXPORT_ROW_LIMIT,
      },
    });

    return new NextResponse(transactionsToCsv(rows), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="docnova-transactions-${range.from}_${range.to}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("[ADMIN_FINANCE_EXPORT]", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Eksport qilib bo'lmadi" }, { status: 500 });
  }
}
