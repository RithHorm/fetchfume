# src/server (reserved)

Empty in v1. This is where server-only code for **ABA PayWay** goes later, for example:

```
src/server/payway/
  client.ts      // import "server-only"; signs requests with the PayWay API key (env var, never NEXT_PUBLIC_)
  checkout.ts    // recalculates the order with src/lib/pricing.ts + fresh data from src/data
  callback.ts    // verifies PayWay's payment notification signature
```

Rules for that work:

1. Every file starts with `import "server-only";`.
2. The browser sends only `{ id, size, qty }` lines + customer details. The server reloads products
   with `getCartProducts()` / `getSettings()` from `src/data` and calls `priceCart()` from
   `src/lib/pricing.ts`. **Never trust a price or total sent by the browser.**
3. PayWay credentials live in Vercel environment variables without the `NEXT_PUBLIC_` prefix.
4. Exposing it needs a Route Handler or Server Action (not used in v1), plus a CSP update for
   PayWay's checkout domain if it uses a hosted page or iframe.
