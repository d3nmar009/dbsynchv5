import { NextResponse } from 'next/server';
import { prismaMain } from '@/lib/prisma';

export const runtime = 'nodejs';

type Town = { towncode: string; townname: string };

export async function GET() {
  try {
    const rows = await prismaMain.towncode.findMany({
      orderBy: {
        towncode: 'asc',
      },
    });
    const rowsRemoveMain = rows.filter(r => r.town !== 'Main');
    return NextResponse.json(rowsRemoveMain);
  } catch (err: any) {
    return NextResponse.json({ error: err.message ?? 'Unknown error' }, { status: 500 });
  }
}


