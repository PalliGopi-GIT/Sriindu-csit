// Run against the isolated staff build. Reuse the approved WP7 images, including Contact.
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { copyFile, mkdir, mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
const base = 'http://localhost:3494'
const root = await mkdtemp(path.join(tmpdir(),'staff-parity-'))
const reference = path.join(root,'reference')
await mkdir(reference)
const approved = 'docs/audit/final-evidence/parity-wp7'
for (const name of await readdir(approved)) {
  if (name.endsWith('-upgraded.png')) await copyFile(path.join(approved,name),path.join(reference,name.replace('-upgraded','-legacy')))
}
assert.equal((await readdir(reference)).length,45)
async function run(args,env={}) {
  const tool=spawn(process.execPath,args,{stdio:'inherit',env:{...process.env,...env},windowsHide:true})
  assert.equal((await once(tool,'exit'))[0],0)
}
const legacy=spawn(process.execPath,['scripts/parity/serve-legacy.mjs','3495'],{stdio:'ignore',windowsHide:true})
try {
  await run(['scripts/parity/interactions-parity.mjs'],{PARITY_LEGACY:'http://localhost:3495',PARITY_UPGRADED:base,PARITY_OUTPUT:root})
  await run(['scripts/parity/capture-parity.mjs','--upgraded='+base,'--reference='+reference,'--output='+root])
  const visual=JSON.parse(await readFile(path.join(root,'summary.json'),'utf8'))
  const interactions=JSON.parse(await readFile(path.join(root,'interactions.json'),'utf8'))
  const result={interactionMatches:interactions.passed,interactionDifferences:interactions.failed,
    visuals:visual.map(({view,viewport,heightDelta,meanPixelDelta})=>({view,viewport,heightDelta,meanPixelDelta}))}
  await writeFile('docs/audit/staff-ad1/public-parity.json',JSON.stringify(result,null,2)+'\n')
  assert.equal(result.interactionMatches,51)
  assert.equal(result.interactionDifferences,0)
  assert.equal(visual.length,45)
  assert.ok(visual.every(r=>r.heightDelta===0 && r.meanPixelDelta < 0.7),'Parity differs from approved WP7 reference')
} finally {legacy.kill()}
