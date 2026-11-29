import dotenv from 'dotenv';
import connectDB from '../config/db.js';
import { CATEGORY_DEPARTMENT_MAP } from '../config/categories.js';
import Corporation from '../models/Corporation.js';
import Department from '../models/Department.js';
import User from '../models/User.js';
import Complaint from '../models/Complaint.js';
import ComplaintStatusHistory from '../models/ComplaintStatusHistory.js';

dotenv.config();

async function seed() {
  try {
    await connectDB();
    console.log('Clearing existing database records...');

    await Promise.all([
      ComplaintStatusHistory.deleteMany({}),
      Complaint.deleteMany({}),
      User.deleteMany({}),
      Department.deleteMany({}),
      Corporation.deleteMany({}),
    ]);

    // 1. Create Demo Corporation
    const corporation = await Corporation.create({
      name: 'Pune Municipal Corporation',
      city: 'Pune',
      state: 'Maharashtra',
      isActive: true,
    });

    // 2. Group categories by department name and create Department docs
    const deptCategoryGroups = {};
    for (const [category, deptName] of Object.entries(CATEGORY_DEPARTMENT_MAP)) {
      if (!deptCategoryGroups[deptName]) {
        deptCategoryGroups[deptName] = [];
      }
      deptCategoryGroups[deptName].push(category);
    }

    const departmentsByName = {};
    const staffCredentials = [];
    let phoneSuffix = 1;

    for (const [deptName, categories] of Object.entries(deptCategoryGroups)) {
      const dept = await Department.create({
        name: deptName,
        corporationId: corporation._id,
        supportedCategories: categories,
        isActive: true,
      });
      departmentsByName[deptName] = dept;

      const staffPhone = `90000000${String(phoneSuffix).padStart(2, '0')}`;
      phoneSuffix += 1;

      await User.create({
        name: `Staff - ${deptName}`,
        phone: staffPhone,
        password: 'staff123',
        role: 'staff',
        corporationId: corporation._id,
        departmentId: dept._id,
      });

      staffCredentials.push({ department: deptName, phone: staffPhone, password: 'staff123' });
    }

    // 3. Create Demo Citizen
    const citizen = await User.create({
      name: 'Demo Citizen',
      phone: '9999999999',
      email: 'citizen@jansuno.local',
      password: 'citizen123',
      role: 'citizen',
    });

    // 4. Create 5 Sample Complaints
    const sampleSpecs = [
      {
        category: 'road_damage',
        description: 'Large pothole near FC Road signal causing traffic slowdown.',
        status: 'PENDING_VERIFICATION',
        coords: [73.8415, 18.5284],
      },
      {
        category: 'garbage_accumulation',
        description: 'Garbage pile overflowing outside Kothrud bus stand.',
        status: 'IN_PROCESS',
        explanation: 'Sanitation vehicle has been dispatched to clear the site.',
        coords: [73.8157, 18.5074],
      },
      {
        category: 'streetlight_damage',
        description: 'Three streetlights not working on Baner main stretch.',
        status: 'RESOLVED',
        explanation: 'Faulty LED fixtures replaced and power restored.',
        coords: [73.7868, 18.559],
      },
      {
        category: 'other_civic_issue',
        description: 'Unclear report submitted without photo.',
        status: 'REJECTED',
        explanation: 'The reported issue could not be verified at the provided location.',
        coords: [73.8567, 18.5204],
      },
      {
        category: 'water_leakage',
        description: 'Drinking water pipeline leaking near Shivajinagar junction.',
        status: 'PENDING_VERIFICATION',
        coords: [73.8478, 18.5308],
      },
    ];

    for (const spec of sampleSpecs) {
      const deptName = CATEGORY_DEPARTMENT_MAP[spec.category];
      const dept = departmentsByName[deptName];
      const staffUser = await User.findOne({ departmentId: dept._id });

      const complaint = await Complaint.create({
        citizenId: citizen._id,
        corporationId: corporation._id,
        departmentId: dept._id,
        category: spec.category,
        originalDescription: spec.description,
        originalLanguage: 'en-IN',
        location: { type: 'Point', coordinates: spec.coords },
        status: spec.status,
      });

      await ComplaintStatusHistory.create({
        complaintId: complaint._id,
        previousStatus: 'NEW',
        newStatus: 'PENDING_VERIFICATION',
        explanation: 'Complaint submitted and awaiting verification',
        updatedBy: citizen._id,
      });

      if (spec.status !== 'PENDING_VERIFICATION') {
        await ComplaintStatusHistory.create({
          complaintId: complaint._id,
          previousStatus: 'PENDING_VERIFICATION',
          newStatus: spec.status,
          explanation: spec.explanation,
          updatedBy: staffUser._id,
        });
      }
    }

    console.log('\n=== JanSuno Seed Complete ===');
    console.log('Citizen Login: phone=9999999999 | password=citizen123');
    console.log('Staff Logins (password=staff123):');
    staffCredentials.forEach((s) => {
      console.log(`  - ${s.department}: phone=${s.phone}`);
    });
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
}

seed();
