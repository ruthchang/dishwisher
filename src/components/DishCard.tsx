"use client";

import { useState } from "react";
import Link from "next/link";
import { Dish, getRestaurantById, Restaurant } from "@/data/dishes";
import TopPickStamp from "./TopPickStamp";
import StarRating from "./StarRating";
import RotatableImage from "./RotatableImage";
import WishFavoriteControls from "./WishFavoriteControls";

interface DishCardProps {
  dish: Dish;
  onRate?: (dishId: string, rating: number) => void;
  userRating?: number;
  isUserDish?: boolean;
  onDelete?: (dishId: string) => void;
  onEdit?: (dish: Dish) => void;
  customRestaurant?: Restaurant;
  isWishlisted?: boolean;
  isFavorited?: boolean;
  isRecommended?: boolean;
  onToggleWishlist?: (value: boolean) => void;
  onToggleFavorite?: (value: boolean) => void;
  onToggleRecommended?: (value: boolean) => void;
  onManageGeneral?: () => void;
  onRemoveWish?: () => void;
}

export default function DishCard({
  dish,
  onRate,
  userRating,
  isUserDish,
  onDelete,
  onEdit,
  customRestaurant,
  isWishlisted,
  isFavorited,
  isRecommended,
  onToggleWishlist,
  onToggleFavorite,
  onToggleRecommended,
  onManageGeneral,
  onRemoveWish,
}: DishCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const localUserRating = userRating || 0;
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const restaurant = customRestaurant || getRestaurantById(dish.restaurantId);
  const pending = Boolean(dish.pendingWish);
  const general = Boolean(dish.cuisine && !dish.restaurantId && !dish.customRestaurantName);
  const special = pending || general;

  const handleRate = (rating: number) => {
    if (onRate) {
      onRate(dish.id, rating);
    }
  };

  const handleDelete = () => {
    if (onDelete) {
      onDelete(dish.id);
    }
    setShowDeleteConfirm(false);
  };

  return (
    <div
      className={`panel-card rounded-xl ${
        isUserDish ? "ring-2 ring-[#ccfbf1]" : ""
      }`}
    >
      <div className="flex flex-col sm:flex-row">
        <div className="relative aspect-[16/10] w-full sm:aspect-auto sm:w-56 sm:min-h-48 shrink-0 overflow-hidden rounded-t-xl sm:rounded-tr-none sm:rounded-l-xl bg-[#f7f7f5]">
          <RotatableImage key={`dish-card:${dish.id}`} src={dish.imageUrl || "/dishwisher-photo-placeholder.svg"} alt={dish.name} className="w-full h-full object-cover" storageKey={`dish-card:${dish.id}`} />
          {!pending && !!dish.topPickCount && (
            <div className="pointer-events-none absolute left-2 top-2 rounded-full bg-white/95 p-0.5">
              <TopPickStamp count={dish.topPickCount} />
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1 p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              {special ? <h2 className="font-bold text-xl leading-tight text-[#2d1f1a]">{dish.name}</h2> : <Link href={`/dishes/${dish.id}`} className="block font-bold text-xl leading-tight text-[#2d1f1a] hover:underline">{dish.name}</Link>}
              <p className="text-sm text-[#0f766e] mt-1">{restaurant?.name || dish.customRestaurantName || dish.cuisine || (pending ? "Restaurant not specified" : "Custom Restaurant")}</p>
            </div>
            {!special && <details className="relative shrink-0">
              <summary aria-label={`More actions for ${dish.name}`} className="list-none cursor-pointer min-w-11 min-h-11 flex items-center justify-center rounded-full hover:bg-[#f7f7f5] text-xl">⋯</summary>
              <div className="absolute right-0 top-full z-20 w-44 rounded-xl border border-[#e7e5e4] bg-white shadow-lg p-1">
                <button type="button" aria-expanded={isExpanded} onClick={e=>{setIsExpanded(!isExpanded);e.currentTarget.closest("details")?.removeAttribute("open");}} className="block w-full text-left px-3 py-3 text-sm">{isExpanded ? "Hide details" : "Details and rating"}</button>
                {isUserDish && onEdit && <button type="button" onClick={e=>{e.currentTarget.closest("details")?.removeAttribute("open");onEdit(dish);}} className="block w-full text-left px-3 py-3 text-sm">Edit dish</button>}
                {isUserDish && onDelete && <button type="button" onClick={e=>{e.currentTarget.closest("details")?.removeAttribute("open");setShowDeleteConfirm(true);}} className="block w-full text-left px-3 py-3 text-sm text-[#b91c1c]">Remove dish</button>}
              </div>
            </details>}
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-3 text-sm">
            {pending ? <span className="font-semibold text-[#0f766e]">Want to try</span> : general ? <span className="text-[#78716c]">General dish</span> : dish.reviewCount > 0 && dish.rating > 0 ? <span className="inline-flex items-center gap-1"><StarRating rating={dish.rating} size="sm" showValue /><span className="text-[#78716c] text-xs">Community · {dish.reviewCount}</span></span> : <span className="text-[#78716c] text-xs">No community ratings yet</span>}
            {dish.price != null && <span className="font-semibold text-[#2d1f1a]">${dish.price.toFixed(2)}</span>}
          </div>
          {pending && dish.customRestaurantAddress && <p className="mt-1 text-xs text-[#78716c]">{dish.customRestaurantAddress}</p>}
          {!pending && localUserRating > 0 && <p className="text-sm mt-2 text-[#0f766e]">Your rating: {localUserRating}/5{localUserRating === 5 && isRecommended && <strong> · Your top pick</strong>}</p>}
          {Boolean(dish.friendRecommendations?.length) && <div className="mt-3 text-sm text-[#5b463f]"><p className="font-semibold">Friend opinions</p>{dish.friendRecommendations!.slice(0,2).map(f=><div key={f.id}><p>{f.name}{f.recommends?" recommends this":""}{f.rating!=null?` · ${f.rating}/5`:""}{!f.recommends&&f.rating==null&&!f.notes?" · Opinion not specified":""}</p>{f.notes&&<p className="text-xs">{f.notes}</p>}</div>)}{dish.friendRecommendations!.length>2&&<details><summary className="cursor-pointer text-[#0f766e]">+{dish.friendRecommendations!.length-2} more</summary>{dish.friendRecommendations!.slice(2).map(f=><div key={f.id}>{f.name}{f.recommends?" recommends this":""}{f.rating!=null?` · ${f.rating}/5`:""}{f.notes&&<p className="text-xs">{f.notes}</p>}</div>)}</details>}</div>}
          {dish.description && <p className="text-[#5b463f] text-sm mt-2 line-clamp-2">{dish.description}</p>}
          <div className="flex flex-wrap items-center justify-between gap-2 mt-3">
            {!pending && <WishFavoriteControls wishlisted={Boolean(isWishlisted)} favorited={Boolean(isFavorited)} recommended={Boolean(isRecommended)} onToggleWishlist={()=>onToggleWishlist?.(!isWishlisted)} onToggleFavorite={()=>onToggleFavorite?.(!isFavorited)} onToggleRecommended={onToggleRecommended ? ()=>onToggleRecommended(!isRecommended) : undefined} />}
            {special ? <div className="flex items-center gap-3">{onManageGeneral && <button type="button" className="min-h-11 text-sm font-semibold text-[#0f766e]" onClick={onManageGeneral}>{pending ? "Manage wish" : "Manage dish"}</button>}{onRemoveWish && <button type="button" className="min-h-11 text-sm text-[#b91c1c]" onClick={onRemoveWish}>Remove wish</button>}</div> : <button type="button" aria-expanded={isExpanded} onClick={()=>setIsExpanded(!isExpanded)} className="min-h-11 px-2 text-sm font-semibold text-[#0f766e]">{isExpanded ? "Less" : "Rate / details"}</button>}
          </div>
        </div>
      </div>

      {isExpanded && !special && (
        <div className="px-5 pb-5 pt-0 border-t border-[#e7e5e4]">
          <div className="pt-4">
            {restaurant?.address && (
              <div className="text-sm text-[#5b463f] mb-3">
                {restaurant.address}
              </div>
            )}
            {dish.restaurantId.startsWith("yelp-") && dish.yelpBusinessUrl && (
              <div className="text-xs text-[#78716c] mb-3">
                Location matched from{" "}
                <a
                  href={dish.yelpBusinessUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="underline text-[#0f766e] hover:text-[#0b5f58]"
                >
                  Yelp
                </a>
              </div>
            )}

            <div className="flex items-center gap-3 text-sm text-[#5b463f] mb-4 flex-wrap">
              {restaurant?.cuisine && (
                <span className="bg-[#f7f7f5] px-3 py-1 rounded-full">
                  {restaurant.cuisine}
                </span>
              )}
              {restaurant?.priceRange && (
                <span className="bg-[#f7f7f5] px-3 py-1 rounded-full">
                  {restaurant.priceRange}
                </span>
              )}
            </div>

            {dish.category && <p className="text-sm text-[#5b463f] mb-2">{dish.category}</p>}
            <div className="flex flex-wrap gap-2 mb-5">
              {dish.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 text-xs bg-[#f0fdfa] text-[#0f766e] rounded-full border border-[#99f6e4]"
                >
                  {tag}
                </span>
              ))}
            </div>

            <div className="bg-gradient-to-br from-[#ffffff] to-[#f7f7f5] rounded-2xl p-5 border-2 border-[#e7e5e4]">
              <p className="text-sm font-semibold text-[#3e2723] mb-3">
                Rate this dish
              </p>
              <StarRating
                rating={localUserRating}
                size="lg"
                interactive
                onRatingChange={handleRate}
              />
              <button type="button" aria-pressed={localUserRating === 0} onClick={() => handleRate(0)} className={`mt-2 min-h-11 px-3 rounded-lg border text-sm ${localUserRating === 0 ? "bg-[#ccfbf1] text-[#0f766e]" : "text-[#5b463f]"}`}>Not yet rated</button>
              {localUserRating > 0 && (
                <p className="text-xs text-[#5b463f] mt-3 font-medium">
                  You rated this {localUserRating} out of 5 stars
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="panel-card rounded-3xl max-w-sm w-full p-6 text-center">
            <h3 className="text-lg font-bold text-[#3e2723] mb-2">
              Remove this dish?
            </h3>
            <p className="text-[#5b463f] text-sm mb-6">
              &quot;{dish.name}&quot; will be removed from your collection.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 px-4 py-3 bg-[#f7f7f5] text-[#5b463f] rounded-xl hover:bg-[#e7e5e4] transition-colors font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="flex-1 px-4 py-3 bg-[#b91c1c] text-white rounded-xl hover:bg-[#991b1b] transition-colors font-semibold"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

