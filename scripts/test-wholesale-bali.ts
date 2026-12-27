import { calculateWholesaleOrder } from '../src/lib/actions/wholesale';
import { prisma } from '../src/lib/prisma/client';
import { createWholesaleNegotiation, getNegotiationByToken, sendCounterOffer, acceptNegotiation, sendNegotiationMessage } from '../src/lib/actions/negotiation';

// Bypass admin auth for automated test runner
process.env.TEST_ADMIN_BYPASS = "true";

async function runTests() {
  console.log('=================================================================');
  console.log('🚀 B2B WHOLESALE DUPA KILOAN & 2-WAY NEGOTIATION TEST SUITE (BALI)');
  console.log('=================================================================\n');

  // TEST 1: Tier Calculation & Weight Aggregation
  console.log('--- TEST 1: Weight Aggregation & Dynamic Tier Calculation ---');
  const items = [
    { product_id: 'prod-cendana', name: 'Dupa Cendana Kiloan', aroma: 'Cendana Super', stick_length: '28cm', stick_color: 'Coklat', quantity_kg: 15 },
    { product_id: 'prod-melati', name: 'Dupa Melati Kiloan', aroma: 'Melati Keraton', stick_length: '32cm', stick_color: 'Hitam', quantity_kg: 10 },
  ];
  // Total weight = 25 kg -> Lands in Tier Level 3 (20 - 49 kg) @ Rp 62.000/kg
  const calc1 = await calculateWholesaleOrder(items, { regency: 'Tabanan', is_cash_payment: true });
  
  console.log(`Total Weight: ${calc1.total_weight_kg} kg`);
  console.log(`Active Tier: ${calc1.active_tier?.name} (${calc1.active_tier?.min_kg} - ${calc1.active_tier?.max_kg ?? '∞'} kg) @ Rp ${calc1.active_tier?.price_per_kg.toLocaleString('id-ID')}/kg`);
  console.log(`Gross Subtotal: Rp ${calc1.gross_subtotal.toLocaleString('id-ID')}`);
  console.log(`Cash Discount (2%): Rp ${calc1.cash_discount_amount.toLocaleString('id-ID')}`);
  console.log(`Shipping to Tabanan (25kg): Rp ${calc1.shipping_cost.toLocaleString('id-ID')} (Free: ${calc1.is_free_shipping})`);
  console.log(`Bonus Tester Kg: ${calc1.bonus_kg} kg`);
  console.log(`Grand Total (floor_1000): Rp ${calc1.grand_total.toLocaleString('id-ID')}`);
  console.log(`Projected Shop Profit: Rp ${calc1.estimated_shop_profit.toLocaleString('id-ID')} (${calc1.estimated_shop_margin_percentage}% margin)`);

  if (calc1.total_weight_kg !== 25) throw new Error('Weight calculation mismatch');
  if (calc1.active_tier?.min_kg !== 20) throw new Error('Tier selection mismatch, expected 20kg min tier');
  if (calc1.gross_subtotal !== 25 * 62000) throw new Error(`Gross subtotal mismatch: expected ${25 * 62000}, got ${calc1.gross_subtotal}`);
  if (calc1.cash_discount_amount !== 31000) throw new Error(`Cash discount mismatch: expected 31000, got ${calc1.cash_discount_amount}`);
  if (calc1.grand_total !== 1544000) throw new Error(`Grand total mismatch: expected 1544000, got ${calc1.grand_total}`);
  console.log('✅ TEST 1 PASSED: Weight aggregation, tier lookup, cash discount, and price rounding verified.\n');

  // TEST 2: Free Shipping Threshold for Bali (e.g. Buleleng >= 50kg)
  console.log('--- TEST 2: Bali Logistics & Free Shipping Threshold ---');
  const heavyItems = [
    { product_id: 'prod-gaharu', name: 'Dupa Gaharu Super Kiloan', aroma: 'Gaharu Keraton', stick_length: '32cm', stick_color: 'Hitam', quantity_kg: 60 },
  ];
  // 60 kg to Buleleng (Free Shipping Threshold is 50 kg)
  const calc2 = await calculateWholesaleOrder(heavyItems, { regency: 'Buleleng', is_cash_payment: false });

  console.log(`Total Weight: ${calc2.total_weight_kg} kg to Buleleng`);
  console.log(`Shipping Cost: Rp ${calc2.shipping_cost.toLocaleString('id-ID')} (Is Free: ${calc2.is_free_shipping})`);
  console.log(`Bonus Tester Kg (>=50kg): ${calc2.bonus_kg} kg`);
  
  if (calc2.shipping_cost !== 0 || !calc2.is_free_shipping) throw new Error('Free shipping threshold not applied for 60kg in Buleleng');
  if (calc2.bonus_kg < 1) throw new Error('Bonus tester kg not awarded for >=50kg');
  console.log('✅ TEST 2 PASSED: Bali regency freight logic, free shipping threshold, and bonus tester verified.\n');

  // TEST 3: Negotiation Lifecycle & Deal Flow
  // TEST 3: Itemized Multi-Product Negotiation Lifecycle & Deal Flow
  console.log('--- TEST 3: Itemized Multi-Product B2B Negotiation Flow ---');

  const negoResult = await createWholesaleNegotiation({
    shop_name: 'Toko Manik Galih Sukawati',
    pic_name: 'Wayan Sudirta',
    whatsapp_number: '081234567890',
    regency: 'Gianyar',
    address: 'Jl. Raya Sukawati No. 88, Gianyar, Bali',
    shipping_option: 'cargo_bali',
    notes: 'Mohon diskon spesial langganan untuk toko dupa di Sukawati Gianyar',
    items: [
      { product_name: 'Dupa Cendana Bali Kiloan', aroma_name: 'Cendana Super', stick_length: '28cm', stick_color: 'Coklat', quantity_kg: 30, target_price_per_kg: 56000 },
      { product_name: 'Dupa Melati Keraton Kiloan', aroma_name: 'Melati Keraton', stick_length: '32cm', stick_color: 'Hitam', quantity_kg: 20, target_price_per_kg: 52000 },
    ],
  });

  if (!negoResult.success || !negoResult.data) {
    throw new Error(`Failed to create negotiation: ${negoResult.error}`);
  }

  const nego = negoResult.data;
  console.log(`1. Created Itemized Negotiation Ticket: ${nego.ticket_number} (ID: ${nego.id})`);
  console.log(`   Access Token: ${nego.access_token}`);
  console.log(`   Weighted Average Requested Price: Rp ${nego.requested_price_per_kg?.toLocaleString('id-ID')}/kg for ${nego.total_weight_kg} kg`);
  console.log(`   Item 1: ${nego.items[0].product_name} -> Rp ${nego.items[0].target_price_per_kg?.toLocaleString('id-ID')}/kg`);
  console.log(`   Item 2: ${nego.items[1].product_name} -> Rp ${nego.items[1].target_price_per_kg?.toLocaleString('id-ID')}/kg`);

  // Expected weighted avg = (30 * 56000 + 20 * 52000) / 50 = (1680000 + 1040000) / 50 = 2720000 / 50 = 54400
  if (nego.requested_price_per_kg !== 54400) {
    throw new Error(`Weighted average mismatch: expected 54400, got ${nego.requested_price_per_kg}`);
  }

  // Retrieve by token (Buyer View)
  const buyerView = await getNegotiationByToken(nego.access_token);
  if (!buyerView) {
    throw new Error('Buyer failed to fetch negotiation by token');
  }
  console.log(`2. Buyer Room Access Verified: Status = ${buyerView.status}, Items = ${buyerView.items.length}`);

  // Buyer sends a chat message in negotiation room
  const msgResult = await sendNegotiationMessage(
    nego.access_token,
    'Toko kami siap order rutin tiap 2 minggu jika deal harga ini.',
    'buyer',
    'Wayan Sudirta'
  );
  if (!msgResult.success) throw new Error(`Failed to send message: ${msgResult.error}`);
  console.log('3. Buyer sent follow-up note in negotiation room.');

  // Factory sends Itemized Counter Offer (Admin View)
  // Cendana 30kg: 56.000 -> 58.000/kg (HPP 38.000, Laba = 30 * 20.000 = 600.000)
  // Melati 20kg:  52.000 -> 54.000/kg (HPP 38.000, Laba = 20 * 16.000 = 320.000)
  const counterResult = await sendCounterOffer({
    negotiation_id: nego.id,
    items: [
      { item_id: nego.items[0].id, offered_price_per_kg: 58000 },
      { item_id: nego.items[1].id, offered_price_per_kg: 54000 },
    ],
    message: 'Kami berikan harga terbaik pabrik untuk Cendana Rp 58k & Melati Rp 54k + gratis ongkir Gianyar + bonus 1kg tester dupa.',
    sender_name: 'Manajer Penjualan Pabrik Bali Bagus',
  });

  if (!counterResult.success || !counterResult.data) {
    throw new Error(`Failed to send counter offer: ${counterResult.error}`);
  }
  console.log(`4. Factory Sent Itemized Counter Offer: Status = ${counterResult.data.status}`);
  // Expected weighted counter avg = (30 * 58000 + 20 * 54000) / 50 = (1740000 + 1080000) / 50 = 2820000 / 50 = 56400
  console.log(`   New Weighted Average Counter Price = Rp ${counterResult.data.offered_price_per_kg?.toLocaleString('id-ID')}/kg`);
  if (counterResult.data.offered_price_per_kg !== 56400) {
    throw new Error(`Counter average mismatch: expected 56400, got ${counterResult.data.offered_price_per_kg}`);
  }

  // Buyer accepts the counter offer
  const acceptResult = await acceptNegotiation(nego.access_token, 'buyer', 'Wayan Sudirta (Toko Manik Galih)');
  if (!acceptResult.success || !acceptResult.data) {
    throw new Error(`Failed to accept negotiation: ${acceptResult.error}`);
  }
  console.log(`5. Deal Accepted: Status = ${acceptResult.data.status}`);
  console.log(`6. Official Order Converted with Itemized Prices: Order ID = ${acceptResult.data.order_id}`);

  console.log('✅ TEST 3 PASSED: Itemized multi-product negotiation, per-item counter offer, and conversion verified.\n');

  console.log('=================================================================');
  console.log('🎉 ALL B2B WHOLESALE & NEGOTIATION TESTS PASSED 100% (BALI SCOPE)');
  console.log('=================================================================');
}

runTests().catch((err) => {
  console.error('❌ Test Failed:', err);
  process.exit(1);
}).finally(async () => {
  await prisma.$disconnect();
});
