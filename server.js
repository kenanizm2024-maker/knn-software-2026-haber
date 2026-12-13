// KENAN SOFTWARE 2026 — güvenli RSS proxy
const express = require('express');
const Parser = require('rss-parser');
const path = require('path');
const app = express();
const parser = new Parser({ timeout: 12000, headers: { 'User-Agent': 'KenanSoftwareNews/1.0' } });
const PORT = process.env.PORT || 3000;
const CACHE_MS = 45000;

// Sabit izin listesi: dışarıdan URL almadığı için açık proxy/SSRF oluşturmaz.
const FEEDS = [
  {name:'TRT Haber',url:'https://www.trthaber.com/sondakika_articles.rss',category:'general'},
  {name:'Anadolu Ajansı',url:'https://www.aa.com.tr/tr/rss/default?cat=guncel',category:'general'},
  {name:'BBC Türkçe',url:'https://feeds.bbci.co.uk/turkce/rss.xml',category:'world'},
  {name:'NTV Haber',url:'https://www.ntv.com.tr/gundem.rss',category:'general'},
  {name:'NTV Ekonomi',url:'https://www.ntv.com.tr/ekonomi.rss',category:'economy'},
  {name:'NTV Spor',url:'https://www.ntv.com.tr/spor.rss',category:'sports'},
  {name:'NTV Teknoloji',url:'https://www.ntv.com.tr/teknoloji.rss',category:'technology'},
  {name:'Habertürk',url:'https://www.haberturk.com/rss',category:'general'},
  {name:'Sözcü',url:'https://www.sozcu.com.tr/feeds-haberler',category:'general'},
  {name:'Hürriyet',url:'https://www.hurriyet.com.tr/rss/anasayfa',category:'general'}
];
let cache = {until:0,data:null};

function textOnly(v = '') {
  return String(v)
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ' ')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}


function category(title,fallback) {
const k=item.title.toLocaleLowerCase('tr-TR').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  if(/borsa|ekonomi|enflasyon|faiz|dolar|euro|altın|piyasa|finans|merkez bankası/.test(t)) return 'economy';
  if(/teknoloji|yapay zekâ|yapay zeka|bilim|telefon|yazılım|siber|internet/.test(t)) return 'technology';
  if(/futbol|spor|maç|lig|basketbol|voleybol|şampiyon|transfer/.test(t)) return 'sports';
  if(/dünya|abd |amerika|avrupa|uluslararası|rusya|ukrayna|orta doğu|birleşmiş milletler/.test(t)) return 'world';
  return fallback;
}
function httpUrl(v) {
  try { const u=new URL(v); return ['http:','https:'].includes(u.protocol)?u.href:''; }
  catch { return ''; }
}
async function getFeed(feed) {
  const parsed=await parser.parseURL(feed.url);
  return (parsed.items||[]).map(i=>{
    const title=textOnly(i.title), link=httpUrl(i.link);
    if(!title||!link) return null;
    return {title:title.slice(0,400),description:textOnly(i.contentSnippet||i.summary||i.content||i.description).slice(0,900),
      source:feed.name,category:category(title,feed.category),pubDate:i.isoDate||i.pubDate||'',link,guid:String(i.guid||link).slice(0,1000)};
  }).filter(Boolean);
}
async function collect() {
  const results=await Promise.allSettled(FEEDS.map(getFeed));
  const map=new Map(); let sourceCount=0,failedSources=0;
  for(const r of results) {
    if(r.status==='fulfilled') {
      sourceCount++;
      for(const item of r.value) {
        const k=item.title.toLocaleLowerCase('tr-TR').replace(/[^\\p{L}\\p{N}]+/gu,' ').trim();
        if(k&&!map.has(k)) map.set(k,item);
      }
    } else { failedSources++; console.warn('RSS kaynağı okunamadı:',r.reason?.message||r.reason); }
  }
  const items=[...map.values()].sort((a,b)=>(Date.parse(b.pubDate)||0)-(Date.parse(a.pubDate)||0)).slice(0,150);
  return {updatedAt:new Date().toISOString(),sourceCount,failedSources,totalSources:FEEDS.length,items};
}
app.use(express.static(path.join(__dirname,'public'),{maxAge:'5m'}));
app.get('/api/news',async(_req,res)=>{
  res.set('Cache-Control','no-store');
  try {
    if(cache.data&&Date.now()<cache.until) return res.json({...cache.data,cached:true});
    const data=await collect();
    if(data.sourceCount===0) return res.status(503).json({error:'RSS kaynaklarına erişilemedi.',...data});
    cache={data,until:Date.now()+CACHE_MS};
    res.json({...data,cached:false});
  } catch(e) { console.error(e); res.status(500).json({error:'Haber servisi hatası.'}); }
});
app.get('/health',(_req,res)=>res.json({ok:true}));
app.listen(PORT,()=>console.log(`KENAN SOFTWARE 2026: http://localhost:${PORT}`));
