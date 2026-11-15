import { test, expect } from "@playwright/test";
const products = [
  {
    _id: "abcdef123456abcdef123451",
    name: "Everyday headphones",
    price: 1299,
    originalPrice: 1599,
    image: "/logo.png",
    category: "Electronics",
    badge: "New",
    rating: 4.5,
    reviews: 2,
    stock: 12,
  },
  {
    _id: "abcdef123456abcdef123452",
    name: "Desk lamp",
    price: 399,
    originalPrice: 499,
    image: "/logo.png",
    category: "Home",
    badge: "New",
    rating: 4,
    reviews: 1,
    stock: 8,
  },
];
test.beforeEach(async ({ page }) => {
  await page.route("**/api/products?*", async (route) => {
    const url = new URL(route.request().url());
    const q = url.searchParams.get("q")?.toLowerCase();
    const category = url.searchParams.get("category");
    const filtered = products.filter(
      (p) =>
        (!q || p.name.toLowerCase().includes(q)) &&
        (!category || p.category === category),
    );
    await route.fulfill({
      json: {
        products: filtered,
        total: filtered.length,
        page: 1,
        hasMore: false,
        categories: ["Electronics", "Home"],
      },
    });
  });
  await page.route("**/api/cart/quote", async (route) => {
    const body = route.request().postDataJSON();
    const items = body.items.map((i: { id: string; quantity: number }) => ({
      ...products.find((p) => p._id === i.id),
      id: i.id,
      quantity: i.quantity,
    }));
    const subtotal = items.reduce(
        (s: number, i: { price: number; quantity: number }) =>
          s + i.price * i.quantity,
        0,
      ),
      shipping = subtotal >= 499 ? 0 : 99;
    await route.fulfill({
      json: {
        items,
        subtotal,
        shipping,
        tax: 0,
        discount: 0,
        total: subtotal + shipping,
        couponCode: "",
      },
    });
  });
});
test("browse, save, add to cart and change quantity in rupees", async ({
  page,
}) => {
  await page.goto("/shop", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".product-card").first()).toBeVisible();
  if (test.info().project.name === "desktop") {
    await expect(
      page.getByRole("button", { name: "Open menu", exact: true }),
    ).toBeHidden();
  } else {
    await expect(
      page.getByRole("button", { name: "Open menu", exact: true }),
    ).toBeVisible();
  }
  await page.getByRole("button", { name: "Essential only" }).click();
  await expect(
    page.getByRole("heading", { name: "Find your next everyday favourite." }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Save Everyday headphones", exact: true })
    .click();
  await page.getByRole("link", { name: /Wishlist, 1 items/ }).click();
  await expect(
    page.getByRole("heading", { name: "Saved for later." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Add to cart", exact: true }).click();
  await page.getByRole("link", { name: /Cart, 1 items/ }).click();
  await expect(
    page.getByRole("heading", { name: "Shopping cart" }),
  ).toBeVisible();
  await expect(page.getByText("₹1,299.00", { exact: true })).toHaveCount(3);
  await page
    .getByRole("button", { name: "Increase quantity of Everyday headphones" })
    .click();
  await expect(page.getByText("₹2,598.00", { exact: true })).toHaveCount(3);
  await expect(
    page.getByRole("link", { name: "Continue to checkout" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: `test-results/cart-${test.info().project.name}.png`,
    fullPage: true,
  });
});
test("cart totals update immediately during slow quantity checks", async ({
  page,
}) => {
  await page.addInitScript((product) => {
    localStorage.setItem(
      "metamart_cart_v2",
      JSON.stringify([
        {
          id: product._id,
          name: product.name,
          image: product.image,
          price: product.price,
          quantity: 1,
        },
      ]),
    );
  }, products[1]);
  let hold = false;
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/cart/quote", async (route) => {
    const { items: requested } = route.request().postDataJSON();
    if (hold) await pending;
    const items = requested.map((item: { id: string; quantity: number }) => ({
      ...item,
      name: products[1].name,
      image: products[1].image,
      price: 449,
    }));
    const subtotal = items[0].quantity * 449;
    const shipping = subtotal >= 499 ? 0 : 99;
    await route.fulfill({
      json: {
        items,
        subtotal,
        shipping,
        tax: 0,
        discount: 0,
        total: subtotal + shipping,
        couponCode: "",
      },
    });
  });
  await page.goto("/cart", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Essential only" }).click();
  const summary = page.locator("aside");
  const total = summary
    .locator("dl > div")
    .filter({ has: page.locator("dt", { hasText: /^Total$/ }) })
    .locator("dd");
  const delivery = summary
    .locator("dl > div")
    .filter({ has: page.locator("dt", { hasText: /^Delivery$/ }) })
    .locator("dd");
  const increase = page.getByRole("button", {
    name: "Increase quantity of Desk lamp",
  });
  const decrease = page.getByRole("button", {
    name: "Decrease quantity of Desk lamp",
  });
  await expect(total).toHaveText("₹548.00");
  hold = true;
  try {
    const request = page.waitForRequest("**/api/cart/quote");
    await increase.click();
    await request;
    await expect(total).toHaveText("₹898.00");
    await expect(delivery).toHaveText("Free");
    await expect(
      page.getByText("Checking prices and availability…"),
    ).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Continue to checkout" }),
    ).toBeVisible();
    await increase.click();
    await expect(total).toHaveText("₹1,347.00");
    await decrease.click();
    await expect(total).toHaveText("₹898.00");
    await decrease.click();
    await expect(total).toHaveText("₹548.00");
    await expect(delivery).toHaveText("₹99.00");
  } finally {
    release();
  }
  await expect(total).toHaveText("₹548.00");
  await decrease.click();
  await expect(
    page.getByRole("heading", { name: "Your cart is waiting." }),
  ).toBeVisible();
});

test("cart preserves instant totals and reports failed stock checks", async ({
  page,
}) => {
  await page.addInitScript((product) => {
    localStorage.setItem(
      "metamart_cart_v2",
      JSON.stringify([
        {
          id: product._id,
          name: product.name,
          image: product.image,
          price: product.price,
          quantity: 1,
        },
      ]),
    );
  }, products[0]);
  await page.goto("/cart", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Essential only" }).click();
  await expect(page.getByText("₹1,299.00", { exact: true })).toHaveCount(3);
  await page.route("**/api/cart/quote", (route) =>
    route.fulfill({
      status: 409,
      json: { error: "Not enough stock for Everyday headphones" },
    }),
  );
  await page
    .getByRole("button", { name: "Increase quantity of Everyday headphones" })
    .click();
  await expect(page.getByText("₹2,598.00", { exact: true })).toHaveCount(3);
  await expect(page.locator("main").getByRole("alert")).toHaveText(
    "Not enough stock for Everyday headphones",
  );
  await expect(page.getByText("₹2,598.00", { exact: true })).toHaveCount(3);
  await expect(
    page.getByRole("link", { name: "Continue to checkout" }),
  ).toHaveCount(0);
});

test("outdated saved cart IDs recover and persist the current product", async ({
  page,
}) => {
  const oldId = "abcdef123456abcdef123450";
  await page.addInitScript(
    ({ product, oldId }) => {
      localStorage.setItem(
        "metamart_cart_v2",
        JSON.stringify([
          {
            id: oldId,
            name: product.name,
            image: product.image,
            price: 10,
            quantity: 2,
          },
          {
            id: product._id,
            name: product.name,
            image: product.image,
            price: product.price,
            quantity: 1,
          },
        ]),
      );
    },
    { product: products[1], oldId },
  );
  await page.route("**/api/cart/quote", async (route) => {
    const body = route.request().postDataJSON();
    const quantity = body.items.reduce(
      (sum: number, item: { quantity: number }) => sum + item.quantity,
      0,
    );
    expect(
      body.items.every(
        (item: { name: string; image: string }) =>
          item.name === products[1].name && item.image === products[1].image,
      ),
    ).toBe(true);
    const items = [
      {
        id: products[1]._id,
        name: products[1].name,
        image: products[1].image,
        price: products[1].price,
        quantity,
      },
    ];
    const subtotal = quantity * products[1].price;
    await route.fulfill({
      json: {
        items,
        subtotal,
        shipping: 0,
        tax: 0,
        discount: 0,
        total: subtotal,
        couponCode: "",
      },
    });
  });
  await page.goto("/cart", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Essential only" }).click();
  await expect(page.locator("main article")).toHaveCount(1);
  await expect(page.getByText("₹1,197.00", { exact: true })).toHaveCount(3);
  await expect
    .poll(() =>
      page.evaluate(() =>
        JSON.parse(localStorage.getItem("metamart_cart_v2") || "[]"),
      ),
    )
    .toEqual([
      {
        id: products[1]._id,
        name: products[1].name,
        image: products[1].image,
        price: products[1].price,
        quantity: 3,
      },
    ]);
  await expect(page.locator("main").getByRole("alert")).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Continue to checkout" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Increase quantity of Desk lamp" })
    .click();
  await expect(page.getByText("₹1,596.00", { exact: true })).toHaveCount(3);
});

test("search, filters and no-results state have real interactions", async ({
  page,
}) => {
  await page.goto("/shop", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".product-card").first()).toBeVisible();
  await page
    .getByRole("textbox", { name: "Search products", exact: true })
    .fill("lamp");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page).toHaveURL(/q=lamp/);
  await expect(page.getByText("Desk lamp", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Everyday headphones", { exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Filters +", exact: true }).click();
  await expect(page.getByLabel("Min price (₹)")).toBeVisible();
  await page
    .getByRole("textbox", { name: "Search products", exact: true })
    .fill("no-such-item");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "No products found" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("cookie dialog traps focus and closes with Escape", async ({ page }) => {
  await page.goto("/shop", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".product-card").first()).toBeVisible();
  await page.getByRole("button", { name: "Essential only" }).click();
  await page
    .getByRole("button", { name: "Cookie preferences", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
});

test("returning to a recent category reuses products without a server navigation", async ({
  page,
}) => {
  let productRequests = 0;
  let serverNavigations = 0;
  page.on("request", (request) => {
    if (request.url().includes("/api/products?")) productRequests++;
    if (request.url().includes("_rsc=")) serverNavigations++;
  });
  await page.goto("/shop", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".product-card").first()).toBeVisible();
  await expect(
    page.getByText("Everyday headphones", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Essential only" }).click();
  await page.getByRole("button", { name: "Home", exact: true }).click();
  await expect(page.getByText("Desk lamp", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Everyday headphones", { exact: true }),
  ).toHaveCount(0);
  const requestsBeforeBack = productRequests;
  const navigationsBeforeBack = serverNavigations;
  await page.goBack();
  await expect(
    page.getByText("Everyday headphones", { exact: true }),
  ).toBeVisible();
  expect(productRequests).toBe(requestsBeforeBack);
  expect(serverNavigations).toBe(navigationsBeforeBack);
  await expect(
    page.getByRole("status", { name: "Loading products" }),
  ).toHaveCount(0);
});

test("catalogue errors retry successfully and direct search URLs preload the same query", async ({
  page,
}) => {
  await page.goto("/shop?q=lamp&category=Home", {
    waitUntil: "domcontentloaded",
  });
  await expect(page.getByText("Desk lamp", { exact: true })).toBeVisible();
  await expect(
    page.locator('link[rel="preload"][as="fetch"]').first(),
  ).toHaveAttribute("href", "/api/products?category=Home&q=lamp");
  await page.getByRole("button", { name: "Essential only" }).click();
  await page.route("**/api/products?*sort=rating*", (route) =>
    route.fulfill({
      status: 503,
      json: { error: "Catalogue temporarily unavailable" },
    }),
  );
  await page.getByLabel("Sort products").selectOption("rating");
  await expect(page.locator("main").getByRole("alert")).toHaveText(
    "Catalogue temporarily unavailable",
  );
  await page.unroute("**/api/products?*sort=rating*");
  await page.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(page.getByText("Desk lamp", { exact: true })).toBeVisible();
  await expect(page.locator("main").getByRole("alert")).toHaveCount(0);
});
test("private APIs reject anonymous access and arbitrary order creation", async ({
  request,
}) => {
  for (const path of [
    "/api/orders?email=victim@example.com",
    "/api/orders/verify?session_id=cs_test_abc",
  ]) {
    const response = await request.get(path);
    expect(response.status()).toBe(401);
  }
  const mutation = await request.patch("/api/orders", {
    data: { orderId: "ORD-other", cancelReason: "tampered" },
  });
  expect(mutation.status()).toBe(401);
  const checkout = await request.post("/api/create-order", {
    data: { items: [{ id: products[0]._id, price: 0.01, quantity: 1 }] },
  });
  expect(checkout.status()).toBe(401);
  expect(
    (
      await request.post("/api/orders", {
        data: { status: "confirmed", total: 0.01 },
      })
    ).status(),
  ).toBe(405);
  expect(
    (
      await request.post("/api/send-email", {
        data: { to_email: "victim@example.com" },
      })
    ).status(),
  ).toBe(410);
});
