"use client";
import { restaurantLabel } from "@/lib/restaurant-label";

import FriendRatingEditor from "./FriendRatingEditor";

import { useState, useEffect } from "react";
import { Dish, Restaurant } from "@/data/dishes";
import PersonalRecommendation from "@/components/PersonalRecommendation";
import StarRating from "./StarRating";
import RotatableImage from "./RotatableImage";
import WishFavoriteControls from "./WishFavoriteControls";
import type { MenuDraftDish } from "@/lib/menu-import";

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGE_DIMENSION = 1600;
const TARGET_IMAGE_SIZE_BYTES = 1200 * 1024;
interface AddDishModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddDish: (dish: Dish) => Promise<string | void> | string | void;
  onEditDish?: (dish: Dish) => Promise<string | void> | string | void;
  onSaveDishPreferences?: (dishId: string, preferences: {
    wishlisted: boolean;
    favorited: boolean;
    recommended: boolean;
  }) => Promise<void> | void;
  editingDish?: Dish | null;
  initialPreferences?: {
    myRating: number;
    wishlisted: boolean;
    favorited: boolean;
    recommended: boolean;
  };
  initialDraft?: MenuDraftDish | null;
  existingCategories: string[];
  existingTags: string[];
  existingRestaurants: Restaurant[];
}

interface YelpRestaurantMatch {
  provider?: "geoapify" | "yelp" | "google";
  id: string;
  name: string;
  address: string;
  cuisine: string;
  yelpUrl: string;
}

