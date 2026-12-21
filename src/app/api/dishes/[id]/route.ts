import { restaurantLabel } from "@/lib/restaurant-label";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import type { Dish } from "@/data/dishes";

function customRestaurantId(name: string): string {
  return `custom-${name.toLowerCase().replace(/\s+/g, "-")}`;
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const dish = await db.dish.findUnique({
    where: { id },
    include: {
      restaurant: true,
      ratings: {
        include: { user: { select: { id: true, name: true } } },
        orderBy: { createdAt: "desc" },
      },
      createdBy: { select: { id: true, name: true } },
    },
  });

  if (!dish) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const viewer = await getCurrentUser();
  if (dish.cuisine && !dish.restaurantId && !dish.customRestaurantName && dish.createdById !== viewer?.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const preference = viewer && await db.userDishPreference.findUnique({
    where: { userId_dishId: { userId: viewer.id, dishId: id } },
    select: { recommended: true },
  });
  const places = await db.restaurant.findMany({select:{id:true,name:true,address:true}});
  return NextResponse.json({
    myRecommendation: preference?.recommended ?? false,
    dish: {
      id: dish.id,
      name: dish.name,
      restaurantId: dish.restaurantId ?? "",
      customRestaurantName: dish.customRestaurantName ?? undefined,
      customRestaurantAddress: dish.customRestaurantAddress ?? undefined,
      yelpBusinessUrl: dish.yelpBusinessUrl ?? undefined,
      description: dish.description,
      price: dish.price,
      rating: dish.rating,
      reviewCount: dish.reviewCount,
      category: dish.category,
      imageUrl: dish.imageUrl ?? undefined,
      tags: Array.isArray(dish.tags) ? dish.tags : [],
      createdAt: dish.createdAt.toISOString(),
      updatedAt: dish.updatedAt?.toISOString() ?? dish.createdAt.toISOString(),
      createdBy: dish.createdBy,
      restaurant: dish.restaurant ? {...dish.restaurant,name:restaurantLabel(dish.restaurant,places)} : null,
    },
    reviews: dish.ratings.map((r) => ({
      id: r.id,
      userId: r.userId,
      userName: r.user.name,
      value: r.value,
      text: r.text ?? null,
      createdAt: r.createdAt.toISOString(),
    })),
  });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const existing = await db.dish.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (existing.createdById !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await req.json().catch(() => null)) as Dish | null;
  if (!body?.name || !body.restaurantId) {
    return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
  }
  const category = body.category?.trim() || "Uncategorized";

  const tags = Array.isArray(body.tags) ? body.tags : [];
  const isCustom = body.restaurantId.startsWith("custom-");
  const isYelp = body.restaurantId.startsWith("yelp-") || body.restaurantId.startsWith("geoapify-") || body.restaurantId.startsWith("google-");
  const restaurantName = body.customRestaurantName?.trim() || "";
  const restaurantAddress = body.customRestaurantAddress?.trim() || "";
  const restaurantCuisine = body.customRestaurantCuisine?.trim() || "Restaurant";

  let restaurantId = body.restaurantId;
  if (isCustom && restaurantName) {
    restaurantId = customRestaurantId(restaurantName);
    await db.restaurant.upsert({
      where: { id: restaurantId },
      update: {
        name: restaurantName,
        address: restaurantAddress,
      },
      create: {
        id: restaurantId,
        name: restaurantName,
        address: restaurantAddress,
        cuisine: "User Added",
        rating: 0,
        priceRange: "$$",
        isUserCreated: true,
      },
    });
  }
  if (isYelp && restaurantName) {
    const parsedYelpId = body.restaurantId.replace(/^(yelp|geoapify|google)-/, "").trim();
    if (parsedYelpId) {
      restaurantId = body.restaurantId;
      await db.restaurant.upsert({
        where: { id: restaurantId },
        update: {
          name: restaurantName,
          address: restaurantAddress,
          cuisine: restaurantCuisine,
          isUserCreated: false,
        },
        create: {
          id: restaurantId,
          name: restaurantName,
          address: restaurantAddress,
          cuisine: restaurantCuisine,
          rating: 0,
          priceRange: "$$",
          isUserCreated: false,
        },
      });
    }
  }

  await db.dish.update({
    where: { id },
    data: {
      name: body.name.trim(),
      restaurantId,
      customRestaurantName: restaurantName || null,
      customRestaurantAddress: restaurantAddress || null,
      yelpBusinessUrl: body.yelpBusinessUrl?.trim() || null,
      description: body.description?.trim() || "",
      price: body.price ?? null,
      category,
      imageUrl: body.imageUrl ?? null,
      tags,
    },
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const existing = await db.dish.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (existing.createdById !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await db.dish.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
