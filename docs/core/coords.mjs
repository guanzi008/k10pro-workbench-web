// SPDX-License-Identifier: MIT
// Projection is for domestic tiles only. GPS, satellites and APRS stay WGS84.
export function project([lat,lon],domestic=true) {
  if(!domestic || lon<72.004 || lon>137.8347 || lat<0.8293 || lat>55.8271)return [lat,lon];
  const {sin,cos,PI,sqrt,abs}=Math, x=lon-105,y=lat-35;
  const common=(20*sin(6*x*PI)+20*sin(2*x*PI))*2/3;
  const dy=-100+2*x+3*y+0.2*y*y+0.1*x*y+0.2*sqrt(abs(x))+common+
    (20*sin(y*PI)+40*sin(y*PI/3)+160*sin(y*PI/12)+320*sin(y*PI/30))*2/3;
  const dx=300+x+2*y+0.1*x*x+0.1*x*y+0.1*sqrt(abs(x))+common+
    (20*sin(x*PI)+40*sin(x*PI/3)+150*sin(x*PI/12)+300*sin(x*PI/30))*2/3;
  const a=6378245,e=0.006693421622965943,r=lat*PI/180,m=1-e*sin(r)**2;
  return [lat+dy*m*sqrt(m)*180/(PI*a*(1-e)),lon+dx*sqrt(m)*180/(PI*a*cos(r))];
}
export function unproject([lat,lon],domestic=true) {
  let y=lat,x=lon;
  for(let n=0;n<4;n++){const [a,b]=project([y,x],domestic);y+=lat-a;x+=lon-b;}
  return [y,x];
}