export default function AddDishModal({
  isOpen,
  onClose,
  onAddDish,
  onEditDish,
  onSaveDishPreferences,
  editingDish,
  initialPreferences,
  initialDraft,
  existingCategories,
  existingTags,
  existingRestaurants,
}: AddDishModalProps) {
  const [entryMode, setEntryMode] = useState<"review" | "wish">("review");
  const [name, setName] = useState("");
  const [friendProfiles,setFriendProfiles]=useState<{id:string;displayName:string;claimedUserId:string|null}[]>([]);
  const [friendProfileId,setFriendProfileId]=useState("");
  const [friendName,setFriendName]=useState("");
  const [friendRating,setFriendRating]=useState("");
  const [friendRecommends,setFriendRecommends]=useState(false);
  const [friendNotes,setFriendNotes]=useState("");
  useEffect(()=>{if(isOpen){setFriendRecommends(false);setFriendNotes("");setFriendProfileId("");setFriendName("");setFriendRating("");void fetch("/api/friends").then(r=>r.json()).then(p=>setFriendProfiles(p.profiles||[])).catch(()=>{});}},[isOpen]);
  const [restaurantId, setRestaurantId] = useState("");
  const [customRestaurant, setCustomRestaurant] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [rating, setRating] = useState(0);
  const [category, setCategory] = useState("");
  const [customCategory, setCustomCategory] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [customTag, setCustomTag] = useState("");
  const [useCustomRestaurant, setUseCustomRestaurant] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [imageError, setImageError] = useState("");
  const [imageProcessing, setImageProcessing] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [customRestaurantAddress, setCustomRestaurantAddress] = useState("");
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [searchCoords, setSearchCoords] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [yelpLoading, setYelpLoading] = useState(false);
  const [yelpError, setYelpError] = useState("");
  const [yelpMatches, setYelpMatches] = useState<YelpRestaurantMatch[]>([]);
  const [selectedYelpMatch, setSelectedYelpMatch] = useState<YelpRestaurantMatch | null>(
    null
  );
  const [wishlisted, setWishlisted] = useState(false);
  const [recommended, setRecommended] = useState(false);
  const [favorited, setFavorited] = useState(false);
  const [showRestaurantSuggestions, setShowRestaurantSuggestions] = useState(false);
  const selectedExistingRestaurant = restaurantId
    ? existingRestaurants.find((restaurant) => restaurant.id === restaurantId)
    : undefined;
  const restaurantQuery = useCustomRestaurant
    ? customRestaurant
    : selectedExistingRestaurant?.name || "";
  const filteredRestaurantSuggestions = restaurantQuery.trim()
    ? existingRestaurants
        .filter((restaurant) =>
          restaurant.name.toLowerCase().includes(restaurantQuery.trim().toLowerCase())
        )
        .slice(0, 6)
    : existingRestaurants.slice(0, 6);

  const readImageDimensions = (
    file: File
  ): Promise<{ width: number; height: number; image: HTMLImageElement }> => {
    return new Promise((resolve, reject) => {
      const objectUrl = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => {
        URL.revokeObjectURL(objectUrl);
        resolve({ width: image.width, height: image.height, image });
      };
      image.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("Could not load image."));
      };
      image.src = objectUrl;
    });
  };

  const compressAndResizeImage = async (file: File): Promise<File> => {
    if (!file.type.startsWith("image/")) return file;
    // Animated GIFs don't survive canvas round-tripping, so keep source.
    if (file.type === "image/gif") return file;

    const { width, height, image } = await readImageDimensions(file);
    const ratio = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(width, height));
    const targetWidth = Math.max(1, Math.round(width * ratio));
    const targetHeight = Math.max(1, Math.round(height * ratio));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Could not prepare image for upload.");
    }
    context.drawImage(image, 0, 0, targetWidth, targetHeight);

    let quality = 0.85;
    let outputBlob: Blob | null = null;
    while (quality >= 0.55) {
      // JPEG is widely supported and keeps payload small for photos.
      outputBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", quality)
      );
      if (!outputBlob) break;
      if (outputBlob.size <= TARGET_IMAGE_SIZE_BYTES) break;
      quality -= 0.1;
    }

    if (!outputBlob) {
      throw new Error("Could not compress image.");
    }

    const baseName = file.name.replace(/\.[^.]+$/, "");
    return new File([outputBlob], `${baseName}.jpg`, { type: "image/jpeg" });
  };

  const fileToDataUrl = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          resolve(reader.result);
        } else {
          reject(new Error("Could not read file."));
        }
      };
      reader.onerror = () => reject(new Error("Could not read file."));
      reader.readAsDataURL(file);
    });
  };

  const isEditing = !!editingDish;
  const entryLabel = entryMode === "wish" ? "Wish" : "Dish";
  const modalTitle = isEditing ? `Edit ${entryLabel}` : `Add ${entryLabel}`;
  const submitLabel = isEditing ? `Save ${entryLabel}` : `Add ${entryLabel}`;

  useEffect(() => {
    if (isOpen && !editingDish) {
      setEntryMode("review");
      setName(initialDraft?.name || "");
      setPrice(initialDraft?.price !== null && initialDraft?.price !== undefined ? String(initialDraft.price) : "");
      if (initialDraft?.category) {
        if (existingCategories.includes(initialDraft.category)) {
          setCategory(initialDraft.category);
          setCustomCategory("");
        } else {
          setCategory("__custom__");
          setCustomCategory(initialDraft.category);
        }
      }
      setDescription(initialDraft ? `Imported from menu: ${initialDraft.sourceLine}` : "");
      setWishlisted(initialPreferences?.wishlisted || false);
      setRecommended(initialPreferences?.recommended ?? false);
      setFavorited(initialPreferences?.favorited || false);
      setShowRestaurantSuggestions(false);
    }
    if (editingDish && isOpen) {
      setEntryMode("review");
      setName(editingDish.name);
      setDescription(editingDish.description);
      setPrice(editingDish.price?.toString() || "");
      setRating(initialPreferences?.myRating ?? 0);
      setTags(editingDish.tags);
      setImageUrl(editingDish.imageUrl || "");
      setImageError("");
      setCustomRestaurantAddress(editingDish.customRestaurantAddress || "");
      setLocationError("");
      setYelpError("");
      setYelpMatches([]);

      if (existingCategories.includes(editingDish.category)) {
        setCategory(editingDish.category);
        setCustomCategory("");
      } else {
        setCategory("__custom__");
        setCustomCategory(editingDish.category);
      }

      if (
        editingDish.restaurantId.startsWith("custom-") ||
        editingDish.restaurantId.startsWith("yelp-") || editingDish.restaurantId.startsWith("geoapify-") || editingDish.restaurantId.startsWith("google-")
      ) {
        setUseCustomRestaurant(true);
        const restaurantName =
          editingDish.customRestaurantName ||
          editingDish.restaurantId
            .replace("custom-", "")
            .split("-")
            .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
            .join(" ");
        setCustomRestaurant(restaurantName);
        setRestaurantId("");
        if (/^(yelp|geoapify|google)-/.test(editingDish.restaurantId)) {
          setSelectedYelpMatch({
            id: editingDish.restaurantId.replace(/^(yelp|geoapify|google)-/, ""),
            provider: editingDish.restaurantId.startsWith("google-") ? "google" : editingDish.restaurantId.startsWith("geoapify-") ? "geoapify" : "yelp",
            name: restaurantName,
            address: editingDish.customRestaurantAddress || "",
            cuisine: editingDish.customRestaurantCuisine || "Restaurant",
            yelpUrl: editingDish.yelpBusinessUrl || "",
          });
        } else {
          setSelectedYelpMatch(null);
        }
      } else {
        setUseCustomRestaurant(false);
        setRestaurantId(editingDish.restaurantId);
        setCustomRestaurant("");
        setSelectedYelpMatch(null);
      }
      setWishlisted(initialPreferences?.wishlisted || false);
      setRecommended(initialPreferences?.recommended ?? false);
      setFavorited(initialPreferences?.favorited || false);
      setShowRestaurantSuggestions(false);
    }
  }, [editingDish, existingCategories, initialDraft, initialPreferences, isOpen]);

  const resetForm = () => {
    setEntryMode("review");
    setName("");
    setRestaurantId("");
    setCustomRestaurant("");
    setDescription("");
    setPrice("");
    setRating(0);
    setCategory("");
    setCustomCategory("");
    setTags([]);
    setCustomTag("");
    setUseCustomRestaurant(false);
    setImageUrl("");
    setImageError("");
    setImageProcessing(false);
    setSubmitError("");
    setCustomRestaurantAddress("");
    setLocationError("");
    setLocationLoading(false);
    setSearchCoords(null);
    setYelpLoading(false);
    setYelpError("");
    setYelpMatches([]);
    setSelectedYelpMatch(null);
    setWishlisted(false);
    setRecommended(false);
    setFavorited(false);
    setShowRestaurantSuggestions(false);
  };

  const uploadImageToS3 = async (file: File): Promise<string | null> => {
    const presignResponse = await fetch("/api/uploads/presign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fileName: file.name,
        contentType: file.type,
        fileSize: file.size,
      }),
    });

    if (presignResponse.status === 501) {
      // S3 not configured on this deployment; caller can fallback to local preview storage.
      return null;
    }

    if (!presignResponse.ok) {
      const payload = await presignResponse.json().catch(() => ({}));
      throw new Error(payload.error || "Unable to prepare image upload.");
    }

    const { uploadUrl, fileUrl, debug } = await presignResponse.json();
    console.debug("[DishWisher] upload presign", {
      fileUrl,
      debug,
    });
    let uploadResponse: Response;
    try {
      uploadResponse = await fetch(uploadUrl, {
        method: "PUT",
        headers: {
          "Content-Type": file.type,
        },
        body: file,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      throw new Error(
        `Image upload could not reach S3 (${message}). Check bucket CORS AllowedOrigins for this app origin and ensure PUT is allowed.`
      );
    }

    if (!uploadResponse.ok) {
      const responseBody = await uploadResponse.text().catch(() => "");
      throw new Error(
        `Upload failed (${uploadResponse.status}). Check S3 bucket CORS and IAM PutObject permissions.${
          responseBody ? ` S3 response: ${responseBody.slice(0, 200)}` : ""
        }`
      );
    }

    console.debug("[DishWisher] upload complete", {
      status: uploadResponse.status,
      fileUrl,
    });
    return fileUrl as string;
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const sourceFile = e.target.files?.[0];
    if (!sourceFile) return;

    if (!sourceFile.type.startsWith("image/")) {
      setImageError("Please choose an image file.");
      e.target.value = "";
      return;
    }

    if (sourceFile.size > 20 * 1024 * 1024) {
      setImageError("Please choose an image under 20MB.");
      e.target.value = "";
      return;
    }

    setImageProcessing(true);
    setImageError("");
    try {
      const preparedFile = await compressAndResizeImage(sourceFile);
      if (preparedFile.size > MAX_IMAGE_SIZE_BYTES) {
        setImageError(
          "Image is still too large after compression. Try a smaller image."
        );
        e.target.value = "";
        return;
      }

      const s3Url = await uploadImageToS3(preparedFile);
      if (s3Url) {
        setImageUrl(s3Url);
        setImageError("");
      } else {
        const localDataUrl = await fileToDataUrl(preparedFile);
        setImageUrl(localDataUrl);
        setImageError(
          "Using local image storage fallback. Configure S3 for cloud uploads."
        );
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not upload image.";
      setImageError(message);
    } finally {
      setImageProcessing(false);
      e.target.value = "";
    }
  };

  const rotateImageNinetyDegrees = async (file: File): Promise<File> => {
    const { width, height, image } = await readImageDimensions(file);
    const canvas = document.createElement("canvas");
    canvas.width = height;
    canvas.height = width;
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Could not rotate image.");
    }
    context.translate(canvas.width / 2, canvas.height / 2);
    context.rotate((90 * Math.PI) / 180);
    context.drawImage(image, -width / 2, -height / 2, width, height);

    const rotatedBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.9)
    );
    if (!rotatedBlob) {
      throw new Error("Could not rotate image.");
    }
    return new File([rotatedBlob], "rotated.jpg", { type: "image/jpeg" });
  };

  const handlePersistRotateImage = async () => {
    if (!isEditing || !imageUrl) return;
    if (imageProcessing) return;
    try {
      setImageProcessing(true);
      setImageError("");
      const sourceUrl = imageUrl.startsWith("data:")
        ? imageUrl
        : `/api/uploads/source?url=${encodeURIComponent(imageUrl)}`;
      const sourceResponse = await fetch(sourceUrl);
      if (!sourceResponse.ok) {
        throw new Error("Could not load image for rotation.");
      }
      const sourceBlob = await sourceResponse.blob();
      const sourceFile = new File([sourceBlob], "source.jpg", {
        type: sourceBlob.type || "image/jpeg",
      });
      const rotated = await rotateImageNinetyDegrees(sourceFile);
      const preparedFile = await compressAndResizeImage(rotated);

      if (preparedFile.size > MAX_IMAGE_SIZE_BYTES) {
        throw new Error("Rotated image is too large. Try a smaller source image.");
      }

      const s3Url = await uploadImageToS3(preparedFile);
      if (s3Url) {
        setImageUrl(s3Url);
      } else {
        const localDataUrl = await fileToDataUrl(preparedFile);
        setImageUrl(localDataUrl);
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not rotate image.";
      setImageError(message);
    } finally {
      setImageProcessing(false);
    }
  };

  const getCurrentPosition = (
    options: PositionOptions
  ): Promise<GeolocationPosition> => {
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, options);
    });
  };

  const reverseGeocode = async (latitude: number, longitude: number): Promise<string> => {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`
    );
    if (!response.ok) {
      throw new Error("Reverse geocoding failed");
    }
    const data = await response.json();
    const address = data?.address || {};
    const city =
      address.city || address.town || address.village || address.county || "";
    const state = address.state || "";
    const country = address.country || "";
    const formatted = [city, state, country].filter(Boolean).join(", ");
    return (
      formatted ||
      data?.display_name ||
      `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`
    );
  };

  const locationErrorMessage = (error: GeolocationPositionError): string => {
    if (error.code === error.PERMISSION_DENIED) {
      return "Location permission was denied.";
    }
    if (error.code === error.TIMEOUT) {
      return "Location request timed out. Try again or enter location manually.";
    }
    return "Could not get your location. Check browser and OS location settings.";
  };

  const getBestEffortCoordinates = async (): Promise<{
    latitude: number;
    longitude: number;
  } | null> => {
    if (searchCoords) return searchCoords;
    if (!navigator.geolocation) return null;
    try {
      const position = await getCurrentPosition({
        enableHighAccuracy: false,
        timeout: 7000,
        maximumAge: 5 * 60 * 1000,
      });
      const coords = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };
      setSearchCoords(coords);
      return coords;
    } catch {
      return null;
    }
  };

  const searchYelpRestaurants = async () => {
    const [restaurantName, ...cityParts] = customRestaurant.trim().split(",");
    const query = restaurantName.trim();
    const city = cityParts.join(",").trim();
    if (query.length < 2) {
      setYelpError("Type at least 2 characters to search.");
      return;
    }

    setYelpLoading(true);
    setYelpError("");
    setYelpMatches([]);

    try {
      const location = customRestaurantAddress.trim();
      const searchCity = city || (!searchCoords ? location : "");
      const coords = searchCity ? null : await getBestEffortCoordinates();
      const params = new URLSearchParams({ q: query });
      if (searchCity) params.set("city", searchCity);
      if (coords) {
        params.set("lat", String(coords.latitude));
        params.set("lng", String(coords.longitude));
      }
      const response = await fetch(`/api/restaurants/search?${params.toString()}`);
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload.error || "Could not search restaurants right now.");
      }
      const matches = Array.isArray(payload.matches) ? payload.matches : [];
      setYelpMatches(matches);
      if (matches.length === 0) {
        setYelpError("No matching restaurants found. You can still enter manually.");
      }
    } catch (error) {
      setYelpError(
        error instanceof Error ? error.message : "Could not search restaurants right now."
      );
    } finally {
      setYelpLoading(false);
    }
  };

  const selectYelpMatch = (match: YelpRestaurantMatch) => {
    setSelectedYelpMatch(match);
    setCustomRestaurant(match.name);
    setCustomRestaurantAddress(match.address);
    setYelpError("");
  };

  const handleUseCurrentLocation = async () => {
    if (!navigator.geolocation) {
      setLocationError("Location is not supported in this browser.");
      return;
    }

    setLocationLoading(true);
    setLocationError("");
    try {
      let position: GeolocationPosition;
      try {
        // Fast path: allow cached or coarse location so this returns quickly.
        position = await getCurrentPosition({
          enableHighAccuracy: false,
          timeout: 8000,
          maximumAge: 5 * 60 * 1000,
        });
      } catch (firstError) {
        const typedFirstError = firstError as GeolocationPositionError;
        if (typedFirstError.code === typedFirstError.PERMISSION_DENIED) {
          setLocationError(locationErrorMessage(typedFirstError));
          return;
        }
        // Fallback: higher accuracy, longer timeout.
        position = await getCurrentPosition({
          enableHighAccuracy: true,
          timeout: 20000,
          maximumAge: 0,
        });
      }

      const { latitude, longitude } = position.coords;
      setSearchCoords({ latitude, longitude });
      try {
        const locationText = await reverseGeocode(latitude, longitude);
        setCustomRestaurantAddress(locationText);
      } catch {
        setCustomRestaurantAddress(`${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
        setLocationError("Location found, but place lookup failed. Coordinates were used.");
      }
    } catch (error) {
      setLocationError(locationErrorMessage(error as GeolocationPositionError));
    } finally {
      setLocationLoading(false);
    }
  };

  const handleRestaurantInputChange = (value: string) => {
    setShowRestaurantSuggestions(true);
    const normalizedValue = value.toLowerCase();
    const existingMatch = existingRestaurants.find(
      (restaurant) => restaurant.name.trim().toLowerCase() === normalizedValue
    );

    if (existingMatch) {
      setRestaurantId(existingMatch.id);
      setUseCustomRestaurant(false);
      setCustomRestaurant("");
      setCustomRestaurantAddress("");
      setYelpMatches([]);
      setYelpError("");
      setSelectedYelpMatch(null);
      setShowRestaurantSuggestions(false);
      return;
    }

    setRestaurantId("");
    setUseCustomRestaurant(true);
    setCustomRestaurant(value);
    setSelectedYelpMatch(null);
  };

  const selectExistingRestaurant = (id: string) => {
    const match = existingRestaurants.find((restaurant) => restaurant.id === id);
    if (!match) return;
    setRestaurantId(match.id);
    setUseCustomRestaurant(false);
    setCustomRestaurant("");
    setCustomRestaurantAddress("");
    setYelpMatches([]);
    setYelpError("");
    setSelectedYelpMatch(null);
    setShowRestaurantSuggestions(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");
    if (imageProcessing) {
      setImageError("Please wait for image processing to finish.");
      return;
    }

    const finalCategory =
      category === "__custom__"
        ? customCategory
        : category;
    const manualRestaurantId = `custom-${customRestaurant
      .toLowerCase()
      .replace(/\s+/g, "-")}`;
    const finalRestaurantId = useCustomRestaurant
      ? selectedYelpMatch
        ? `${selectedYelpMatch.provider || "yelp"}-${selectedYelpMatch.id}`
        : manualRestaurantId
      : restaurantId;

    const dish: Dish = {
      ...(!isEditing ? {friendProfileId,friendName,friendRecommends,friendNotes,friendRating:friendRating===""?null:Number(friendRating)} : {}),
      id: isEditing ? editingDish.id : `user-${Date.now()}`,
      name: name.trim(),
      restaurantId: finalRestaurantId,
      customRestaurantName: useCustomRestaurant ? customRestaurant.trim() : undefined,
      customRestaurantAddress: useCustomRestaurant
        ? customRestaurantAddress.trim() || undefined
        : undefined,
      customRestaurantCuisine: selectedYelpMatch?.cuisine || undefined,
      yelpBusinessUrl: selectedYelpMatch?.yelpUrl || undefined,
      description: description.trim(),
      price: entryMode === "wish" ? null : price ? parseFloat(price) : null,
      rating: entryMode === "wish" ? 0 : rating,
      reviewCount: isEditing ? editingDish.reviewCount : 1,
      category: finalCategory,
      imageUrl: entryMode === "wish" ? undefined : imageUrl.trim() || undefined,
      tags: entryMode === "wish" ? [] : tags,
    };

    try {
      const savedDishId =
        (isEditing && onEditDish
          ? await Promise.resolve(onEditDish(dish))
          : await Promise.resolve(onAddDish(dish))) || dish.id;

      if (onSaveDishPreferences) {
        await Promise.resolve(
          onSaveDishPreferences(savedDishId, {
            wishlisted: entryMode === "wish" || wishlisted,
            favorited,
            recommended: entryMode === "review" && recommended,
          })
        );
      }
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "Could not save dish. Please try again."
      );
      return;
    }
    resetForm();
    onClose();
  };

  const toggleTag = (tag: string) => {
    if (tags.includes(tag)) {
      setTags(tags.filter((t) => t !== tag));
    } else {
      setTags([...tags, tag]);
    }
  };

  const addCustomTag = () => {
    const trimmedTag = customTag.trim().toLowerCase();
    if (trimmedTag && !tags.includes(trimmedTag)) {
      setTags([...tags, trimmedTag]);
      setCustomTag("");
    }
  };

  const removeTag = (tag: string) => {
    setTags(tags.filter((t) => t !== tag));
  };

  if (!isOpen) return null;

  const isValid =
    entryMode === "wish"
      ? Boolean(
          name.trim() &&
            (restaurantId || (useCustomRestaurant && customRestaurant.trim())) &&
            !imageProcessing
        )
      : Boolean(
          name.trim() &&
            (restaurantId || (useCustomRestaurant && customRestaurant.trim())) &&
            !imageProcessing
        );

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-2 sm:p-4">
      <div className="panel-card rounded-3xl max-w-lg w-full max-h-[calc(100dvh-1rem)] sm:max-h-[90dvh] overflow-y-auto overscroll-contain">
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-[#0f766e] via-[#14b8a6] to-[#99f6e4] px-4 py-3 sm:px-6 sm:py-5 flex items-center justify-between rounded-t-3xl z-10">
          <h2 className="text-xl font-bold text-white accent-text-shadow">
            {modalTitle}
          </h2>
          <button
            onClick={() => {
              resetForm();
              onClose();
            }}
            className="p-2 bg-white/20 hover:bg-white/30 rounded-full transition-colors text-white"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-6">
          {!isEditing && (
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="block text-sm font-semibold text-[#3e2723] mb-2">Have you tried it?</p>
                <div className="inline-flex max-w-full rounded-2xl border-2 border-[#e7e5e4] bg-[#f7f7f5] p-1 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setEntryMode("review")}
                    className={`px-3 py-2 text-sm font-semibold rounded-xl transition-colors whitespace-nowrap sm:px-4 ${
                      entryMode === "review"
                        ? "bg-white text-[#0f766e] shadow-sm"
                        : "text-[#5b463f] hover:text-[#3e2723]"
                    }`}
                  >
                    Already tried
                  </button>
                  <button
                    type="button"
                    onClick={() => setEntryMode("wish")}
                    className={`px-3 py-2 text-sm font-semibold rounded-xl transition-colors whitespace-nowrap sm:px-4 ${
                      entryMode === "wish"
                        ? "bg-white text-[#0f766e] shadow-sm"
                        : "text-[#5b463f] hover:text-[#3e2723]"
                    }`}
                  >
                    Want to try
                  </button>
                </div>
              </div>
              <WishFavoriteControls
                wishlisted={wishlisted}
                favorited={favorited}
                onToggleWishlist={() => setWishlisted((prev) => !prev)}
                onToggleFavorite={() => setFavorited((prev) => !prev)}
                className="shrink-0"
              />
            </div>
          )}

          {isEditing && (
            <div className="flex justify-end -mt-1 mb-1">
              <WishFavoriteControls
                wishlisted={wishlisted}
                favorited={favorited}
                onToggleWishlist={() => setWishlisted((prev) => !prev)}
                onToggleFavorite={() => setFavorited((prev) => !prev)}
                className="shrink-0"
              />
            </div>
          )}

          {/* Dish Name */}
          <div>
            <label
              htmlFor="dish-name"
              className="block text-sm font-semibold text-[#3e2723] mb-2"
            >
              Dish Name <span className="text-[#b91c1c]">*</span>
            </label>
            <input
              id="dish-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={
                entryMode === "wish" ? "What do you want to eat or try?" : "What did you eat?"
              }
              className="w-full px-4 py-3.5 bg-white border-2 border-[#e7e5e4] rounded-2xl focus:border-[#14b8a6] focus:ring-4 focus:ring-[#14b8a6]/20 outline-none transition-all text-[#3e2723] placeholder:text-[#a8a29e]"
              required
            />
          </div>

          {/* Restaurant */}
          <div>
            <label className="block text-sm font-semibold text-[#3e2723] mb-2">
              Restaurant <span className="text-[#b91c1c]">*</span>
            </label>
            <input
              type="text"
              value={restaurantQuery}
              onChange={(e) => handleRestaurantInputChange(e.target.value)}
              onFocus={() => setShowRestaurantSuggestions(true)}
              placeholder="Pick an existing spot or type a new one"
              className="w-full px-4 py-3.5 bg-white border-2 border-[#e7e5e4] rounded-2xl focus:border-[#14b8a6] focus:ring-4 focus:ring-[#14b8a6]/20 outline-none transition-all text-[#3e2723] placeholder:text-[#a8a29e]"
              required
            />
            {showRestaurantSuggestions && filteredRestaurantSuggestions.length > 0 && (
              <div className="mt-2 overflow-hidden rounded-xl border border-[#e7e5e4] bg-white shadow-sm">
                {filteredRestaurantSuggestions.map((restaurant) => (
                  <button
                    key={restaurant.id}
                    type="button"
                    onClick={() => selectExistingRestaurant(restaurant.id)}
                    className="block w-full border-b border-[#f0efed] px-4 py-2.5 text-left last:border-b-0 hover:bg-[#f7f7f5]"
                  >
                    <p className="text-sm font-semibold text-[#2d1f1a]">
                      {restaurantLabel(restaurant,existingRestaurants)}
                    </p>
                    <p className="text-xs text-[#5b463f]">
                      {[restaurant.cuisine, restaurant.address].filter(Boolean).join(" • ")}
                    </p>
                  </button>
                ))}
              </div>
            )}
            <p className="mt-2 text-xs text-[#78716c]">
              Start typing to use an existing spot or enter a new place.
            </p>
            {useCustomRestaurant && customRestaurant.trim() ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={searchYelpRestaurants}
                    disabled={yelpLoading || locationLoading}
                    className="px-3.5 py-2 text-xs font-semibold rounded-md border border-[#d6d3d1] text-[#3e2723] hover:bg-[#f7f7f5] disabled:opacity-60"
                  >
                    {yelpLoading ? "Searching..." : "Find Restaurant"}
                  </button>
                  <span className="text-xs text-[#78716c]">
                    {searchCoords ? "Searching near your current location." : customRestaurantAddress.trim() ? "Searching using the location below." : "Uses your current location when available."} For distant restaurants, enter name, city, country.
                  </span>
                </div>
                {selectedYelpMatch && (
                  <div className="text-xs text-[#0f766e] bg-[#ecfeff] border border-[#99f6e4] rounded-md px-3 py-2">
                    Matched to {selectedYelpMatch.provider === "google" ? "Google Maps" : selectedYelpMatch.provider === "geoapify" ? "Geoapify" : "Yelp"} listing: {selectedYelpMatch.name}
                    {selectedYelpMatch.yelpUrl && (
                      <>
                        {" "}
                        •{" "}
                        <a
                          href={selectedYelpMatch.yelpUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="underline hover:text-[#0b5f58]"
                        >
                          View on Yelp
                        </a>
                      </>
                    )}
                  </div>
                )}
                {yelpMatches.length > 0 && (
                  <div className="rounded-xl border border-[#e7e5e4] bg-white overflow-hidden">
                    {yelpMatches.map((match) => (
                      <button
                        key={match.id}
                        type="button"
                        onClick={() => selectYelpMatch(match)}
                        className="w-full text-left px-3 py-2.5 border-b last:border-b-0 border-[#f0efed] hover:bg-[#f7f7f5]"
                      >
                        <p className="text-sm font-semibold text-[#2d1f1a]">{restaurantLabel(match,yelpMatches)}</p>
                        <p className="text-xs text-[#5b463f]">{match.address}</p>
                      </button>
                    ))}
                    <div className="px-3 py-2 text-[11px] text-[#78716c] bg-[#fafaf9] border-t border-[#f0efed]">
                      Powered by{" "}
                      <a
                        href={yelpMatches[0]?.provider === "google" ? "https://maps.google.com" : "https://www.geoapify.com"}
                        target="_blank"
                        rel="noreferrer"
                        className="underline hover:text-[#5b463f]"
                      >
                        {yelpMatches[0]?.provider === "google" ? "Google Maps" : "Geoapify"}
                      </a>
                      {yelpMatches[0]?.provider !== "google" && " · © OpenStreetMap contributors"}
                    </div>
                  </div>
                )}
                {yelpError && (
                  <p className="text-xs text-[#b91c1c]">{yelpError}</p>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleUseCurrentLocation}
                    disabled={locationLoading}
                    className="px-3.5 py-2 text-xs font-semibold rounded-md border border-[#d6d3d1] text-[#3e2723] hover:bg-[#f7f7f5] disabled:opacity-60"
                  >
                    {locationLoading ? "Locating..." : "Use Current Location"}
                  </button>
                  {locationError && (
                    <span className="text-xs text-[#b91c1c]">{locationError}</span>
                  )}
                </div>
                <input
                  type="text"
                  value={customRestaurantAddress}
                  onChange={(e) => { setCustomRestaurantAddress(e.target.value); setSearchCoords(null); }}
                  placeholder="Location (optional)"
                  className="w-full px-4 py-3.5 bg-white border-2 border-[#e7e5e4] rounded-2xl focus:border-[#14b8a6] focus:ring-4 focus:ring-[#14b8a6]/20 outline-none transition-all text-[#3e2723] placeholder:text-[#a8a29e]"
                />
              </div>
            ) : null}
          </div>

          {entryMode === "review" && (
            <>
              <div>
                <label className="block text-sm font-semibold text-[#3e2723] mb-2">
                  Your Rating <span className="text-xs font-normal text-[#78716c]">(optional)</span>
                </label>
                <div className="pt-1">
                  <StarRating
                    rating={rating}
                    size="lg"
                    interactive
                    onRatingChange={setRating}
                    allowClear
                  />
                  <button type="button" aria-pressed={rating === 0} onClick={() => setRating(0)} className={`mt-2 min-h-11 px-3 rounded-lg text-sm border ${rating === 0 ? "bg-[#ccfbf1] text-[#0f766e]" : "text-[#5b463f]"}`}>Not yet rated</button>
                  <PersonalRecommendation rating={rating} recommended={recommended} onChange={setRecommended} />
                </div>
              </div>

            </>
          )}

          {entryMode === "wish" && <p className="text-sm text-[#78716c]">Not yet rated</p>}
          <details open={isEditing || Boolean(initialDraft) || undefined} onInvalid={e=>{e.currentTarget.open=true;}} className="rounded-xl border border-[#e7e5e4] p-3"><summary className="cursor-pointer font-semibold text-sm text-[#0f766e]">More details (optional)</summary><div className="mt-3 space-y-3">          <div>
            <label className="block text-sm font-semibold text-[#3e2723] mb-2">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-4 py-3.5 bg-white border-2 border-[#e7e5e4] rounded-2xl focus:border-[#14b8a6] focus:ring-4 focus:ring-[#14b8a6]/20 outline-none transition-all text-[#3e2723] cursor-pointer"
            >
              <option value="">What type of dish is this?</option>
              {existingCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
              <option value="__custom__">+ Add New Category</option>
            </select>
            {category === "__custom__" && (
              <input
                type="text"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                placeholder="Create your own category"
                className="w-full mt-3 px-4 py-3.5 bg-white border-2 border-[#e7e5e4] rounded-2xl focus:border-[#14b8a6] focus:ring-4 focus:ring-[#14b8a6]/20 outline-none transition-all text-[#3e2723] placeholder:text-[#a8a29e]"
              />
            )}
          </div>

          {entryMode === "review" && (
            <>
              {/* Description */}
              <div>
                <label
                  htmlFor="description"
                  className="block text-sm font-semibold text-[#3e2723] mb-2"
                >
                  Description
                </label>
                <textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Tell us about this dish..."
                  rows={2}
                  className="w-full px-4 py-3.5 bg-white border-2 border-[#e7e5e4] rounded-2xl focus:border-[#14b8a6] focus:ring-4 focus:ring-[#14b8a6]/20 outline-none transition-all text-[#3e2723] placeholder:text-[#a8a29e] resize-none"
                />
              </div>

              {/* Photo */}
              <div>
                <label className="block text-sm font-semibold text-[#3e2723] mb-2">
                  Photo
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { id: "imageUpload", label: "Photo Library", detail: "Choose an existing photo", camera: false },
                    { id: "cameraUpload", label: "Take Photo", detail: "Open your camera", camera: true },
                  ].map((option) => (
                    <div key={option.id} className="relative">
                      <input
                        id={option.id}
                        type="file"
                        accept="image/*"
                        capture={option.camera ? "environment" : undefined}
                        onChange={handleImageUpload}
                        disabled={imageProcessing}
                        className="peer sr-only"
                        aria-label={option.label}
                      />
                      <label
                        htmlFor={option.id}
                        className="flex h-full cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-[#e7e5e4] bg-white px-3 py-3 text-center text-[#0f766e] hover:bg-[#f0fdfa] peer-focus-visible:ring-4 peer-focus-visible:ring-[#14b8a6]/20 peer-disabled:pointer-events-none peer-disabled:opacity-50"
                      >
                        <span className="text-sm font-semibold">{option.label}</span>
                        <span className="text-xs text-[#5b463f]">{option.detail}</span>
                      </label>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-[#5b463f] mt-2" role="status">
                  {imageProcessing ? "Processing image..." : "Images are auto-compressed up to 5MB."}
                </p>
                {imageError && (
                  <p className="text-xs text-[#b91c1c] mt-2">{imageError}</p>
                )}
                {imageUrl && (
                  <div className="mt-3 relative">
                    <div className="aspect-video rounded-2xl overflow-hidden bg-[#f7f7f5] border-2 border-[#e7e5e4]">
                      <RotatableImage
                        key={isEditing && editingDish ? `modal:${editingDish.id}` : "modal:new"}
                        src={imageUrl}
                        alt="Preview"
                        className="w-full h-full object-cover"
                        storageKey={isEditing && editingDish ? `modal:${editingDish.id}` : "modal:new"}
                        allowRotate={isEditing}
                        onRotate={handlePersistRotateImage}
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = "none";
                        }}
                      />
                    </div>
                    <p className="text-xs text-[#5b463f] mt-1.5 text-center">
                      {imageProcessing ? "Processing image..." : "Preview"}
                    </p>
                    <button
                      type="button"
                      onClick={() => setImageUrl("")}
                      className="mt-2 mx-auto block text-xs text-[#0f766e] hover:text-[#0b5f58] font-semibold"
                    >
                      Remove photo
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label
                  htmlFor="price"
                  className="block text-sm font-semibold text-[#3e2723] mb-2"
                >
                  Price
                </label>
                <input
                  id="price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="$0.00"
                  className="w-full px-4 py-3.5 bg-white border-2 border-[#e7e5e4] rounded-2xl focus:border-[#14b8a6] focus:ring-4 focus:ring-[#14b8a6]/20 outline-none transition-all text-[#3e2723] placeholder:text-[#a8a29e]"
                />
              </div>

              {/* Tags */}
              <div>
                <label className="block text-sm font-semibold text-[#3e2723] mb-3">
                  Tags
                </label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {existingTags.slice(0, 15).map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={`px-3 py-1.5 text-xs rounded-full font-medium transition-all duration-200 ${
                        tags.includes(tag)
                          ? "bg-gradient-to-r from-[#0f766e] to-[#14b8a6] text-white shadow-md scale-105"
                          : "bg-[#f7f7f5] text-[#5b463f] hover:bg-[#e7e5e4] border border-[#e7e5e4]"
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customTag}
                    onChange={(e) => setCustomTag(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addCustomTag();
                      }
                    }}
                    placeholder="Add your own tag..."
                    className="min-w-0 flex-1 px-4 py-2.5 bg-white border-2 border-[#e7e5e4] rounded-xl focus:border-[#14b8a6] focus:ring-4 focus:ring-[#14b8a6]/20 outline-none transition-all text-[#3e2723] placeholder:text-[#a8a29e] text-sm"
                  />
                  <button
                    type="button"
                    onClick={addCustomTag}
                    className="px-4 py-2.5 bg-[#f7f7f5] text-[#5b463f] rounded-xl hover:bg-[#e7e5e4] transition-colors text-sm font-semibold"
                  >
                    Add
                  </button>
                </div>
                {tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs bg-[#f0fdfa] text-[#0f766e] rounded-full border border-[#99f6e4] font-medium"
                      >
                        {tag}
                        <button
                          type="button"
                          onClick={() => removeTag(tag)}
                          className="hover:text-[#b91c1c] transition-colors"
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

</div></details>
          <details open={isEditing || undefined} className="rounded-xl border border-[#e7e5e4] p-3"><summary className="cursor-pointer font-semibold text-sm text-[#0f766e]">Friend opinion (optional)</summary><div className="mt-3 space-y-3">          {isEditing&&editingDish&&<FriendRatingEditor key={editingDish.id} dishId={editingDish.id}/>}
          {!isEditing&&<div className="space-y-2"><label className="block text-sm">Friend<select className="block w-full border rounded p-2" value={friendProfileId} onChange={e=>{setFriendProfileId(e.target.value);setFriendName("");setFriendRating("");setFriendRecommends(false);setFriendNotes("");}}><option value="">None or new friend</option>{friendProfiles.filter(p=>!p.claimedUserId).map(p=><option key={p.id} value={p.id}>{p.displayName}</option>)}</select></label>{!friendProfileId&&<label className="block text-sm">New friend name<input className="block w-full border rounded p-2" value={friendName} onChange={e=>{setFriendName(e.target.value);if(!e.target.value.trim())setFriendRating("");}}/></label>}{(friendProfileId||friendName.trim())&&<><label className="flex gap-2 text-sm"><input type="checkbox" checked={friendRecommends} onChange={e=>setFriendRecommends(e.target.checked)}/>Recommends this dish</label><label className="block text-sm">Their notes (optional)<textarea className="block w-full border rounded p-2" value={friendNotes} onChange={e=>setFriendNotes(e.target.value)}/></label><label className="block text-sm">Friend rating<select className="block w-full border rounded p-2" value={friendRating} onChange={e=>setFriendRating(e.target.value)}><option value="">Rating not provided</option>{[1,2,3,4,5].map(n=><option key={n}>{n}</option>)}</select></label></>}</div>}
</div></details>
          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => {
                resetForm();
                onClose();
              }}
              className="flex-1 px-4 py-3.5 bg-[#f7f7f5] text-[#5b463f] rounded-xl hover:bg-[#e7e5e4] transition-colors font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isValid}
              className="flex-1 px-4 py-3.5 primary-btn rounded-xl font-semibold disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
            >
              {submitLabel}
            </button>
          </div>
          {submitError && (
            <p className="text-sm text-[#b91c1c]">{submitError}</p>
          )}
        </form>
      </div>
    </div>
  );
}
