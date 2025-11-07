import { NextRequest, NextResponse } from 'next/server';
import { prismaMain, getBranchClient } from '@/lib/prisma';
import { isFirstDayOfMonth } from 'date-fns';
import { equal } from 'assert';

export const runtime = 'nodejs';

type Payload = { town: string };

type AccountingCode1 = {
    id: number;
    parentId: number | null;
    AccountingCode: string;
    code: string | null;
    Description: string;
    description_code: string | null;
    accountType: string | null;
    displayOnCashInvoice: number;
    displayOnTor: number;
    Vat: number | null;
    Amount: number | null;
    created_at: Date;
    updated_at: Date;
    added_accounting_code: number | null;
    is_vat: number | null;
    depository_town_code: string | null;
    bank_account_name: string | null;
    direct_deposit_account: boolean | null;
};

type TableSetting = {
    tsTable: string;
    name: string;
    uniqueColumn: string[];
    branchCol: string | null;
    timeStampTable: string;
    removeId: boolean;
    synchOption: number;
    insertOnly?: boolean;
    groupSync?: boolean;
    synchMainCodeToBranch?: boolean;
};

// ALTER TABLE `nonbilltransactionname` ADD `nonbilltransactionname_TS` TIMESTAMP(3) on update CURRENT_TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) AFTER `name`;
export async function POST(req: NextRequest) {
    try {
        const { town } = (await req.json()) as Payload;
        const timestamp = new Date(Date.now() + 8 * 60 * 60 * 1000);
        const tableSettings: TableSetting[] = [


            { tsTable: 'net_metering_debit', name: 'net_metering_debit', uniqueColumn: ['Account_Number', 'Billing_Month'], branchCol: 'branch_created_code', timeStampTable: 'updated_at', removeId: true, synchOption: 0, synchMainCodeToBranch: false },
            { tsTable: 'discoactive_dtl', name: 'discoactive_dtl', uniqueColumn: [], branchCol: null, timeStampTable: 'updated_at', removeId: true, synchOption: 1, insertOnly: true, synchMainCodeToBranch: false },

            { tsTable: 'accounting_code', name: 'accounting_code1', uniqueColumn: ['id'], branchCol: null, timeStampTable: 'updated_at', removeId: false, synchOption: 0, insertOnly: false, groupSync: true, synchMainCodeToBranch: false },
            { tsTable: 'nonbilltransactionname', name: 'nonbilltransactionname', uniqueColumn: ['id'], branchCol: null, timeStampTable: 'nonbilltransactionname_TS', removeId: false, synchOption: 0, insertOnly: false, groupSync: true, synchMainCodeToBranch: false },
            { tsTable: 'a_transaction_entries', name: 'a_transaction_entries', uniqueColumn: ['id'], branchCol: "branch_created_code", timeStampTable: 'updated_at', removeId: false, synchOption: 0, insertOnly: false, groupSync: true, synchMainCodeToBranch: true },
            { tsTable: 'a_tor_transaction_name', name: 'a_tor_transaction_name', uniqueColumn: ['id'], branchCol: null, timeStampTable: 'updated_at', removeId: false, synchOption: 0, insertOnly: false, groupSync: true, synchMainCodeToBranch: false },
            { tsTable: 'tor_data', name: 'tor_data', uniqueColumn: ['id'], branchCol: 'branch_created_code', timeStampTable: 'tor_data_ts', removeId: false, synchOption: 0, insertOnly: false, groupSync: true, synchMainCodeToBranch: false },
            { tsTable: 'nonbill_trasaction', name: 'nonbill_trasaction', uniqueColumn: ['id'], branchCol: null, timeStampTable: 'updated_at', removeId: false, synchOption: 0, insertOnly: false, groupSync: true, synchMainCodeToBranch: false },
            { tsTable: 'nonbillcollection', name: 'nonbillcollection', uniqueColumn: ['ciNo', 'branch_created_code'], branchCol: 'branch_created_code', timeStampTable: 'nonbillcollection_timestamp', removeId: false, synchOption: 0, insertOnly: false, groupSync: true, synchMainCodeToBranch: false },
            { tsTable: 'a_collection', name: 'a_collection', uniqueColumn: ['id'], branchCol: null, timeStampTable: 'updated_at', removeId: false, synchOption: 0, insertOnly: false, groupSync: true, synchMainCodeToBranch: false },

            { tsTable: 'a_returned_check', name: 'a_returned_check', uniqueColumn: ['id'], branchCol: null, timeStampTable: 'updated_at', removeId: false, synchOption: 1, insertOnly: false, groupSync: true, synchMainCodeToBranch: false },
            { tsTable: 'a_deposit', name: 'a_deposit', uniqueColumn: ['id'], branchCol: null, timeStampTable: 'updated_at', removeId: false, synchOption: 1, insertOnly: false, groupSync: true, synchMainCodeToBranch: false },
            { tsTable: 'a_collection_pick_up', name: 'a_collection_pick_up', uniqueColumn: ['id'], branchCol: null, timeStampTable: 'updated_at', removeId: false, synchOption: 1, insertOnly: false, groupSync: true, synchMainCodeToBranch: false },
            { tsTable: 'a_fund', name: 'a_fund', uniqueColumn: ['id'], branchCol: null, timeStampTable: 'updated_at', removeId: false, synchOption: 1, insertOnly: false, groupSync: true, synchMainCodeToBranch: false },
            { tsTable: 'a_cash_in_bank', name: 'a_cash_in_bank', uniqueColumn: ['id'], branchCol: null, timeStampTable: 'updated_at', removeId: false, synchOption: 1, insertOnly: false, groupSync: true, synchMainCodeToBranch: false },

            { tsTable: 'tor_accounts', name: 'tor_accounts', uniqueColumn: ['id'], branchCol: null, timeStampTable: 'tor_account_ts', removeId: false, synchOption: 1, insertOnly: false, groupSync: true, synchMainCodeToBranch: false },
            { tsTable: 'nonbillcollectionaccounts', name: 'nonbillcollectionaccounts', uniqueColumn: ['id'], branchCol: null, timeStampTable: 'nonbillcollectionaccountsTS', removeId: false, synchOption: 1, insertOnly: false, groupSync: true, synchMainCodeToBranch: false },
            { tsTable: 'a_returned_check_collection', name: 'a_returned_check_collection', uniqueColumn: ['id'], branchCol: null, timeStampTable: 'updated_at', removeId: false, synchOption: 1, insertOnly: false, groupSync: true, synchMainCodeToBranch: false },

            // { tsTable: 'accounting_code', name: 'accounting_code1', uniqueColumn: ['id'], branchCol: null, timeStampTable: 'updated_at', removeId: false, synchOption: 0, insertOnly: false, groupSync: true },
            //12-28267

            // { tsTable: 'discoactive_dtl', name: 'discoactive_dtl', uniqueColumn: 'id', timeStampTable: 'updated_at', removeId: true, addConditions: null, compareCodition: null, synchOption: 1, insertOnly: true },
            //  { tsTable: 'master', name: 'master', uniqueColumn: 'Account_Number', timeStampTable: 'master_TS', removeId: true, addConditions: null, compareCodition: null, synchOption: 1 },
            // {  tsTable: 'crs', name: 'accounting_code1', uniqueColumn: 'id', timeStampTable: 'updated_at', removeId: false, addConditions: null, compareCodition: null, synchOption: 0 },
            // { tsTable: 'crs', name: 'accounting_code1', uniqueColumn: 'id', timeStampTable: 'updated_at', removeId: false, addConditions: null, compareCodition: null, synchOption: 0 },
            // { tsTable: 'crs', name: 'nonbilltransactionname', uniqueColumn: 'id', timeStampTable: 'nonbilltransactionname_TS', removeId: false, addConditions: null, compareCodition: null, synchOption: 0 },
            // { tsTable: 'crs', name: 'a_transaction_entries', uniqueColumn: 'id', timeStampTable: 'updated_at', removeId: false, addConditions: { branch_created_code: town}, compareCodition: 'branch_created_code', synchOption: 0 },
        ]
        // const timestampTableNames = 'crs'
        if (!town) return NextResponse.json({ error: 'Missing town in body' }, { status: 400 });
        const branch = getBranchClient(town);

        // row.time_stamp = new Date('2021-01-15 16:06:07.947');

        let results: any[] = [];
        for (const ts of tableSettings) {
            try {
                //Don't synch if the town is Pitogo and Perez
                if (town === '38' || town === '22') {
                    if (ts.groupSync) {
                        continue;
                    }
                }
                let row: any;
                row = await prismaMain.time_stamp_receiver.findFirst({ where: { table_name: ts.tsTable, town_code: town } });
                if (!row) {
                    await prismaMain.time_stamp_receiver.create({ data: { table_name: ts.tsTable, town_code: town, time_stamp: new Date('2025-08-01 01:56:09.039') } });
                    row = await prismaMain.time_stamp_receiver.findFirst({ where: { table_name: ts.tsTable, town_code: town } });
                    // results.push({ [ts.name]: { error: 'Timestamp inserted' } });
                    // if (ts.groupSync) break;
                    // continue;
                }
                // row.time_stamp = new Date('2025-09-01 01:00:00');

                const result = await syncTableChanges(
                    ts.name,
                    branch,
                    row?.time_stamp,
                    ts.uniqueColumn,
                    ts.timeStampTable,
                    ts.branchCol,
                    ts.synchOption,
                    ts.removeId,
                    ts.insertOnly ?? false,
                    town,
                    ts.synchMainCodeToBranch ?? false
                );
                results.push({ [ts.name]: result });

                await prismaMain.time_stamp_receiver.update({ where: { id: row.id }, data: { time_stamp: timestamp } });
            } catch (err: any) {

                results.push({ [ts.name]: { error: err?.message ?? 'Unknown error' } });
                if (ts.groupSync) break;
            }

        }
        console.log(results);
        return NextResponse.json(results);

    } catch (err: any) {
        console.error(err);
        return NextResponse.json({ error: 'Something went wrong' }, { status: 500 });
    }

}


