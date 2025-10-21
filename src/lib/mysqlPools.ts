import mysql from 'mysql2/promise';

type FixedDbKey = 'DB1' | 'DB2' | 'DB3' | 'DB4';
type DynamicDbKey = `BR_${string}` | 'MAIN';
export type DbKey = FixedDbKey | DynamicDbKey;

type PoolMap = Partial<Record<DbKey, mysql.Pool>>;

const globalForPools = globalThis as unknown as { __mysqlPools?: PoolMap };

function createPool(uri?: string, name?: string): mysql.Pool {
  if (!uri) {
    throw new Error(`Missing MySQL connection string for ${name ?? 'database'}`);
  }
  return mysql.createPool({
    uri,
    connectionLimit: 10,
    waitForConnections: true,
  });
}

export const mysqlPools: PoolMap = globalForPools.__mysqlPools ?? {
  DB1: createPool(process.env.MYSQL_URL_1, 'MYSQL_URL_1'),
  DB2: createPool(process.env.MYSQL_URL_2, 'MYSQL_URL_2'),
  DB3: createPool(process.env.MYSQL_URL_3, 'MYSQL_URL_3'),
  DB4: createPool(process.env.MYSQL_URL_4, 'MYSQL_URL_4'),
  MAIN: process.env.MYSQL_URL_MAIN ? createPool(process.env.MYSQL_URL_MAIN, 'MYSQL_URL_MAIN') : undefined,
};

if (!globalForPools.__mysqlPools) globalForPools.__mysqlPools = mysqlPools;

export async function queryDb<T = any>(db: DbKey, sql: string, params: any[] = []): Promise<T[]> {
  const pool = mysqlPools[db];
  if (!pool) throw new Error(`Pool for ${db} not initialized`);
  const [rows] = await pool.query(sql, params);
  return rows as T[];
}

export async function endAllPools(): Promise<void> {
  await Promise.all(
    (Object.values(mysqlPools) as mysql.Pool[]).map((p) => p.end()),
  );
}

export function ensureBranchPool(townCode: string): mysql.Pool {
  const key = `BR_${townCode}` as const;
  let pool = mysqlPools[key];
  if (!pool) {
    // Expect env like MYSQL_URL_BRANCH_02, MYSQL_URL_BRANCH_04, etc.
    const envKey = `MYSQL_URL_BRANCH_${townCode}`;
    const uri = (process.env as Record<string, string | undefined>)[envKey];
    pool = createPool(uri, envKey);
    mysqlPools[key] = pool;
  }
  return pool;
}


