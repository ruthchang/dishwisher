import assert from 'node:assert/strict';
import {PrismaClient} from '@prisma/client';
import {PrismaPg} from '@prisma/adapter-pg';
import {randomBytes,createHash} from 'node:crypto';
import {test} from 'node:test';
const base='http://127.0.0.1:3000';
async function call(path,body,cookie,status=200){
 const r=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
 const data=await r.json();assert.equal(r.status,status,path+' '+JSON.stringify(data));return {data,cookie:r.headers.get('set-cookie')?.split(';')[0]};
}
test('recommendation lifecycle and account isolation',async()=>{
 const password='test-only-password-123';
 const a=await call('/api/auth/register',{name:'Test A',email:'a@example.test',password});
 const b=await call('/api/auth/register',{name:'Test B',email:'b@example.test',password});
 const {cookie}=await call('/api/auth/login',{email:'a@example.test',password});
 assert.ok(cookie);
 await call('/api/friends',undefined,undefined,401);
 const {data:{profile}}=await call('/api/friends',{displayName:'Test friend'},cookie,201);
 const friendProfileId=profile.id;
 await call('/api/friends/invitations',{friendProfileId,email:'friend@example.test'},undefined,401);
 await call('/api/friends/invitations',{friendProfileId,email:'friend@example.test'},b.cookie,404);
 await call('/api/friends/invitations',{friendProfileId,email:'invalid'},cookie,400);
 await call('/api/friends/invitations',{friendProfileId,email:'friend@example.test'},cookie,503);
 await call('/api/friends/invitations',{friendProfileId,action:'revoke'},cookie);
 await call('/api/cuisine-wishes',{name:'Sweet',cuisine:'Indian',friendProfileId},cookie);
 const wishes=(await call('/api/cuisine-wishes',undefined,cookie)).data.wishes;
 assert.equal(wishes[0].friendProfileId,friendProfileId);
 assert.equal((await call('/api/cuisine-wishes',undefined,b.cookie)).data.wishes.length,0);
 const dish=(await call('/api/cuisine-dishes',{name:'Sweet',cuisine:'Indian',friendProfileId,friendRating:5,rating:4},cookie,201)).data;
 await call('/api/cuisine-wishes',{action:'link',id:wishes[0].id,dishId:dish.id},cookie);
 const linked=(await call('/api/cuisine-wishes',undefined,cookie)).data;
 assert.ok(linked.wishes[0].triedDishIds.includes(dish.id));
 assert.equal(linked.dishes.find(d=>d.id===dish.id).ratings[0].value,4);
 assert.equal(linked.dishes.find(d=>d.id===dish.id).friendRatings[0].value,5);
 const edit=async(c,status,rating)=>{const r=await fetch(base+'/api/cuisine-dishes',{method:'PATCH',headers:{'Content-Type':'application/json',Cookie:c},body:JSON.stringify({id:dish.id,name:'Updated sweet',cuisine:'Indian',notes:'Updated',rating})});assert.equal(r.status,status);};
 await edit(b.cookie,404,3);
 await edit(cookie,200,null);
 const edited=(await call('/api/cuisine-wishes',undefined,cookie)).data.dishes.find(d=>d.id===dish.id);
 assert.equal(edited.name,'Updated sweet');assert.equal(edited.ratings.length,0);assert.equal(edited.friendRatings[0].value,5);
 await call('/api/friends/ratings',{dishId:dish.id,friendProfileId,rating:3},b.cookie,404);
 await call('/api/restaurants/entries',{name:'Test restaurant',address:'Test address',visited:false,friendProfileId,friendRating:5},cookie);
 const entry=(await call('/api/restaurants/entries',undefined,cookie)).data.entries[0];
 await call('/api/restaurants/entries',{restaurantId:entry.restaurantId,visited:true,rating:4},cookie);
 const second=(await call('/api/friends',{displayName:'Second friend'},cookie,201)).data.profile.id;
 await call('/api/restaurants/entries',{restaurantId:entry.restaurantId,visited:true,friendProfileId:second,friendRating:null},cookie);
 await call('/api/restaurants/entries',{restaurantId:entry.restaurantId,visited:true,friendProfileId,friendRating:3,friendNotes:'Updated'},cookie);
 const visited=(await call('/api/restaurants/entries',undefined,cookie)).data.entries[0];
 assert.equal(visited.visited,true);assert.equal(visited.rating,4);assert.equal(visited.recommendations.length,2);assert.equal(visited.recommendations.find(r=>r.friendProfileId===friendProfileId).rating,3);assert.equal(visited.recommendations.find(r=>r.friendProfileId===second).rating,null);
 const restaurantDish=(await call('/api/dishes',{name:'Test dish',restaurantId:entry.restaurantId,rating:4,friendProfileId,friendRating:5},cookie)).data;
 const ratings=(await call('/api/friends/ratings?dishId='+restaurantDish.id,undefined,cookie)).data.ratings;
 assert.equal(ratings[0].value,5);
 await call('/api/friends/ratings',{dishId:restaurantDish.id,friendProfileId:second,rating:null},cookie);
 await call('/api/friends/ratings',{dishId:restaurantDish.id,friendProfileId,rating:2},cookie);
 const updated=(await call('/api/friends/ratings?dishId='+restaurantDish.id,undefined,cookie)).data.ratings;
 assert.equal(updated.length,2);assert.equal(updated.find(r=>r.friendProfile.id===friendProfileId).value,2);assert.equal(updated.find(r=>r.friendProfile.id===second).value,null);
 // Friend endorsements and numerical ratings are independent and private.
 const opinionPath='/api/friends/ratings';
 const readOpinions=async()=> (await call(opinionPath+'?dishId='+restaurantDish.id,undefined,cookie)).data.ratings;
 await call(opinionPath,{dishId:restaurantDish.id,friendProfileId:second,rating:null,recommends:true,notes:'Try this!'},cookie);
 let opinions=await readOpinions();
 assert.equal(opinions.find(r=>r.friendProfile.id===second).recommends,true);
 assert.equal(opinions.find(r=>r.friendProfile.id===second).value,null);
 assert.equal(opinions.find(r=>r.friendProfile.id===second).notes,'Try this!');
 assert.equal(opinions.find(r=>r.friendProfile.id===friendProfileId).recommends,false);
 await call(opinionPath,{dishId:restaurantDish.id,friendProfileId:second,rating:5,recommends:true},cookie);
 opinions=await readOpinions();
 assert.equal(opinions.find(r=>r.friendProfile.id===second).value,5);
 assert.equal(opinions.find(r=>r.friendProfile.id===second).recommends,true);
 assert.equal(opinions.find(r=>r.friendProfile.id===second).notes,'Try this!');
 const ownData=(await call('/api/data',undefined,cookie)).data.dishes.find(d=>d.id===restaurantDish.id);
 assert.equal(ownData.friendRecommendations.length,2);
 assert.equal(ownData.friendRecommendations.find(r=>r.id===second).recommends,true);
 assert.equal(ownData.rating,4);
 for(const otherCookie of [undefined,b.cookie]){
   const otherData=(await call('/api/data',undefined,otherCookie)).data.dishes.find(d=>d.id===restaurantDish.id);
   assert.deepEqual(otherData.friendRecommendations,[]);
 }
 await call(opinionPath,{dishId:restaurantDish.id,friendProfileId:second,rating:5,recommends:false},b.cookie,404);
 await call(opinionPath,{dishId:restaurantDish.id,friendProfileId:second,rating:6,recommends:true},cookie,400);
 await call(opinionPath,{dishId:restaurantDish.id,friendProfileId:second,rating:null,recommends:false,notes:''},cookie);
 opinions=await readOpinions();
 assert.equal(opinions.find(r=>r.friendProfile.id===second).recommends,false);
 assert.equal(opinions.find(r=>r.friendProfile.id===second).value,null);
 await call('/api/wishes',{name:'Test wish',restaurantName:'Test restaurant',friendProfileId},cookie);
 assert.equal((await call('/api/restaurants/entries',undefined,b.cookie)).data.entries.length,0);
 const opinionWish={id:wishes[0].id,name:'Sweet',cuisine:'Indian',friendProfileId,friendRecommends:true,friendRating:null,friendNotes:'Extra garlic'};
 await call('/api/cuisine-wishes',opinionWish,cookie);
 let savedWish=(await call('/api/cuisine-wishes',undefined,cookie)).data.wishes.find(w=>w.id===opinionWish.id);
 assert.equal(savedWish.friendRecommends,true);assert.equal(savedWish.friendRating,null);assert.equal(savedWish.friendNotes,'Extra garlic');
 await call('/api/cuisine-wishes',{...opinionWish,friendRating:4},cookie);
 savedWish=(await call('/api/cuisine-wishes',undefined,cookie)).data.wishes.find(w=>w.id===opinionWish.id);
 assert.equal(savedWish.friendRating,4);assert.equal(savedWish.friendRecommends,true);
 await call('/api/friends/ratings',{dishId:dish.id,friendProfileId,rating:5,recommends:true,notes:'Try it'},cookie);
 await call('/api/restaurants/entries',{restaurantId:entry.restaurantId,visited:true,friendProfileId,friendRating:null,friendRecommends:true,friendNotes:'Updated'},cookie);
 const summary=(await call('/api/friends/recommendations',undefined,cookie)).data.profiles.find(p=>p.id===friendProfileId);
 assert.equal(summary.restaurantRecommendations[0].recommends,true);
 assert.equal(summary.restaurantRecommendations[0].rating,null);
 assert.equal(summary.ratings.find(r=>r.dish.name==='Updated sweet').recommends,true);
 assert.equal(summary.cuisineWishes[0].friendRating,4);
 assert.equal((await call('/api/friends/recommendations',undefined,b.cookie)).data.profiles.length,0);
 const db=new PrismaClient({adapter:new PrismaPg({connectionString:process.env.DATABASE_URL})});
 try{
 assert.match(process.env.DATABASE_URL,/^postgresql:\/\/test:test@127\.0\.0\.1:5432\/dishwisher_test$/);
 const seed=async(extra={})=>{const token=randomBytes(32).toString('hex');await db.friendInvitation.create({data:{friendProfileId,email:'b@example.test',tokenHash:createHash('sha256').update(token).digest('hex'),expiresAt:new Date(Date.now()+3600000),...extra}});return token;};
 const review='/api/friends/invitations/review',accept='/api/friends/invitations/accept';
 const expired=await seed({expiresAt:new Date(0)}),revoked=await seed({revokedAt:new Date()});
 for(const token of [expired,revoked]){await call(review,{token},b.cookie,404);await call(accept,{token,selected:[]},b.cookie,409);}
 const token=await seed();
 await call(review,{token},undefined,401);
 await call(review,{token},cookie,404);
 await call(accept,{token,selected:[]},cookie,409);
 const data=(await call(review,{token},b.cookie)).data;
 assert.equal(data.ratings.length,2);
 assert.equal(data.restaurants.length,1);
 assert.ok(!JSON.stringify(data).includes('Updated"'));
 const selected=[...data.ratings.map(x=>x.id),...data.restaurants.map(x=>x.id),...data.cuisineWishes.map(x=>x.id)];
 await call(accept,{token,selected:[...selected,'invalid-id']},b.cookie,409);
 assert.equal((await db.friendProfile.findUnique({where:{id:friendProfileId}})).claimedUserId,null);
 const recipient=await db.user.findUnique({where:{email:'b@example.test'}});
 await db.rating.create({data:{dishId:restaurantDish.id,userId:recipient.id,value:4}});
 const result=(await call(accept,{token,selected},b.cookie)).data;
 assert.equal(result.imported,selected.length);
 assert.equal((await db.rating.findUnique({where:{dishId_userId:{dishId:restaurantDish.id,userId:recipient.id}}})).value,4);
 assert.equal((await db.friendProfile.findUnique({where:{id:friendProfileId}})).claimedUserId,recipient.id);
 assert.equal(await db.dishWish.count({where:{createdById:recipient.id}}),0);
 assert.equal(await db.cuisineWish.count({where:{ownerId:recipient.id}}),1);
 await call(accept,{token,selected},b.cookie,409);
 assert.equal(await db.cuisineWish.count({where:{ownerId:recipient.id}}),1);
 }finally{await db.$disconnect();}
});


