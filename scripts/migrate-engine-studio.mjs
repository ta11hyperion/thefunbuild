// Run from repository root: node --env-file=.env scripts/migrate-engine-studio.mjs
// Additive Engine Studio migrations only. Never deletes projects, accounts or knowledge.
import pg from 'pg';
import fs from 'node:fs/promises';
const url=process.env.DATABASE_URL;
if(!url)throw new Error('DATABASE_URL is missing.');
const parsed=new URL(url);
if(!['postgres:','postgresql:'].includes(parsed.protocol)||parsed.pathname!=='/thefunbuilddb'||!parsed.hostname||!parsed.username||!parsed.password)throw new Error('Expected thefunbuilddb in DATABASE_URL.');
for(const k of parsed.searchParams.keys())if(k.toLowerCase().startsWith('ssl')||k.toLowerCase()==='uselibpqcompat')throw new Error('Remove TLS options from DATABASE_URL; verified TLS is configured by this script.');
const ca=process.env.AIVEN_CA_CERT_BASE64;
const client=new pg.Client({connectionString:url,ssl:{rejectUnauthorized:true,...(ca?{ca:Buffer.from(ca,'base64').toString('utf8')}:{})}});
await client.connect();
try{
 await client.query('BEGIN');
 for(const filename of ['migrations/001_engine_studio.sql','migrations/002_engine_artifact_cleanup.sql'])await client.query(await fs.readFile(filename,'utf8'));
 await client.query('COMMIT');
 console.log('Engine Studio migrations applied successfully.');
}catch(e){await client.query('ROLLBACK');throw e;}finally{await client.end();}
