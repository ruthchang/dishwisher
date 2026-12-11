import { restaurantLabel } from "@/lib/restaurant-label";
import {NextResponse} from "next/server";
import {getCurrentUser} from "@/lib/auth";
import {db} from "@/lib/db";
export async function GET(){
 const u=await getCurrentUser();if(!u)return NextResponse.json({error:"Unauthorized"},{status:401});
 const profiles=await db.friendProfile.findMany({where:{createdById:u.id},orderBy:{displayName:"asc"},select:{id:true,displayName:true,restaurantRecommendations:{where:{entry:{userId:u.id}},select:{id:true,rating:true,recommends:true,notes:true,entry:{select:{visited:true,restaurant:{select:{id:true,name:true,address:true}}}}}},ratings:{where:{dish:{createdById:u.id}},select:{id:true,value:true,recommends:true,notes:true,dish:{select:{id:true,name:true,cuisine:true,restaurant:{select:{id:true,name:true,address:true}}}}}},cuisineWishes:{where:{ownerId:u.id},select:{id:true,name:true,cuisine:true,notes:true,friendRating:true,friendRecommends:true,friendNotes:true}},restaurantWishes:{where:{createdById:u.id},select:{id:true,name:true,restaurantName:true}}}});
 const places=await db.restaurant.findMany({select:{id:true,name:true,address:true}});
 const label=(r:{id:string;name:string;address:string})=>({...r,name:restaurantLabel(r,places)});
 return NextResponse.json({profiles:profiles.map(p=>({...p,restaurantRecommendations:p.restaurantRecommendations.map(r=>({...r,entry:{...r.entry,restaurant:label(r.entry.restaurant)}})),ratings:p.ratings.map(r=>({...r,dish:{...r.dish,restaurant:r.dish.restaurant?label(r.dish.restaurant):null}}))}))});
}
