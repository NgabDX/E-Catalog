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
  console.log('--- TEST 3: B2B Negotiation Flow (Create -> Counter -> Message -> Accept Deal) ---');

  const negoResult = await createWholesaleNegotiation({
    shop_name: 'Toko Manik Galih Sukawati',
    pic_name: 'Wayan Sudirta',
    whatsapp_number: '081234567890',
    regency: 'Gianyar',
    address: 'Jl. Raya Sukawati No. 88, Gianyar, Bali',
    requested_price_per_kg: 55000,
    shipping_option: 'cargo_bali',
    notes: 'Mohon diskon spesial langganan untuk toko dupa di Sukawati Gianyar',
    items: [
      { product_name: 'Dupa Cendana Bali Kiloan', aroma_name: 'Cendana Super', stick_length: '28cm', stick_color: 'Coklat', quantity_kg: 30, target_price_per_kg: 55000 },
      { product_name: 'Dupa Melati Keraton Kiloan', aroma_name: 'Melati Keraton', stick_length: '32cm', stick_color: 'Hitam', quantity_kg: 20, target_price_per_kg: 55000 },
    ],
  });

  if (!negoResult.success || !negoResult.data) {
    throw new Error(`Failed to create negotiation: ${negoResult.error}`);
  }

  const nego = negoResult.data;
  console.log(`1. Created Negotiation Ticket: ${nego.ticket_number} (ID: ${nego.id})`);
  console.log(`   Access Token: ${nego.access_token}`);
  console.log(`   Buyer Requested: Rp ${nego.requested_price_per_kg?.toLocaleString('id-ID')}/kg for ${nego.total_weight_kg} kg`);

  // Retrieve by token (Buyer View)
  const buyerView = await getNegotiationByToken(nego.access_token);
  if (!buyerView) {
    throw new Error('Buyer failed to fetch negotiation by token');
  }
  console.log(`2. Buyer Room Access Verified: Status = ${buyerView.status}`);

  // Buyer sends a chat message in negotiation room
  const msgResult = await sendNegotiationMessage(
    nego.access_token,
    'Toko kami siap order rutin tiap 2 minggu jika deal harga ini.',
    'buyer',
    'Wayan Sudirta'
  );
  if (!msgResult.success) throw new Error(`Failed to send message: ${msgResult.error}`);
  console.log('3. Buyer sent follow-up note in negotiation room.');

  // Factory sends Counter Offer (Admin View)
  const counterResult = await sendCounterOffer({
    negotiation_id: nego.id,
    proposed_price_per_kg: 58000,
    message: 'Kami berikan harga terbaik pabrik Rp 58.000/kg + gratis ongkir Gianyar + bonus 1kg tester dupa.',
    sender_name: 'Manajer Penjualan Pabrik Bali Bagus',
  });

  if (!counterResult.success || !counterResult.data) {
    throw new Error(`Failed to send counter offer: ${counterResult.error}`);
  }
  console.log(`4. Factory Counter Offer Sent: Status = ${counterResult.data.status}, Counter Price = Rp ${counterResult.data.offered_price_per_kg?.toLocaleString('id-ID')}/kg`);

  // Buyer accepts the counter offer
  const acceptResult = await acceptNegotiation(nego.access_token, 'buyer', 'Wayan Sudirta (Toko Manik Galih)');
  if (!acceptResult.success || !acceptResult.data) {
    throw new Error(`Failed to accept negotiation: ${acceptResult.error}`);
  }
  console.log(`5. Deal Accepted: Status = ${acceptResult.data.status}`);
  console.log(`6. Official Order Converted: Order ID = ${acceptResult.data.order_id}`);

  console.log('✅ TEST 3 PASSED: Full negotiation lifecycle, 2-way bargaining, and order conversion verified.\n');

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