test('unified collection projects private wishes, general dishes and linked recommendations',async()=>{
 const password='test-only-password-123';
 const {cookie}=await call('/api/auth/register',{name:'Collection owner',email:'collection-owner@example.test',password});
 const other=await call('/api/auth/register',{name:'Collection other',email:'collection-other@example.test',password});
 const {data:{profile}}=await call('/api/friends',{displayName:'Collection friend'},cookie,201);
 await call('/api/cuisine-wishes',{name:'Untried noodles',cuisine:'Thai',friendProfileId:profile.id,friendRating:5,friendRecommends:true,friendNotes:'Order this'},cookie);
 const restaurantWish=(await call('/api/wishes',{name:'Untried dumplings',restaurantName:'Sample Cafe',friendProfileId:profile.id},cookie)).data;
 const general=(await call('/api/cuisine-dishes',{name:'Tried noodles',cuisine:'Thai',rating:4},cookie,201)).data;
 const wish=(await call('/api/cuisine-wishes',undefined,cookie)).data.wishes.find(w=>w.name==='Untried noodles');
 let data=(await call('/api/data',undefined,cookie)).data;
 const pending=data.collectionDishes.find(d=>d.pendingWish?.id===wish.id);
 assert.equal(pending.cuisine,'Thai');
 assert.equal(pending.rating,0);
 assert.deepEqual(pending.friendRecommendations,[{id:profile.id,name:'Collection friend',rating:5,recommends:true,notes:'Order this'}]);
 assert.equal(data.collectionDishes.find(d=>d.pendingWish?.id===restaurantWish.id).friendRecommendations[0].recommends,true);
 assert.ok(data.collectionDishes.some(d=>d.id===general.id));
 assert.ok(!data.dishes.some(d=>d.id===general.id||d.pendingWish));
 for (const otherCookie of [undefined,other.cookie]){
   const otherData=(await call('/api/data',undefined,otherCookie)).data;
   assert.ok(!otherData.collectionDishes.some(d=>d.id===general.id||d.pendingWish?.id===wish.id||d.pendingWish?.id===restaurantWish.id));
 }
 await call('/api/cuisine-wishes',{action:'link',id:wish.id,dishId:general.id},cookie);
 data=(await call('/api/data',undefined,cookie)).data;
 assert.ok(!data.collectionDishes.some(d=>d.pendingWish?.id===wish.id));
 assert.equal(data.collectionDishes.filter(d=>d.id===general.id).length,1);
 assert.equal(data.collectionDishes.find(d=>d.id===general.id).friendRecommendations[0].recommends,true);
 assert.equal(data.userRatings[general.id],4);
});

