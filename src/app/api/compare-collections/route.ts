import { NextResponse } from 'next/server';
import { queryDb } from '@/lib/mysqlPools';

export const runtime = 'nodejs';

type CollectionRow = {
  Account_Number: string;
  AccountingCode: string | null;
  status: string;
  BillNumber: string;
  Book_Number: string;
  Billing_Month: number;
  Date_Paid: string | Date | null;
  TwoPercent: number | null;
  FivePercent: number | null;
  transformer_deposit: number | null;
  Penalty: number | null;
  Amount: number;
  NonBillVat: number | null;
  TotalAmount: number;
  Void: number | null;
  TellerCode: string;
  posted: number | null;
  TOR: number | null;
  Oebr: string | null;
  RemovePenalty: number | null;
  download: number | null;
  deputized: number | null;
  islargeload: number | null | boolean;
  accountability: number | null;
  isMain: number;
  DateModified: string | Date | null;
  received_town: string | null;
  collection_TS: string | Date | null;
};

function keyOf(r: CollectionRow) {
  return [
    r.Account_Number,
    r.BillNumber,
    String(r.Billing_Month),
    r.Oebr ?? '',
    r.AccountingCode ?? '',
  ].join('|');
}

export async function GET() {
  try {
    const sql = `SELECT 
      Account_Number, AccountingCode, status, BillNumber, Book_Number, Billing_Month, Date_Paid,
      TwoPercent, FivePercent, transformer_deposit, Penalty, Amount, NonBillVat, TotalAmount,
      Void, TellerCode, posted, TOR, Oebr, RemovePenalty, download, deputized, islargeload,
      accountability, isMain, DateModified, received_town, collection_TS
    FROM collection_details`;

    const [db1, db2, db3, db4] = await Promise.all([
      queryDb<CollectionRow>('DB1', sql),
      queryDb<CollectionRow>('DB2', sql),
      queryDb<CollectionRow>('DB3', sql),
      queryDb<CollectionRow>('DB4', sql),
    ]);

    const map1 = new Map(db1.map((r) => [keyOf(r), r]));
    const map2 = new Map(db2.map((r) => [keyOf(r), r]));
    const map3 = new Map(db3.map((r) => [keyOf(r), r]));
    const map4 = new Map(db4.map((r) => [keyOf(r), r]));

    const allKeys = new Set<string>();
    [map1, map2, map3, map4].forEach((m) => m.forEach((_v, k) => allKeys.add(k)));

    const onlyIn = {
      DB1: [] as string[],
      DB2: [] as string[],
      DB3: [] as string[],
      DB4: [] as string[],
    };

    for (const k of allKeys) {
      const in1 = map1.has(k);
      const in2 = map2.has(k);
      const in3 = map3.has(k);
      const in4 = map4.has(k);
      const count = Number(in1) + Number(in2) + Number(in3) + Number(in4);
      if (count === 1) {
        if (in1) onlyIn.DB1.push(k);
        if (in2) onlyIn.DB2.push(k);
        if (in3) onlyIn.DB3.push(k);
        if (in4) onlyIn.DB4.push(k);
      }
    }

    return NextResponse.json({
      counts: {
        DB1: db1.length,
        DB2: db2.length,
        DB3: db3.length,
        DB4: db4.length,
      },
      onlyIn,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message ?? 'Unknown error' }, { status: 500 });
  }
}


