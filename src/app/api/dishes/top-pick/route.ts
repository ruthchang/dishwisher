import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401 });

  const body = await request.json().catch(() => null);
  const dishId = typeof body?.dishId === "string" ? body.dishId.trim() : "";
  if (!dishId || typeof body?.active !== "boolean") {
    return new Response(null, { status: 400 });
  }

  const userId = user.id;
  const saved = await db.$transaction(async tx => {
    const dish = await tx.dish.findFirst({
      where: { id: dishId, restaurantId: { not: null } },
      select: { id: true },
    });
    if (!dish) return false;

    const preference = { userId_dishId: { userId, dishId } };
    if (!body.active) {
      // Withdrawing an endorsement preserves stars, review text and bookmarks.
      await tx.userDishPreference.updateMany({
        where: { userId, dishId }, data: { recommended: false },
      });
      return true;
    }

    await tx.userDishPreference.upsert({
      where: preference,
      create: { userId, dishId, recommended: true },
      update: { recommended: true },
    });
    await tx.rating.upsert({
      where: { dishId_userId: { dishId, userId } },
      create: { dishId, userId, value: 5 },
      update: { value: 5 },
    });
    const stats = await tx.rating.aggregate({
      where: { dishId, value: { gt: 0 } },
      _avg: { value: true },
      _count: { _all: true },
    });
    await tx.dish.update({
      where: { id: dishId },
      data: { rating: stats._avg.value ?? 0, reviewCount: stats._count._all },
    });
    return true;
  });
  return new Response(null, { status: saved ? 204 : 404 });
}
