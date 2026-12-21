"use client";

import { useState } from "react";
import { Dish, Restaurant } from "@/data/dishes";
import TopPickStamp from "./TopPickStamp";
import RotatableImage from "./RotatableImage";

interface MenuViewProps {
  dishes: Dish[];
  restaurantsById: Record<string, Restaurant>;
}

const CATEGORY_ORDER = [
  "appetizer",
  "breakfast",
  "brunch",
  "lunch",
  "salad",
  "soup",
  "sandwich",
  "entree",
  "dinner",
  "side",
  "snack",
  "dessert",
  "drinks",
];

function sortCategories(categories: string[]): string[] {
  return [...categories].sort((a, b) => {
    const aIndex = CATEGORY_ORDER.indexOf(a.toLowerCase());
    const bIndex = CATEGORY_ORDER.indexOf(b.toLowerCase());
    if (aIndex === -1 && bIndex === -1) return a.localeCompare(b);
    if (aIndex === -1) return 1;
    if (bIndex === -1) return -1;
    return aIndex - bIndex;
  });
}

function MenuItem({ dish }: { dish: Dish }) {
  const hasDetails = Boolean(dish.imageUrl || dish.price != null);
  const summary = (
    <span className="flex min-h-11 w-full items-center gap-2 py-1.5">
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold leading-5 text-[#2d1f1a] [overflow-wrap:anywhere]">
          {dish.name}
        </span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs leading-4 text-[#665953]">
          {dish.reviewCount > 0 && dish.rating > 0 ? (
            <>
              <span className="font-bold tabular-nums text-[#0f766e]">
                <span aria-hidden="true">★ </span>
                <span className="sr-only">Average rating </span>
                {dish.rating.toFixed(1)}
                <span className="sr-only"> out of 5</span>
              </span>
              <span>{dish.reviewCount} {dish.reviewCount === 1 ? "review" : "reviews"}</span>
            </>
          ) : "Not yet rated"}
        </span>
      </span>
      <TopPickStamp compact count={dish.topPickCount} />
      {hasDetails && (
        <svg aria-hidden="true" className="size-4 shrink-0 text-[#78716c] group-open:rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="m6 9 6 6 6-6" />
        </svg>
      )}
    </span>
  );

  if (!hasDetails) return <li>{summary}</li>;
  return (
    <li>
      <details className="group">
        <summary className="flex cursor-pointer list-none [&::-webkit-details-marker]:hidden">
          {summary}
        </summary>
        <div className="space-y-2 pb-3 text-sm text-[#5b463f]">
          {dish.price != null && (
            <p className="text-xs"><strong>${dish.price.toFixed(2)}</strong></p>
          )}
          {dish.imageUrl && (
            <div className="aspect-video max-w-xs overflow-hidden rounded-md">
              <RotatableImage src={dish.imageUrl} alt={dish.name} className="h-full w-full object-cover" storageKey={`menu:${dish.id}`} />
            </div>
          )}
        </div>
      </details>
    </li>
  );
}

export default function MenuView({
  dishes,
  restaurantsById,
}: MenuViewProps) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const dishesByRestaurant = dishes.reduce<Record<string, Dish[]>>((acc, dish) => {
    if (!acc[dish.restaurantId]) acc[dish.restaurantId] = [];
    acc[dish.restaurantId].push(dish);
    return acc;
  }, {});

  const restaurantEntries = Object.entries(dishesByRestaurant).sort((a, b) => {
    const aName = restaurantsById[a[0]]?.name || "Unknown Spot";
    const bName = restaurantsById[b[0]]?.name || "Unknown Spot";
    return aName.localeCompare(bName);
  });

  return (
    <div className="space-y-3">
      {restaurantEntries.map(([restaurantId, restaurantDishes]) => {
        const restaurant = restaurantsById[restaurantId];
        const dishesByCategory = restaurantDishes.reduce<Record<string, Dish[]>>(
          (acc, dish) => {
            if (!acc[dish.category]) acc[dish.category] = [];
            acc[dish.category].push(dish);
            return acc;
          },
          {}
        );

        const categories = sortCategories(Object.keys(dishesByCategory));
        const hasPrices = restaurantDishes.some(dish => dish.price != null);
        const hasSections = categories.length > 1;
        const yelpUrl = restaurantDishes.find((dish) => dish.yelpBusinessUrl)?.yelpBusinessUrl;

        return (
          <article
            key={restaurantId}
            className="rounded-xl border border-[#e7e5e4] bg-[#fffefb] overflow-hidden"
          >
            <button type="button" aria-expanded={Boolean(expanded[restaurantId])}
              onClick={() => setExpanded((prev) => ({ ...prev, [restaurantId]: !prev[restaurantId] }))}
              className="flex w-full items-center justify-between gap-3 px-3 py-3 text-left hover:bg-[#f7f7f5]">
              <span className="min-w-0">
                <span className="block font-semibold text-[#2d1f1a]">{restaurant?.name || "Custom Restaurant"}</span>
                <span className="block text-xs text-[#5b463f]">{restaurantDishes.length} {restaurantDishes.length === 1 ? "dish" : "dishes"}</span>
              </span>
              <svg aria-hidden="true" className={`h-5 w-5 shrink-0 text-[#0f766e] transition-transform ${expanded[restaurantId] ? "rotate-180" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 9 6 6 6-6" /></svg>
            </button>
            {expanded[restaurantId] && (
              <div className="border-t border-[#e7e5e4] px-3 pb-1">
                {(restaurant?.address || (restaurant?.cuisine && restaurant.cuisine !== "User Added")) && (
                  <p className="pt-2 text-xs text-[#5b463f]">
                    {[restaurant?.cuisine !== "User Added" && restaurant?.cuisine, restaurant?.address].filter(Boolean).join(" • ")}
                  </p>
                )}
                {restaurantId.startsWith("yelp-") && (
                  <p className="text-xs text-[#78716c] mt-1">
                    Location matched from{" "}
                    {yelpUrl ? (
                      <a
                        href={yelpUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="underline text-[#0f766e] hover:text-[#0b5f58]"
                      >
                        Yelp
                      </a>
                    ) : (
                      "Yelp"
                    )}
                  </p>
                )}
                {(hasSections || hasPrices) && (
                  <p className="pt-2 text-xs text-[#665953]">
                    {hasSections && hasPrices
                      ? "Sections are our best guess. Both sections and prices may be inaccurate."
                      : hasSections
                        ? "Sections are our best guess and may be inaccurate."
                        : "Prices may be inaccurate."}
                  </p>
                )}
                {categories.map(category => (
                  <section key={category}>
                    {hasSections && (
                      <h3 className="border-b border-[#d6d3d1] pb-1 pt-3 text-xs font-bold uppercase tracking-wider text-[#0f766e]">
                        {category === "Uncategorized" ? "Other dishes" : category}
                      </h3>
                    )}
                    <ul className="divide-y divide-[#e7e5e4]">
                      {dishesByCategory[category].slice().sort((a, b) => a.name.localeCompare(b.name))
                        .map(dish => <MenuItem key={dish.id} dish={dish} />)}
                    </ul>
                  </section>
                ))}
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
