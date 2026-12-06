type Location = {id:string;name:string;address:string};
export function restaurantLabel<T extends Location>(place:T, places:readonly T[]):string {
  const normalize=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,"");
  const peers=places.filter(p=>normalize(p.name)===normalize(place.name));
  if(new Set(peers.map(p=>normalize(p.address)||p.id)).size<2)return place.name;
  const street=(p:T)=>p.address.split(",")[0]?.trim().replace(/^\d+[A-Za-z-]*\s+/,"")||"";
  const city=(p:T)=>p.address.split(",")[1]?.trim()||"";
  const short=street(place)||city(place);
  const same=peers.filter(p=>normalize(street(p)||city(p))===normalize(short));
  const suffix=new Set(same.map(p=>normalize(p.address))).size>1?place.address:short;
  return suffix?place.name+" — "+suffix:place.name;
}
