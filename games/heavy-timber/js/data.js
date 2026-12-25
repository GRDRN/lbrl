// Guns, glass, gear, places, weather, records and the ballistics solver.
export const YD=0.9144, FPS=0.3048;

// Muzzle speed (fps), G1 ballistic coefficient, bullet weight (grains) and recoil (ft-lb) are typical factory-load figures.
export const GUNS=[
 {id:'g243',name:'Kestrel 243',cal:'.243 Winchester',action:'Bolt',v:2960,bc:.405,gr:100,recoil:9,moa:1.6,weight:7.6,mag:4,cycle:1.5,price:0,look:{stock:'synthetic',barrel:.60},note:'Flat, mild and easy to shoot well. Light bullet, so pick your angle.'},
 {id:'g3030',name:'Saddler 30-30',cal:'.30-30 Winchester',action:'Lever',v:2390,bc:.193,gr:150,recoil:11,moa:2.4,weight:6.8,mag:6,cycle:.9,price:350,look:{stock:'wood',barrel:.52,lever:1},note:'The classic brush gun. Fast follow-ups, best inside 150 yards.'},
 {id:'g12',name:'Marshline Slug',cal:'12 ga sabot slug',action:'Pump',v:1900,bc:.200,gr:300,recoil:30,moa:2.8,weight:8,mag:4,cycle:1.1,price:450,look:{stock:'wood',barrel:.58,fat:1},note:'Hits like a truck, drops like a rock past 150.'},
 {id:'gml',name:'Pathfinder 50',cal:'.50 muzzleloader',action:'Single shot',v:1950,bc:.210,gr:250,recoil:24,moa:1.9,weight:7.8,mag:1,cycle:9,price:520,look:{stock:'wood',barrel:.64,fat:1},note:'One shot, then a long reload. Pays a 40% bonus on every deer.',bonus:1.4},
 {id:'g270',name:'Ridgeline 270',cal:'.270 Winchester',action:'Bolt',v:3060,bc:.433,gr:130,recoil:17,moa:1.3,weight:7.9,mag:4,cycle:1.5,price:850,look:{stock:'wood',barrel:.62},note:'The deer hunter’s all-rounder. Fast and flat.'},
 {id:'g308',name:'Granger 308',cal:'.308 Winchester',action:'Bolt',v:2820,bc:.415,gr:150,recoil:16,moa:1.1,weight:8.1,mag:4,cycle:1.4,price:1000,look:{stock:'synthetic',barrel:.58},note:'Short action, stiff and accurate, with plenty of punch.'},
 {id:'g65',name:'Longleaf 6.5',cal:'6.5 Creedmoor',action:'Bolt',v:2700,bc:.625,gr:143,recoil:12.5,moa:.8,weight:8.6,mag:4,cycle:1.4,price:1500,look:{stock:'chassis',barrel:.66},note:'Slick bullet that shrugs off wind. The bean-field rifle.'},
 {id:'g300',name:'Highmark 300',cal:'.300 Win. Magnum',action:'Bolt',v:2960,bc:.507,gr:180,recoil:27,moa:.9,weight:8.9,mag:3,cycle:1.6,price:2100,look:{stock:'chassis',barrel:.68},note:'Reaches across the whole valley and still hits hard. Kicks.'},
];
export const LOADS=[
 {id:'sp',name:'Soft point',price:0,bc:1,moa:1,pen:1,note:'Honest deer ammo.'},
 {id:'bond',name:'Bonded',price:180,bc:1.02,moa:.95,pen:1.35,note:'Drives through shoulder bone.'},
 {id:'tip',name:'Match tipped',price:320,bc:1.12,moa:.75,pen:1.08,note:'Flatter, less wind drift, tighter groups.'},
];
export const SCOPES=[
 {id:'iron',name:'Iron sights',min:1.6,max:1.6,price:0,light:.85,ret:'iron',note:'Post and notch. Close range only.'},
 {id:'s39',name:'Timberline 4-16x40',min:4,max:16,price:200,light:1,ret:'duplex',note:'Standard deer glass with a duplex reticle.'},
 {id:'s412',name:'Dawnlight 5-20x50',min:5,max:20,price:650,light:1.25,ret:'bdc',note:'Big bright lens for first and last light. Holdover dots.'},
 {id:'s525',name:'Surveyor 6-30x56',min:6,max:30,price:1700,light:1.35,ret:'moa',turret:true,note:'Marked reticle and a dial-up elevation turret.'},
];
export const UPGRADES=[
 {id:'trigger',name:'Trigger job',price:[160,320,620],note:'Less jerk when the shot breaks.'},
 {id:'barrel',name:'Barrel work',price:[220,480,900],note:'Free-float, bed, then hand-lap. Smaller groups.'},
 {id:'stock',name:'Rest and sling',price:[120,260,540],note:'Shooting stick, tripod, then clamp rest. Less sway.'},
 {id:'pad',name:'Recoil pad and brake',price:[90,240],note:'Stay on target after the shot.'},
 {id:'can',name:'Suppressor',price:[950],note:'Nearby deer hear far less. They may not know where it came from.'},
];
export const GEAR=[
 {id:'spray',name:'Scent-killer spray',price:90,scent:.18,note:'Cuts your scent by a fifth.'},
 {id:'suit',name:'Carbon-lined suit',price:480,scent:.25,note:'Traps body odor at the source.'},
 {id:'ozone',name:'Ozone unit',price:900,scent:.25,note:'Treats the air drifting downwind of you.'},
 {id:'grunt',name:'Grunt tube',price:40,note:'Buck grunts. Curious bucks swing in to look.'},
 {id:'bleat',name:'Doe bleat can',price:40,note:'Estrus bleat. Best from pre-rut on.'},
 {id:'rattle',name:'Rattling antlers',price:80,note:'A fake fight. Loud, best in the rut, spooks young deer.'},
 {id:'lure',name:'Doe-in-heat scent',price:120,note:'Bucks that cross your downwind side stop to check it instead of running, sometimes.'},
 {id:'range',name:'Laser rangefinder',price:220,note:'Reads the yards and the holdover for any deer in your scope.'},
 {id:'cams',name:'Trail cameras',price:260,note:'Shows which bucks are using each stand, and on what wind.'},
 {id:'seat',name:'Quiet seat and boots',price:150,note:'You make half as much noise moving.'},
];
// x east, z south, metres. yaw: 0 north, 90 east.
export const STANDS=[
 {id:'field',name:'Hayfield blind',x:-12,z:14,h:4.0,yaw:0,arc:78,type:'box',desc:'Tower blind on the south edge of a cut hayfield. The longest open shots here, 100 to 390 yards.',far:[92,350],cover:.15},
 {id:'oak',name:'White oak ridge',x:-52,z:118,h:5.6,yaw:222,arc:80,type:'tree',desc:'Ladder stand among old oaks, looking over a hollow to the grassy far slope. Shots of 140 to 330 yards.',far:[128,300],cover:.55},
 {id:'creek',name:'Creek crossing',x:-168,z:-22,h:2.3,yaw:284,arc:75,type:'ground',desc:'A gravel bar on a shallow mountain river. Deer wade across in the open, 100 to 350 yards up the valley.',far:[92,320],cover:.6},
 {id:'lane',name:'Powerline cut',x:60,z:34,h:6,yaw:180,arc:44,type:'tree',desc:'High stand looking down a cleared line. Deer cross the gap at 100 to 400 yards.',far:[92,362],cover:.35},
];
export const WX={
 clear:{name:'Clear and frosty',sky:'skydawn',sun:5.2,amb:.55,fog:.0008,mist:.0045,snow:0,expo:1.02,move:1.05},
 mist:{name:'Ground fog',sky:'skydawn',sun:2.6,amb:.7,fog:.0026,mist:.020,snow:0,expo:1.05,move:1.0},
 grey:{name:'Overcast',sky:'skygrey',sun:.9,amb:1.05,fog:.0010,mist:.0018,snow:0,expo:1.12,move:1.1},
 snow:{name:'Light snow',sky:'skygrey',sun:.5,amb:1.1,fog:.0016,mist:.0006,snow:1,expo:.96,move:1.3},
};
export const PHASES=[
 {name:'Early season',from:0,rut:.1,date:'Oct'},{name:'Pre-rut',from:3,rut:.55,date:'Oct'},{name:'Peak rut',from:5,rut:1,date:'Nov'},{name:'Late season',from:8,rut:.25,date:'Dec'}];
