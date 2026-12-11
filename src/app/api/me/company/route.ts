import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  const companyId = (session?.user as { companyId?: string } | undefined)?.companyId;
  if (!companyId) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { currency: true },
  });

  return NextResponse.json({ currency: company?.currency || "XAF" });
}
