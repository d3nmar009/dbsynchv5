import { NextRequest, NextResponse } from 'next/server';
import { prismaMain, getBranchClient } from '@/lib/prisma';

export const runtime = 'nodejs';

type DiffRow = {
  key: string; // Account_Number|BillNumber
  Account_Number: string;
  BillNumber: string | null;
  haveOnMain: boolean;
  haveOnBranch: boolean;
  mainTS: string | null;
  branchTS: string | null;
};

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const town = searchParams.get('town');
    const day = searchParams.get('day'); // YYYY-MM-DD for one day
    if (!town || !day) return NextResponse.json({ error: 'Missing town/day' }, { status: 400 });

    const branch = getBranchClient(town);
    const start = new Date(`${day} 00:00:00`);
    const end = new Date(`${day} 23:59:59`);

    const [mainRows, branchRows] = await Promise.all([
      prismaMain.collection_details.findMany({
        where: { received_town: town, Account_Number: { not: '' }, Date_Paid: { gte: start, lte: end } },
        select: { Account_Number: true, BillNumber: true, collection_TS: true },
      }),
      branch.collection_details.findMany({
        where: { received_town: town, Account_Number: { not: '' }, Date_Paid: { gte: start, lte: end } },
        select: { Account_Number: true, BillNumber: true, collection_TS: true },
      }),
    ]);

    const keyOf = (r: { Account_Number: string; BillNumber: string | null }) => `${r.Account_Number}|${r.BillNumber ?? ''}`;
    const mapMain = new Map(mainRows.map(r => [keyOf(r), r]));
    const mapBranch = new Map(branchRows.map(r => [keyOf(r), r]));

    const allKeys = new Set<string>();
    mapMain.forEach((_v, k) => allKeys.add(k));
    mapBranch.forEach((_v, k) => allKeys.add(k));

    const diffs: DiffRow[] = [];
    for (const key of allKeys) {
      const m = mapMain.get(key);
      const b = mapBranch.get(key);
      const haveOnMain = Boolean(m);
      const haveOnBranch = Boolean(b);

      // Remove rows that match on presence and equal TS
      const mTs = m?.collection_TS ? new Date(m.collection_TS as any).toISOString() : null;
      const bTs = b?.collection_TS ? new Date(b.collection_TS as any).toISOString() : null;
      const samePresence = haveOnMain === haveOnBranch;
      const sameTs = mTs === bTs;
      if (samePresence && sameTs) continue;

      const [account, bill] = key.split('|');
      diffs.push({
        key,
        Account_Number: account,
        BillNumber: bill || null,
        haveOnMain,
        haveOnBranch,
        mainTS: mTs,
        branchTS: bTs,
      });
    }

    return NextResponse.json({ day, town, diffs });
  } catch (err: any) {
    const raw = String(err?.message ?? '');
    const friendly = raw.includes("Can't reach database server")
      ? 'Database connection error. Please try again later.'
      : 'Request failed. Please try again later.';
    return NextResponse.json({ error: friendly }, { status: 500 });
  }
}


