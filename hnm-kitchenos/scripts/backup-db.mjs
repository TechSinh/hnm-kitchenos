import pg from 'pg';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.test' });

const { Client } = pg;
const connectionString = process.env.DATABASE_URL;

async function backup() {
  if (!connectionString) {
    console.error('Thieu DATABASE_URL trong .env.test');
    process.exit(1);
  }

  const client = new Client({ connectionString, ssl: { rejectUnauthorized: false } });
  await client.connect();
  console.log('Da ket noi CSDL. Bat dau sao luu...');
  
  const tablesQuery = `
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_type = 'BASE TABLE'
  `;
  const res = await client.query(tablesQuery);
  const tables = res.rows.map(r => r.table_name);
  
  const backupData = {};
  for (const table of tables) {
    process.stdout.write(`Dang sao luu bang: ${table} ... `);
    const dataRes = await client.query(`SELECT * FROM "${table}"`);
    backupData[table] = dataRes.rows;
    console.log(`Xong (${dataRes.rowCount} dong)`);
  }
  
  fs.writeFileSync('HNM_Backup_PreGoLive_20261115.json', JSON.stringify(backupData, null, 2));
  
  const stats = fs.statSync('HNM_Backup_PreGoLive_20261115.json');
  console.log(`\nTHANH CONG: HNM_Backup_PreGoLive_20261115.json (${(stats.size / 1024).toFixed(2)} KB)`);
  await client.end();
}

backup().catch(err => {
  console.error('\nLOI SAO LUU:', err.message);
  process.exit(1);
});