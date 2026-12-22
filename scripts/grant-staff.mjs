// Gives an existing account a staff role on one environment (the Neon branch in
// DATABASE_URL_UNPOOLED). Used to create the first Owner; after that, Owners manage staff
// in the admin area.
//
//   npm run staff:grant -- admin@test.com owner
//   npm run staff:grant -- someone@example.com tim-pesanan
//   npm run staff:grant -- someone@example.com --remove
import pg from "pg";

const [email, roleId] = process.argv.slice(2);
if (!email || !roleId) {
  console.error("Usage: npm run staff:grant -- <email> <role-id | --remove>");
  process.exit(1);
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL_UNPOOLED });
await client.connect();
try {
  const branch = process.env.NEON_BRANCH ?? "?";
  const users = (await client.query('select id, name, "createdAt" from neon_auth."user" where lower(email) = lower($1)', [email])).rows;
  if (!users.length) throw new Error(`No account with email ${email} on branch ${branch}. Register it first at /register.`);
  const user = users[0];

  if (roleId === "--remove") {
    const owners = (await client.query("select count(*)::int n from staff_members s join roles r on r.id = s.role_id where r.is_owner")).rows[0].n;
    const isOwner = (await client.query("select 1 from staff_members s join roles r on r.id = s.role_id where r.is_owner and s.user_id = $1", [user.id])).rowCount;
    if (isOwner && owners <= 1) throw new Error("Refusing: this is the last Owner. Make someone else Owner first.");
    await client.query("delete from staff_members where user_id = $1", [user.id]);
    console.log(`branch ${branch}: ${email} is now a customer (staff access removed).`);
  } else {
    const role = (await client.query("select id, name from roles where id = $1", [roleId])).rows[0];
    if (!role) {
      const ids = (await client.query("select id from roles order by id")).rows.map((r) => r.id).join(", ");
      throw new Error(`Unknown role "${roleId}". Roles: ${ids}`);
    }
    await client.query(
      `insert into staff_members (user_id, role_id) values ($1, $2)
       on conflict (user_id) do update set role_id = excluded.role_id`,
      [user.id, role.id],
    );
    console.log(`branch ${branch}: ${email} (${user.name}, registered ${new Date(user.createdAt).toISOString()}) is now ${role.name}.`);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
