require('dotenv').config()
const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')

const userSchema = new mongoose.Schema({ name: String, email: { type: String, unique: true }, password: String, role: String }, { timestamps: true })
const productSchema = new mongoose.Schema({ name: String, category: String, price: Number, stock: Number, description: String, image: String }, { timestamps: true })
const orderSchema = new mongoose.Schema({ user: mongoose.Schema.Types.ObjectId, items: Array, total: Number, address: Object, status: String, paymentMethod: String }, { timestamps: true })
const leadSchema = new mongoose.Schema({ name: String, phone: String, email: String, product: String, quantity: Number, message: String, status: String, notes: String, followUpDate: Date }, { timestamps: true })
const User = mongoose.model('User', userSchema)
const Product = mongoose.model('Product', productSchema)
const Order = mongoose.model('Order', orderSchema)
const Lead = mongoose.model('Lead', leadSchema)

const products = [
  ['Raw Forest Honey', 'Pantry', 480, 18, 'Unfiltered, unheated honey gathered from wild forest blooms.', 'https://images.unsplash.com/photo-1587049352851-8d4e89133924?auto=format&fit=crop&w=900&q=85'],
  ['Golden Turmeric', 'Spices', 220, 23, 'Single-origin Lakadong turmeric, slow dried and stone ground.', 'https://images.unsplash.com/photo-1615485500704-8e990f9900f6?auto=format&fit=crop&w=900&q=85'],
  ['Cold-Pressed Coconut Oil', 'Pantry', 360, 2, 'Fresh coconuts, one gentle press. Nothing added.', 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=900&q=85'],
  ['Alphonso Mango', 'Fruit', 650, 12, 'Sun-ripened Ratnagiri Alphonsos, hand-picked at just the right moment.', 'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=900&q=85'],
  ['Farmhouse Ghee', 'Dairy', 540, 9, 'Traditional bilona ghee made in small batches.', 'https://images.unsplash.com/photo-1638108149393-fbbd8189593d?auto=format&fit=crop&w=900&q=85'],
  ['Heirloom Red Rice', 'Grains', 190, 30, 'Nutty, nourishing and grown without chemicals.', 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=900&q=85'],
  ['Wild Forest Pepper', 'Spices', 290, 14, 'Aromatic whole peppercorns from the misty Western Ghats.', 'https://images.unsplash.com/photo-1599909533730-f9d67d957208?auto=format&fit=crop&w=900&q=85'],
  ['A2 Cow Milk', 'Dairy', 90, 11, 'Fresh, unhomogenised A2 milk from pasture-raised cows.', 'https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=900&q=85'],
  ['Ragi Flour', 'Grains', 130, 25, 'Stone-ground finger millet flour with whole-grain goodness.', 'https://images.unsplash.com/photo-1627485937980-221c88ac04f9?auto=format&fit=crop&w=900&q=85'],
  ['Wildflower Tea', 'Pantry', 310, 16, 'A fragrant, caffeine-free infusion of hand-gathered flowers.', 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=900&q=85'],
]

async function seed() {
  const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/virar_organics'
  const accounts = [
    { role: 'admin', name: process.env.ADMIN_NAME, email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD },
    { role: 'sales', name: process.env.SALES_NAME, email: process.env.SALES_EMAIL, password: process.env.SALES_PASSWORD },
    { name: 'Anaya Patil', email: 'customer@example.com', password: 'Customer123!', role: 'customer' },
  ]
  const missingAccountSettings = accounts
    .filter((account) => account.role !== 'customer')
    .flatMap((account) => ['name', 'email', 'password']
      .filter((field) => typeof account[field] !== 'string' || !account[field].trim())
      .map((field) => `${account.role.toUpperCase()}_${field.toUpperCase()}`))
  if (missingAccountSettings.length) {
    throw new Error(`Missing seeded account settings: ${missingAccountSettings.join(', ')}. Configure them in backend/.env before seeding.`)
  }
  for (const account of accounts) account.email = account.email.trim().toLowerCase()

  await mongoose.connect(mongoUri)
  console.log(`Seeding database: ${mongoose.connection.host}/${mongoose.connection.name}`)
  const users = []
  for (const account of accounts) {
    const password = await bcrypt.hash(account.password, 12)
    users.push(await User.findOneAndUpdate({ email: account.email }, { ...account, password }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }))
  }
  const productDocs = []
  for (const [name, category, price, stock, description, image] of products) {
    productDocs.push(await Product.findOneAndUpdate({ name }, { name, category, price, stock, description, image }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }))
  }
  const leadData = [
    ['Priya Nair', '9820012345', 'priya@earthtable.in', 'Raw Forest Honey', 24, 'For our cafe breakfast menu.', 'New', new Date()],
    ['Rohan Mehta', '9820023456', 'rohan@greenplate.in', 'Farmhouse Ghee', 12, 'Monthly supply for our kitchen.', 'Contacted', new Date()],
    ['Sana Fernandes', '9820034567', 'sana@example.com', 'Alphonso Mango', 40, 'Seasonal gift boxes for our team.', 'New', new Date()],
    ['Dev Iyer', '9820045678', 'dev@littlegrain.in', 'Heirloom Red Rice', 60, 'Interested in recurring delivery.', 'Converted', new Date()],
    ['Isha Desai', '9820056789', 'isha@example.com', 'Golden Turmeric', 18, 'Please share wholesale pricing.', 'New', new Date()],
  ]
  for (const [name, phone, email, product, quantity, message, status, followUpDate] of leadData) {
    await Lead.findOneAndUpdate({ email }, { name, phone, email, product, quantity, message, status, followUpDate, notes: '' }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true })
  }
  const customer = users[2]
  const existingOrders = await Order.countDocuments({ user: customer._id })
  if (!existingOrders) {
    for (const [index, status] of ['Delivered', 'Shipped', 'Pending'].entries()) {
      const product = productDocs[index]
      const quantity = index === 2 ? 1 : 2
      await Order.create({
        user: customer._id, items: [{ product: product._id, name: product.name, quantity, price: product.price }],
        total: product.price * quantity,
        address: { name: customer.name, phone: '9820067890', line: '14 Green Lane', city: 'Virar', pin: '401303' },
        status, paymentMethod: 'cod', createdAt: new Date(Date.now() - index * 86400000),
      })
    }
  }
  console.log('Seed complete: 10 products, 5 leads, 3 orders, and demo accounts.')
  console.log(`Admin account: ${accounts[0].email}`)
  console.log(`Sales Executive account: ${accounts[1].email}`)
  console.log(`Customer account: ${accounts[2].email} / Customer123!`)
  await mongoose.disconnect()
}

seed().catch((error) => { console.error(error); process.exit(1) })
