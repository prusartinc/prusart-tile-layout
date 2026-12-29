"""Touch control of the layout and plan drawings.
Run: python3 tests/gestures.py   (Playwright + Chromium). Exit code 1 = something failed."""
import pathlib, sys
from playwright.sync_api import sync_playwright
APP = pathlib.Path(__file__).resolve().parent.parent.joinpath("index.html").as_uri()
SETUP = r"""()=>{
 lang='en';showHome(false);DB.kp=false;delete P.plan;P.surfaces=[];P.link.mode='none';
 const mk=(type,w,h,tile)=>{const s=newSurface(type,'');Object.assign(s,{w,h,shape:'rect',link:false});s.curb.on=false;
  Object.assign(s.tile,{shape:'rect',pattern:'grid',rot:false,ox:5,oy:5,g:.125,sheet:{on:false,w:12,h:12}},tile);P.surfaces.push(s);return s};
 mk('wall',59,84,{w:24,h:48});
 const f=mk('floor',100,74,{w:12,h:24});f.openings.push({id:uid(),type:'cutout',shape:'rect',x:41,y:38,w:59,h:36,pk:'shower',pi:'x1',pl:1});
 mk('wall',36,84,{w:12,h:24}).openings.push({id:uid(),type:'niche',shape:'rect',x:10,y:40,w:12,h:12,d:3.5,trim:false});
 navGo('lay');S.tab=0;S.view={zoom:1,panX:0,panY:0};S.mode='view';renderAll();
 window.sleep=ms=>new Promise(f=>setTimeout(f,ms));
 window.pe=(t,id,x,y,first)=>{const el=(window.__cap&&__cap[id])||document.elementFromPoint(x,y)||document.body;window.__cap=window.__cap||{};
  if(t==='pointerdown')__cap[id]=el.closest('#svg')?svg:(el.closest('#plsvg')||el);
  const tgt=t==='pointerdown'?el:(__cap[id]&&__cap[id].isConnected?__cap[id]:document.body);
  tgt.dispatchEvent(new PointerEvent(t,{pointerId:id,pointerType:'touch',isPrimary:first!==false,clientX:x,clientY:y,bubbles:true,cancelable:true,button:t==='pointermove'?-1:0}));
  if(t==='pointerup'||t==='pointercancel')delete __cap[id]};
 svg.setPointerCapture=()=>{};
 window.scr=(x,y)=>{const r=svg.getBoundingClientRect();return [r.left+(x-S.vb[0])/S.upp,r.top+(-y-S.vb[1])/S.upp]};
 window.off=()=>{const T=effT(P.surfaces[S.tab]);return [+T.ox,+T.oy]};
 window.snap=()=>({z:S.view.zoom,px:S.view.panX||0,py:S.view.panY||0,o:off(),n:ptrs.size,tab:S.tab,modal:!document.querySelector('#modal').hidden});
 window.zoom2=async(a,b,a2,b2,keep)=>{pe('pointerdown',11,...a);await sleep(10);pe('pointerdown',12,...b,false);
  for(let k=1;k<=10;k++){const m=(p,q)=>[p[0]+(q[0]-p[0])*k/10,p[1]+(q[1]-p[1])*k/10];pe('pointermove',11,...m(a,a2));pe('pointermove',12,...m(b,b2),false);await sleep(18)}
  if(keep)return;pe('pointerup',12,...b2,false);pe('pointerup',11,...a2);await sleep(60)};
 window.drag1=async(a,b,id=21)=>{pe('pointerdown',id,...a);for(let k=1;k<=10;k++){pe('pointermove',id,a[0]+(b[0]-a[0])*k/10,a[1]+(b[1]-a[1])*k/10);await sleep(30)}pe('pointerup',id,...b);await sleep(80)};
 window.move=on=>{S.mode=on?'tiles':'view';renderAll()};
 window.__tap=async(p,id=31)=>{pe('pointerdown',id,...p);await sleep(20);pe('pointerup',id,...p);await sleep(60)};
}"""
T = []
def test(name, js): T.append((name, js))
test("pinch zooms with both fingers on tile", "async()=>{const [x,y]=scr(30,42);await zoom2([x-25,y],[x+25,y],[x-60,y],[x+60,y]);return snap().z>1.8}")
test("pinch zooms with one finger beside the wall", "async()=>{const o=off(),[x,y]=scr(0,42);await zoom2([x-30,y],[x+40,y],[x-60,y],[x+110,y]);const s=snap();return s.z>1.8&&''+s.o===''+o}")
test("pinch zooms with both fingers beside the wall", "async()=>{const [x0,y]=scr(0,42),[x1]=scr(59,42);await zoom2([x0-20,y],[x1+20,y],[x0-60,y],[x1+60,y]);return snap().z>1.2}")
test("the point between the fingers stays under them", "async()=>{const [x,y]=scr(12,66),w=toWorld(x,y);await zoom2([x-20,y-20],[x+20,y+20],[x-60,y-60],[x+60,y+60],true);const q=scr(...w);await sleep(60);const q2=scr(...w);pe('pointerup',12,x+60,y+60,false);pe('pointerup',11,x-60,y-60);await sleep(80);const q3=scr(...w);return [q,q2,q3].every(v=>Math.hypot(v[0]-x,v[1]-y)<3)||JSON.stringify([x,y,q,q2,q3])}")
for m in ("false", "true"):
    test(f"pinch never moves tile (move mode {m})", "async()=>{move(%s);const o=off(),[x,y]=scr(30,42);pe('pointerdown',11,x-20,y);for(let k=1;k<6;k++){pe('pointermove',11,x-20-4*k,y);await sleep(18)}pe('pointerdown',12,x+30,y,false);for(let k=1;k<8;k++){pe('pointermove',11,x-40-5*k,y);pe('pointermove',12,x+30+5*k,y,false);await sleep(18)}pe('pointerup',12,x+65,y,false);for(let k=1;k<8;k++){pe('pointermove',11,x-75+6*k,y+4*k);await sleep(18)}pe('pointerup',11,x-30,y+30);await sleep(80);return ''+off()===''+o||off()+' was '+o}" % m)
