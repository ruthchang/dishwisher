import { collectionDishes } from "@/lib/collection-dishes";
import { restaurantLabel } from "@/lib/restaurant-label";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

const DEFAULT_CATEGORIES = [
  "Appetizer",
  "Breakfast",
  "Brunch",
  "Dessert",
  "Dinner",
  "Drinks",
  "Entree",
  "Lunch",
  "Salad",
  "Sandwich",
  "Side",
  "Snack",
  "Soup",
];

const DEFAULT_CUISINES = [
  "American",
  "Chinese",
  "French",
  "Indian",
  "Italian",
  "Japanese",
  "Korean",
  "Mexican",
  "Thai",
  "Vietnamese",
];

const DEFAULT_TAGS = [
  "comfort",
  "crispy",
  "fresh",
  "hearty",
  "healthy",
  "homemade",
  "savory",
  "spicy",
  "sweet",
  "vegetarian",
];

export async function GET() {
  const user = await getCurrentUser();
  const [dishes, restaurants, myRatings, wishes, preferences, cuisineWishes, picks] = await Promise.all([
    db.dish.findMany({ where: { OR: [{ cuisine: null }, { restaurantId: { not: null } }, { customRestaurantName: { not: null } }, ...(user ? [{ createdById: user.id }] : [])] }, orderBy: { createdAt: "desc" } }),
    db.restaurant.findMany({ orderBy: { name: "asc" } }),
    user
      ? db.rating.findMany({ where: { userId: user.id } })
      : Promise.resolve([]),
    user
      ? db.dishWish.findMany({
          where: { createdById: user.id },
          orderBy: { createdAt: "desc" },
          include: {
            friendProfile: { select: { id: true, displayName: true, createdById: true } },
            linkedDish: {
              select: {
                id: true,
                name: true,
                rating: true,
                imageUrl: true,
              },
            },
          },
        })
      : Promise.resolve([]),
    user
      ? db.userDishPreference.findMany({ where: { userId: user.id } })
      : Promise.resolve([]),
    user
      ? db.cuisineWish.findMany({
          where: { ownerId: user.id },
          orderBy: { createdAt: "desc" },
          include: { friendProfile: { select: { id: true, displayName: true, createdById: true } } },
        })
      : Promise.resolve([]),
    // Each table has a unique (account, dish) pair. Only the total leaves the database.
    db.$queryRaw<{ dishId: string; total: number }[]>`
      SELECT p."dishId", COUNT(*)::int AS total
      FROM "UserDishPreference" p
      JOIN "Rating" r USING ("dishId", "userId")
      JOIN "Dish" d ON d.id = p."dishId"
      WHERE p.recommended AND r.value = 5 AND (
        d.cuisine IS NULL OR d."restaurantId" IS NOT NULL OR d."customRestaurantName" IS NOT NULL
        OR (d."createdById" = ${user?.id ?? null} AND p."userId" = d."createdById")
      )
      GROUP BY p."dishId"
    `,
  ]);
  const topPicks = new Map(picks.map(row => [row.dishId, row.total]));

  const friendRatings = user ? await db.friendRating.findMany({where:{friendProfile:{createdById:user.id}},select:{dishId:true,value:true,recommends:true,notes:true,friendProfile:{select:{id:true,displayName:true}}}}) : [];
  const byDish = new Map<string, {id:string;name:string;rating:number|null;recommends:boolean;notes:string}[]>();
  for(const r of friendRatings){const list=byDish.get(r.dishId)||[];list.push({id:r.friendProfile.id,name:r.friendProfile.displayName,rating:r.value,recommends:r.recommends,notes:r.notes});byDish.set(r.dishId,list);}
  const normalizedDishes = dishes.map((dish) => ({
    id: dish.id,
    topPickCount: topPicks.get(dish.id) ?? 0,
    friendRecommendations: byDish.get(dish.id) || [],
    name: dish.name,
    cuisine: dish.cuisine ?? undefined,
    restaurantId: dish.restaurantId ?? "",
    createdById: dish.createdById,
    customRestaurantName: dish.customRestaurantName ?? undefined,
    customRestaurantAddress: dish.customRestaurantAddress ?? undefined,
    yelpBusinessUrl: dish.yelpBusinessUrl ?? undefined,
    description: dish.description,
    price: dish.price,
    rating: dish.rating,
    reviewCount: dish.reviewCount,
    category: dish.category,
    imageUrl: dish.imageUrl ?? undefined,
    tags: Array.isArray(dish.tags) ? dish.tags.filter((tag): tag is string => typeof tag === "string") : [],
    createdAt: dish.createdAt.toISOString(),
    updatedAt: dish.updatedAt?.toISOString() ?? dish.createdAt.toISOString(),
  }));

  // Keep the existing public dish payload intact. General dishes and wishes
  // are projected separately and are visible only to the signed-in owner.
  const publicIds = new Set(dishes.filter(d => d.cuisine === null || d.restaurantId !== null || d.customRestaurantName !== null).map(d => d.id));
  const publicDishes = normalizedDishes.filter(d => publicIds.has(d.id));
  const ownCollection = collectionDishes(normalizedDishes, [
    ...wishes.map(wish => ({
      id: wish.id,
      kind: "restaurant" as const,
      name: wish.name,
      restaurantName: wish.restaurantName ?? undefined,
      restaurantAddress: wish.restaurantAddress ?? undefined,
      createdAt: wish.createdAt.toISOString(),
      linkedIds: wish.linkedDishId ? [wish.linkedDishId] : [],
      opinion: wish.friendProfile && wish.friendProfile.createdById === user?.id
        ? { id: wish.friendProfile.id, name: wish.friendProfile.displayName, rating: null, recommends: true, notes: "" }
        : undefined,
    })),
    ...cuisineWishes.map(wish => {
      const profile = wish.friendProfile?.createdById === user?.id ? wish.friendProfile : null;
      const friendName = profile?.displayName || wish.friendName;
      return {
        id: wish.id,
        kind: "cuisine" as const,
        name: wish.name,
        cuisine: wish.cuisine,
        notes: wish.notes,
        createdAt: wish.createdAt.toISOString(),
        linkedIds: Array.isArray(wish.triedDishIds) ? wish.triedDishIds.filter((id): id is string => typeof id === "string" && normalizedDishes.some(d => d.id === id && d.createdById === user?.id)) : [],
        opinion: friendName ? {
          id: profile?.id || `legacy-friend:${friendName.trim().toLowerCase()}`,
          name: friendName,
          rating: wish.friendRating,
          recommends: wish.friendRecommends,
          notes: wish.friendNotes,
        } : undefined,
      };
    }),
  ]);
  const categories = [
    ...new Set([...DEFAULT_CATEGORIES, ...normalizedDishes.map((d) => d.category).filter(Boolean)]),
  ].sort();
  const cuisines = [
    ...new Set([...DEFAULT_CUISINES, ...restaurants.map((r) => r.cuisine), ...ownCollection.flatMap(d => d.cuisine ? [d.cuisine] : [])]),
  ].sort();
  const tags = [
    ...new Set([
      ...DEFAULT_TAGS,
      ...normalizedDishes.flatMap((d) => d.tags).filter((t) => typeof t === "string"),
    ]),
  ].sort();

  const userRatings = Object.fromEntries(
    myRatings.map((rating) => [rating.dishId, rating.value])
  );
  const dishPreferences = Object.fromEntries(
    preferences.map((pref) => [
      pref.dishId,
      { wishlisted: pref.wishlisted, favorited: pref.favorited, recommended: pref.recommended },
    ])
  );
  const normalizedWishes = wishes.map((wish) => ({
    id: wish.id,
    name: wish.name,
    restaurantName: wish.restaurantName ?? undefined,
    restaurantAddress: wish.restaurantAddress ?? undefined,
    yelpBusinessId: wish.yelpBusinessId ?? undefined,
    yelpBusinessUrl: wish.yelpBusinessUrl ?? undefined,
    createdAt: wish.createdAt.toISOString(),
    linkedDishId: wish.linkedDishId ?? undefined,
    linkedDishName: wish.linkedDish?.name ?? undefined,
    linkedDishRating: wish.linkedDish?.rating ?? undefined,
    linkedDishImageUrl: wish.linkedDish?.imageUrl ?? undefined,
  }));

  return NextResponse.json({
    dishes: publicDishes,
    collectionDishes: ownCollection,
    restaurants: restaurants.map(r=>({...r,name:restaurantLabel(r,restaurants)})),
    wishes: normalizedWishes,
    dishPreferences,
    userRatings,
    categories,
    cuisines,
    tags,
  }, {headers:{'Cache-Control':'private, no-store'}});
}