test('personal recommendations are independent and account scoped',async()=>{
 const password='test-only-password-123';
 const {cookie}=await call('/api/auth/register',{name:'Reviewer',email:'reviewer@example.test',password});
 const other=await call('/api/auth/register',{name:'Other',email:'viewer@example.test',password});
 const {data:{id}}=await call('/api/dishes',{name:'Top noodles',restaurantId:'custom-top',customRestaurantName:'Top cafe'},cookie);
 const recommend=(dishId,session)=>fetch(base+'/api/dishes/preferences',{
  method:'PATCH',headers:{'Content-Type':'application/json',...(session?{Cookie:session}:{})},
  body:JSON.stringify({dishId,type:'recommended',value:true}),
 });
 assert.equal((await recommend(id)).status,401);
 assert.equal((await recommend(id,cookie)).status,200);
 const detail=async session=>(await call('/api/dishes/'+id,undefined,session)).data;
 assert.equal((await detail(cookie)).myRecommendation,true);
 assert.equal((await detail(cookie)).dish.reviewCount,0);
 await call('/api/ratings',{dishId:id,rating:5},cookie);
 assert.equal((await detail(cookie)).myRecommendation,true);
 for(const viewer of [undefined,other.cookie]){
  assert.equal((await detail(viewer)).myRecommendation,false);
  assert.equal((await call('/api/data',undefined,viewer)).data.dishPreferences[id],undefined);
 }
 const general=(await call('/api/cuisine-dishes',{name:'Private noodles',cuisine:'Thai',rating:5},cookie,201)).data;
 assert.equal((await recommend(general.id,other.cookie)).status,404);
 await call('/api/dishes/'+general.id,undefined,other.cookie,404);
 assert.equal((await recommend(general.id,cookie)).status,200);
});

