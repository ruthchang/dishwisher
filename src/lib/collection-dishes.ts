import type { Dish } from "../data/dishes";

type Opinion = NonNullable<Dish["friendRecommendations"]>[number];
type WishEntry = {
  id: string;
  kind: "restaurant" | "cuisine";
  name: string;
  cuisine?: string;
  restaurantName?: string;
  restaurantAddress?: string;
  notes?: string;
  createdAt: string;
  linkedIds: string[];
  opinion?: Opinion;
};

/** Read-only projection of the signed-in owner's wishes into the dish list. */
export function collectionDishes(dishes: Dish[], wishes: WishEntry[]): Dish[] {
  const byId = new Map(dishes.map(dish => [dish.id, { ...dish }]));
  const pending: Dish[] = [];
  for (const wish of wishes) {
    const linked = [...new Set(wish.linkedIds)].flatMap(id => {
      const dish = byId.get(id);
      return dish ? [dish] : [];
    });
    if (linked.length) {
      for (const dish of linked) {
        if (wish.kind === "restaurant") {
          dish.linkedRestaurantWishIds = [...(dish.linkedRestaurantWishIds || []), wish.id];
        }
        if (wish.opinion) {
          const opinions = [...(dish.friendRecommendations || [])];
          const index = opinions.findIndex(opinion => opinion.id === wish.opinion!.id);
          if (index < 0) opinions.push(wish.opinion);
          else {
            const current = opinions[index];
            opinions[index] = {
              ...current,
              recommends: current.recommends || wish.opinion.recommends,
              rating: current.rating ?? wish.opinion.rating,
              notes: [...new Set([current.notes, wish.opinion.notes].filter(Boolean))].join(" · "),
            };
          }
          dish.friendRecommendations = opinions;
        }
      }
      continue;
    }
    pending.push({
      id: `wish:${wish.kind}:${wish.id}`,
      pendingWish: { kind: wish.kind, id: wish.id },
      name: wish.name,
      cuisine: wish.cuisine,
      restaurantId: "",
      customRestaurantName: wish.restaurantName,
      customRestaurantAddress: wish.restaurantAddress,
      description: wish.notes || "",
      price: null,
      rating: 0,
      reviewCount: 0,
      category: "",
      tags: [],
      createdAt: wish.createdAt,
      updatedAt: wish.createdAt,
      friendRecommendations: wish.opinion ? [wish.opinion] : [],
    });
  }
  return [...byId.values(), ...pending];
}

export function isWantToTry(dish: Dish, wishlisted: boolean): boolean {
  return Boolean(dish.pendingWish || dish.linkedRestaurantWishIds?.length || wishlisted);
}
