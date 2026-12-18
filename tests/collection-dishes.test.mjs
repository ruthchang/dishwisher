import assert from 'node:assert/strict';
import {test} from 'node:test';
import {collectionDishes,isWantToTry} from '../src/lib/collection-dishes.ts';

const dish = {id:'dish1',name:'Noodles',restaurantId:'restaurant1',description:'',price:12,rating:4,reviewCount:1,category:'Entree',tags:[]};
const opinion = {id:'friend1',name:'Alex',rating:5,recommends:true,notes:'Try this'};
const wish = {id:'wish1',kind:'cuisine',name:'Noodles',cuisine:'Thai',createdAt:'2026-12-17',linkedIds:[],opinion};

test('untried wishes share the dish list and preserve independent friend opinions',()=>{
  const results=collectionDishes([dish],[wish,{...wish,id:'wish2',kind:'restaurant',restaurantName:'Cafe',opinion:{...opinion,rating:null}},{...wish,id:'wish3',opinion:{...opinion,recommends:false}}]);
  assert.equal(results.length,4);
  assert.equal(results[0].id,dish.id);
  assert.deepEqual(results[1].pendingWish,{kind:'cuisine',id:'wish1'});
  assert.equal(results[1].cuisine,'Thai');
  assert.deepEqual(results[1].friendRecommendations,[opinion]);
  assert.equal(results[1].rating,0);
  assert.equal(results[1].reviewCount,0);
  assert.equal(results[2].customRestaurantName,'Cafe');
  assert.equal(results[2].friendRecommendations[0].rating,null);
  assert.equal(results[3].friendRecommendations[0].recommends,false);
  for(const result of results.slice(1)) assert.ok(isWantToTry(result,false));
  assert.equal(isWantToTry(results[0],false),false);
  assert.equal(isWantToTry(results[0],true),true);
});

test('linked cuisine wishes appear once, retaining recommendation without overwriting actual rating',()=>{
  const original={...dish,friendRecommendations:[{...opinion,rating:4,recommends:false,notes:'Original opinion'}]};
  const results=collectionDishes([original],[{...wish,linkedIds:[dish.id,dish.id]}]);
  assert.equal(results.length,1);
  assert.equal(results[0].id,dish.id);
  assert.equal(results[0].rating,4);
  assert.deepEqual(results[0].friendRecommendations,[{...opinion,rating:4,notes:'Original opinion · Try this'}]);
  assert.equal(isWantToTry(results[0],false),false);
  assert.equal(original.friendRecommendations[0].recommends,false);
});

test('legacy linked restaurant wishes remain on the want-to-try list without a second card',()=>{
  const results=collectionDishes([dish],[{...wish,kind:'restaurant',linkedIds:[dish.id]}]);
  assert.equal(results.length,1);
  assert.deepEqual(results[0].linkedRestaurantWishIds,['wish1']);
  assert.ok(isWantToTry(results[0],false));
});

test('a missing linked dish does not make a wish disappear',()=>{
  const results=collectionDishes([dish],[{...wish,linkedIds:['missing']}]);
  assert.equal(results.length,2);
  assert.ok(results[1].pendingWish);
});