export const DATES=['Oct 3','Oct 11','Oct 19','Oct 27','Nov 2','Nov 8','Nov 12','Nov 17','Nov 30','Dec 12'];
export const HUNTS=DATES.length;
export const phaseOf=i=>[...PHASES].reverse().find(p=>i>=p.from);
export const COMPASS=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
export const compass=d=>COMPASS[Math.round(((d%360)+360)%360/22.5)%16];

// Real-world marks to beat. Boone and Crockett all-time book and state weight records.
export const RECORDS={typical:213.625,typicalWho:'Milo Hanson, Saskatchewan, 1993',book:170,weight:511,weightWho:'Carl Lenander Jr., Minnesota, 1926 (estimated live weight)'};

// ---- ballistics: G1 drag, gravity and wind, SI units
const G1=[[0,.2629],[.5,.2032],[.7,.2165],[.8,.2546],[.875,.3084],[.925,.3734],[.95,.4084],[.975,.4448],[1,.4805],[1.05,.5427],[1.1,.5883],[1.2,.6393],[1.3,.6589],[1.4,.6621],[1.5,.6573],[1.6,.6474],[1.8,.621],[2,.5934],[2.2,.5694],[2.5,.5397],[3,.5133],[3.5,.5018],[4,.5006],[5,.4988]];
function cd(m){for(let i=1;i<G1.length;i++)if(m<=G1[i][0]){const a=G1[i-1],b=G1[i];return a[1]+(b[1]-a[1])*(m-a[0])/(b[0]-a[0])}return .4988}
const RHO=1.27,SND=334;
export function step(s,w,bc,dt){ // s:{p,v} arrays, w: wind vector
 const rx=s.v[0]-w[0],ry=s.v[1]-w[1],rz=s.v[2]-w[2],v=Math.hypot(rx,ry,rz),k=RHO*Math.PI*cd(v/SND)/(8*bc*703.07)*v;
 const ax=-k*rx,ay=-k*ry-9.81,az=-k*rz;
 for(let i=0;i<3;i++){const a=[ax,ay,az][i];s.p[i]+=s.v[i]*dt+.5*a*dt*dt;s.v[i]+=a*dt}
}
export const SIGHT=.045;
const cache={};
function fly(v0,bc,ang,dist,cross=0){const s={p:[0,-SIGHT,0],v:[v0*Math.cos(ang),v0*Math.sin(ang),0]};let t=0;while(s.p[0]<dist&&t<3){const dt=Math.min(.002,(dist-s.p[0]+1e-4)/s.v[0]);step(s,[0,0,cross],bc,dt);t+=dt}return{y:s.p[1],z:s.p[2],v:Math.hypot(...s.v),t}}
export function zeroAngle(g,zeroYd){const k=g.v+'|'+g.bc.toFixed(3)+'|'+zeroYd;if(cache[k])return cache[k];let a=0;for(let i=0;i<8;i++)a-=fly(g.v*FPS,g.bc,a,zeroYd*YD).y/(zeroYd*YD);return cache[k]=a}
export function solve(g,zeroYd,yd,windMph=0){const r=fly(g.v*FPS,g.bc,zeroAngle(g,zeroYd),yd*YD,windMph*.44704);const f=r.v/FPS;return{drop:r.y/.0254,drift:r.z/.0254,fps:f,energy:g.gr*f*f/450240,t:r.t,moaDrop:Math.atan2(-r.y,yd*YD)*3437.75,moaDrift:Math.atan2(r.z,yd*YD)*3437.75}}
export const eighths=n=>{const w=Math.floor(n+1e-6),e=Math.round((n-w)*8);return e===8?`${w+1}`:e?`${w} ${e}/8`:`${w}`};
