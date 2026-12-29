"""Cut list and tile count: notches are never lost, joints at the edge are never counted as tile.
Run: python3 tests/cuts_test.py"""
import pathlib, sys
from playwright.sync_api import sync_playwright
APP = pathlib.Path(__file__).resolve().parent.parent.joinpath("index.html").as_uri()
JS = r"""()=>{lang='en';showHome(false);P.surfaces=[];P.link.mode='none';P.edgeGap=.125;P.kerf=.125;P.waste=10;const out=[];
 const mk=(w,h,tile,ops=[],type='wall')=>{const s=newSurface(type,'');Object.assign(s,{w,h,shape:'rect',link:false});s.curb.on=false;s.drain.type='none';
  Object.assign(s.tile,{shape:'rect',pattern:'grid',rot:false,ox:0,oy:0,g:.125,sheet:{on:false,w:12,h:12}},tile);ops.forEach(o=>s.openings.push(Object.assign({id:uid()},o)));return s};
 const ck=(n,ok,x)=>out.push([n,!!ok,x]);
 for(const [w,h] of [[12,12],[24,24],[48,24],[48,48],[60,24]])for(const [a,b] of [[2.5,4],[4,4],[2,2]]){
  const R=compute(mk(w*2+.125,h*2+.125,{w,h},[{type:'cutout',shape:'rect',x:0,y:0,w:a,h:b}]));ck(`corner ${a}x${b} in ${w}x${h}`,R.full===3&&R.cuts===1&&R.list.length===1,[R.full,R.cuts,R.list])}
 let R=compute(mk(96.125,96.375,{w:48,h:24},[{type:'pipe',shape:'circle',x:20,y:12,dia:1.125}]));ck('pipe hole in 24x48 is on the cut list',R.cuts===1&&/pipe/i.test(R.list.map(x=>x.k).join()),R.list);
 R=compute(mk(96.125,96.375,{w:48,h:24},[{type:'outlet',shape:'rect',x:20,y:22,w:2.5,h:4}]));ck('outlet across a joint cuts both tiles',R.cuts===2,R.list);
 R=compute(mk(59,84,{w:48,h:24,oy:.375,ox:0}));ck('24x48 wall starting 3/8 up: no strip at the floor',R.all.every(p=>p.full||(!p.cutX||p.cw>=.25)&&(!p.cutY||p.ch>=.25)),R.list);
 ck('the open joint is reported',R.slots&&Math.abs(R.slots.b-.375)<.01,R.slots);
 const a=compute(mk(24.125,24.125+.25,{w:12,h:12,oy:.25}));ck('4 whole tiles above a 1/4 gap need 4',a.need===4&&a.full===4,[a.need,a.full,a.list]);
 R=compute(mk(48.875,24,{w:12,h:24,ox:.75}));ck('a real 1/2 strip is still shown as too narrow',R.bad>=1,R.list);
 // walls a hair out of square stay whole
 const s=mk(60,60,{w:12,h:12});s.shape='walk';s.segs=[{l:60,a:89.92},{l:60,a:90.08},{l:60,a:89.92},{l:60,a:90.08}];R=compute(s);ck('slightly slanted wall: no false notches',!R.list.some(x=>/^L /.test(x.k)),R.list);
 return out}"""
with sync_playwright() as p:
    pg = p.chromium.launch(args=["--no-sandbox"]).new_page(); pg.goto(APP); pg.wait_for_timeout(1200)
    res = pg.evaluate(JS)
bad = [r for r in res if not r[1]]
for r in bad: print("FAIL", r[0], str(r[2])[:300])
print(f"{len(res)-len(bad)}/{len(res)} passed"); sys.exit(1 if bad else 0)
