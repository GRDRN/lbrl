'use strict';
// ---- League data. Swap teams here: city, nickname, colours, logo cell (0-31 in assets/logos.webp), division.
// cols: main, second, accent (used for uniforms and the interface)
const CONFS=['Iron','Frontier'],DIVS=['East','North','South','Central','West','Mountain','Gulf','Plains'];
const TEAMS=[
['BOS','Boston','Tritons','#12284f','#e2ab2b','#3f74b8'],['NYG','New York','Gargoyles','#2b2a33','#7443c4','#a9a7b5'],['PHI','Philadelphia','Ironclads','#33496a','#f0752a','#9fb0c6'],['BAL','Baltimore','Hammerheads','#0b7f84','#0b1517','#8fe0df'],
['CLE','Cleveland','Mastodons','#5a2c14','#ef7a1c','#e8d3ac'],['PIT','Pittsburgh','Smelters','#17171a','#ef4a1b','#ffb224'],['DET','Detroit','Vipers','#101510','#86d416','#d9efb0'],['BUF','Buffalo','Yetis','#123059','#a9dcf6','#ffffff'],
['ATL','Atlanta','Firebirds','#a5121f','#f3b32a','#ff7a2b'],['MIA','Miami','Barracudas','#0a8f94','#ef3d84','#ffffff'],['NSH','Nashville','Stallions','#14223f','#b9c2cf','#ffffff'],['CHA','Charlotte','Wasps','#15140f','#f6c614','#ffffff'],
['MEM','Memphis','Sphinxes','#4b2284','#e7b53a','#ffffff'],['LOU','Louisville','Roosters','#c3152a','#ffffff','#f5b32c'],['IND','Indianapolis','Comets','#1740a8','#fccb1a','#ffffff'],['CIN','Cincinnati','Rhinos','#4c5056','#e02b2b','#d8dade'],
['LAC','Los Angeles','Condors','#16130f','#c69a45','#ffffff'],['SDG','San Diego','Stingrays','#15529c','#f9c62b','#9fd2f5'],['POR','Portland','Lumberjacks','#17402a','#c79a62','#efe3cd'],['SEA','Seattle','Orcas','#0c2340','#18a07a','#dfe9ec'],
['DEN','Denver','Cougars','#b4511a','#33190d','#f3d9b5'],['PHX','Phoenix','Scorpions','#43206b','#d07a35','#ffffff'],['LVG','Las Vegas','Jackals','#131116','#e01479','#c4c2ca'],['SLC','Salt Lake','Bison','#3f8fd2','#3a2114','#ffffff'],
['HOU','Houston','Toros','#b3122a','#13244c','#ffffff'],['DAL','Dallas','Outlaws','#1b46ab','#aeb7c4','#ffffff'],['SAN','San Antonio','Armadillos','#641522','#d6b98b','#ffffff'],['NOL','New Orleans','Gators','#0f6a3b','#5b2b91','#f2d15b'],
['CHI','Chicago','Thunderhawks','#7c1020','#f58a1f','#ffd24a'],['MIN','Minneapolis','Wolfpack','#102a52','#7ec0ee','#ffffff'],['STL','St. Louis','Badgers','#9b1430','#f1e4c8','#ffffff'],['KCY','Kansas City','Twisters','#3c4550','#f8d021','#ffffff']
].map((t,i)=>({i,ab:t[0],city:t[1],name:t[2],c1:t[3],c2:t[4],c3:t[5],logo:i,div:i>>2,conf:i>>4}));
const lum=h=>{const n=parseInt(h.slice(1),16);return(.3*(n>>16)+.59*(n>>8&255)+.11*(n&255))/255};
// uniform: helmet, jersey, number, trim, pants, stripe, sock, mask
function uniform(t,home){const dk=lum(t.c2)<.18,W='#f4f4f2',tr=dk?t.c3:t.c2,flip=t.i%3;
 if(home)return[flip==1&&!dk?t.c2:t.c1,t.c1,lum(t.c1)>.55?'#111':W,tr,flip==0?(dk?W:t.c2):flip==1?t.c1:W,flip==0?t.c1:tr,t.c1,flip==1?t.c1:'#b9bdc4'];
 return[flip==1&&!dk?t.c2:t.c1,W,t.c1,lum(tr)>.85?t.c1:tr,flip==2?t.c1:flip==1?W:t.c1,flip==1?t.c1:lum(tr)>.85?W:tr,t.c1,flip==1?t.c1:'#b9bdc4']}