test("one finger does not move tile in view mode", "async()=>{const o=off(),[x,y]=scr(30,42);await drag1([x,y],[x+20,y+50]);return ''+off()===''+o}")
test("one finger pans when zoomed in", "async()=>{const [x,y]=scr(30,42);await zoom2([x-25,y],[x+25,y],[x-70,y],[x+70,y]);const o=off(),w=toWorld(x,y);await drag1([x,y],[x+40,y+30]);const q=scr(...w);return ''+off()===''+o&&Math.hypot(q[0]-x-40,q[1]-y-30)<12||JSON.stringify(q)}")
test("move mode: tile follows from anywhere on the wall", "async()=>{for(const p of [[4,4],[30,42],[55,80]]){move(true);const o=off(),[x,y]=scr(...p);await drag1([x,y],[x+30,y-20]);if(''+off()===''+o)return 'stuck at '+p}return true}")
test("move mode: works from the shower zone on a floor", "async()=>{S.tab=1;move(true);const o=off(),[x,y]=scr(70,56);await drag1([x,y],[x-30,y+20]);return ''+off()!==''+o}")
test("move mode: works from beside the wall", "async()=>{move(true);const o=off(),[x,y]=scr(-6,42);await drag1([x,y],[x+30,y]);return ''+off()!==''+o}")
test("move mode: a niche is not dragged by accident", "async()=>{S.tab=2;move(true);const q=P.surfaces[2].openings[0],a=[q.x,q.y]+'',o=off(),[x,y]=scr(16,46);await drag1([x,y],[x+25,y-25]);return [q.x,q.y]+''===a&&''+off()!==''+o}")
test("a niche can still be dragged from its hold menu", "async()=>{S.tab=2;move(false);LP={kind:'op',si:2,j:0};lpGo('opmove');await sleep(60);const q=P.surfaces[2].openings[0],a=q.x,o=off(),[x,y]=scr(16,46);await drag1([x,y],[x+25,y]);return q.x>a&&''+off()===''+o}")
test("Cancel puts the tile back, Done keeps it", "async()=>{const o=off();act('mode');const [x,y]=scr(30,42);await drag1([x,y],[x+25,y-20]);if(''+off()===''+o)return 'did not move';act('mvCancel');if(''+off()!==''+o||S.mode!=='view')return 'cancel '+off();act('mode');await drag1([x,y],[x+25,y-20]);const n=off();act('mvDone');return ''+off()===''+n&&''+n!==''+o&&S.mode==='view'}")
test("after a long press one finger is one finger", "async()=>{const [x,y]=scr(30,42);pe('pointerdown',11,x,y);await sleep(650);const m=snap().modal;pe('pointerup',11,x,y);await sleep(50);closeModal();await sleep(750);const z=snap().z;await drag1([x,y],[x+15,y+60],14);return m&&snap().z===z&&snap().n===0||JSON.stringify([m,snap()])}")
test("a lost finger does not break the next touch", "async()=>{const [x,y]=scr(30,42);pe('pointerdown',11,x,y);delete __cap[11];await drag1([x+10,y],[x+20,y+60],14);return snap().z===1&&snap().n===0}")
test("double tap returns a zoomed drawing to fit", "async()=>{const [x,y]=scr(30,42);await zoom2([x-25,y],[x+25,y],[x-70,y],[x+70,y]);if(snap().z<1.5)return 'no zoom';await __tap([x,y],31);await __tap([x,y],32);await sleep(400);const s=snap();return s.z===1&&!S.full||JSON.stringify(s)}")
test("sideways flick changes the surface at fit, not when zoomed", "async()=>{const [x,y]=scr(45,42);const fl=async()=>{pe('pointerdown',41,x,y);for(let k=1;k<6;k++){pe('pointermove',41,x-20*k,y);await sleep(12)}pe('pointerup',41,x-100,y);await sleep(100)};S.view={zoom:3,panX:0,panY:0};draw();await fl();if(S.tab!==0)return 'moved zoomed';S.view={zoom:1,panX:0,panY:0};draw();await fl();return S.tab===1}")
test("leaving the surface ends move mode", "async()=>{act('mode');act('tab','2');await sleep(60);return S.mode==='view'}")
PLAN = "act('plan');planTemplate('bath58');renderPlan();await sleep(200);S.plan.sel=null;renderPlan();await sleep(100);const it=P.plan.items.find(i=>i.k==='vanity');const box=()=>{const r=document.querySelector('#plsvg [data-pi=\"'+it.id+'\"]').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]};let [x,y]=box();"
test("plan: pinch does not move an item", "async()=>{" + PLAN + "S.plan.sel=it.id;renderPlan();await sleep(50);const a=[it.c,it.x,it.y]+'';pe('pointerdown',11,x,y);for(let k=1;k<6;k++){pe('pointermove',11,x,y+5*k);await sleep(16)}pe('pointerdown',12,x+60,y,false);for(let k=1;k<6;k++){pe('pointermove',12,x+60+9*k,y,false);await sleep(16)}pe('pointerup',12,x+105,y,false);pe('pointerup',11,x,y+25);await sleep(60);return [it.c,it.x,it.y]+''===a&&S.plan.z>1||JSON.stringify([a,it.c,S.plan.z])}")
test("plan: one finger moves the drawing, not an unselected item", "async()=>{" + PLAN + "const a=[it.c,it.x,it.y]+'';await drag1([x,y],[x+5,y+45]);return [it.c,it.x,it.y]+''===a&&Math.abs(S.plan.zy)>1||JSON.stringify([a,it.c,S.plan.zy])}")
test("plan: tap selects an item, then it can be dragged", "async()=>{" + PLAN + "await __tap([x,y]);if(S.plan.sel!==it.id)return 'not selected';await sleep(400);[x,y]=box();const a=it.c;await drag1([x,y],[x,y-25]);return it.c!==a}")

fails = 0
with sync_playwright() as p:
    b = p.chromium.launch(args=["--no-sandbox"])
    for name, js in T:
        pg = b.new_context(viewport={"width": 440, "height": 956}, is_mobile=True, has_touch=True).new_page()
        errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
        pg.goto(APP); pg.wait_for_function("()=>typeof P!=='undefined'&&P&&typeof planTemplate==='function'"); pg.wait_for_timeout(300)
        try:
            pg.evaluate(SETUP); pg.wait_for_timeout(900); r = pg.evaluate(js)
        except Exception as e: r = str(e)[:200]
        ok = r is True and not errs; fails += not ok
        print("ok  " if ok else "FAIL", name, "" if ok else (r, errs)); pg.context.close()
print(f"{len(T)-fails}/{len(T)} passed"); sys.exit(1 if fails else 0)
