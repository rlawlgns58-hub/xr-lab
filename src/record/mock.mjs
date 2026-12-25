// Runs Code.gs against small stand-ins for the Google services.
import fs from 'fs';import vm from 'vm';import crypto from 'crypto';
export function makeServer(){
const log=[],props=new Map(),cache=new Map(),sheets=new Map(),docs=[];let uiAnswer='YES';
class Sheet{constructor(n){this.n=n;this.d=[];this.max=1000}getLastRow(){let i=this.d.length;while(i&&!(this.d[i-1]||[]).some(v=>v!==''&&v!=null))i--;return i}getMaxRows(){return this.max}insertRowsAfter(a,n){this.max+=n}setFrozenRows(){}
 getRange(a,c,h=1,w=1){const S=this;if(typeof a==='string'){const m=a.match(/^([A-Z])(\d+)$/);if(!m)return chain();[a,c]=[+m[2],m[1].charCodeAt(0)-64]}if(a+h-1>S.max)throw Error('range outside sheet');
 const R={setValues(v){if(v.length!==h||v[0].length!==w)throw Error('size');v.forEach((r,i)=>r.forEach((x,j)=>{(S.d[a-1+i]??=[])[c-1+j]=x}));return R},setValue(v){return R.setValues([[v]])},setRichTextValues(v){return R.setValues(v)},setRichTextValue(v){return R.setValues([[v]])},getDisplayValues(){return Array.from({length:h},(_,i)=>Array.from({length:w},(_,j)=>String(S.d[a-1+i]?.[c-1+j]??'')))},createTextFinder(t){return{matchEntireCell(){return this},findNext:()=>R.getDisplayValues().flat().includes(t)||null}},setNumberFormat:()=>R,setFontWeight:()=>R,setBackground:()=>R,setFontSize:()=>R};return R}}
const chain=()=>{const f=()=>x;const x=new Proxy(f,{get:(_,k)=>k===Symbol.toPrimitive?()=>'':x,apply:()=>x});return x};
const book={getId:()=>'BOOK',getSheetByName:n=>sheets.get(n)||null,insertSheet:n=>{const s=new Sheet(n);sheets.set(n,s);return s}};
const el=(k,t='')=>{const o={k,t,st:[]};return new Proxy(o,{get(_,p){const el0=o[Symbol.for('p')];if(p in o)return o[p];if(p==='editAsText')return()=>({...Object.fromEntries(['setFontFamily','setFontSize'].map(k=>[k,function(){return this}])),setBold(a,b){if(b!=null&&(a<0||b>=o.t.length))throw Error('text range '+a+'-'+b);return this},setUnderline(){return this},setForegroundColor(){return this}});if(p==='setText')return v=>{o.t=v;return el0};if(p==='appendInlineImage')return b=>{o.img=b;return{getWidth:()=>800,getHeight:()=>600,setHeight(){return this},setWidth(){return this}}};if(/^set|^as/.test(p))return()=>el0;throw Error('unknown '+String(p))},set(_,p,v){o[p]=v;return true}})};
const mk=(k,t)=>{const o=el(k,t);o.cells=null;o.img=null;o[Symbol.for('p')]=o;return o};
const newDoc=title=>{const kids=[mk('p')];const body=new Proxy({},{get:(_,p)=>p==='getChild'?i=>kids[i]:p==='appendParagraph'?t=>{const x=mk('p',t);kids.push(x);return x}:p==='appendTable'?v=>{const w=v[0].length;if(v.some(r=>r.length!==w||r.some(c=>typeof c!=='string')))throw Error('table');const cells=v.map(r=>r.map(c=>mk('c',c)));const t=mk('t');t.cells=v;t.getCell=(i,j)=>{if(!cells[i]?.[j])throw Error('cell');return cells[i][j]};kids.push(t);return t}:()=>body});const d={title,kids,trash:false,path:null,getId:()=>'DOC'+docs.indexOf(d),getBody:()=>body,saveAndClose(){d.saved=true}};docs.push(d);return d};
class Folder{constructor(n,p){this.n=n;this.p=p;this.c=[]}getId(){return'F'}isTrashed(){return false}getFoldersByName(n){const f=this.c.find(x=>x.n===n);return{hasNext:()=>!!f,next:()=>f}}createFolder(n){const f=new Folder(n,this);this.c.push(f);return f}}
let root=null;const enumer=new Proxy({},{get:(_,k)=>k});
const ctx={console,JSON,Date,
 PropertiesService:{getScriptProperties:()=>({getProperty:k=>props.get(k)??null,setProperty:(k,v)=>props.set(k,v),deleteProperty:k=>props.delete(k),getKeys:()=>[...props.keys()]})},
 CacheService:{getScriptCache:()=>({get:k=>cache.get(k)??null,put:(k,v)=>cache.set(k,v),remove:k=>cache.delete(k)})},
 LockService:{getScriptLock:()=>({waitLock(){if(ctx.L)throw Error('nested lock');ctx.L=1},releaseLock(){ctx.L=0}})},
 Utilities:{getUuid:()=>crypto.randomUUID(),base64EncodeWebSafe:s=>Buffer.from(s).toString('base64url')+'==',base64Decode:s=>Buffer.from(s,'base64'),newBlob:(b,t)=>({b,t}),formatDate:(d,z,f)=>{const s=new Date(+d+9*36e5).toISOString();return f==='yyyyMMdd'?s.slice(0,10).replace(/-/g,''):s.slice(0,16).replace('T',' ')}},
 SpreadsheetApp:{getActiveSpreadsheet:()=>book,openById:id=>{if(id!=='BOOK')throw Error('id');return book},flush(){},newRichTextValue(){const o={};return{setText(t){o.t=t;return this},setLinkUrl(u){o.u=u;return this},build(){o.toString=()=>o.t;return o}}},getUi:()=>({alert:(...a)=>{log.push(a[0]);return uiAnswer},ButtonSet:enumer,Button:enumer,createMenu:()=>chain(),showModalDialog:h=>log.push(h.h)})},
 ScriptApp:{getService:()=>({getUrl:()=>ctx.url})},url:'https://script.google.com/a/macros/school.kr/s/AKfycbTEST_deploy-01/exec',
 DocumentApp:{create:newDoc,ParagraphHeading:enumer,Attribute:enumer,HorizontalAlignment:enumer},
 DriveApp:{createFolder:n=>root=new Folder(n),getFolderById:()=>root,getFileById:id=>({moveTo(f){let s=[];for(;f;f=f.p)s.unshift(f.n);docs[+id.slice(3)].path=s.join('/')},setTrashed(){docs[+id.slice(3)].trash=true}})},
 UrlFetchApp:{fetch:(u,o)=>({getContentText:()=>call(o.payload)})},
 HtmlService:{createHtmlOutput:h=>({h,setWidth(){return this},setHeight(){return this}})},ContentService:{MimeType:enumer,createTextOutput:t=>({t,setMimeType(){return this}})}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(new URL('./Code.gs',import.meta.url),'utf8'),ctx);
const call=body=>ctx.doPost({postData:{contents:body}}).t;
return{ctx,call,log,props,sheets,docs,cache}}
