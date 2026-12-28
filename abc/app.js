'use strict';
const $=id=>document.getElementById(id), F=(v,n=2)=>Number(v).toFixed(n);
const POST={'φ60.5×2.6 (1종)':[60.5,2.6,1],'φ48.6×2.3 (2종)':[48.6,2.3,2]};
const HOR={'φ42.7×2.2':[42.7,2.2],'φ48.6×2.3':[48.6,2.3],'φ34.0×2.2':[34,2.2]};
const GRADE={'SGT355 (fb=213)':213,'SGT275 (fb=165)':165};
const TER={'A (대도시 밀집)':[20,550,.33,.58,.22],'B (도시·수목)':[15,450,.22,.81,.45],'C (개활지)':[10,350,.15,1.0,.71],'D (해안·평탄)':[5,250,.10,1.13,.98]};
const PERF=[[900,160,90],[1200,140,70],[1500,120,55],[1800,90,40],[2100,70,30],[2400,60,25],[2700,50,20],[3000,40,17],[3300,35,14],[3600,30,12],[1e9,25,10]];
// [key,label,default,options|step]
const GROUPS=[
['프로젝트',[['pj','현장명','○○ 신축공사','t'],['eng','검토자','','t']]],
['① 비계 제원',[['La','경간(띠장방향) m',1.829,[0.61,0.914,1.219,1.524,1.829]],['Lb','폭(장선방향) m',0.914,[0.61,0.914,1.219,1.524]],['h','수평재 수직간격 m',1.9,0.1],['nb','경간 수',6,1],['ns','단 수',10,1],['nbr','가새 설치 경간 수(외측)',3,1]]],
['② 부재',[['post','수직재','φ60.5×2.6 (1종)',Object.keys(POST)],['hor','수평재(장선)','φ42.7×2.2',Object.keys(HOR)],['grade','장선 강종','SGT355 (fb=213)',Object.keys(GRADE)],['sfp','압축 안전율',2.5,0.1],['kr','재사용 저감계수',1.0,0.05]]],
['③ 연직하중',[['qL','작업하중 kN/m²',2.5,[1.25,2.5,3.5]],['nw','작업 층수',1,1],['qp','발판 자중 kN/m²',0.25,0.05],['qm','보호망 자중 kN/m²',0.02,0.01],['dal','장선 처짐 관리 L/',180,10]]],
['④ 풍하중',[['V0','기본풍속 m/s',26,1],['ter','지표면조도','B (도시·수목)',Object.keys(TER)],['Iw','가시설 중요도계수',0.6,0.01],['Gf','가스트영향계수',2.2,0.05],['phi','보호망 충실률 φ',0.3,0.05],['Cf','풍력계수 Cf (가정)',0.6,0.05]]],
['⑤ 벽이음·받침',[['Th','벽이음 수평간격 m',3.66,0.1],['Tv','벽이음 수직간격 m',3.8,0.1],['Tc','벽이음 성능 kN',9.81,0.1],['Tsf','벽이음 안전율',3,0.5],['Bp','깔판 한 변 m',0.3,0.05],['qa','지반 허용지지력 kN/m²',150,10]]],
['⑥ 설치 상태(실측)',[['wp','발판 폭 m',0.8,0.05],['gap','발판 틈 mm',20,5],['gr','상부난간 높이 m',1.0,0.05],['wg','벽-발판 간격 mm',250,10],['jl','받침철물 전체길이 mm',600,10],['jo','수직재 겹침길이 mm',220,10],['toe','발끝막이 높이 mm',100,10]]]];
const DEF={};GROUPS.forEach(g=>g[1].forEach(f=>DEF[f[0]]=f[2]));
let I={...DEF};try{Object.assign(I,JSON.parse(localStorage.getItem('scaf1')||'{}'))}catch(e){}