test('photo uploads require a session and reject unsupported bodies',async()=>{
 const upload=(type,cookie)=>fetch(base+'/api/uploads',{
  method:'POST',headers:{'Content-Type':type,...(cookie?{Cookie:cookie}:{})},body:'invalid',
 });
 assert.equal((await upload('image/jpeg')).status,401);
 const {cookie}=await call('/api/auth/register',{name:'Photo tester',email:'photo-api@example.test',password:'test-only-password-123'});
 assert.equal((await upload('text/plain',cookie)).status,415);
 assert.equal((await upload('image/svg+xml',cookie)).status,415);
});

test('Top Picks join only matching accounts, update once and respect private dishes',async()=>{
 const register=async name=>(await call('/api/auth/register',{
  name,email:name+'@example.test',password:'test-only-password-123',
 })).cookie;
 const owner=await register('stamp-owner');
 const second=await register('stamp-second');
 const {data:{id}}=await call('/api/dishes',{
  name:'Stamp noodles',restaurantId:'custom-stamp',customRestaurantName:'Stamp cafe',
  rating:5,friendName:'Private stamp friend',friendRecommends:true,friendRating:5,
 },owner);
 const set=async(cookie,dishId,value,type='recommended')=>{
  const result=await fetch(base+'/api/dishes/preferences',{method:'PATCH',
   headers:{'Content-Type':'application/json',Cookie:cookie},body:JSON.stringify({dishId,type,value})});
  assert.equal(result.status,200);
 };
 const read=async cookie=>(await call('/api/data',undefined,cookie)).data;
 const count=async cookie=>(await read(cookie)).dishes.find(d=>d.id===id).topPickCount;
 await set(owner,id,true,'favorited');
 await set(second,id,true);
 assert.equal(await count(),0);
 await set(owner,id,true);
 await set(owner,id,true);
 assert.equal(await count(),1);
 await call('/api/ratings',{dishId:id,rating:5},second);
 for(const viewer of [undefined,owner,second]) assert.equal(await count(viewer),2);
 const publicDish=(await read()).dishes.find(d=>d.id===id);
 assert.deepEqual(publicDish.friendRecommendations,[]);
 await set(owner,id,false);
 assert.equal(await count(),1);
 await call('/api/ratings',{dishId:id,rating:4},second);
 assert.equal(await count(),0);
 const general=(await call('/api/cuisine-dishes',{name:'Private stamp',cuisine:'Thai',rating:5},owner,201)).data;
 await set(owner,general.id,true);
 assert.equal((await read(owner)).collectionDishes.find(d=>d.id===general.id).topPickCount,1);
 for(const viewer of [undefined,second]){
  const data=await read(viewer);
  assert.ok(![...data.dishes,...data.collectionDishes].some(d=>d.id===general.id));
 }
});

