"""Labels read the right way up and the cut card shows the piece the way it lies on the drawing,
whatever the tile angle. Run: python3 tests/orient_test.py"""
import pathlib, sys
from playwright.sync_api import sync_playwright
APP = pathlib.Path(__file__).resolve().parent.parent.joinpath("index.html").as_uri()
JS = r"""async()=>{lang='en';showHome(false);DB.kp=false;delete P.plan;P.surfaces=[];P.link.mode='none';const out=[];
 const s=newSurface('floor','');Object.assign(s,{w:100.75,h:74,shape:'rect',link:false});s.curb.on=false;s.drain.type='none';P.surfaces.push(s);
 s.openings.push({id:uid(),type:'cutout',shape:'rect',trim:false,x:41.625,y:38,w:59,h:36,pts:[[53.6,38],[100.6,38],[100.6,74],[41.6,74],[41.6,50]]});
 navGo('lay');S.tab=0;S.labels=true;
 const norm=a=>((a%360)+540)%360-180, box=q=>{const x=q.map(v=>v[0]),y=q.map(v=>v[1]);return [Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)]};
 for(const ang of [0,90,180,270,-90,45,30,135]){
  Object.assign(s.tile,{shape:'rect',w:12,h:24,rot:false,pattern:ang%90?'grid':'voffset',off:1/3,g:.0625,ang,ox:3.3,oy:-4.4,sheet:{on:false,w:12,h:12}});renderAll();
  const T=[...svg.querySelectorAll('text.lbC')].map(e=>{const m=/rotate\((-?[\d.]+)/.exec(e.getAttribute('transform')||'');return [e.textContent,m?norm(+m[1]):0]});
  const bad=T.filter(([,a])=>a>90.01||a< -90.01);out.push(['labels never upside down, tile at '+ang,T.length>3&&!bad.length,bad.slice(0,4)]);
  if(ang%90===0){const R=compute(s);
   // a label lies down unless the piece is too narrow for that
   const wide=R.all.filter(p=>!p.full&&p.k==='r').map(p=>box(p.C.map(R.toW))).filter(b=>b[2]-b[0]>16&&b[3]-b[1]>6).length,lying=T.filter(([,a])=>Math.abs(a)<1).length;
   out.push(['wide pieces have lying labels, tile at '+ang,lying>=Math.min(wide,3),[wide,lying,T.length]]);
   for(const p of R.all.filter(p=>!p.full&&p.k==='r')){
    const c=[p.x0,p.y0],q=[c,[c[0]+p.lw,c[1]],[c[0]+p.lw,c[1]+p.lh],[c[0],c[1]+p.lh]].map(R.toW),t=box(q),w=box(p.C.map(R.toW));
    const G=pieceGeom(p,R.a),b=box(G.pts),near=(x,y)=>Math.abs(x-y)<=.3 /* wall gap, more on a slant */;
    const ok=near(G.W,t[2]-t[0])&&near(G.H,t[3]-t[1])&&near(b[0],w[0]-t[0])&&near(b[1],w[1]-t[1])&&near(b[2],w[2]-t[0])&&near(b[3],w[3]-t[1]);
    if(!ok){out.push(['card shows the piece as it lies, tile at '+ang,false,[[G.W,G.H],b,[t,w]]]);break}
   }
   out.push(['card checked, tile at '+ang,true]);
  }}
 return out}"""
with sync_playwright() as p:
    pg = p.chromium.launch(args=["--no-sandbox"]).new_page(viewport={"width": 834, "height": 1112}); pg.goto(APP); pg.wait_for_timeout(1200)
    res = pg.evaluate(JS)
bad = [r for r in res if not r[1]]
for r in bad: print("FAIL", r[0], str(r[2])[:260])
print(f"{len(res)-len(bad)}/{len(res)} passed"); sys.exit(1 if bad else 0)
