/**
 * The ONLY entry point the UI uses to get shop data.
 * To move from Google Sheets to a database later, re-implement these functions;
 * no page or component needs to change.
 */
import "server-only";

export { getProducts, getProduct, getCartProducts } from "./products";
export { getBanners } from "./banners";
export { getSettings } from "./settings";
export { REVALIDATE_SECONDS, DataError, isSampleMode } from "./source";
