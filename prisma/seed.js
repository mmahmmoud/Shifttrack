const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const prisma = new PrismaClient();

function hash(p) { return bcrypt.hashSync(p, 10); }

async function main() {
  console.log("🌱 Seeding ShifTrack...");

  // 1. Service types
  const svcType = await prisma.servicetype.upsert({
    where: { servicetype_id: 1 }, update: {},
    create: { servicetype_name: "Security Services" },
  });
  await prisma.servicetype.upsert({
    where: { servicetype_id: 2 }, update: {},
    create: { servicetype_name: "Facility Management" },
  });

  // 2. Country + Cities
  const country = await prisma.country.upsert({
    where: { country_id: 1 }, update: {},
    create: { country_name: "United Arab Emirates" },
  });
  const city = await prisma.city.upsert({
    where: { city_id: 1 }, update: {},
    create: { country_id: country.country_id, city_name: "Dubai" },
  });
  await prisma.city.upsert({
    where: { city_id: 2 }, update: {},
    create: { country_id: country.country_id, city_name: "Abu Dhabi" },
  });

  // 3. Client features
  const features = ["GPS Tracking", "Multiple Punch", "Overtime", "Break Management", "Reports"];
  for (let i = 0; i < features.length; i++) {
    await prisma.clientFeature.upsert({
      where: { cfeatures_id: i + 1 }, update: {},
      create: { cfeatures_name: features[i] },
    });
  }

  // 4. Top Admin
  const topadmin = await prisma.topadmin.upsert({
    where: { topadmin_username: "admin" }, update: {},
    create: {
      topadmin_name: "Super Admin",
      topadmin_username: "admin",
      topadmin_password_hash: hash("Admin@1234"),
      topadmin_email: "admin@shiftrack.io",
      topadmin_mobile: "+971500000001",
    },
  });
  console.log("✔ Topadmin:", topadmin.topadmin_username);

  // 5. Demo Client
  const client = await prisma.client.upsert({
    where: { clients_id: 1 }, update: {},
    create: {
      servicetype_id: svcType.servicetype_id,
      city_id: city.city_id,
      clients_name: "Demo Manager",
      clients_company: "Demo Security LLC",
      clients_email: "info@demo-security.com",
      clients_mobile: "+971501234567",
      clients_tel: "+97142345678",
      clients_address: "123 Sheikh Zayed Road, Dubai",
      clients_max_users: 50,
      clients_timezone: "Asia/Dubai",
      clients_subscription_end_date: new Date("2026-12-31"),
    },
  });
  console.log("✔ Client:", client.clients_company);

  // 6. Assign features to client
  for (let i = 1; i <= 3; i++) {
    await prisma.clientFeatureAssignment.upsert({
      where: { cfassignment_id: i }, update: {},
      create: { clients_id: client.clients_id, cfeatures_id: i },
    });
  }

  // 7. Client policy
  await prisma.clientPolicy.upsert({
    where: { clients_id_effective_from: { clients_id: client.clients_id, effective_from: new Date("2024-01-01") } },
    update: {},
    create: {
      clients_id: client.clients_id,
      policy_name: "Standard Policy 2024",
      effective_from: new Date("2024-01-01"),
      late_grace_minutes: 10,
      early_leave_grace_minutes: 5,
      overtime_allowed: true,
      overtime_minimum_minutes: 30,
      break_paid: false,
      break_minutes: 60,
      auto_checkout_after_minutes: 600,
      missing_checkin_action: "absent",
      missing_checkout_action: "auto_checkout",
    },
  });
  console.log("✔ Policy created");

  // 8. Permissions
  const permKeys = [
    { key: "view_employees", desc: "View employee list" },
    { key: "manage_employees", desc: "Create/edit/suspend employees" },
    { key: "view_attendance", desc: "View attendance records" },
    { key: "manage_attendance", desc: "Edit attendance records" },
    { key: "view_schedule", desc: "View shift schedules" },
    { key: "manage_schedule", desc: "Create/edit shift assignments" },
    { key: "view_sites", desc: "View sites and positions" },
    { key: "manage_sites", desc: "Create/edit sites and positions" },
    { key: "view_reports", desc: "Access reports" },
    { key: "manage_settings", desc: "Manage roles, policies and accounts" },
  ];
  for (let i = 0; i < permKeys.length; i++) {
    await prisma.permission.upsert({
      where: { permission_key: permKeys[i].key }, update: {},
      create: { permission_key: permKeys[i].key, permission_description: permKeys[i].desc },
    });
  }
  console.log("✔ Permissions created");

  // 9. Roles
  const adminRole = await prisma.role.upsert({
    where: { clients_id_role_name: { clients_id: client.clients_id, role_name: "Admin" } },
    update: {}, create: { clients_id: client.clients_id, role_name: "Admin" },
  });
  const staffRole = await prisma.role.upsert({
    where: { clients_id_role_name: { clients_id: client.clients_id, role_name: "Staff" } },
    update: {}, create: { clients_id: client.clients_id, role_name: "Staff" },
  });

  // Assign all permissions to Admin role
  const allPerms = await prisma.permission.findMany();
  for (const perm of allPerms) {
    await prisma.rolePermission.upsert({
      where: { role_id_permission_id: { role_id: adminRole.role_id, permission_id: perm.permission_id } },
      update: {}, create: { role_id: adminRole.role_id, permission_id: perm.permission_id },
    });
  }
  // Staff gets view permissions
  const viewPerms = allPerms.filter(p => p.permission_key.startsWith("view_"));
  for (const perm of viewPerms) {
    await prisma.rolePermission.upsert({
      where: { role_id_permission_id: { role_id: staffRole.role_id, permission_id: perm.permission_id } },
      update: {}, create: { role_id: staffRole.role_id, permission_id: perm.permission_id },
    });
  }
  console.log("✔ Roles & permissions assigned");

  // 10. User accounts
  const adminAccount = await prisma.useraccount.upsert({
    where: { useraccount_un: "manager" }, update: {},
    create: {
      clients_id: client.clients_id, role_id: adminRole.role_id,
      useraccount_name: "Ahmed Al Mansoori",
      useraccount_email: "manager@demo-security.com",
      useraccount_un: "manager",
      useraccount_pass_hash: hash("Manager@1234"),
    },
  });
  await prisma.useraccount.upsert({
    where: { useraccount_un: "staff01" }, update: {},
    create: {
      clients_id: client.clients_id, role_id: staffRole.role_id,
      useraccount_name: "Sara Operations",
      useraccount_email: "staff@demo-security.com",
      useraccount_un: "staff01",
      useraccount_pass_hash: hash("Staff@1234"),
    },
  });
  console.log("✔ Accounts created");

  // 11. Sites
  const site1 = await prisma.site.upsert({
    where: { site_id: 1 }, update: {},
    create: {
      clients_id: client.clients_id,
      site_name: "Downtown Dubai HQ",
      site_phone: "+97142345678",
      site_email: "hq@demo-security.com",
      site_country: "UAE", site_city: "Dubai",
      site_address: "Burj Khalifa District, Dubai",
      site_lat: 25.1972, site_long: 55.2744, site_radius: 150,
      site_break_paid: false, site_break_minutes: 60,
      site_sdate: new Date("2024-01-01"),
    },
  });
  const site2 = await prisma.site.upsert({
    where: { site_id: 2 }, update: {},
    create: {
      clients_id: client.clients_id,
      site_name: "Dubai Mall Branch",
      site_phone: "+97143456789",
      site_country: "UAE", site_city: "Dubai",
      site_address: "Financial Centre Road, Dubai Mall",
      site_lat: 25.1983, site_long: 55.2796, site_radius: 200,
      site_break_paid: false, site_break_minutes: 30,
    },
  });
  console.log("✔ Sites created");

  // 12. Positions
  const pos1 = await prisma.position.upsert({
    where: { positions_id: 1 }, update: {},
    create: { sites_id: site1.site_id, positions_name: "Main Entrance", positions_address: "Ground Floor Lobby", positions_long: 55.2744, positions_lat: 25.1972 },
  });
  const pos2 = await prisma.position.upsert({
    where: { positions_id: 2 }, update: {},
    create: { sites_id: site1.site_id, positions_name: "Parking Gate", positions_address: "Basement Level 1", positions_long: 55.2740, positions_lat: 25.1968 },
  });
  const pos3 = await prisma.position.upsert({
    where: { positions_id: 3 }, update: {},
    create: { sites_id: site2.site_id, positions_name: "Mall Entrance A", positions_address: "Main Gate", positions_long: 55.2796, positions_lat: 25.1983 },
  });
  console.log("✔ Positions created");

  // 13. Employees
  const emp1 = await prisma.employee.upsert({
    where: { employee_un: "emp001" }, update: {},
    create: {
      clients_id: client.clients_id,
      employee_fname: "Khalid", employee_lname: "Al Rashidi",
      employee_gender: "Male", employee_DOB: new Date("1990-05-15"),
      employee_phone: "+971502345678", employee_email: "khalid@demo-security.com",
      employee_country: "UAE", employee_city: "Dubai",
      employee_address: "Al Barsha, Dubai",
      employee_un: "emp001", employee_pass_hash: hash("Emp@1234"),
      employee_photo: "", employee_start_date: new Date("2024-01-01"),
    },
  });
  const emp2 = await prisma.employee.upsert({
    where: { employee_un: "emp002" }, update: {},
    create: {
      clients_id: client.clients_id,
      employee_fname: "Mohammed", employee_lname: "Al Hashimi",
      employee_gender: "Male", employee_DOB: new Date("1992-08-20"),
      employee_phone: "+971503456789", employee_email: "mohammed@demo-security.com",
      employee_country: "UAE", employee_city: "Dubai",
      employee_address: "Deira, Dubai",
      employee_un: "emp002", employee_pass_hash: hash("Emp@1234"),
      employee_photo: "", employee_start_date: new Date("2024-02-01"),
    },
  });
  const emp3 = await prisma.employee.upsert({
    where: { employee_un: "emp003" }, update: {},
    create: {
      clients_id: client.clients_id,
      employee_fname: "Fatima", employee_lname: "Al Zaabi",
      employee_gender: "Female", employee_DOB: new Date("1995-03-10"),
      employee_phone: "+971504567890", employee_email: "fatima@demo-security.com",
      employee_country: "UAE", employee_city: "Dubai",
      employee_address: "Jumeirah, Dubai",
      employee_un: "emp003", employee_pass_hash: hash("Emp@1234"),
      employee_photo: "", employee_start_date: new Date("2024-03-01"),
    },
  });
  console.log("✔ Employees created");

  // 14. Assign employees to positions
  const ep1 = await prisma.empPos.upsert({
    where: { employee_id_positions_id: { employee_id: emp1.employee_id, positions_id: pos1.positions_id } },
    update: {}, create: { employee_id: emp1.employee_id, positions_id: pos1.positions_id },
  });
  const ep2 = await prisma.empPos.upsert({
    where: { employee_id_positions_id: { employee_id: emp2.employee_id, positions_id: pos2.positions_id } },
    update: {}, create: { employee_id: emp2.employee_id, positions_id: pos2.positions_id },
  });
  const ep3 = await prisma.empPos.upsert({
    where: { employee_id_positions_id: { employee_id: emp3.employee_id, positions_id: pos3.positions_id } },
    update: {}, create: { employee_id: emp3.employee_id, positions_id: pos3.positions_id },
  });
  // emp1 also works at pos2
  const ep4 = await prisma.empPos.upsert({
    where: { employee_id_positions_id: { employee_id: emp1.employee_id, positions_id: pos3.positions_id } },
    update: {}, create: { employee_id: emp1.employee_id, positions_id: pos3.positions_id },
  });
  console.log("✔ Employee-position assignments done");

  // 15. Shift templates
  const shift1 = await prisma.shift.upsert({
    where: { shift_id: 1 }, update: {},
    create: {
      positions_id: pos1.positions_id, shift_name: "Morning Shift",
      shift_start: new Date("1970-01-01T08:00:00Z"),
      shift_end: new Date("1970-01-01T16:00:00Z"),
      shift_duration_minutes: 480, shift_break_minutes: 60, shift_late_permission: 10,
    },
  });
  const shift2 = await prisma.shift.upsert({
    where: { shift_id: 2 }, update: {},
    create: {
      positions_id: pos1.positions_id, shift_name: "Evening Shift",
      shift_start: new Date("1970-01-01T16:00:00Z"),
      shift_end: new Date("1970-01-01T00:00:00Z"),
      shift_duration_minutes: 480, shift_break_minutes: 60, shift_late_permission: 10,
    },
  });
  const shift3 = await prisma.shift.upsert({
    where: { shift_id: 3 }, update: {},
    create: {
      positions_id: pos2.positions_id, shift_name: "Day Shift",
      shift_start: new Date("1970-01-01T09:00:00Z"),
      shift_end: new Date("1970-01-01T17:00:00Z"),
      shift_duration_minutes: 480, shift_break_minutes: 30, shift_late_permission: 15,
    },
  });
  const shift4 = await prisma.shift.upsert({
    where: { shift_id: 4 }, update: {},
    create: {
      positions_id: pos3.positions_id, shift_name: "Mall Shift",
      shift_start: new Date("1970-01-01T10:00:00Z"),
      shift_end: new Date("1970-01-01T22:00:00Z"),
      shift_duration_minutes: 720, shift_break_minutes: 60, shift_late_permission: 10,
    },
  });
  console.log("✔ Shift templates created");

  // 16. Shift assignments for today + past few days
  const assignmentsToCreate = [];
  for (let dayOffset = -3; dayOffset <= 3; dayOffset++) {
    const baseDate = new Date();
    baseDate.setDate(baseDate.getDate() + dayOffset);
    baseDate.setHours(0, 0, 0, 0);

    // emp1 morning shift at pos1
    const s1 = new Date(baseDate); s1.setHours(8, 0, 0, 0);
    const e1 = new Date(baseDate); e1.setHours(16, 0, 0, 0);
    assignmentsToCreate.push({ emppos_id: ep1.emppos_id, clients_id: client.clients_id, shift_id: shift1.shift_id, scheduled_start: s1, scheduled_end: e1 });

    // emp2 day shift at pos2
    const s2 = new Date(baseDate); s2.setHours(9, 0, 0, 0);
    const e2 = new Date(baseDate); e2.setHours(17, 0, 0, 0);
    assignmentsToCreate.push({ emppos_id: ep2.emppos_id, clients_id: client.clients_id, shift_id: shift3.shift_id, scheduled_start: s2, scheduled_end: e2 });

    // emp3 mall shift at pos3
    const s3 = new Date(baseDate); s3.setHours(10, 0, 0, 0);
    const e3 = new Date(baseDate); e3.setHours(22, 0, 0, 0);
    assignmentsToCreate.push({ emppos_id: ep3.emppos_id, clients_id: client.clients_id, shift_id: shift4.shift_id, scheduled_start: s3, scheduled_end: e3 });
  }

  for (const a of assignmentsToCreate) {
    try {
      await prisma.shiftAssignment.create({ data: a });
    } catch (e) { /* skip duplicates */ }
  }
  console.log("✔ Shift assignments created (7 days)");

  // 17. Sample attendance for past days
  const pastAssignments = await prisma.shiftAssignment.findMany({
    where: { clients_id: client.clients_id, scheduled_start: { lt: new Date() } },
    include: { attendance: true },
    orderBy: { scheduled_start: "asc" },
  });

  for (const a of pastAssignments) {
    if (a.attendance) continue;
    const checkin = new Date(a.scheduled_start.getTime() + Math.floor(Math.random() * 15) * 60000);
    const checkout = new Date(a.scheduled_end.getTime() - Math.floor(Math.random() * 10) * 60000);
    const workMins = Math.floor((checkout.getTime() - checkin.getTime()) / 60000);
    const lateMins = Math.max(0, Math.floor((checkin.getTime() - a.scheduled_start.getTime()) / 60000));
    try {
      await prisma.attendance.create({
        data: {
          assignment_id: a.assignment_id,
          clients_id: a.clients_id,
          atte_checkinAt: checkin,
          atten_chekinLat: 25.1972 + (Math.random() - 0.5) * 0.001,
          atten_chekinLong: 55.2744 + (Math.random() - 0.5) * 0.001,
          atten_checkinAccuracy: 10 + Math.random() * 20,
          atten_checkinOutside: false,
          atte_checkoutAt: checkout,
          atten_chekoutLat: 25.1972 + (Math.random() - 0.5) * 0.001,
          atten_chekoutLong: 55.2744 + (Math.random() - 0.5) * 0.001,
          atten_checkoutAccuracy: 10 + Math.random() * 20,
          atten_checkoutOutside: false,
          atten_late_minutes: lateMins,
          atten_early_leave: 0,
          atten_overtime_minutes: 0,
          atten_workminutes: workMins,
          atten_status: "present",
          atten_source: "mobile",
        },
      });
    } catch (e) { /* skip */ }
  }
  console.log("✔ Sample attendance records created");

  console.log("\n✅ Seed complete!\n");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("SaaS Admin:     admin    / Admin@1234");
  console.log("Client Admin:   manager  / Manager@1234");
  console.log("Client Staff:   staff01  / Staff@1234");
  console.log("Employee 1:     emp001   / Emp@1234");
  console.log("Employee 2:     emp002   / Emp@1234");
  console.log("Employee 3:     emp003   / Emp@1234");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
}

main().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());

// Run extra seed for spec-compliant features
async function seedFeatures() {
  const featureKeys = [
    "feature_gps",
    "feature_multiple_punch",
    "feature_overtime",
    "feature_break",
    "feature_face_verify",
    "feature_payroll_export",
    "feature_api",
  ];
  for (let i = 0; i < featureKeys.length; i++) {
    const existing = await prisma.clientFeature.findFirst({ where: { cfeatures_name: featureKeys[i] } });
    if (!existing) {
      await prisma.clientFeature.create({ data: { cfeatures_name: featureKeys[i] } });
    }
  }
  console.log("✔ Feature flags seeded (spec-compliant keys)");
}

seedFeatures().catch(console.error).finally(()=>prisma.$disconnect());
