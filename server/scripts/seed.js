const Pizza = require('../models/Pizza');
const User = require('../models/User');

const pizzas = [
  {
    name: 'Brooklyn Margherita',
    description: 'Plum tomato sauce, fresh mozzarella, basil and a drizzle of olive oil on a thin, crisp crust. Simple and hard to beat.',
    price: 11.99,
    image: 'https://images.unsplash.com/photo-1604068549290-dea0e4a305ca?w=600&q=80',
    category: 'Classic',
    rating: 4.7,
    isVegetarian: true,
    isSpicy: false,
  },
  {
    name: 'Double Pepperoni',
    description: 'Two layers of pepperoni that crisp into little cups over whole-milk mozzarella and our house tomato sauce.',
    price: 13.99,
    image: 'https://images.unsplash.com/photo-1534308983496-4fabb1a015ee?w=600&q=80',
    category: 'Classic',
    rating: 4.8,
    isVegetarian: false,
    isSpicy: false,
  },
  {
    name: 'Quattro Formaggi',
    description: 'Mozzarella, aged cheddar, parmesan and gorgonzola baked until golden and bubbling. Rich, nutty and a little sharp.',
    price: 15.99,
    image: 'https://images.unsplash.com/photo-1620374645498-af6bd681a0bd?w=600&q=80',
    category: 'Cheese Lovers',
    rating: 4.9,
    isVegetarian: true,
    isSpicy: false,
  },
  {
    name: 'Three Cheese White Pie',
    description: 'Creamy ricotta, mozzarella and grated parmesan with roasted garlic and oregano. No tomato sauce, all comfort.',
    price: 14.99,
    image: 'https://images.unsplash.com/photo-1593504049359-74330189a345?w=600&q=80',
    category: 'Cheese Lovers',
    rating: 4.6,
    isVegetarian: true,
    isSpicy: false,
  },
  {
    name: 'Garden Harvest',
    description: 'Bell peppers, mushrooms, black olives, red onion and cherry tomatoes over an herb-seasoned tomato sauce.',
    price: 12.49,
    image: 'https://images.unsplash.com/photo-1617470702892-e01504297e84?w=600&q=80',
    category: 'Vegetarian',
    rating: 4.5,
    isVegetarian: true,
    isSpicy: false,
  },
  {
    name: 'Tandoori Paneer',
    description: 'Spiced paneer, green peppers and red onion on a smoky tikka masala sauce, finished with fresh cilantro.',
    price: 14.49,
    image: 'https://images.unsplash.com/photo-1615719413546-198b25453f85?w=600&q=80',
    category: 'Vegetarian',
    rating: 4.7,
    isVegetarian: true,
    isSpicy: true,
  },
  {
    name: 'Five Alarm',
    description: 'Spicy Italian sausage, jalapeños, chili flakes and a ghost pepper sauce. Our hottest pizza, so order with care.',
    price: 14.99,
    image: 'https://images.unsplash.com/photo-1576458088443-04a19bb13da6?w=600&q=80',
    category: 'Spicy',
    rating: 4.4,
    isVegetarian: false,
    isSpicy: true,
  },
  {
    name: 'Calabrian Diavola',
    description: 'Spicy salami, Calabrian chili and red onion on arrabbiata sauce, balanced with a light touch of honey.',
    price: 15.99,
    image: 'https://images.unsplash.com/photo-1590083745251-4fdb0b285c6a?w=600&q=80',
    category: 'Spicy',
    rating: 4.5,
    isVegetarian: false,
    isSpicy: true,
  },
  {
    name: 'Southwest Chicken',
    description: 'Grilled chicken, pickled jalapeños and roasted corn with a cool ranch drizzle to balance the heat.',
    price: 16.49,
    image: 'https://images.unsplash.com/photo-1552539618-7eec9b4d1796?w=600&q=80',
    category: 'Spicy',
    rating: 4.6,
    isVegetarian: false,
    isSpicy: true,
  },
  {
    name: 'Wild Mushroom Truffle',
    description: 'Porcini and cremini mushrooms, caramelized onion and parmesan on a garlic cream base, finished with truffle oil.',
    price: 18.99,
    image: 'https://images.unsplash.com/photo-1604917877934-07d8d248d396?w=600&q=80',
    category: 'Premium',
    rating: 4.9,
    isVegetarian: true,
    isSpicy: false,
  },
  {
    name: 'Smoked Salmon & Dill',
    description: 'Herbed cream cheese base topped after baking with smoked salmon, capers, red onion and fresh dill.',
    price: 21.99,
    image: 'https://images.unsplash.com/photo-1511689660979-10d2b1aada49?w=600&q=80',
    category: 'Premium',
    rating: 4.8,
    isVegetarian: false,
    isSpicy: false,
  },
  {
    name: 'Smoky BBQ Chicken',
    description: 'Hickory barbecue sauce, grilled chicken, red onion, cheddar and mozzarella with a ranch finish.',
    price: 14.99,
    image: 'https://images.unsplash.com/photo-1613564834361-9436948817d1?w=600&q=80',
    category: 'Classic',
    rating: 4.7,
    isVegetarian: false,
    isSpicy: false,
  },
  {
    name: 'Mediterranean Veggie',
    description: 'Sun-dried tomatoes, kalamata olives, artichoke hearts, feta and oregano on an olive oil and garlic base.',
    price: 16.49,
    image: 'https://images.unsplash.com/photo-1458642849426-cfb724f15ef7?w=600&q=80',
    category: 'Vegetarian',
    rating: 4.6,
    isVegetarian: true,
    isSpicy: false,
  },
  {
    name: 'The Butcher\'s Block',
    description: 'Pepperoni, Italian sausage, bacon, grilled chicken and seasoned beef piled onto a rich tomato sauce.',
    price: 19.49,
    image: 'https://images.unsplash.com/photo-1594007654729-407eedc4be65?w=600&q=80',
    category: 'Premium',
    rating: 4.8,
    isVegetarian: false,
    isSpicy: false,
  },
  {
    name: 'Buffalo Chicken',
    description: 'Crispy chicken tossed in buffalo sauce with blue cheese crumbles, sliced celery and a hot sauce drizzle.',
    price: 16.99,
    image: 'https://images.unsplash.com/photo-1588315029754-2dd089d39a1a?w=600&q=80',
    category: 'Spicy',
    rating: 4.5,
    isVegetarian: false,
    isSpicy: true,
  },
];