async function syncTableChanges(
    tableName: string,
    branchConnection: any,
    sinceTimestamp: Date,
    uniqueColumn: string[],
    timestampField: string,
    branchCol: string | null,
    syncOption: number = 0,
    removeId: boolean = false,
    insertOnly: boolean = false,
    town: string,
    synchMainCodeToBranch: boolean = false
) {
    try {
        const mainClientModel = (prismaMain as any)[tableName];
        const branchClientModel = (branchConnection as any)[tableName];

        if (!mainClientModel || !branchClientModel) {
            throw new Error(`Table '${tableName}' not found in Prisma client`);
        }
        //get the list of entries that are greater than the timestamp of main and branch

        let where: any = { [timestampField]: { gt: sinceTimestamp } };
        if (branchCol) {
            if (synchMainCodeToBranch) {
                where = { ...where, [branchCol]: { in: [town, '01', town] } };
            } else {
                where = { ...where, [branchCol]: { in: [town] } };
            }
        }

        let mainRecords = [];

        if (syncOption === 0) {
            mainRecords = await mainClientModel.findMany({ where });
        }


        const branchRecords = await branchClientModel.findMany({ where });

        if (mainRecords.length === 0 && branchRecords.length === 0) {
            return { resultBranch: 0, resultMain: 0 };
        }

        // get List to update and insert to Main from Branch
        let recordsForBranchUpsert = [] as any[];
        let recordsForMainUpsert = [] as any[];

        if (syncOption === 0) {
            //synch both
            recordsForBranchUpsert = await buildRecordsToUpsert(mainRecords, branchRecords, timestampField, uniqueColumn);
            recordsForMainUpsert = await buildRecordsToUpsert(branchRecords, mainRecords, timestampField, uniqueColumn);
        } else if (syncOption === 1) {
            //synch to main
            recordsForBranchUpsert = []
            recordsForMainUpsert = branchRecords
        }

        //sych to branch and main
        const resultBranch = await upsertRecords(branchClientModel, recordsForBranchUpsert, timestampField, uniqueColumn, removeId, insertOnly);
        const resultMain = await upsertRecords(mainClientModel, recordsForMainUpsert, timestampField, uniqueColumn, removeId, insertOnly);

        // return { resultMain };
        return { resultBranch, resultMain };
    } catch (err: any) {
        console.error(err);
        throw new Error(err.message ?? 'Something went wrong');
    }
}
async function buildRecordsToUpsert(
    sourceRecords: any[],
    targetRecords: any[],
    timestampField: string,
    uniqueColumn: string[]
) {
    let recordsToUpsert: any[] = [];

    for (const record of sourceRecords) {
        const matching = targetRecords.find(
            (candidate: any) =>
                uniqueColumn.every(column => {
                    const col = column.trim();
                    return candidate[col] === record[col];
                })
        );
        if (matching) {
            if (record[timestampField] > matching[timestampField]) {
                recordsToUpsert.push(record);
            }
        } else {
            recordsToUpsert.push(record);
        }
    }
    return recordsToUpsert;
}
async function upsertRecords(
    clientModel: any,
    records: any[],
    timestampField: string,
    uniqueColumn: string[],
    removeId: boolean = false,
    insertOnly: boolean = false
) {
    let inserted = 0;
    let updated = 0;

    for (const record of records) {
        if (removeId) { delete record.id; }
        let uniqueWhere: any;
        if (uniqueColumn.length === 1) {
            const col = uniqueColumn[0].trim();
            uniqueWhere = { [col]: record[col] };
        } else {
            const trimmed = uniqueColumn.map(c => c.trim());
            const compoundKey = trimmed.join('_');
            const compoundObj: any = {};
            for (const col of trimmed) compoundObj[col] = record[col];
            uniqueWhere = { [compoundKey]: compoundObj };
        }
        if (insertOnly) {
            try {
                await clientModel.create({
                    data: record,
                });
                inserted++;
            } catch (err: any) {

            }
            continue;
        }

        const existingRecord = await clientModel.findUnique({ where: uniqueWhere, select: { [timestampField]: true } });

        if (existingRecord && new Date(record[timestampField]) > new Date(existingRecord[timestampField]) && !insertOnly) {
            const updateData: any = { ...record };
            uniqueColumn.forEach(column => delete updateData[column]);
            try {
                await clientModel.update({ where: uniqueWhere, data: updateData });
                updated++;
            } catch (err: any) {
                console.error(`error updating record with key ${JSON.stringify(uniqueWhere)}: ${err.message ?? 'Unknown error'}`);
                // throw new Error(`error updating record with key ${JSON.stringify(uniqueWhere)}: ${err.message ?? 'Unknown error'}`);

            }
        } else {
            try {
                await clientModel.create({
                    data: record,
                });
                inserted++;
            } catch (err: any) {
                console.error(`error inserting record with key ${JSON.stringify(uniqueWhere)}: ${err.message ?? 'Unknown error'}`);
                // throw new Error(`error inserting record with key ${JSON.stringify(uniqueWhere)}: ${err.message ?? 'Unknown error'}`);

            }
        }
    }
    return { inserted, updated };
}