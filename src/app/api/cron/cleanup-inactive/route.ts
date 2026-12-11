import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAuthorizedCronRequest } from "@/lib/cron-auth";

// Cette route peut être appelée par un cron Vercel ou manuellement
// Supprime les comptes VIEWER inactifs depuis plus de 6 mois
export async function GET(request: Request) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  // Trouver les comptes VIEWER qui ne se sont pas connectés depuis 6 mois
  // On utilise updatedAt comme indicateur d'activité
  const inactiveViewers = await prisma.user.findMany({
    where: {
      role: "VIEWER",
      updatedAt: { lt: sixMonthsAgo },
      // Ne pas supprimer les comptes système
      email: {
        notIn: ["admin@nkapcontrol.com", "demo@nkapcontrol.com"],
      },
    },
    select: {
      id: true,
      email: true,
      name: true,
      updatedAt: true,
    },
  });

  if (inactiveViewers.length === 0) {
    return NextResponse.json({
      message: "Aucun compte VIEWER inactif à supprimer",
      deleted: 0,
    });
  }

  // Supprimer les comptes inactifs
  const deletedIds = inactiveViewers.map((u) => u.id);

  await prisma.user.deleteMany({
    where: {
      id: { in: deletedIds },
    },
  });

  return NextResponse.json({
    message: `${inactiveViewers.length} compte(s) VIEWER inactif(s) supprimé(s)`,
    deleted: inactiveViewers.length,
    deletedUsers: inactiveViewers.map((u) => ({
      email: u.email,
      name: u.name,
      lastActivity: u.updatedAt,
    })),
  });
}
