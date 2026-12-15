import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const sql=read('supabase/schema.sql'), page=read('cloud-backup.html'), config=read('cloud-config.js'), app=read('index.html');
for(const table of ['tracker_saves','tracker_save_history']){
 assert.match(sql,new RegExp('alter table public\\.'+table+' enable row level security'));
 assert.match(sql,new RegExp('revoke all on public\\.'+table+' from public, anon, authenticated'));
 assert.match(sql,new RegExp('grant select on public\\.'+table+' to authenticated'));
}
assert.match(sql,/security definer set search_path = ''/);
assert.match(sql,/p_expected_revision <> v_current/);
assert.match(sql,/pg_advisory_xact_lock/);
assert.match(sql,/offset 10/);
assert.match(sql,/auth\.uid\(\)/);
assert.match(page,/signInWithOtp/);
assert.match(page,/verifyOtp/);
assert.match(page,/shouldCreateUser:true/);
assert.doesNotMatch(page,/save_tracker_snapshot|\.from\(['"]tracker_saves/);
assert.match(config,/SUPABASE_URL = ''/);
assert.match(config,/SUPABASE_PUBLISHABLE_KEY = ''/);
assert.doesNotMatch(config,/^export const SUPABASE_(?:URL|PUBLISHABLE_KEY) = '[^']+';/m);
assert.match(app,/cloud-backup\.html/);
assert.match(app,/const STORAGE_KEY='walnut-companion-v2'/);
assert.match(app,/function save\(\)/);
console.log('PASS: staged cloud auth, isolated RLS contracts, no automatic backup and unchanged local save format');