function sec(d,t){const di=d-2*t,A=Math.PI/4*(d*d-di*di),In=Math.PI/64*(d**4-di**4);return{A,I:In,Z:In/(d/2),r:Math.sqrt(In/A),w:A*7850*9.81e-9}}
function calc(c,k=1){
 const P=POST[c.post],ps=sec(P[0],P[1]),hs=sec(...HOR[c.hor]),fb=GRADE[c.grade],H=c.h*c.ns,L=c.La*c.nb,nbr=Math.max(1,Math.min(c.nbr,c.nb)),nw=Math.min(c.nw,c.ns);
 const Ld=Math.hypot(c.La,c.h),qL=c.qL*k;
 const g={post:c.h*ps.w,ledger:c.La*hs.w,transom:c.Lb*hs.w/2,guard:2*c.La*hs.w,brace:Ld*hs.w*nbr/c.nb,deck:c.qp*c.La*c.Lb/2,mesh:c.qm*c.La*c.h};
 const gs=1.1*Object.values(g).reduce((a,b)=>a+b,0),D=gs*c.ns,Lw=qL*c.La*c.Lb/2*nw,N=D+Lw;
 const perf=PERF.find(r=>c.h*1000<r[0])[P[2]],Pa=perf/c.sfp*c.kr;
 // wind
 const T=TER[c.ter],z=Math.max(H,0.1),Kz=z<=T[0]?T[3]:T[4]*Math.min(z,T[1])**T[2],Vz=c.V0*Kz*c.Iw,qz=0.5*1.225*Vz*Vz/1000,p=qz*c.Gf*c.Cf;
 const span=Math.max(c.Tv,c.h),Mw=p*c.La*span*span/10,fa=D*1000/ps.A,fbw=Mw*1e6/ps.Z,Fa=Pa*1000/ps.A,Fb=213;
 const r1=N/Pa,r2=fa/Fa+fbw/Fb;
 // transom
 const w=(c.qp+qL)*c.La+hs.w,M=w*c.Lb**2/8,V=w*c.Lb/2,sb=M*1e6/hs.Z,tau=2*V*1000/hs.A,dl=5*w*(c.Lb*1000)**4/(384*210000*hs.I),da=c.Lb*1000/c.dal,Fs=fb*2/3;
 // brace
 const posts=2*(c.nb+1),SV=(gs*c.ns)*2*c.nb+qL*L*c.Lb*nw,Hm=0.05*SV,He=p*c.Lb*H,Hx=Math.max(Hm,He),th=Math.atan(c.h/c.La),Bf=Hx/nbr/Math.cos(th),Bp=(Ld*1000<1500?15:Ld*1000<2400?12:8),Ba=Bp/c.sfp*c.kr;
 // tie
 const Fw=p*c.Th*c.Tv,Vt=SV*(c.Th*c.Tv)/(L*H),Fm=0.05*Vt,Ft=Math.max(Fw,Fm),Ta=c.Tc/c.Tsf;
 const q=N/(c.Bp*c.Bp);
 const chk=[
  {k:'v1',n:'수직재 압축 (D+L)',d:N,a:Pa,u:'kN',r:r1},
  {k:'v2',n:'수직재 압축+휨 (D+W)',d:r2,a:1,u:'조합비',r:r2},
  {k:'tb',n:'장선 휨응력',d:sb,a:fb,u:'MPa',r:sb/fb},
  {k:'ts',n:'장선 전단응력',d:tau,a:Fs,u:'MPa',r:tau/Fs},
  {k:'td',n:'장선 처짐',d:dl,a:da,u:'mm',r:dl/da},
  {k:'br',n:'가새 축력',d:Bf,a:Ba,u:'kN',r:Bf/Ba},
  {k:'ti',n:'벽이음 반력',d:Ft,a:Ta,u:'kN',r:Ft/Ta},
  {k:'gr',n:'받침 지압',d:q,a:c.qa,u:'kN/m²',r:q/c.qa}];
 const R={};chk.forEach(x=>R[x.k]=x.r);
 return{ps,hs,fb,H,L,nbr,nw,Ld,g,gs,D,Lw,N,perf,Pa,Kz,Vz,qz,p,span,Mw,fa,fbw,Fa,Fb,r1,r2,w,M,V,sb,tau,dl,da,Fs,SV,Hm,He,Hx,th,Bf,Bp,Ba,Fw,Vt,Fm,Ft,Ta,q,posts,chk,R,max:chk.reduce((a,b)=>b.r>a.r?b:a)};
}
function lawList(c){return[
 ['수직재·수평재·가새 견고 연결, 직교·흔들림 없음','안전보건규칙 제69조','현장확인',null],
 ['받침철물 겹침 ≥ 전체길이 1/3','안전보건규칙 제69조',`${c.jo} / ${F(c.jl/3,0)} mm`,c.jo>=c.jl/3],
 ['벽이음 간격: 제조사 기준(없으면 5m×5m 이내)','KOSHA D-C-7-2026',`수평 ${c.Th} · 수직 ${c.Tv} m`,c.Th<=5&&c.Tv<=5],
 ['작업발판 폭 ≥ 40cm','KOSHA D-C-7-2026',`${c.wp} m`,c.wp>=0.4],
 ['발판 틈 ≤ 3cm','KOSHA D-C-7-2026',`${c.gap} mm`,c.gap<=30],
 ['상부난간 높이 0.9~1.2m','KOSHA D-C-7-2026',`${c.gr} m`,c.gr>=0.9&&c.gr<=1.2],
 ['벽-작업발판 간격 ≤ 30cm','KOSHA D-C-7-2026',`${c.wg} mm`,c.wg<=300],
 ['발끝막이판 ≥ 10cm','안전보건규칙 제13조',`${c.toe} mm`,c.toe>=100],
 ['최대적재하중 표지 게시·초과 금지','KOSHA D-C-7-2026',`${c.qL} kN/m² 게시`,null],
 ['높이 31m 이상: 관계전문가 구조안전 확인','건설기술진흥법 시행령 제101조의2',`H=${F(c.h*c.ns,1)} m`,c.h*c.ns<31?true:null]]}
const LIMITS=['간이 수계산 모델임. KDS 21 60 00이 요구하는 3차원 구조해석을 대체하지 않음.','풍력계수 Cf는 가정 입력값. KDS 21 60 00 표 1.6-1·1.6-2로 산정 후 수정 필요.','풍속·조도·중요도·가스트계수는 현장 조건에 맞게 KDS 41 12 00, KDS 21 50 00으로 확인.','부재 단면·성능은 반입 자재의 안전인증서·KS F 8021 시험성적서로 대조.','수직재 휨 검토는 외측 기둥이 벽이음 수직간격을 지간으로 풍하중을 전담(M=wl²/10)하는 가정.'];
const col=r=>r>1?'#c62f2f':r>0.7?'#c77700':'#1d8a4a';

/* ---------- drawing helpers ---------- */
const FONT='"Malgun Gothic","Apple SD Gothic Neo",sans-serif';
function ln(x,a,b,c,d,s='#334',w=2){x.strokeStyle=s;x.lineWidth=w;x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke()}
function tx(x,t,a,b,s=18,c='#17202c',al='center',bold){x.font=`${bold?'bold ':''}${s}px ${FONT}`;x.fillStyle=c;x.textAlign=al;x.textBaseline='middle';x.fillText(t,a,b)}
function arrow(x,a,b,c,d,s='#c62f2f',w=3){ln(x,a,b,c,d,s,w);const t=Math.atan2(d-b,c-a);x.fillStyle=s;x.beginPath();x.moveTo(c,d);x.lineTo(c-12*Math.cos(t-.4),d-12*Math.sin(t-.4));x.lineTo(c-12*Math.cos(t+.4),d-12*Math.sin(t+.4));x.fill()}
function dim(x,a,b,c,d,t){ln(x,a,b,c,d,'#778',1);const v=a===c;[[a,b],[c,d]].forEach(p=>ln(x,p[0]-(v?6:0),p[1]-(v?0:6),p[0]+(v?6:0),p[1]+(v?0:6),'#778',1));x.save();x.translate((a+c)/2,(b+d)/2);if(v)x.rotate(-Math.PI/2);tx(x,t,0,-12,16,'#445');x.restore()}
function clear(cv,title){const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);if(title)tx(x,title,20,26,22,'#12314f','left',true);return x}

