import { prisma } from "../src/lib/prisma/client";
import { trackEvent, getAnalyticsSummary } from "../src/lib/actions/analytics";

async function main() {
  console.log("=== Testing Event Tracking (Track B Fase 4) ===");

  // 1. Get or create sample product and customer for entity testing
  const sampleProduct = await prisma.product.findFirst({
    where: { is_active: true },
    include: { variants: true },
  });
  const sampleCustomer = await prisma.profile.findFirst();
  const sampleOrder = await prisma.order.findFirst();

  console.log("Context loaded:", {
    productId: sampleProduct?.id,
    customerId: sampleCustomer?.id,
    orderId: sampleOrder?.id,
  });

  // 2. Test 1: catalog_view
  console.log("\n1. Testing catalog_view tracking...");
  const catRes = await trackEvent({
    event_name: "catalog_view",
    metadata: {
      category_filter: "dupa-aromaterapi",
      page: 1,
      source: "test_suite",
    },
  });
  console.log("catalog_view result:", catRes);
  if (!catRes.success) throw new Error("catalog_view tracking failed");

  // 3. Test 2: product_view
  console.log("\n2. Testing product_view tracking...");
  const prodRes = await trackEvent({
    event_name: "product_view",
    product_id: sampleProduct?.id,
    variant_id: sampleProduct?.variants[0]?.id,
    user_id: sampleCustomer?.id,
    metadata: {
      slug: sampleProduct?.slug,
      price: sampleProduct?.variants[0]?.price,
      name: sampleProduct?.name,
    },
  });
  console.log("product_view result:", prodRes);
  if (!prodRes.success) throw new Error("product_view tracking failed");

  // 4. Test 3: chat_click
  console.log("\n3. Testing chat_click tracking...");
  const chatRes = await trackEvent({
    event_name: "chat_click",
    product_id: sampleProduct?.id,
    variant_id: sampleProduct?.variants[0]?.id,
    metadata: {
      product_name: sampleProduct?.name,
      target: "whatsapp",
    },
  });
  console.log("chat_click result:", chatRes);
  if (!chatRes.success) throw new Error("chat_click tracking failed");

  // 5. Test 4: register
  console.log("\n4. Testing register tracking...");
  const regRes = await trackEvent({
    event_name: "register",
    user_id: sampleCustomer?.id,
    metadata: {
      email: "test_user@example.com",
      role: "customer",
    },
  });
  console.log("register result:", regRes);
  if (!regRes.success) throw new Error("register tracking failed");

  // 6. Test 5: login
  console.log("\n5. Testing login tracking...");
  const logRes = await trackEvent({
    event_name: "login",
    user_id: sampleCustomer?.id,
    metadata: {
      role: "customer",
      method: "credentials",
    },
  });
  console.log("login result:", logRes);
  if (!logRes.success) throw new Error("login tracking failed");

  // 7. Test 6: reorder_click
  console.log("\n6. Testing reorder_click tracking...");
  const reorderRes = await trackEvent({
    event_name: "reorder_click",
    order_id: sampleOrder?.id,
    user_id: sampleCustomer?.id,
    metadata: {
      order_number: sampleOrder?.order_number,
      action: "test_reorder",
    },
  });
  console.log("reorder_click result:", reorderRes);
  if (!reorderRes.success) throw new Error("reorder_click tracking failed");

  // 8. Test 7: order_created
  console.log("\n7. Testing order_created tracking...");
  const orderRes = await trackEvent({
    event_name: "order_created",
    order_id: sampleOrder?.id,
    user_id: sampleCustomer?.id,
    metadata: {
      order_number: sampleOrder?.order_number,
      total: sampleOrder?.total,
    },
  });
  console.log("order_created result:", orderRes);
  if (!orderRes.success) throw new Error("order_created tracking failed");

  // 9. Test Sensitive Data Sanitization
  console.log("\n8. Testing Sensitive Data Sanitization (passwords, tokens, cards)...");
  await trackEvent({
    event_name: "product_view",
    metadata: {
      safe_key: "hello_world",
      password: "SUPER_SECRET_PASSWORD",
      authToken: "JWT_TOKEN_XYZ",
      secret_key: "SECRET_KEY_123",
      credit_card_number: "4111222233334444",
      cvv: "123",
      pan: "987654321",
    },
  });

  const sanitizedEvent = await prisma.analyticsEvent.findFirst({
    where: {
      event_name: "product_view",
    },
    orderBy: { created_at: "desc" },
  });

  console.log("Sanitized Event metadata stored in DB:", sanitizedEvent?.metadata);
  const storedMeta = (sanitizedEvent?.metadata as Record<string, any>) || {};
  if (
    storedMeta.password ||
    storedMeta.authToken ||
    storedMeta.secret_key ||
    storedMeta.credit_card_number ||
    storedMeta.cvv ||
    storedMeta.pan
  ) {
    throw new Error("SECURITY FAILURE: Sensitive data was not stripped!");
  }
  if (storedMeta.safe_key !== "hello_world") {
    throw new Error("Sanitization stripped safe keys unexpectedly!");
  }
  console.log("-> PASS: Sensitive data properly sanitized.");

  // 10. Test Non-blocking safety on invalid inputs
  console.log("\n9. Testing Non-blocking error handling...");
  const invalidRes = await trackEvent({
    event_name: "", // empty name should be rejected gracefully
  });
  console.log("Invalid event result:", invalidRes);
  if (invalidRes.success) {
    throw new Error("Invalid event was accepted when it should have failed validation gracefully.");
  }
  console.log("-> PASS: Non-blocking invalid payload handled gracefully.");

  // 11. Test Database Aggregations
  console.log("\n10. Testing direct database counts for 7 minimum events...");
  const eventCounts = await Promise.all([
    prisma.analyticsEvent.count({ where: { event_name: "catalog_view" } }),
    prisma.analyticsEvent.count({ where: { event_name: "product_view" } }),
    prisma.analyticsEvent.count({ where: { event_name: "chat_click" } }),
    prisma.analyticsEvent.count({ where: { event_name: "register" } }),
    prisma.analyticsEvent.count({ where: { event_name: "login" } }),
    prisma.analyticsEvent.count({ where: { event_name: "reorder_click" } }),
    prisma.analyticsEvent.count({ where: { event_name: "order_created" } }),
  ]);

  console.log({
    catalog_views: eventCounts[0],
    product_views: eventCounts[1],
    chat_clicks: eventCounts[2],
    registers: eventCounts[3],
    logins: eventCounts[4],
    reorder_clicks: eventCounts[5],
    orders_created: eventCounts[6],
  });

  for (let i = 0; i < eventCounts.length; i++) {
    if (eventCounts[i] === 0) {
      throw new Error(`Event count at index ${i} is zero!`);
    }
  }
  console.log("-> PASS: All 7 minimum events exist and are tracked in the database.");

  console.log("\n=== ALL EVENT TRACKING TESTS PASSED SUCCESSFULLY! ===");
}

main()
  .catch((e) => {
    console.error("Test failed with error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