const FIRST='Marcus Tyrell Jaylen DeShawn Cole Mason Trey Isaiah Elijah Darius Malik Andre Caleb Hunter Logan Xavier Jordan Devin Micah Josiah Landon Terrence Kendrick Rashad Brock Wyatt Dante Quincy Amari Zion Javon Curtis Damian Tyler Austin Garrett Reggie Omar Jamal Corey Bryce Preston Nate Eli Silas Kobe Dominic Ronnie Travis Marquis Chase Tanner Keon Lamont Drew Jerome Desmond Tavon Cedric Emeka Tua Sione Mateo Luis Diego Anders Kofi Ty Rome Boone Ezekiel Khalil Roman Grayson Tobias Donovan Jalen Trevon Miles Avery Beau'.split(' ');
const LAST='Okafor Whitlock Mayfair Brantley Holloway Pruitt Vance Delacroix Tillman Ashford Rucker Boone Stallworth Kincaid Merriweather Langston Dupree Hargrove Beckett Crowder Fontaine Gaines Hollis Ivory Jessup Kearney Lattimore Mosley Nwosu Oakes Pettway Quarles Ridley Sample Tolbert Underwood Vickers Wardlow Yancey Zeller Abara Broussard Castellano Dawkins Eason Faulk Gentry Hightower Ingram Jernigan Kaleo Ledbetter Mabry Norwood Ogden Pickett Rawls Sapp Thibodeaux Upshaw Varner Winfield Tuiasosopo Faleolo Mahi Barrow Chism Drummond Ellerbe Fairley Grubbs Hatcher Isom Jeter Knox Lusk McCray Nash Odom Peeples Roby Sizemore Tatum Wooten Yates Baptiste Cobb Dillard Epps Flowers Goodwin Hairston Ivey Kendall Lyles Mackey Noland Pope Rivers Shaw Teague Ware Cross Stone Bridges Banks Rhodes Steele Fields Marsh Wolfe Frost'.split(' ');
const COLLEGES='Coastal State,Red River,Blue Ridge Tech,Great Lakes,Pine Bluff A&M,Capital City,Gulf State,Prairie View Tech,Big Sandy,Cumberland,High Desert,Bayou State,Northern Plains,Harbor College,Piedmont,Sierra Tech,Tidewater,Ozark State,Mesa,Union Valley'.split(',');
// ---- Positions. n = how many a roster holds, st = starters, w = what the overall is made of
const AT=['spd','str','agi','awr','thp','tha','car','btk','cth','rte','pbk','rbk','tak','bsh','prs','cov','kpw','kac'];
const ATN={spd:'Speed',str:'Strength',agi:'Agility',awr:'Awareness',thp:'Throw power',tha:'Accuracy',car:'Ball security',btk:'Break tackle',cth:'Catching',rte:'Route running',pbk:'Pass block',rbk:'Run block',tak:'Tackling',bsh:'Block shedding',prs:'Pass rush',cov:'Coverage',kpw:'Kick power',kac:'Kick accuracy'};
const POS={
QB:{n:2,st:1,nm:'Quarterback',nums:[1,19],w:{tha:.42,thp:.22,awr:.26,spd:.06,agi:.04},b:{spd:68,str:60,agi:70,car:62,btk:55},val:1.75,pk:26,end:36},
HB:{n:3,st:1,nm:'Halfback',nums:[20,39],w:{spd:.26,agi:.2,btk:.24,car:.14,cth:.08,awr:.08},b:{str:68,rte:58,pbk:50,rbk:48},val:.8,pk:25,end:29},
WR:{n:5,st:3,nm:'Receiver',nums:[10,19,80,89],w:{spd:.26,cth:.28,rte:.26,agi:.12,awr:.08},b:{str:55,btk:58,car:62,rbk:52},val:1.1,pk:26,end:31},
TE:{n:2,st:1,nm:'Tight end',nums:[80,89,40,49],w:{cth:.26,rbk:.22,rte:.18,spd:.14,str:.1,awr:.1},b:{agi:66,btk:66,car:62,pbk:62},val:.75,pk:27,end:32},
OL:{n:7,st:5,nm:'Lineman',nums:[50,79],w:{pbk:.38,rbk:.34,str:.18,awr:.1},b:{spd:48,agi:52},val:.95,pk:28,end:33},
DL:{n:6,st:4,nm:'Defensive line',nums:[90,99,70,79],w:{prs:.36,bsh:.28,str:.16,tak:.12,spd:.08},b:{agi:62,awr:66},val:1.15,pk:27,end:32},
LB:{n:5,st:3,nm:'Linebacker',nums:[40,59],w:{tak:.28,bsh:.16,cov:.18,spd:.16,awr:.14,prs:.08},b:{str:74,agi:70,cth:55},val:.9,pk:27,end:31},
CB:{n:4,st:2,nm:'Cornerback',nums:[20,39],w:{cov:.42,spd:.28,agi:.14,awr:.1,tak:.06},b:{str:55,cth:66,bsh:45},val:1.1,pk:26,end:30},
S:{n:3,st:2,nm:'Safety',nums:[20,49],w:{cov:.28,tak:.24,spd:.2,awr:.18,agi:.1},b:{str:64,cth:64,bsh:55},val:.85,pk:27,end:32},
K:{n:1,st:1,nm:'Kicker',nums:[1,19],w:{kac:.55,kpw:.45},b:{spd:60},val:.25,pk:32,end:41},
P:{n:1,st:1,nm:'Punter',nums:[1,19],w:{kpw:.6,kac:.4},b:{spd:60},val:.18,pk:32,end:41}};
const PO=Object.keys(POS);
// ---- Offence. i = toward the middle, o = toward the sideline. stop = settle and face the quarterback.
const RT={go:{p:[[0,45]]},slant:{p:[[0,3],['i',9,9.5]]},post:{p:[[0,12],['i',9,30]]},corner:{p:[[0,11],['o',9,25]]},out:{p:[[0,9],['o',9,9.4]]},dig:{p:[[0,12],['i',18,12.5]]},curl:{p:[[0,12],['i',1.5,9.6]],stop:1},hitch:{p:[[0,6.5],['i',.5,5]],stop:1},drag:{p:[[0,1.8],['i',24,5]]},flat:{p:[['o',4,1.5],['o',13,3.4]]},wheel:{p:[['o',7,.8],['o',9,26]]},cross:{p:[[0,8],['i',26,16]]},seam:{p:[['i',.5,8],['i',1,40]]},fade:{p:[['o',2,8],['o',3.5,40]]},comeback:{p:[[0,14],['o',2.5,11.4]],stop:1},swing:{p:[['o',5,-1],['o',11,2]]},angle:{p:[['o',3.5,3],['i',5,9]]},screen:{p:[['o',1,-1],['o',7.5,1.6]],stop:1,scr:1},bubble:{p:[['o',3,-1.4]],stop:1},check:{p:[['i',.1,1],['o',2,4]],stop:1,delay:.7}};
// spots: [x, y] from the ball. QB under centre at -1.3
const FM={
gun:{nm:'Shotgun',s:{QB:[0,-5],HB:[-1.9,-5.2],X:[-20,-.4],H:[-11.5,-1.2],Y:[5.1,-.5],Z:[19,-1.2]}},
trips:{nm:'Trips right',s:{QB:[0,-5],HB:[-1.9,-5.2],X:[-20,-.4],H:[9.5,-1.2],Y:[14.5,-.5],Z:[20.5,-1.2]}},
ace:{nm:'Singleback',s:{QB:[0,-1.3],HB:[0,-7],X:[-19,-.4],H:[-10,-1.2],Y:[5.1,-.5],Z:[19,-1.2]}},
iform:{nm:'I-form',s:{QB:[0,-1.3],HB:[0,-7.2],X:[-18,-.4],H:[0,-4.6],Y:[5.1,-.5],Z:[18,-1.2]},fb:1},
heavy:{nm:'Goal line',s:{QB:[0,-1.3],HB:[0,-6.4],X:[-5.1,-.5],H:[.9,-4.2],Y:[5.1,-.5],Z:[6.6,-1.3]},fb:1},
empty:{nm:'Empty',s:{QB:[0,-5],HB:[-15.5,-1.2],X:[-21.5,-.4],H:[9,-1.2],Y:[14.5,-.5],Z:[21,-1.2]}}};
const pass=(nm,f,r,read,x={})=>({nm,f,t:'pass',r,read:read.split(' '),...x}),run=(nm,f,hole,x={})=>({nm,f,t:'run',hole,...x});
const PLAYS=[
run('Inside zone','gun',1.4,{tag:'run'}),run('Outside zone','ace',6.8,{tag:'run',wide:1}),run('Power','iform',3.4,{tag:'run',pull:1}),run('Toss sweep','iform',-10,{tag:'run',wide:1,toss:1}),run('Draw','gun',-1.2,{tag:'run',draw:1}),run('Counter','ace',-3.6,{tag:'run',pull:1,ctr:1}),run('Halfback dive','heavy',-.9,{tag:'short'}),run('Off tackle','heavy',5.6,{tag:'short'}),run('Quarterback sneak','heavy',.6,{tag:'short',sneak:1}),
pass('Quick slants','gun',{X:'slant',H:'slant',Y:'flat',Z:'slant',HB:'check'},'H X Z Y',{tag:'quick'}),
pass('Stick','trips',{X:'slant',H:'flat',Y:'hitch',Z:'go',HB:'check'},'Y H X Z',{tag:'quick'}),
pass('Curl flats','ace',{X:'curl',H:'flat',Y:'flat',Z:'curl',HB:'check'},'H X Z Y',{tag:'mid'}),
pass('Mesh','gun',{X:'corner',H:'drag',Y:'drag',Z:'dig',HB:'swing'},'H Y Z HB',{tag:'mid'}),
pass('Smash','trips',{X:'dig',H:'flat',Y:'corner',Z:'hitch',HB:'check'},'Z Y X H',{tag:'mid'}),
pass('Flood','trips',{X:'post',H:'flat',Y:'out',Z:'go',HB:'check'},'Y H Z X',{tag:'mid'}),
pass('Levels','empty',{X:'dig',HB:'drag',H:'drag',Y:'dig',Z:'go'},'H HB Y X',{tag:'mid'}),
pass('Texas','gun',{X:'dig',H:'seam',Y:'seam',Z:'out',HB:'angle'},'HB Z X Y',{tag:'mid'}),
pass('Four verticals','gun',{X:'fade',H:'seam',Y:'seam',Z:'fade',HB:'check'},'H Y X Z HB',{tag:'deep'}),
pass('Post wheel','trips',{X:'post',H:'wheel',Y:'cross',Z:'post',HB:'check'},'Z H Y X',{tag:'deep'}),
pass('Deep comeback','ace',{X:'comeback',H:'cross',Y:'corner',Z:'comeback',HB:'swing'},'X Z H Y',{tag:'deep'}),
pass('Play action deep','iform',{X:'post',H:'flat',Y:'cross',Z:'go',HB:'pa'},'X Y Z H',{tag:'pa',pa:1}),
pass('Play action boot','ace',{X:'cross',H:'dig',Y:'flat',Z:'corner',HB:'pa'},'Y X Z H',{tag:'pa',pa:1}),
pass('Halfback screen','gun',{X:'go',H:'go',Y:'block',Z:'go',HB:'screen'},'HB',{tag:'screen',scr:1}),
pass('Bubble screen','trips',{X:'slant',H:'bubble',Y:'block',Z:'block',HB:'check'},'H X',{tag:'screen'}),
pass('Fade and flat','heavy',{X:'fade',H:'flat',Y:'corner',Z:'flat',HB:'pa'},'H Z Y X',{tag:'short',pa:1})];
PLAYS.forEach((p,i)=>p.id=i);
// ---- Defence. zones: [x, depth]. b = extra rushers, man = man-to-man underneath
const DPLAYS=[
{nm:'Cover 2',d:'Two deep, five under. Safe against short throws.',deep:[[-13,17],[13,17]],und:[[-20,6],[-9,8],[0,9],[9,8],[20,6]],tag:'zone'},
{nm:'Cover 3',d:'Three deep. Hard to beat over the top.',deep:[[-17,17],[0,20],[17,17]],und:[[-13,7],[-4,8],[4,8],[13,7]],tag:'zone'},
{nm:'Quarters',d:'Four deep. Use it on third and long.',deep:[[-19,16],[-6,19],[6,19],[19,16]],und:[[-10,7],[0,9],[10,7]],tag:'deep'},
{nm:'Cover 1 man',d:'Man coverage with one deep safety.',deep:[[0,19]],man:1,hole:1,tag:'man'},
{nm:'Two man under',d:'Man coverage with two deep safeties.',deep:[[-13,19],[13,19]],man:1,tag:'man'},
{nm:'Linebacker blitz',d:'Two linebackers rush. Man behind it.',deep:[[0,18]],man:1,b:2,tag:'blitz'},
{nm:'Zone blitz',d:'One extra rusher with three deep.',deep:[[-17,16],[0,19],[17,16]],und:[[-11,6],[0,7],[11,6]],b:1,tag:'blitz'},
{nm:'All-out blitz',d:'Everyone comes. No help deep.',deep:[],man:1,b:3,tag:'blitz'},
{nm:'Run stuff',d:'Everyone near the line. Weak to the pass.',deep:[[0,13]],man:1,run:1,tag:'run'}];
DPLAYS.forEach((p,i)=>p.id=i);
