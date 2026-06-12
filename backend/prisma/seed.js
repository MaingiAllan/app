const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  const hash = await bcrypt.hash('password123', 12);

  const alice = await prisma.user.upsert({
    where: { username: 'alice' },
    update: {},
    create: { username: 'alice', displayName: 'Alice', email: 'alice@example.com', passwordHash: hash },
  });

  const bob = await prisma.user.upsert({
    where: { username: 'bob' },
    update: {},
    create: { username: 'bob', displayName: 'Bob', email: 'bob@example.com', passwordHash: hash },
  });

  // Make them friends
  await prisma.friendship.upsert({
    where: { userAId_userBId: { userAId: alice.id, userBId: bob.id } },
    update: {},
    create: { userAId: alice.id, userBId: bob.id },
  });

  // Create a group
  await prisma.group.upsert({
    where: { id: 'seed-group-1' },
    update: {},
    create: {
      id: 'seed-group-1',
      name: 'Alice & Bob',
      ownerId: alice.id,
      members: {
        create: [
          { userId: alice.id, role: 'OWNER' },
          { userId: bob.id,   role: 'MEMBER' },
        ],
      },
    },
  });

  console.log('Seed complete. Users: alice / bob — password: password123');
}

main().catch(console.error).finally(() => prisma.$disconnect());
