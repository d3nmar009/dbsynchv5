import { NextRequest, NextResponse } from 'next/server';
import { prismaMain, getBranchClient } from '@/lib/prisma';

export const runtime = 'nodejs';

type Payload = { town: string };


// ALTER TABLE `nonbilltransactionname` ADD `nonbilltransactionname_TS` TIMESTAMP(3) on update CURRENT_TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) AFTER `name`;
export async function POST(req: NextRequest) {
    try {
        const { town } = (await req.json()) as Payload;
        if (!town) return NextResponse.json({ error: 'Missing town in body' }, { status: 400 });
        const branch = getBranchClient(town);


//  const query = "CREATE TABLE IF NOT EXISTS `net_metering_debit` ( `id` int(11) NOT NULL AUTO_INCREMENT, `Account_Number` char(12) NOT NULL, `Billing_Month` int(6) NOT NULL, `debit_amount` decimal(11,2) NOT NULL, `created_at` timestamp NOT NULL DEFAULT current_timestamp(), `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(), PRIMARY KEY (`id`), UNIQUE KEY `Account_Number` (`Account_Number`,`Billing_Month`) ) ENGINE=InnoDB AUTO_INCREMENT=36 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;"
//         const result = await branch.$executeRawUnsafe(query);

        // const query0 = "ALTER TABLE `net_metering_debit` ADD `createdat` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP AFTER `debit_amount`, ADD `updated_at` TIMESTAMP on update CURRENT_TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP AFTER `created_at`;";
        // const result0 = await branch.$executeRawUnsafe(query0);

        // const query0 = "ALTER TABLE discoactive_dtl ADD updated_at TIMESTAMP(3) on update CURRENT_TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) AFTER date_modified;"
        // const result0 = await branch.$executeRawUnsafe(query0);
        
        // const query0 = `ALTER TABLE nonbill_trasaction ADD updated_at TIMESTAMP(3) on update CURRENT_TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) AFTER accountCodeId, ADD branch_created_code CHAR(2) NOT NULL DEFAULT '${town}' AFTER updated_at;`
        // const result0 = await branch.$executeRawUnsafe(query0);

        /// PAPATAGBUHIN KO ULIT KASE DI NAG EXECUTE KAHAPON
        const query1 = `ALTER TABLE nonbillcollection ADD transactionNameId INT NULL AFTER tellerCode;` 
        const result1 = await branch.$executeRawUnsafe(query1);
        const query2 = `ALTER TABLE nonbillcollection ADD FOREIGN KEY (transactionNameId) REFERENCES nonbilltransactionname(id) ON DELETE RESTRICT ON UPDATE CASCADE;`
        const result2 = await branch.$executeRawUnsafe(query2);
        

        // const query1 = `ALTER TABLE net_metering_debit ADD branch_created_code CHAR(2) NOT NULL DEFAULT '${town}' AFTER updated_at;`
        // const result1 = await branch.$executeRawUnsafe(query1);

        // const query2 = `ALTER TABLE net_metering_debit CHANGE updated_at updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3);`
        // const result2 = await branch.$executeRawUnsafe(query2);


        
        // console.log(result2);
        return NextResponse.json("ok");
    } catch (err: any) {
        console.error(err);
        return NextResponse.json({ error: 'Something went wrong' }, { status: 500 });
    }
}



