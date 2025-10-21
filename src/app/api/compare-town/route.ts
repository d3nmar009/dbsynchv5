import { NextRequest, NextResponse } from 'next/server';
import { prismaMain, getBranchClient } from '@/lib/prisma';

export const runtime = 'nodejs';

type AggRow = { count: number; totalAmount: number };

async function aggregatePrisma(client: any, where: any): Promise<AggRow> {
  const agg = await client.collection_details.aggregate({
    _count: { _all: true },
    _sum: { TotalAmount: true },
    where,
  });
  return {
    count: agg._count._all,
    totalAmount: Number(agg._sum.TotalAmount ?? 0),
  };
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const town = searchParams.get('town');
    const collectionDateFrom = searchParams.get('collectionDateFrom');
    const collectionDateTo = searchParams.get('collectionDateTo');
    if (!town) return NextResponse.json({ error: 'Missing town param, e.g., ?town=02' }, { status: 400 });

    const branch = getBranchClient(town);

    const fromDate = collectionDateFrom + ' 00:00:00'
    const toDate = collectionDateTo + ' 23:59:59'
    const [mainAgg, branchAgg] = await Promise.all([
      aggregatePrisma(prismaMain, {
        Account_Number: { not: '' },
        Date_Paid: { gte: new Date(fromDate), lte: new Date(toDate) },
        received_town: town,
      }),
      aggregatePrisma(branch, {
        Account_Number: { not: '' },
        Date_Paid: { gte: new Date(fromDate), lte: new Date(toDate) },
        received_town: town,
      }),
    ]);
    return NextResponse.json({
      town,
      main: mainAgg,
      branch: branchAgg,
      deltas: {
        count: branchAgg.count - mainAgg.count,
        totalAmount: branchAgg.totalAmount - mainAgg.totalAmount,
      },
    });
  } catch (err: any) {
    const raw = String(err?.message ?? '');
    const friendly = raw.includes("Can't reach database server")
      ? 'Database connection error. Please try again later.'
      : 'Request failed. Please try again later.';
    return NextResponse.json({ error: friendly }, { status: 500 });
  }
}


