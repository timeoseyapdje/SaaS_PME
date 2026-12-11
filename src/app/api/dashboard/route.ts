import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, isNextResponse } from "@/lib/auth-permissions";
import { convertCurrency } from "@/lib/currency";

type CurrencyGroup = { currency: string; _sum: Record<string, number | null> };

// KPIs are reported in XAF: amounts stored in other currencies must be converted before summing
function sumInXAF(groups: CurrencyGroup[], field: string): number {
  return groups.reduce((sum, g) => sum + convertCurrency(g._sum[field] || 0, g.currency, "XAF"), 0);
}

export async function GET() {
  try {
    const result = await requirePermission("dashboard", "view");
    if (isNextResponse(result)) return result;
    const companyId = result.session.user.companyId;

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const [
      invoiceRevenue,
      revenues,
      expenses,
      lastMonthInvoices,
      lastMonthRevenues,
      lastMonthExpenses,
      bankAccounts,
      pendingAmount,
      invoiceCounts,
      recentInvoices,
      pendingInvoices,
      allPaidInvoices,
      allRevenues,
      allExpenses,
      lowStockProducts,
      activeProductsCount,
      pendingOrdersCount,
    ] = await Promise.all([
      prisma.invoice.groupBy({
        by: ["currency"],
        where: { companyId, status: "PAID", paidAt: { gte: startOfMonth } },
        _sum: { total: true },
      }),
      prisma.revenue.groupBy({
        by: ["currency"],
        where: { companyId, date: { gte: startOfMonth } },
        _sum: { amount: true },
      }),
      prisma.expense.groupBy({
        by: ["currency"],
        where: { companyId, date: { gte: startOfMonth } },
        _sum: { amount: true },
      }),
      prisma.invoice.groupBy({
        by: ["currency"],
        where: { companyId, status: "PAID", paidAt: { gte: lastMonthStart, lte: lastMonthEnd } },
        _sum: { total: true },
      }),
      prisma.revenue.groupBy({
        by: ["currency"],
        where: { companyId, date: { gte: lastMonthStart, lte: lastMonthEnd } },
        _sum: { amount: true },
      }),
      prisma.expense.groupBy({
        by: ["currency"],
        where: { companyId, date: { gte: lastMonthStart, lte: lastMonthEnd } },
        _sum: { amount: true },
      }),
      prisma.bankAccount.findMany({ where: { companyId } }),
      prisma.invoice.groupBy({
        by: ["currency"],
        where: { companyId, status: { in: ["SENT", "OVERDUE"] } },
        _sum: { total: true },
      }),
      prisma.invoice.groupBy({
        by: ["status"],
        where: { companyId },
        _count: { status: true },
      }),
      prisma.invoice.findMany({
        where: { companyId },
        include: { client: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
      prisma.invoice.findMany({
        where: { companyId, status: { in: ["SENT", "OVERDUE"] } },
        include: { client: { select: { name: true } } },
        orderBy: { dueDate: "asc" },
        take: 5,
      }),
      // Fetch all paid invoices in the 6-month range in one query
      prisma.invoice.findMany({
        where: { companyId, status: "PAID", paidAt: { gte: sixMonthsAgo } },
        select: { paidAt: true, total: true, currency: true },
      }),
      // Fetch all revenues in the 6-month range in one query
      prisma.revenue.findMany({
        where: { companyId, date: { gte: sixMonthsAgo } },
        select: { date: true, amount: true, currency: true },
      }),
      // Fetch all expenses in the 6-month range in one query
      prisma.expense.findMany({
        where: { companyId, date: { gte: sixMonthsAgo } },
        select: { date: true, amount: true, currency: true },
      }),
      // Low stock candidates (stock <= 20, filter by threshold in JS)
      prisma.product.findMany({
        where: { companyId, isActive: true, trackStock: true, stock: { lte: 20 } },
        select: { id: true, name: true, stock: true, lowStockThreshold: true },
        orderBy: { stock: "asc" },
        take: 20,
      }).catch(() => [] as { id: string; name: string; stock: number; lowStockThreshold: number }[]),
      // Active products count
      prisma.product.count({ where: { companyId, isActive: true } }).catch(() => 0),
      // Pending orders count
      prisma.order.count({ where: { companyId, status: { in: ["PENDING", "CONFIRMED", "PROCESSING"] } } }).catch(() => 0),
    ]);

    const currentRevenue = sumInXAF(invoiceRevenue, "total") + sumInXAF(revenues, "amount");
    const currentExpenses = sumInXAF(expenses, "amount");
    const lastRevenue = sumInXAF(lastMonthInvoices, "total") + sumInXAF(lastMonthRevenues, "amount");
    const lastExpenses = sumInXAF(lastMonthExpenses, "amount");
    const totalTreasury = bankAccounts.reduce(
      (sum, acc) => sum + convertCurrency(acc.balance, acc.currency, "XAF"),
      0
    );

    // Build chart data by grouping in memory instead of 18 sequential queries
    const chartData = [];
    for (let i = 5; i >= 0; i--) {
      const monthStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59);
      const monthName = monthStart.toLocaleDateString("fr-FR", { month: "short" });

      const monthInvoiceRevenue = allPaidInvoices
        .filter((inv) => inv.paidAt && inv.paidAt >= monthStart && inv.paidAt <= monthEnd)
        .reduce((sum, inv) => sum + convertCurrency(inv.total, inv.currency, "XAF"), 0);

      const monthRevenue = allRevenues
        .filter((rev) => new Date(rev.date) >= monthStart && new Date(rev.date) <= monthEnd)
        .reduce((sum, rev) => sum + convertCurrency(rev.amount, rev.currency, "XAF"), 0);

      const monthExpense = allExpenses
        .filter((exp) => new Date(exp.date) >= monthStart && new Date(exp.date) <= monthEnd)
        .reduce((sum, exp) => sum + convertCurrency(exp.amount, exp.currency, "XAF"), 0);

      chartData.push({
        month: monthName,
        revenus: monthInvoiceRevenue + monthRevenue,
        depenses: monthExpense,
      });
    }

    // Filter low stock products: stock <= their individual threshold
    const lowStock = lowStockProducts.filter((p) => p.stock <= p.lowStockThreshold);

    return NextResponse.json({
      kpis: {
        revenue: { current: currentRevenue, last: lastRevenue },
        expenses: { current: currentExpenses, last: lastExpenses },
        result: {
          current: currentRevenue - currentExpenses,
          last: lastRevenue - lastExpenses,
        },
        treasury: totalTreasury,
        pendingInvoices: sumInXAF(pendingAmount, "total"),
        pendingCount: invoiceCounts.find((c) => c.status === "SENT")?._count.status || 0,
        activeProducts: activeProductsCount,
        pendingOrders: pendingOrdersCount,
        lowStockCount: lowStock.length,
      },
      chartData,
      recentInvoices,
      pendingInvoices,
      lowStockProducts: lowStock.slice(0, 5),
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
