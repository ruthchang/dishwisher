ALTER TABLE public."RestaurantRecommendation" ADD COLUMN IF NOT EXISTS "recommends" boolean NOT NULL DEFAULT false;
ALTER TABLE public."CuisineWish" ADD COLUMN IF NOT EXISTS "friendRecommends" boolean NOT NULL DEFAULT false, ADD COLUMN IF NOT EXISTS "friendRating" double precision, ADD COLUMN IF NOT EXISTS "friendNotes" text NOT NULL DEFAULT '';
