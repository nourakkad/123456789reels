import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { PRODUCT_STATUS, ROLES } from '@product-reels/shared';
import { User } from './models/User.js';
import { Region } from './models/Region.js';
import { Product } from './models/Product.js';

const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/product_reels';

/** Legacy region slugs from an older seed — removed on re-seed. */
const LEGACY_REGION_SLUGS = ['damascus', 'aleppo', 'homs', 'latakia'];

const UAE_REGIONS = [
  { nameAr: 'دبي', nameEn: 'Dubai', slug: 'dubai', sortOrder: 1, isActive: true },
  { nameAr: 'أبوظبي', nameEn: 'Abu Dhabi', slug: 'abu-dhabi', sortOrder: 2, isActive: true },
  { nameAr: 'الشارقة', nameEn: 'Sharjah', slug: 'sharjah', sortOrder: 3, isActive: true },
  { nameAr: 'عجمان', nameEn: 'Ajman', slug: 'ajman', sortOrder: 4, isActive: true },
  { nameAr: 'أم القيوين', nameEn: 'Umm Al Quwain', slug: 'umm-al-quwain', sortOrder: 5, isActive: true },
  { nameAr: 'رأس الخيمة', nameEn: 'Ras Al Khaimah', slug: 'ras-al-khaimah', sortOrder: 6, isActive: true },
  { nameAr: 'الفجيرة', nameEn: 'Fujairah', slug: 'fujairah', sortOrder: 7, isActive: true },
];

async function seed() {
  await mongoose.connect(mongoUri);

  const adminEmail = 'admin@productreels.local';
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      email: adminEmail,
      name: 'Admin',
      passwordHash: await bcrypt.hash('admin123', 10),
      role: ROLES.ADMIN,
    });
    console.log('Created admin:', adminEmail, 'password: admin123');
  }

  const brokerEmail = 'broker@productreels.local';
  let broker = await User.findOne({ email: brokerEmail });
  if (!broker) {
    broker = await User.create({
      email: brokerEmail,
      name: 'وسيط تجريبي',
      phone: '+971500000001',
      whatsapp: '+971500000001',
      passwordHash: await bcrypt.hash('broker123', 10),
      role: ROLES.BROKER,
      brokerProfile: { bio: 'وسيط منتجات تجريبي — الإمارات', isActive: true },
    });
    console.log('Created broker:', brokerEmail, 'password: broker123');
  } else {
    await User.updateOne(
      { email: brokerEmail },
      {
        $set: {
          phone: '+971500000001',
          whatsapp: '+971500000001',
          'brokerProfile.bio': 'وسيط منتجات تجريبي — الإمارات',
        },
      },
    );
  }

  for (const r of UAE_REGIONS) {
    await Region.findOneAndUpdate({ slug: r.slug }, r, { upsert: true });
  }
  console.log('Seeded UAE emirates');

  const dubai = await Region.findOne({ slug: 'dubai' });
  const legacyRegions = await Region.find({ slug: { $in: LEGACY_REGION_SLUGS } });
  const legacyIds = legacyRegions.map((region) => region._id);

  if (legacyIds.length && dubai) {
    const moved = await Product.updateMany(
      { regionId: { $in: legacyIds } },
      { $set: { regionId: dubai._id } },
    );
    if (moved.modifiedCount) {
      console.log(`Moved ${moved.modifiedCount} product(s) from legacy regions to Dubai`);
    }
  }

  const removed = await Region.deleteMany({ slug: { $in: LEGACY_REGION_SLUGS } });
  if (removed.deletedCount) {
    console.log(`Removed ${removed.deletedCount} legacy region(s)`);
  }

  const seededRegions = await Region.find({ slug: { $in: UAE_REGIONS.map((r) => r.slug) } });
  const regionBySlug = Object.fromEntries(seededRegions.map((region) => [region.slug, region]));

  const fakeBrokers = [
    {
      email: 'mountain.broker@productreels.local',
      name: 'Dubai Offers',
      phone: '+971501112222',
      whatsapp: '+971501112222',
      avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=240&h=240&fit=crop',
      bio: 'Premium lifestyle and travel offers across Dubai and the UAE.',
    },
    {
      email: 'home.broker@productreels.local',
      name: 'Home Deals UAE',
      phone: '+971503334444',
      whatsapp: '+971503334444',
      avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=240&h=240&fit=crop',
      bio: 'Home, electronics, and daily essentials in major UAE emirates.',
    },
  ];

  const fakeBrokerDocs = [];
  for (const fake of fakeBrokers) {
    const fakeBroker = await User.findOneAndUpdate(
      { email: fake.email },
      {
        ...fake,
        passwordHash: await bcrypt.hash('broker123', 10),
        role: ROLES.BROKER,
        brokerProfile: { bio: fake.bio, isActive: true },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    fakeBrokerDocs.push(fakeBroker);
  }

  const demoProducts = [
    {
      broker: fakeBrokerDocs[0],
      title: 'Dubai Travel Package',
      description: 'Short description goes here...',
      keywords: ['travel', 'dubai', 'offer'],
      region: regionBySlug.dubai,
      videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
      thumbnailUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=600&h=900&fit=crop',
    },
    {
      broker: fakeBrokerDocs[0],
      title: 'Abu Dhabi Weekend Offer',
      description: 'A calm weekend offer with direct broker contact.',
      keywords: ['weekend', 'abudhabi', 'travel'],
      region: regionBySlug['abu-dhabi'],
      videoUrl: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
      thumbnailUrl: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=600&h=900&fit=crop',
    },
    {
      broker: fakeBrokerDocs[1],
      title: 'Smart Home Bundle',
      description: 'Approved demo reel for testing orders and calls.',
      keywords: ['home', 'smart', 'bundle'],
      region: regionBySlug.sharjah,
      videoUrl: 'https://media.w3.org/2010/05/sintel/trailer.mp4',
      thumbnailUrl: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=600&h=900&fit=crop',
    },
    {
      broker: fakeBrokerDocs[1],
      title: 'Kitchen Essentials',
      description: 'Order in your emirate and the broker will contact you.',
      keywords: ['kitchen', 'home', 'offer'],
      region: regionBySlug.ajman,
      videoUrl: 'https://media.w3.org/2010/05/bunny/movie.mp4',
      thumbnailUrl: 'https://images.unsplash.com/photo-1556911220-bff31c812dba?w=600&h=900&fit=crop',
    },
  ];

  for (const product of demoProducts) {
    if (!product.region || !product.broker) continue;
    await Product.findOneAndUpdate(
      { title: product.title, brokerId: product.broker._id },
      {
        brokerId: product.broker._id,
        title: product.title,
        description: product.description,
        keywords: product.keywords,
        videoUrl: product.videoUrl,
        thumbnailUrl: product.thumbnailUrl,
        phone: product.broker.phone,
        whatsapp: product.broker.whatsapp,
        regionId: product.region._id,
        status: PRODUCT_STATUS.APPROVED,
        rejectionReason: '',
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }
  console.log('Seeded demo brokers and approved reels (UAE)');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