test('menu Top Picks are account-scoped and preserve review text and stars on removal',async()=>{
 const register=async name=>(await call('/api/auth/register',{
  name,email:name+'@example.test',password:'test-only-password-123',
 })).cookie;
 const owner=await register('menu-owner');
 const other=await register('menu-guest');
 const {data:{id}}=await call('/api/dishes',{name:'Rice bowl',restaurantId:'custom-rice',customRestaurantName:'Rice House',rating:3},owner);
 const pick=async(cookie,active,dishId=id)=> (await fetch(base+'/api/dishes/top-pick',{
  method:'PATCH',headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},
  body:JSON.stringify({dishId,active}),
 })).status;
 const detail=async cookie=>(await call('/api/dishes/'+id,undefined,cookie)).data;
 assert.equal(await pick(undefined,true),401);
 assert.equal(await pick(other,'true'),400);
 const general=(await call('/api/cuisine-dishes',{name:'Private rice',cuisine:'Thai',rating:5},owner,201)).data;
 assert.equal(await pick(other,true,general.id),404);
 await call('/api/ratings',{dishId:id,rating:2,text:'Extra ginger'},other);
 assert.equal(await pick(other,true),204);
 assert.equal(await pick(other,true),204);
 const saved=await detail(other);
 assert.equal(saved.dish.rating,4);
 assert.equal(saved.dish.reviewCount,2);
 assert.equal(saved.myRecommendation,true);
 assert.equal(saved.reviews.find(r=>r.text==='Extra ginger').value,5);
 assert.equal((await detail(owner)).myRecommendation,false);
 const total=async()=>(await call('/api/data')).data.dishes.find(d=>d.id===id).topPickCount;
 assert.equal(await total(),1);
 assert.equal(await pick(owner,false),204);
 assert.equal(await total(),1);
 assert.equal(await pick(other,false),204);
 assert.equal(await total(),0);
 assert.equal((await detail(other)).reviews.find(r=>r.text==='Extra ginger').value,5);
});
