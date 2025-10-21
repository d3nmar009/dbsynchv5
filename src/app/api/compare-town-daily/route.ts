import { NextRequest, NextResponse } from 'next/server';
import { prismaMain, getBranchClient } from '@/lib/prisma';

export const runtime = 'nodejs';

type DailyRow = { date: string; mainCount: number; branchCount: number; mainAmount: number; branchAmount: number };

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const town = searchParams.get('town');
    const from = searchParams.get('collectionDateFrom');
    const to = searchParams.get('collectionDateTo');
    if (!town || !from || !to) return NextResponse.json({ error: 'Missing town/from/to' }, { status: 400 });

    const branch = getBranchClient(town);

    // Generate date list inclusive
    const days: string[] = [];
    const start = new Date(`${from}T00:00:00`);
    const end = new Date(`${to}T00:00:00`);
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      days.push(`${y}-${m}-${day}`);
    }

    const results: DailyRow[] = [];
    for (const day of days) {
      const startDay = new Date(`${day} 00:00:00`);
      const endDay = new Date(`${day} 23:59:59`);
      const [mainAgg, branchAgg] = await Promise.all([
        prismaMain.collection_details.aggregate({
          _count: { _all: true },
          _sum: { TotalAmount: true },
          where: { Account_Number: { not: '' }, Date_Paid: { gte: startDay, lte: endDay }, received_town: town },
        }),
        branch.collection_details.aggregate({
          _count: { _all: true },
          _sum: { TotalAmount: true },
          where: { Account_Number: { not: '' }, Date_Paid: { gte: startDay, lte: endDay }, received_town: town },
        }),
      ]);
      results.push({
        date: day,
        mainCount: mainAgg._count._all,
        branchCount: branchAgg._count._all,
        mainAmount: Number(mainAgg._sum.TotalAmount ?? 0),
        branchAmount: Number(branchAgg._sum.TotalAmount ?? 0),
      });
    }

    const mismatched = results.filter(r => r.mainCount !== r.branchCount || r.mainAmount !== r.branchAmount);
    return NextResponse.json({ days: results, mismatched });
  } catch (err: any) {
    const raw = String(err?.message ?? '');
    const friendly = raw.includes("Can't reach database server")
      ? 'Database connection error. Please try again later.'
      : 'Request failed. Please try again later.';
    return NextResponse.json({ error: friendly }, { status: 500 });
  }
}


