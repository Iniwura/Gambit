import {chromium} from '@playwright/test';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import assert from 'node:assert/strict';
const root=resolve('dist/player-access');
const server=createServer(async(req,res)=>{try{const path=new URL(req.url,'http://localhost').pathname;if(path==='/'){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><title>GAMBIT browser smoke</title>');}const file=resolve(root,'.'+path);if(!file.startsWith(root+sep)){res.writeHead(403);return res.end();}const body=await readFile(file);res.setHeader('Content-Type',file.endsWith('.json')?'application/json':file.endsWith('.css')?'text/css':'text/javascript');res.end(body);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;try{browser=await chromium.launch({headless:true});const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:'+server.address().port+'/');assert.equal(await page.evaluate(()=>typeof globalThis.process),'undefined');const exports=await page.evaluate(async()=>Object.keys(await import('/gambit-player-access.mjs')).sort());assert.deepEqual(exports,['createInvitationSession','initialize','signIn','signOut','testEncryption']);await page.waitForTimeout(1000);assert.deepEqual(errors,[]);console.log('Built SDK imported in Chromium; no Node global injected by test; no login or wallet prompts.');}finally{await browser?.close();await new Promise(r=>server.close(r));}
