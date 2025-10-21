import { NextRequest, NextResponse } from 'next/server';
import { prismaMain, getBranchClient } from '@/lib/prisma';

export const runtime = 'nodejs';

type Payload = {
  town: string;
  dates: string[]; // array of YYYY-MM-DD
  target?: 'main' | 'branch' | 'both';
};

function startOfDay(dateStr: string): Date {
  return new Date(`${dateStr} 00:00:00`);
}

function endOfDay(dateStr: string): Date {
  return new Date(`${dateStr} 23:59:59`);
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Payload;
    const { town, dates, target = 'main' } = body || {} as Payload;
    if (!town || !Array.isArray(dates) || dates.length === 0) {
      return NextResponse.json({ error: 'Missing town or dates[]' }, { status: 400 });
    }

    const doMain = target === 'main' || target === 'both';
    const doBranch = target === 'branch' || target === 'both';

    const branch = doBranch ? getBranchClient(town) : null;
    const now = new Date();

    const perDay: Array<{
      date: string;
      updatedMain?: number;
      updatedBranch?: number;
    }> = [];

    for (const d of dates) {
      const gte = startOfDay(d);
      const lte = endOfDay(d);
      const dayResult: { date: string; updatedMain?: number; updatedBranch?: number } = { date: d };

      const sql = 'UPDATE `collection_details` SET collection_TS = NOW() WHERE Date_Paid >= ? AND Date_Paid <= ? AND received_town = ?';

      if (doMain) {
        const updated = await prismaMain.$executeRawUnsafe(sql, gte, lte, town);
        dayResult.updatedMain = Number(updated ?? 0);
      }

      if (doBranch && branch) {
        const updated = await branch.$executeRawUnsafe(sql, gte, lte, town);
        dayResult.updatedBranch = Number(updated ?? 0);
      }

      perDay.push(dayResult);
    }

    const totals = perDay.reduce(
      (acc, r) => {
        acc.main += r.updatedMain ?? 0;
        acc.branch += r.updatedBranch ?? 0;
        return acc;
      },
      { main: 0, branch: 0 },
    );

    return NextResponse.json({ target, perDay, totals });
  } catch (err: any) {
    return NextResponse.json({ error: err.message ?? 'Unknown error' }, { status: 500 });
  }
}