const seedData = async () => {
  // 1. Seed Pizzas
  let addedPizzas = 0;
  for (const pizzaData of pizzas) {
    const exists = await Pizza.findOne({ name: pizzaData.name });
    if (!exists) {
      await Pizza.create(pizzaData);
      console.log(`  ➕ Added Pizza: ${pizzaData.name}`);
      addedPizzas++;
    }
  }

  // 2. Seed Default Admin Account
  const adminEmail = 'admin@pizzazone.com';
  const adminExists = await User.findOne({ email: adminEmail });
  if (!adminExists) {
    await User.create({
      name: 'PizzaZone Admin',
      email: adminEmail,
      password: 'Admin@12345',
      phone: '(212) 555-0147',
      role: 'admin',
    });
    console.log(`  👑 Created Admin: ${adminEmail} / Admin@12345`);
  }

  // 3. Seed Demo Customer Account
  const customerEmail = 'customer@pizzazone.com';
  const customerExists = await User.findOne({ email: customerEmail });
  if (!customerExists) {
    await User.create({
      name: 'Demo Customer',
      email: customerEmail,
      password: 'Customer@12345',
      phone: '(312) 555-0182',
      role: 'customer',
    });
    console.log(`  👤 Created Customer: ${customerEmail} / Customer@12345`);
  }

  console.log(`🎉 Seed complete! ${addedPizzas} pizzas added.`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(' Demo Credentials:');
  console.log('   Admin:    admin@pizzazone.com    / Admin@12345');
  console.log('   Customer: customer@pizzazone.com / Customer@12345');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
};

// If run directly: node scripts/seed.js
if (require.main === module) {
  require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
  const mongoose = require('mongoose');
  mongoose.connect(process.env.MONGODB_URI).then(async () => {
    console.log('✅ Connected to MongoDB');
    await seedData();
    process.exit(0);
  }).catch(err => {
    console.error('❌ Seed error:', err.message);
    process.exit(1);
  });
}

// If imported: require('./scripts/seed')
module.exports = seedData;