// add is_active on dbuser
// ALTER TABLE `dbuser` ADD `is_active` TINYINT(1) NOT NULL AFTER `isAutologout`;
// ALTER TABLE `a_transaction_entries` ADD `branch_created_code` CHAR(2) NOT NULL DEFAULT '01' AFTER `updated_at`;



        //crs update on synching =====================
        // const query0 = "ALTER TABLE `accounting_code1` CHANGE `updated_at` `updated_at` TIMESTAMP(3) on update CURRENT_TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3);"
        // const result0 = await branch.$executeRawUnsafe(query0);

        // const query1 = "ALTER TABLE `nonbilltransactionname` ADD `nonbilltransactionname_TS` TIMESTAMP(3) on update CURRENT_TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) AFTER `name`;"
        // const result1 = await branch.$executeRawUnsafe(query1);


        // const query = `ALTER TABLE a_transaction_entries ADD branch_created_code CHAR(2) NOT NULL DEFAULT '${town}' AFTER updated_at;`
        // const result = await branch.$executeRawUnsafe(query);

    // update on crs system ===============
             // Query 1: Create table
            //  const query1 = "CREATE TABLE `tor_accounts_adjustments` (`id` char(36) NOT NULL, `tor_accounts_id` char(36) NOT NULL, `debit` decimal(11,2) NOT NULL, `credit` decimal(11,2) NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;";
            //  const result1 = await branch.$executeRawUnsafe(query1);
     
            //  // Query 2: Add index
            //  const query2 = "ALTER TABLE `tor_accounts_adjustments` ADD KEY `tor_accounts_id` (`tor_accounts_id`);";
            //  const result2 = await branch.$executeRawUnsafe(query2);
     
            //  const query3 = "ALTER TABLE `tor_accounts_adjustments` CHANGE `tor_accounts_id` `tor_accounts_id` CHAR(36) CHARACTER SET latin1 COLLATE latin1_swedish_ci NOT NULL;";
            //  const result3 = await branch.$executeRawUnsafe(query3);
     
            //  // Query 3: Add foreign key constraint
            //  const query4 = "ALTER TABLE `tor_accounts_adjustments` ADD CONSTRAINT `tor_accounts_adjustments_ibfk_1` FOREIGN KEY (`tor_accounts_id`) REFERENCES `tor_accounts` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;";
            //  const result4 = await branch.$executeRawUnsafe(query4);






            
        // const query1 = "UPDATE `master` SET Last_Reading_Date = '2000-01-01' WHERE Last_Reading_Date = '0000-00-00';";
        // const result1 = await branch.$executeRawUnsafe(query1);
        
        // const query2 = "UPDATE `master` SET Last_Reading_Date = '2000-01-01' WHERE Last_Reading_Date = '0001-01-01';";
        // const result2 = await branch.$executeRawUnsafe(query2);
        
        // const query3 = "UPDATE `master` SET senior_cit_expired = '2000-01-01' WHERE senior_cit_expired = '0000-00-00';";
        // const result3 = await branch.$executeRawUnsafe(query3);
        
        // const query4 = "UPDATE `master` SET senior_cit_expired = '2000-01-01' WHERE senior_cit_expired = '0001-01-01';";
        // const result4 = await branch.$executeRawUnsafe(query4);
        
        // const query5 = "UPDATE `master` SET cm_date = '2000-01-01' WHERE cm_date = '0000-00-00';";
        // const result5 = await branch.$executeRawUnsafe(query5);
        
        // const query6 = "UPDATE `master` SET cm_date = '2000-01-01' WHERE cm_date = '0001-01-01';";
        // const result6 = await branch.$executeRawUnsafe(query6);
        
        // const query7 = "UPDATE `master` SET Date_Created = '2000-01-01' WHERE Date_Created = '0000-00-00';";
        // const result7 = await branch.$executeRawUnsafe(query7);
        
        // const query8 = "UPDATE `master` SET Date_Created = '2000-01-01' WHERE Date_Created = '0001-01-01';";
        // const result8 = await branch.$executeRawUnsafe(query8);
        
        // const query9 = "UPDATE `master` SET date_update_number = '2000-01-01' WHERE date_update_number = '0000-00-00';";
        // const result9 = await branch.$executeRawUnsafe(query9);
        
        // const query10 = "UPDATE `master` SET date_update_number = '2000-01-01' WHERE date_update_number = '0001-01-01';";
        // const result10 = await branch.$executeRawUnsafe(query10);
        
        // const query11 = "UPDATE `master` SET lifeliner_applied = '2000-01-01' WHERE lifeliner_applied = '0000-00-00';";
        // const result11 = await branch.$executeRawUnsafe(query11);
        
        // const query12 = "UPDATE `master` SET lifeliner_applied = '2000-01-01' WHERE lifeliner_applied = '0001-01-01';";
        // const result12 = await branch.$executeRawUnsafe(query12);
        
        // const query13 = "UPDATE `master` SET lifeliner_expired = '2000-01-01' WHERE lifeliner_expired = '0000-00-00';";
        // const result13 = await branch.$executeRawUnsafe(query13);
        
        // const query14 = "UPDATE `master` SET lifeliner_expired = '2000-01-01' WHERE lifeliner_expired = '0001-01-01';";
        // const result14 = await branch.$executeRawUnsafe(query14);

        
        // const query15 = "UPDATE `master` SET Date_Modified = '2000-01-01' WHERE Date_Modified = '0000-00-00';";
        // const result15 = await branch.$executeRawUnsafe(query15);
        
        // const query16 = "UPDATE `master` SET Date_Modified = '2000-01-01' WHERE Date_Modified = '0001-01-01';";
        // const result16 = await branch.$executeRawUnsafe(query16);





        /// table net metering debit
        // const query = "CREATE TABLE IF NOT EXISTS `net_metering_debit` ( `id` int(11) NOT NULL AUTO_INCREMENT, `Account_Number` char(12) NOT NULL, `Billing_Month` int(6) NOT NULL, `debit_amount` decimal(11,2) NOT NULL, `created_at` timestamp NOT NULL DEFAULT current_timestamp(), `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(), PRIMARY KEY (`id`), UNIQUE KEY `Account_Number` (`Account_Number`,`Billing_Month`) ) ENGINE=InnoDB AUTO_INCREMENT=36 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;"
        // const result = await branch.$executeRawUnsafe(query);

        // const query0 = "ALTER TABLE `net_metering_debit` ADD `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP AFTER `debit_amount`, ADD `updated_at` TIMESTAMP on update CURRENT_TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP AFTER `created_at`;";
        // const result0 = await branch.$executeRawUnsafe(query0);

// const query1 = "ALTER TABLE `net_metering_debit` ADD `branch_created_code` CHAR(2) NOT NULL DEFAULT '01' AFTER `updated_at`;""
        // const result1 = await branch.$executeRawUnsafe(query1);
        