import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_SEED_EMAIL;
  const password = process.env.ADMIN_SEED_PASSWORD;

  if (!email || !password) {
    console.warn('⚠️ Missing ADMIN_SEED_EMAIL or ADMIN_SEED_PASSWORD in .env. Skipping seed.');
    return;
  }

  const existingAdmin = await prisma.user.findUnique({
    where: { email },
  });

  if (existingAdmin) {
    console.log('✅ Default admin already exists.');
  } else {
    const passwordHash = await bcrypt.hash(password, 12);

    const admin = await prisma.user.create({
      data: {
        name: 'System Admin',
        email,
        passwordHash,
        role: 'ADMIN',
        status: 'ACTIVE',
      },
    });
    console.log(`🎉 Default admin created or already exists: ${email}`);
  }

  console.log(`🎉 Default admin created or already exists: ${email}`);

  const userEmail = process.env.TEST_USER_EMAIL;
  const userPassword = process.env.TEST_USER_PASSWORD;

  if (userEmail && userPassword) {
    const existingUser = await prisma.user.findUnique({ where: { email: userEmail } });
    if (!existingUser) {
      const userHash = await bcrypt.hash(userPassword, 12);
      await prisma.user.create({
        data: {
          name: 'Test Customer',
          email: userEmail,
          passwordHash: userHash,
          role: 'CUSTOMER',
          status: 'ACTIVE',
        },
      });
      console.log(`🎉 Default user created: ${userEmail}`);
    } else {
      console.log(`✅ Default user already exists: ${userEmail}`);
    }
  }

  console.log('⚠️ Please change the default passwords after your first login!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
