// Alpha 0.63: northern zoo site, east of the existing hill road.
// Coordinates use the existing NEON DISTRICT world axes.
export const zooSite = Object.freeze({
  name: "ZOO WORLD",
  boundary: [[90,-470],[265,-475],[345,-555],[335,-730],[255,-805],[105,-775],[80,-640]],
  entrance: {x:90,z:-490},
  roadConnectionZ: -490
});
export function insideZoo(x,z) {
  const p=zooSite.boundary;
  let inside=false;
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const [a,b]=p[i], [c,d]=p[j];
    if((b>z)!==(d>z) && x<(c-a)*(z-b)/(d-b)+a) inside=!inside;
  }
  return inside;
}
export function zooAccessPath(hillCenter,baseHeight,steps=24){
  const z=zooSite.roadConnectionZ, start=hillCenter(z);
  return Array.from({length:steps+1},(_,i)=>{
    const x=start+(zooSite.entrance.x-start)*i/steps;
    return {x,y:baseHeight(x,z)+0.08,z};
  });
}