/* ---------- simulation ---------- */
let yaw=-0.55,pitch=0.32,anim={load:true,wind:true,def:true},asm=null,limit=null,k=1;
function drawSim(t,cv=$('sim'),still){
 const c=I,R=calc(c,k),x=clear(cv),H=R.H,L=R.L,W=c.Lb,cy=Math.cos(yaw),sy=Math.sin(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
 const raw=(X,Y,Z)=>{const a=X-L/2,b=Z-W/2;return[a*cy-b*sy,-(Y-H/2)*cp+(a*sy+b*cy)*sp]};
 let mx=0,my=0;for(const X of[0,L])for(const Y of[0,H])for(const Z of[0,W]){const q=raw(X,Y,Z);mx=Math.max(mx,Math.abs(q[0]));my=Math.max(my,Math.abs(q[1]))}
 const S=Math.min((cv.width-260)/2/mx,(cv.height-110)/2/my);
 const amp=anim.def&&!still?Math.min(R.R.v2,2)*0.22*(1+.25*Math.sin(t/420)):0;
 const tv=Math.max(c.Tv,c.h);
 const off=Y=>amp*Math.abs(Math.sin(Math.PI*Y/tv));
 const P=(X,Y,Z)=>{const q=raw(X,Y,Z-off(Y));return[cv.width/2+q[0]*S,cv.height/2+q[1]*S+10]};
 const seg=(a,b,s,w)=>{const p=P(...a),q=P(...b);ln(x,...p,...q,s,w)};
 const shown=asm===null?c.ns:Math.min(c.ns,Math.floor((t-asm)/600));
 // ground & wall
 x.globalAlpha=.5;x.fillStyle='#e4ddd0';x.beginPath();[[-1,0,-.8],[L+1,0,-.8],[L+1,0,W+1],[-1,0,W+1]].forEach((q,i)=>{const p=P(...q);i?x.lineTo(...p):x.moveTo(...p)});x.fill();x.globalAlpha=1;
 for(let j=0;j<=shown;j++)seg([0,j*c.h,-.3],[L,j*c.h,-.3],'#e3e6ea',1);
 const braced=new Set();for(let i=0;i<R.nbr;i++)braced.add(R.nbr===1?0:Math.round(i*(c.nb-1)/(R.nbr-1)));
 for(const z of[0,W]){
  for(let j=0;j<shown;j++){
   const y0=j*c.h,y1=y0+c.h,ax=calc_axial(R,c,j,k),r=Math.max(ax/R.Pa,z?R.R.v2*(1-.5*j/c.ns):0);
   for(let i=0;i<=c.nb;i++){seg([i*c.La,y0,z],[i*c.La,y1,z],col(r),z?4:3)}
   for(let i=0;i<c.nb;i++){seg([i*c.La,y1,z],[(i+1)*c.La,y1,z],'#5b6b80',2);
    if(z&&braced.has(i))seg(j%2?[(i+1)*c.La,y0,z]:[i*c.La,y0,z],j%2?[i*c.La,y1,z]:[(i+1)*c.La,y1,z],col(R.R.br*(1-j/c.ns)),2.5);
    if(z)seg([i*c.La,y0+c.gr,z],[(i+1)*c.La,y0+c.gr,z],'#d9a400',1.5)}
  }
 }
 for(let j=1;j<=shown;j++){const working=j>c.ns-R.nw;
  x.globalAlpha=working?.7:.35;x.fillStyle=working?col(R.R.tb):'#9fb3c8';x.beginPath();[[0,0],[L,0],[L,W],[0,W]].forEach((q,i)=>{const p=P(q[0],j*c.h,q[1]);i?x.lineTo(...p):x.moveTo(...p)});x.fill();x.globalAlpha=1;
  for(let i=0;i<=c.nb;i++)seg([i*c.La,j*c.h,0],[i*c.La,j*c.h,W],col(working?R.R.tb:0),2)}
 // wall ties
 const nt=Math.max(1,Math.round(c.Th/c.La));
 for(let y=tv;y<=shown*c.h+.01;y+=tv)for(let i=0;i<=c.nb;i+=nt){seg([i*c.La,y,0],[i*c.La,y,-.45],col(R.R.ti),5);const p=P(i*c.La,y,-.45);x.fillStyle=col(R.R.ti);x.fillRect(p[0]-4,p[1]-4,8,8)}
 // jacks
 for(let i=0;i<=c.nb;i++)for(const z of[0,W]){const p=P(i*c.La,0,z);x.fillStyle=col(R.R.gr);x.fillRect(p[0]-7,p[1]-2,14,6)}
 // workers & load flow
 if(shown===c.ns){for(let j=c.ns;j>c.ns-R.nw;j--)for(let i=0;i<Math.min(8,Math.ceil(k*2));i++){const p=P((i+.6)*L/8,j*c.h,W/2);tx(x,'👷',p[0],p[1]-12,20)}}
 if(anim.load&&!still&&shown===c.ns){x.fillStyle='#1668d6';for(let i=0;i<=c.nb;i++)for(const z of[0,W]){for(let m=0;m<4;m++){const f=((t/2200)+m/4)%1,y=H*(1-f);const p=P(i*c.La,y,z);x.beginPath();x.arc(...p,2+3*f,0,7);x.fill()}}}
 if(anim.wind){const d=still?0:(t/900)%1;for(let j=0;j<4;j++)for(let i=0;i<4;i++){const X=(i+.5)*L/4,Y=(j+.5)*H/4,a=P(X,Y,W+2.6-d*.8),b=P(X,Y,W+1.2-d*.8);arrow(x,...a,...b,'rgba(30,120,200,.55)',2)}}
 tx(x,`H ${F(H,1)} m × L ${F(L,1)} m × B ${F(W,3)} m`,16,24,20,'#12314f','left',true);
 tx(x,`풍압 ${F(R.p,3)} kN/m²  ·  수직재 축력 ${F(R.N)} kN`,16,50,17,'#445','left');
 tx(x,R.max.r>1?`NG : ${R.max.n} ${F(R.max.r*100,0)}%`:`OK : 최대 ${R.max.n} ${F(R.max.r*100,0)}%`,cv.width-16,28,22,col(R.max.r),'right',true);
 [['벽이음(벽면측)','#1d8a4a'],['하중 흐름 ●','#1668d6'],['난간','#d9a400']].forEach((a,i)=>tx(x,a[0],cv.width-16,58+i*24,15,a[1],'right'));
 if(asm!==null){const s=['① 지반정리·깔판·받침철물','② 수직재+수평재 직교 체결','③ 작업발판·가새·난간','④ 벽이음 설치 후 상부 조립'];tx(x,shown>=c.ns?'조립 완료':`${shown+1}단 조립 중 — ${s[shown%4]}`,cv.width/2,cv.height-22,20,'#12314f','center',true);if(shown>=c.ns&&(t-asm)>600*c.ns+1500)asm=null}
}
function calc_axial(R,c,j,k){return R.gs*(c.ns-j)+c.qL*k*c.La*c.Lb/2*Math.min(R.nw,c.ns-j)}

/* ---------- 2D diagrams ---------- */
function drawEl(){const c=I,R=calc(c,k),x=clear($('cEl'),'입면도 (외측면)'),S=Math.min(620/R.L,500/R.H),ox=(800-R.L*S)/2+20,oy=580;
 const X=a=>ox+a*S,Y=a=>oy-a*S,br=new Set();for(let i=0;i<R.nbr;i++)br.add(R.nbr===1?0:Math.round(i*(c.nb-1)/(R.nbr-1)));
 for(let i=0;i<=c.nb;i++)ln(x,X(i*c.La),Y(0),X(i*c.La),Y(R.H),col(R.R.v1),3);
 for(let j=0;j<=c.ns;j++)ln(x,X(0),Y(j*c.h),X(R.L),Y(j*c.h),'#5b6b80',2);
 br.forEach(i=>{for(let j=0;j<c.ns;j++){const a=j%2?i+1:i,b=j%2?i:i+1;ln(x,X(a*c.La),Y(j*c.h),X(b*c.La),Y((j+1)*c.h),col(R.R.br),1.5)}});
 const nt=Math.max(1,Math.round(c.Th/c.La));for(let y=Math.max(c.Tv,c.h);y<=R.H+.01;y+=Math.max(c.Tv,c.h))for(let i=0;i<=c.nb;i+=nt){x.fillStyle='#c62f2f';x.fillRect(X(i*c.La)-5,Y(y)-5,10,10)}
 ln(x,X(-.5),oy+4,X(R.L+.5),oy+4,'#7a6848',5);dim(x,X(0),oy+28,X(c.La),oy+28,`${c.La} m`);dim(x,ox-24,Y(0),ox-24,Y(R.H),`H=${F(R.H,1)} m`);tx(x,'■ 벽이음   / 가새',780,26,15,'#c62f2f','right')}
function drawSec(){const c=I,R=calc(c,k),x=clear($('cSec'),'단면 상세 (최하단+1단)'),S=170,ox=330,oy=540,X=a=>ox+a*S,Y=a=>oy-a*S,h=Math.min(c.h,2.2);
 x.fillStyle='#d6d9de';x.fillRect(X(-.55),Y(2.6),40,2.6*S);tx(x,'벽체',X(-.55)+20,Y(2.6)-12,16);
 [0,c.Lb].forEach(z=>{ln(x,X(z),Y(.12),X(z),Y(.12+h+.45),'#12314f',6);ln(x,X(z),Y(0),X(z),Y(.2),'#d9a400',11);x.fillStyle='#8a6d3b';x.fillRect(X(z)-c.Bp*S/2,Y(0),c.Bp*S,12)});
 [.3,.3+h].forEach(y=>ln(x,X(0),Y(y),X(c.Lb),Y(y),'#5b6b80',5));ln(x,X(0),Y(.33),X(c.Lb),Y(.33),'#c77700',7);
 [c.gr/2,c.gr].forEach(v=>{x.fillStyle='#d9a400';x.beginPath();x.arc(X(c.Lb),Y(.33+v),7,0,7);x.fill()});
 x.fillStyle='#c77700';x.fillRect(X(c.Lb)-8,Y(.45),8,.12*S);ln(x,X(-.32),Y(.3+h),X(0),Y(.3+h),'#c62f2f',5);
 dim(x,X(0),oy+40,X(c.Lb),oy+40,`폭 ${c.Lb} m`);dim(x,X(c.Lb)+60,Y(.3),X(c.Lb)+60,Y(.3+h),`h=${c.h} m`);dim(x,X(c.Lb)+120,Y(.33),X(c.Lb)+120,Y(.33+c.gr),`난간 ${c.gr} m`);
 [['벽이음',-.16,.3+h+.14],['작업발판',c.Lb/2,.5],['받침철물',c.Lb/2,.1]].forEach(a=>tx(x,a[0],X(a[1]),Y(a[2]),16,'#c62f2f'));tx(x,`깔판 ${c.Bp}×${c.Bp} m`,X(c.Lb/2),oy+66,16)}
function drawBeam(){const c=I,R=calc(c,k),x=clear($('cBeam'),'장선: 하중도 · BMD · 처짐'),a=120,b=680;
 for(let i=0;i<=10;i++){const p=a+(b-a)*i/10;arrow(x,p,80,p,128,'#1668d6',2)}ln(x,a,80,b,80,'#1668d6',2);tx(x,`w = ${F(R.w)} kN/m`,400,62,18,'#1668d6');
 ln(x,a,134,b,134,'#12314f',8);[a,b].forEach(p=>{x.fillStyle='#445';x.beginPath();x.moveTo(p,138);x.lineTo(p-14,162);x.lineTo(p+14,162);x.fill()});dim(x,a,186,b,186,`L = ${c.Lb} m`);tx(x,`R=${F(R.V)} kN`,a,212,16);tx(x,`R=${F(R.V)} kN`,b,212,16);
 const curve=(y0,d,f,colr)=>{x.fillStyle=colr+'33';x.strokeStyle=colr;x.lineWidth=3;x.beginPath();x.moveTo(a,y0);for(let i=0;i<=50;i++){const u=i/50;x.lineTo(a+(b-a)*u,y0+d*f(u))}x.lineTo(b,y0);x.fill();x.stroke();ln(x,a,y0,b,y0,'#778',1)};
 curve(280,110,u=>4*u*(1-u),col(R.R.tb));tx(x,`Mmax = wL²/8 = ${F(R.M,3)} kN·m → σ = ${F(R.sb,1)} / ${R.fb} MPa`,400,420,19);
 curve(470,80,u=>16/5*(u-2*u**3+u**4),col(R.R.td));tx(x,`δmax = 5wL⁴/384EI = ${F(R.dl)} mm  (관리 L/${c.dal} = ${F(R.da)} mm)`,400,592,19)}
function drawFlow(){const c=I,R=calc(c,k),x=clear($('cFlow'),'하중 전달 경로와 응력비');
 const box=(X,Y,t,s,r)=>{x.fillStyle=col(r)+'18';x.strokeStyle=col(r);x.lineWidth=3;x.beginPath();x.rect(X,Y,280,66);x.fill();x.stroke();tx(x,t,X+140,Y+22,19,'#17202c','center',true);tx(x,s,X+140,Y+48,16,col(r))};
 tx(x,'연직하중 ↓',200,66,18,'#1668d6','center',true);tx(x,'수평(풍)하중 →',600,66,18,'#1668d6','center',true);
 const A=[['작업발판',`q=${F(c.qL*k+c.qp)} kN/m²`,0],['장선(수평재)',`응력비 ${F(Math.max(R.R.tb,R.R.td,R.R.ts))}`,Math.max(R.R.tb,R.R.td,R.R.ts)],['수직재',`N=${F(R.N)} kN · ${F(R.R.v1)}`,R.R.v1],['받침·깔판·지반',`q=${F(R.q,0)} kN/m² · ${F(R.R.gr)}`,R.R.gr]];
 const B=[['보호망',`p=${F(R.p,3)} kN/m²`,0],['수직재(휨)',`조합비 ${F(R.R.v2)}`,R.R.v2],['벽이음',`F=${F(R.Ft)} kN · ${F(R.R.ti)}`,R.R.ti],['구조체(벽체)','앵커 인발 별도 확인',0]];
 [A,B].forEach((col_,n)=>col_.forEach((d,i)=>{box(60+n*400,95+i*125,...d);if(i<3)arrow(x,200+n*400,163+i*125,200+n*400,218+i*125,'#1668d6',4)}));
 box(260,572,'가새 (띠장방향 수평력)',`T=${F(R.Bf)} kN · ${F(R.R.br)}`,R.R.br)}

/* ---------- text outputs ---------- */
function steps(c,R){return[
['1. 수직재 1본 연직하중 (외측·중간기둥)',`단당 고정하중 g = 1.1 × Σ(기둥·띠장·장선·난간·가새·발판·보호망) = ${F(R.gs,3)} kN\nD = g × ${c.ns}단 = ${F(R.D)} kN\nL = qL·La·Lb/2 × 작업층 ${R.nw} = ${F(R.Lw)} kN\nN = D + L = ${F(R.N)} kN`],
['2. 수직재 허용압축력',`KDS 21 50 00 표 2.6-2, 호칭길이 ${c.h*1000} mm → 압축성능 ${R.perf} kN\nPa = ${R.perf} / ${c.sfp} × ${c.kr} = ${F(R.Pa)} kN\nN/Pa = ${F(R.r1)}`],
['3. 풍하중',`Kzr = ${F(R.Kz,3)} (z=${F(R.H,1)} m)\nVz = V0·Kzr·Iw = ${c.V0}×${F(R.Kz,3)}×${c.Iw} = ${F(R.Vz)} m/s\nqz = ½ρVz² = ${F(R.qz,3)} kN/m²\np = qz·Gf·Cf = ${F(R.p,3)} kN/m²`],
['4. 수직재 압축+휨 (D+W, 작업하중 제외)',`M = p·La·l²/10 (l=${F(R.span)} m) = ${F(R.Mw,3)} kN·m\nfa = ${F(R.fa,1)} MPa, fb = ${F(R.fbw,1)} MPa\nfa/Fa + fb/Fb = ${F(R.fa,1)}/${F(R.Fa,1)} + ${F(R.fbw,1)}/${R.Fb} = ${F(R.r2)}`],
['5. 장선',`w = (qp+qL)·La + 자중 = ${F(R.w)} kN/m\nM = ${F(R.M,3)} kN·m, σ = M/Z = ${F(R.sb,1)} MPa (Z=${F(R.hs.Z,0)} mm³)\nτ = 2V/A = ${F(R.tau,1)} MPa (허용 ${F(R.Fs,0)})\nδ = ${F(R.dl)} mm (관리 ${F(R.da)})`],
['6. 가새',`H = max(0.05ΣV=${F(R.Hm)}, 측면풍 ${F(R.He)}) = ${F(R.Hx)} kN\nT = H / ${R.nbr} / cos ${F(R.th*180/Math.PI,1)}° = ${F(R.Bf)} kN\n표 2.6-3 성능 ${R.Bp} kN (길이 ${F(R.Ld,3)} m) → 허용 ${F(R.Ba)} kN`],
['7. 벽이음',`F = max(p·Th·Tv=${F(R.Fw)}, 0.05V=${F(R.Fm)}) = ${F(R.Ft)} kN\n허용 = ${c.Tc}/${c.Tsf} = ${F(R.Ta)} kN`],
['8. 받침 지압',`q = N / Bp² = ${F(R.N)} / ${c.Bp}² = ${F(R.q,1)} kN/m² ≤ qa ${c.qa}`]]}
const esc=s=>String(s).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
function advice(R){const m={v1:'경간·폭 축소, 작업층 제한, 1종 수직재 적용',v2:'벽이음 수직간격 축소, 보호망 충실률 저감',tb:'경간 또는 폭 축소, 작업하중 제한, 단면 상향',ts:'작업하중 제한',td:'폭 축소 또는 단면 상향',br:'가새 설치 경간 추가',ti:'벽이음 간격 축소, 앵커 증설',gr:'깔판 확대, 지반 다짐·버림콘크리트'};return R.chk.filter(x=>x.r>1).map(x=>`${x.n}: ${m[x.k]}`)}
function render(){
 const R=calc(I,k);
 $('kpis').innerHTML=R.chk.map(x=>`<div class="kpi" style="border-left-color:${col(x.r)}"><small>${x.n}</small><b style="color:${col(x.r)}">${F(x.r*100,0)}%</b><div class="bar"><i style="width:${Math.min(x.r,1)*100}%;background:${col(x.r)}"></i></div><small>${F(x.d)} / ${F(x.a)} ${x.u} ${x.r<=1?'OK':'NG'}</small></div>`).join('');
 const ad=advice(R);$('simTxt').innerHTML=(limit?`<p class="ng">${limit}</p>`:'')+(ad.length?'<p class="ng">보강대책 — '+ad.join(' / ')+'</p>':'<p class="ok">전 항목 허용치 이내</p>');
 $('calc').innerHTML=steps(I,R).map(s=>`<h3>${s[0]}</h3><div style="white-space:pre-line">${esc(s[1])}</div>`).join('')+'<h3>적용 한계</h3><ul class="note">'+LIMITS.map(a=>`<li>${a}</li>`).join('')+'</ul>';
 $('law').innerHTML='<table><tr><th>점검항목</th><th>근거</th><th>현재값</th><th>판정</th></tr>'+lawList(I).map(a=>`<tr><td>${a[0]}</td><td>${a[1]}</td><td>${esc(a[2])}</td><td>${a[3]===null?'확인':a[3]?'<span class="ok">적합</span>':'<span class="ng">부적합</span>'}</td></tr>`).join('')+'</table><p class="note">조문 번호·기준은 제출 전 최신본 대조 필요.</p>';
 drawEl();drawSec();drawBeam();drawFlow();
 $('vv').textContent=I.V0+' m/s';$('vt').textContent=I.Tv+' m';$('sv').value=I.V0;$('st').value=I.Tv;$('vk').textContent='×'+F(k,1);$('sk').value=k;
}

/* ---------- form ---------- */
function buildForm(){$('form').innerHTML=GROUPS.map((g,n)=>`<details ${n<3?'open':''}><summary>${g[0]}</summary>${g[1].map(f=>{const[key,l,,o]=f;return`<label>${l}${Array.isArray(o)?`<select id="i_${key}">${o.map(v=>`<option ${String(v)===String(I[key])?'selected':''}>${v}</option>`).join('')}</select>`:`<input id="i_${key}" ${o==='t'?'type="text"':`type="number" step="${o}" min="0"`} value="${esc(I[key])}">`}</label>`}).join('')}</details>`).join('')+'<button id="bDefv" style="margin-top:8px;width:100%">기본값 복원</button>';
 GROUPS.forEach(g=>g[1].forEach(([key,,d,o])=>{$('i_'+key).addEventListener('change',e=>{let v=e.target.value;if(typeof d==='number'){v=parseFloat(v);const zeroOk=['qp','qm','gap','wg','toe','jo'].includes(key);if(!isFinite(v)||v<0||(!v&&!zeroOk)){v=I[key]}if(['nb','ns','nbr','nw'].includes(key))v=Math.min(key==='ns'?30:40,Math.max(1,Math.round(v)));e.target.value=v}I[key]=v;limit=null;save();render()})}));
 $('bDefv').onclick=()=>{I={...DEF};k=1;limit=null;save();buildForm();render()}}
function save(){try{localStorage.setItem('scaf1',JSON.stringify(I))}catch(e){}}

/* ---------- export ---------- */
let dl=null;const dlReady=window.claude&&window.claude.use?window.claude.use('downloads').then(d=>dl=d).catch(()=>{}):Promise.resolve();
async function saveFile(name,blob){
 if(dl){await dl.save({filename:name,data:blob});return}
 if(window.claude&&window.claude.use)throw new Error('이 화면에서는 저장 불가 — 앱을 직접 열어 사용');
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
const stamp=()=>{const d=new Date();return`${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`};
function images(){drawEl();drawSec();drawBeam();drawFlow();const s=document.createElement('canvas');s.width=1100;s.height=680;const y=yaw,p=pitch,a=asm;yaw=-0.55;pitch=0.32;asm=null;drawSim(0,s,true);yaw=y;pitch=p;asm=a;return{sim:s,el:$('cEl'),sec:$('cSec'),beam:$('cBeam'),flow:$('cFlow')}}
function reportPages(){
 const R=calc(I,k),im=images(),pages=[];let x,y;
 const page=()=>{const c=document.createElement('canvas');c.width=1240;c.height=1754;x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1240,1754);pages.push(c);x.fillStyle='#12314f';x.fillRect(70,60,1100,6);tx(x,'시스템비계 구조검토서',70,100,34,'#12314f','left',true);tx(x,`${I.pj}  |  검토자 ${I.eng||'          '}  |  ${stamp()}`,1170,100,18,'#556','right');y=150};
 const wrap=(t,w,s)=>{x.font=`${s}px ${FONT}`;const o=[];let l='';for(const ch of String(t)){if(x.measureText(l+ch).width>w&&l){o.push(l);l=ch}else l+=ch}o.push(l);return o};
 const table=(rows,ws)=>{rows.forEach((r,i)=>{const cells=r.map((v,j)=>wrap(v,ws[j]-16,18)),h=Math.max(...cells.map(a=>a.length))*26+14;let X=70;cells.forEach((a,j)=>{if(!i){x.fillStyle='#e8eef5';x.fillRect(X,y,ws[j],h)}x.strokeStyle='#aab4c0';x.lineWidth=1;x.strokeRect(X,y,ws[j],h);a.forEach((l,n)=>tx(x,l,X+8,y+20+n*26,18,l==='NG'||l==='부적합'?'#c62f2f':'#17202c','left',!i));X+=ws[j]});y+=h});y+=26};
 const head=t=>{tx(x,'■ '+t,70,y+8,24,'#12314f','left',true);y+=38};
 page();head('검토 조건');table([['항목','값','항목','값'],['규모',`H ${F(R.H,1)} m × L ${F(R.L,1)} m`,'경간×폭×단높이',`${I.La}×${I.Lb}×${I.h} m`],['수직재',I.post,'수평재',`${I.hor} ${I.grade}`],['작업하중',`${F(I.qL*k)} kN/m² × ${R.nw}층`,'풍속/조도',`${I.V0} m/s, ${I.ter}`],['Cf / φ / Gf / Iw',`${I.Cf} / ${I.phi} / ${I.Gf} / ${I.Iw}`,'벽이음',`${I.Th} × ${I.Tv} m`]],[220,330,220,330]);
 head('검토 결과 요약');table([['검토항목','발생값','허용값','단위','응력비','판정'],...R.chk.map(c=>[c.n,F(c.d),F(c.a),c.u,F(c.r),c.r<=1?'OK':'NG'])],[360,180,180,140,130,110]);
 const ad=advice(R);head('종합 의견');table([['내용'],[ad.length?'부적합 항목 보강 필요 — '+ad.join(' / '):'검토 가정 범위 내 전 항목 허용치 이내. 현장 설치상태 확인 후 적용.']],[1100]);
 head('3차원 개념도');x.drawImage(im.sim,120,y,1000,618);
 [[im.el,im.sec],[im.beam,im.flow]].forEach((pair,i)=>{page();head('도해 '+(i+1));pair.forEach(cv=>{x.drawImage(cv,170,y,900,720);y+=750})});
 page();head('계산과정');for(const s of steps(I,R)){tx(x,s[0],70,y+6,21,'#1c5d99','left',true);y+=34;for(const l of s[1].split('\n'))for(const m of wrap(l,1060,18)){tx(x,m,90,y,18,'#17202c','left');y+=27}y+=12}
 page();head('법규·설치상태 점검');table([['점검항목','근거','현재값','판정'],...lawList(I).map(a=>[a[0],a[1],a[2],a[3]===null?'확인':a[3]?'적합':'부적합'])],[500,300,200,100]);head('적용 한계');table([['내용'],...LIMITS.map(a=>[a])],[1100]);
 return pages}
function makePdf(){const{jsPDF}=window.jspdf,d=new jsPDF({unit:'mm',format:'a4',compress:true});reportPages().forEach((c,i)=>{if(i)d.addPage();d.addImage(c.toDataURL('image/jpeg',.92),'JPEG',0,0,210,297)});return d.output('blob')}

async function makeXlsx(){
 const c=I,R=calc(c,k),wb=new ExcelJS.Workbook(),font={name:'맑은 고딕',size:10},bd={style:'thin',color:{argb:'FFAAB4C0'}};
 const style=ws=>ws.eachRow(r=>r.eachCell(e=>{e.font={...font,...(e.font||{})};e.border={top:bd,left:bd,bottom:bd,right:bd};e.alignment={vertical:'middle',wrapText:true}}));
 const hd=r=>r.eachCell(e=>{e.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFE8EEF5'}};e.font={...font,bold:true}});
 const sm=wb.addWorksheet('요약'),inp=wb.addWorksheet('입력'),ca=wb.addWorksheet('계산'),lw=wb.addWorksheet('법규점검'),dg=wb.addWorksheet('도해',{views:[{showGridLines:false}]});
 const n={};
 inp.columns=[{width:30},{width:22},{width:14}];hd(inp.addRow(['항목','값','변수']));
 const put=(key,label,v,yellow=true)=>{const r=inp.addRow([label,v,key]);n[key]=`입력!$B$${r.number}`;if(yellow)r.getCell(2).fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFFFF2B3'}}};
 GROUPS.forEach(g=>g[1].forEach(([key,l])=>put(key,l,key==='qL'?c.qL*k:key==='nw'?R.nw:key==='nbr'?R.nbr:c[key])));
 inp.addRow(['아래: 선택 부재·계수 (단면 변경 시 직접 수정)']);
 const P=POST[c.post],T=TER[c.ter],hz=HOR[c.hor];
 put('pd','수직재 외경 mm',P[0]);put('pt','수직재 두께 mm',P[1]);put('hd','수평재 외경 mm',hz[0]);put('ht','수평재 두께 mm',hz[1]);put('fbh','장선 허용휨응력 MPa',R.fb);put('perf','수직재 압축성능 kN (표 2.6-2)',R.perf);put('bperf','가새 압축성능 kN (표 2.6-3)',R.Bp);put('Kz','풍속고도분포계수 Kzr',+R.Kz.toFixed(4));
 ca.columns=[{width:34},{width:16},{width:10},{width:52}];
 const sect=t=>hd(ca.addRow([t,'값','단위','비고']));
 const f=(key,label,formula,val,unit='',note='')=>{const fm=formula.replace(/\{(\w+)\}/g,(_,a)=>{if(!n[a])throw new Error('수식 참조 누락 '+a);return n[a]});const r=ca.addRow([label,{formula:fm,result:val},unit,note]);r.getCell(2).numFmt='#,##0.000';n[key]=`계산!$B$${r.number}`};
 const area=(d,t)=>`PI()/4*({${d}}^2-({${d}}-2*{${t}})^2)`,iner=(d,t)=>`PI()/64*({${d}}^4-({${d}}-2*{${t}})^4)`;
 sect('단면');f('Ap','수직재 단면적',area('pd','pt'),R.ps.A,'mm²');f('Zp','수직재 단면계수',iner('pd','pt')+'/({pd}/2)',R.ps.Z,'mm³');f('Ah','수평재 단면적',area('hd','ht'),R.hs.A,'mm²');f('Ih','수평재 단면2차모멘트',iner('hd','ht'),R.hs.I,'mm⁴');f('Zh','수평재 단면계수','{Ih}/({hd}/2)',R.hs.Z,'mm³');f('wp_','수직재 단위중량','{Ap}*7850*9.81E-9',R.ps.w,'kN/m');f('wh_','수평재 단위중량','{Ah}*7850*9.81E-9',R.hs.w,'kN/m');
 sect('수직재');f('H','비계 높이','{h}*{ns}',R.H,'m');f('L','비계 길이','{La}*{nb}',R.L,'m');f('Ld','가새 길이','SQRT({La}^2+{h}^2)',R.Ld,'m');
 f('gs','단당 고정하중(1본)','1.1*({h}*{wp_}+{La}*{wh_}+{Lb}*{wh_}/2+2*{La}*{wh_}+{Ld}*{wh_}*{nbr}/{nb}+{qp}*{La}*{Lb}/2+{qm}*{La}*{h})',R.gs,'kN','부속 10% 할증');
 f('D','고정하중 D','{gs}*{ns}',R.D,'kN');f('Lw','작업하중 L','{qL}*{La}*{Lb}/2*{nw}',R.Lw,'kN');f('N','축력 N=D+L','{D}+{Lw}',R.N,'kN');f('Pa','허용압축력','{perf}/{sfp}*{kr}',R.Pa,'kN');f('r1','응력비 N/Pa','{N}/{Pa}',R.r1);
 sect('풍하중·조합');f('Vz','설계풍속','{V0}*{Kz}*{Iw}',R.Vz,'m/s');f('qz','설계속도압','0.5*1.225*{Vz}^2/1000',R.qz,'kN/m²');f('p','풍압','{qz}*{Gf}*{Cf}',R.p,'kN/m²');f('sp','휨 지간','MAX({Tv},{h})',R.span,'m');f('Mw','풍 휨모멘트','{p}*{La}*{sp}^2/10',R.Mw,'kN·m');f('r2','조합비 fa/Fa+fb/Fb','({D}*1000/{Ap})/({Pa}*1000/{Ap})+({Mw}*1000000/{Zp})/213',R.r2);
 sect('장선');f('w','등분포하중','({qp}+{qL})*{La}+{wh_}',R.w,'kN/m');f('M','휨모멘트','{w}*{Lb}^2/8',R.M,'kN·m');f('sb','휨응력','{M}*1000000/{Zh}',R.sb,'MPa');f('rtb','휨 응력비','{sb}/{fbh}',R.R.tb);f('tau','전단응력','2*({w}*{Lb}/2)*1000/{Ah}',R.tau,'MPa');f('rts','전단 응력비','{tau}/({fbh}*2/3)',R.R.ts);f('dl','처짐','5*{w}*({Lb}*1000)^4/(384*210000*{Ih})',R.dl,'mm');f('rtd','처짐비','{dl}/({Lb}*1000/{dal})',R.R.td);
 sect('가새·벽이음·받침');f('SV','총 연직하중','{D}*2*{nb}+{qL}*{L}*{Lb}*{nw}',R.SV,'kN');f('Hx','수평력','MAX(0.05*{SV},{p}*{Lb}*{H})',R.Hx,'kN');f('Bf','가새 축력','{Hx}/{nbr}/COS(ATAN({h}/{La}))',R.Bf,'kN');f('rbr','가새 응력비','{Bf}/({bperf}/{sfp}*{kr})',R.R.br);f('Ft','벽이음 반력','MAX({p}*{Th}*{Tv},0.05*{SV}*{Th}*{Tv}/({L}*{H}))',R.Ft,'kN');f('rti','벽이음 응력비','{Ft}/({Tc}/{Tsf})',R.R.ti);f('q','지압응력','{N}/{Bp}^2',R.q,'kN/m²');f('rgr','지압비','{q}/{qa}',R.R.gr);
 sm.columns=[{width:30},{width:14},{width:10}];sm.addRow([`시스템비계 구조검토 — ${c.pj} (${stamp()})`]).font={...font,bold:true,size:14};sm.mergeCells('A1:C1');hd(sm.addRow(['검토항목','응력비','판정']));
 const map={v1:'r1',v2:'r2',tb:'rtb',ts:'rts',td:'rtd',br:'rbr',ti:'rti',gr:'rgr'};
 R.chk.forEach(q=>{const r=sm.addRow([q.n,{formula:n[map[q.k]],result:q.r}]);r.getCell(2).numFmt='0.00';r.getCell(3).value={formula:`IF(B${r.number}<=1,"OK","NG")`,result:q.r<=1?'OK':'NG'}});
 sm.addRow(['적용 한계']);LIMITS.forEach(a=>{const r=sm.addRow([a]);sm.mergeCells(`A${r.number}:C${r.number}`);r.height=30});
 lw.columns=[{width:48},{width:32},{width:24},{width:10}];hd(lw.addRow(['점검항목','근거','현재값(저장 시점)','판정']));lawList(c).forEach(a=>lw.addRow([a[0],a[1],a[2],a[3]===null?'확인':a[3]?'적합':'부적합']));
 [sm,inp,ca,lw].forEach(ws=>{style(ws);ws.pageSetup={paperSize:9,fitToPage:true,fitToWidth:1,fitToHeight:0}});
 const im=images();[[im.sim,0,0,770,476],[im.el,0,25,400,320],[im.sec,6.4,25,400,320],[im.beam,0,42,400,320],[im.flow,6.4,42,400,320]].forEach(([cv,col_,row,w,h])=>dg.addImage(wb.addImage({base64:cv.toDataURL('image/png'),extension:'png'}),{tl:{col:col_,row},ext:{width:w,height:h}}));
 return new Blob([await wb.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
async function doExport(ext,make){$('msg').textContent='생성 중…';try{await dlReady;const blob=await make();await saveFile(`시스템비계_구조검토_${stamp()}.${ext}`,blob);$('msg').textContent=ext.toUpperCase()+' 저장 요청 완료'}catch(e){$('msg').textContent='저장 실패: '+(e&&(e.message||e.code)||e)}}

/* ---------- events ---------- */
buildForm();render();
$('bPdf').onclick=()=>doExport('pdf',async()=>makePdf());$('bXls').onclick=()=>doExport('xlsx',makeXlsx);
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tabs button').forEach(a=>a.classList.toggle('on',a===b));document.querySelectorAll('.pane').forEach(p=>p.classList.toggle('on',p.id===b.dataset.p))});
$('sk').oninput=e=>{k=+e.target.value;limit=null;render()};
$('sv').oninput=e=>{I.V0=+e.target.value;$('i_V0').value=I.V0;limit=null;save();render()};
$('st').oninput=e=>{I.Tv=+e.target.value;$('i_Tv').value=I.Tv;limit=null;save();render()};
[['bLoad','load'],['bWind','wind'],['bDef','def']].forEach(([id,key])=>$(id).onclick=()=>{anim[key]=!anim[key];$(id).classList.toggle('on',anim[key])});
$('bAsm').onclick=()=>asm=performance.now();
$('bLim').onclick=()=>{let v=0;while(v<20&&calc(I,v+0.05).max.r<=1)v+=0.05;const at=calc(I,v+0.05);
 if(v===0&&calc(I,0).max.r>1){k=0;limit=`작업하중 0에서도 ${calc(I,0).max.n} 초과 — 비계 조건 자체 보강 필요`}else if(v>=20)limit='작업하중 20배까지 초과 항목 없음';else{k=Math.min(6,Math.ceil((v+0.05)*10)/10);limit=`한계 작업하중 ≈ ${F(v*I.qL)} kN/m² (설계값의 ${F(v)}배). 최초 초과: ${at.max.n}`}render()};
$('bRst').onclick=()=>{k=1;limit=null;yaw=-0.55;pitch=0.32;asm=null;render()};
let drag=null;const sim=$('sim');sim.onpointerdown=e=>{drag=[e.clientX,e.clientY];sim.setPointerCapture(e.pointerId)};sim.onpointerup=sim.onpointercancel=()=>drag=null;
sim.onpointermove=e=>{if(!drag)return;yaw+=(e.clientX-drag[0])*.008;pitch=Math.max(-.1,Math.min(1.2,pitch+(e.clientY-drag[1])*.006));drag=[e.clientX,e.clientY]};
(function loop(t){if($('p1').classList.contains('on'))drawSim(t||0);requestAnimationFrame(loop)})();
