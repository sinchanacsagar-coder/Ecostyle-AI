import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function seed() {
  const seedPath = path.resolve(__dirname, '../../../database/seed.sql');
  const seedSql = fs.readFileSync(seedPath, 'utf8');

  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@ecostyle.demo';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const adminName = process.env.SEED_ADMIN_NAME || 'Store Admin';

  const customerEmail = process.env.SEED_CUSTOMER_EMAIL || 'asha@ecostyle.demo';
  const customerPassword = process.env.SEED_CUSTOMER_PASSWORD;
  const customerName = process.env.SEED_CUSTOMER_NAME || 'Asha Verma';

  if (!adminPassword || !customerPassword) {
    console.error('Missing SEED_ADMIN_PASSWORD or SEED_CUSTOMER_PASSWORD in backend/.env.');
    console.error('Set them explicitly before running db:seed (never hardcode passwords in source).');
    process.exit(1);
  }

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ecostyle_ai',
    multipleStatements: true
  });

  try {
    console.log('Executing database/seed.sql ...');
    await connection.query(seedSql);

    const adminHash = await bcrypt.hash(adminPassword, 10);
    const customerHash = await bcrypt.hash(customerPassword, 10);

    await connection.execute(
      `INSERT INTO users (name, email, password_hash, phone, role)
       VALUES (?, ?, ?, ?, 'admin')
       ON DUPLICATE KEY UPDATE name = VALUES(name), role = 'admin', password_hash = VALUES(password_hash)`,
      [adminName, adminEmail, adminHash, '+91 90000 00001']
    );

    await connection.execute(
      `INSERT INTO users (name, email, password_hash, phone, role)
       VALUES (?, ?, ?, ?, 'customer')
       ON DUPLICATE KEY UPDATE name = VALUES(name), password_hash = VALUES(password_hash)`,
      [customerName, customerEmail, customerHash, '+91 90000 00002']
    );

    const [[customer]] = await connection.execute('SELECT id FROM users WHERE email = ?', [customerEmail]);
    if (customer) {
      await connection.execute(
        `INSERT INTO addresses (user_id, label, recipient_name, phone, street, city, state, postal_code, country, is_default)
         SELECT ?, 'Home', ?, '+91 90000 00002', '42 Residency Road, Indiranagar', 'Bengaluru', 'Karnataka', '560038', 'India', 1
         WHERE NOT EXISTS (SELECT 1 FROM addresses WHERE user_id = ?)`,
        [customer.id, customerName, customer.id]
      );

      // Seed demo reviews so product pages and homepage look lively
      const sampleReviews = [
        [2, 5, 'Softest organic tee I own', 'Really impressed with the fabric weight and clean neckline. Zero itching even in Bengaluru heat.'],
        [4, 5, 'Breathable hemp weave', 'Great relaxed drape for college days and looks much cleaner than standard tees.'],
        [10, 5, 'Effortless summer dress', 'The deep pockets are wonderful and the cream shade looks exactly like the photos.'],
        [16, 5, 'Pairs with every jean', 'Super comfortable out of the box and I appreciate the clear recycled-material disclaimer.'],
        [23, 5, 'Carries my laptop easily', 'Heavyweight straps do not dig into shoulders. Using it daily instead of synthetic totes.']
      ];
      for (const [productId, rating, title, comment] of sampleReviews) {
        await connection.execute(
          `INSERT INTO reviews (product_id, user_id, rating, title, comment)
           VALUES (?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE title = VALUES(title), comment = VALUES(comment)`,
          [productId, customer.id, rating, title, comment]
        );
      }

      // Seed 2 realistic historical demo orders for immediate dashboard analytics
      const demoOrders = [
        {
          orderNumber: 'ECO-20261220-DEMO1',
          status: 'Delivered',
          subtotal: 2698.00,
          discount: 44.95,
          delivery: 0.00,
          total: 2653.05,
          items: [
            [2, 'Organic Cotton Crew T-Shirt', 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=900&q=80', 'EarthLoom', 1, 854.05, 1, 'M', 'Sage'],
            [10, 'Organic Cotton Midi Sundress', 'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=900&q=80', 'Bhoomi Atelier', 1, 1709.05, 1, 'S', 'Cream']
          ],
          history: [
            { status: 'Order Placed', note: 'Demo order received', timestamp: '2026-12-20T09:00:00Z' },
            { status: 'Confirmed', note: 'Verified by store', timestamp: '2026-12-20T10:30:00Z' },
            { status: 'Packed', note: 'Packed in recycled kraft mailer', timestamp: '2026-12-21T08:15:00Z' },
            { status: 'Shipped', note: 'Handed to demo courier', timestamp: '2026-12-21T16:45:00Z' },
            { status: 'Delivered', note: 'Delivered to recipient', timestamp: '2026-12-23T14:20:00Z' }
          ]
        },
        {
          orderNumber: 'ECO-20261224-DEMO2',
          status: 'Shipped',
          subtotal: 3298.00,
          discount: 104.95,
          delivery: 0.00,
          total: 3193.05,
          items: [
            [16, 'Recycled Canvas Everyday Sneakers', 'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=900&q=80', 'TerraStep', 1, 1994.05, 1, '8', 'Natural Cream'],
            [23, 'Heavyweight Organic Canvas Tote', 'https://images.unsplash.com/photo-1597484661643-2f5fef640dd1?auto=format&fit=crop&w=900&q=80', 'EarthLoom', 1, 1199.00, 1, 'One Size', 'Natural Cream']
          ],
          history: [
            { status: 'Order Placed', note: 'Demo order received', timestamp: '2026-12-24T11:00:00Z' },
            { status: 'Confirmed', note: 'Confirmed in inventory', timestamp: '2026-12-24T13:00:00Z' },
            { status: 'Packed', note: 'Prepared for dispatch', timestamp: '2026-12-25T09:10:00Z' },
            { status: 'Shipped', note: 'In transit via regional hub', timestamp: '2026-12-25T17:40:00Z' }
          ]
        }
      ];

      for (const ord of demoOrders) {
        const [[existing]] = await connection.execute('SELECT id FROM orders WHERE order_number = ?', [ord.orderNumber]);
        if (!existing) {
          const [res] = await connection.execute(
            `INSERT INTO orders (order_number, user_id, shipping_name, shipping_phone, shipping_address_snapshot,
              subtotal, discount_total, delivery_charge, total_amount, status, payment_status, payment_method, status_history)
             VALUES (?, ?, ?, '+91 90000 00002', '42 Residency Road, Indiranagar, Bengaluru, Karnataka 560038, India',
              ?, ?, ?, ?, ?, 'Simulated Paid', 'Simulated UPI', ?)`,
            [ord.orderNumber, customer.id, customerName, ord.subtotal, ord.discount, ord.delivery, ord.total, ord.status, JSON.stringify(ord.history)]
          );
          const orderId = res.insertId;
          for (const item of ord.items) {
            const [pid, pname, pimg, brand, isSust, unitPrice, qty, size, color] = item;
            await connection.execute(
              `INSERT INTO order_items (order_id, product_id, product_name_snapshot, product_image_snapshot,
                brand_snapshot, is_sustainable_snapshot, unit_price, quantity, selected_size, selected_color, line_total)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [orderId, pid, pname, pimg, brand, isSust, unitPrice, qty, size, color, unitPrice * qty]
            );
          }
          await connection.execute(
            `INSERT INTO payments (order_id, user_id, transaction_ref, provider, method, amount, status, is_simulated)
             VALUES (?, ?, ?, 'EcoStyle Sandbox', 'Simulated UPI', ?, 'Simulated Paid', 1)`,
            [orderId, customer.id, `TXN-${ord.orderNumber}`, ord.total]
          );
        }
      }
    }

    console.log('Seed completed successfully.');
    console.log(`Admin account ensured: ${adminEmail} (password loaded from SEED_ADMIN_PASSWORD)`);
    console.log(`Customer account ensured: ${customerEmail} (password loaded from SEED_CUSTOMER_PASSWORD)`);
  } finally {
    await connection.end();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
