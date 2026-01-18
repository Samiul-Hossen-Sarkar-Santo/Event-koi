/**
 * Migration Script: Update events from old schema to new schema
 * 
 * Changes:
 * - approvalStatus: 'approved' → status: 'active'
 * - approvalStatus: 'pending' → status: 'active' (events go live immediately now)
 * - approvalStatus: 'rejected' → status: 'removed'
 * - Removes deprecated fields
 * 
 * Run with: node scripts/migrate-events.js
 */

require('dotenv').config();
const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/event-koi';

async function migrate() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('Connected!\n');

    const db = mongoose.connection.db;
    const eventsCollection = db.collection('events');

    // Get count of events to migrate
    const totalEvents = await eventsCollection.countDocuments();
    console.log(`Found ${totalEvents} events in database\n`);

    // Migration 1: approvalStatus 'approved' → status 'active'
    const approvedResult = await eventsCollection.updateMany(
      { approvalStatus: 'approved', status: { $exists: false } },
      { 
        $set: { status: 'active' },
        $unset: { 
          approvalStatus: '',
          adminRemarks: '',
          rejectionReason: '',
          requestedChanges: '',
          approvedBy: '',
          approvedAt: '',
          reviewHistory: '',
          deletionStatus: '',
          deletionRequestedBy: '',
          deletionRequestedAt: '',
          deletionReason: '',
          deletionApprovedBy: '',
          deletionApprovedAt: '',
          canResubmit: '',
          resubmissionCount: '',
          lastResubmittedAt: '',
          isEdit: '',
          originalEventId: '',
          editReason: '',
          registrations: '',
          registrationMethod: ''
        }
      }
    );
    console.log(`✅ Migrated ${approvedResult.modifiedCount} approved events → active`);

    // Migration 2: approvalStatus 'pending' → status 'active' (go live immediately)
    const pendingResult = await eventsCollection.updateMany(
      { approvalStatus: 'pending', status: { $exists: false } },
      { 
        $set: { status: 'active' },
        $unset: { 
          approvalStatus: '',
          adminRemarks: '',
          rejectionReason: '',
          requestedChanges: '',
          approvedBy: '',
          approvedAt: '',
          reviewHistory: '',
          deletionStatus: '',
          deletionRequestedBy: '',
          deletionRequestedAt: '',
          deletionReason: '',
          deletionApprovedBy: '',
          deletionApprovedAt: '',
          canResubmit: '',
          resubmissionCount: '',
          lastResubmittedAt: '',
          isEdit: '',
          originalEventId: '',
          editReason: '',
          registrations: '',
          registrationMethod: ''
        }
      }
    );
    console.log(`✅ Migrated ${pendingResult.modifiedCount} pending events → active`);

    // Migration 3: approvalStatus 'rejected' → status 'removed'
    const rejectedResult = await eventsCollection.updateMany(
      { approvalStatus: 'rejected', status: { $exists: false } },
      { 
        $set: { status: 'removed' },
        $unset: { 
          approvalStatus: '',
          adminRemarks: '',
          rejectionReason: '',
          requestedChanges: '',
          approvedBy: '',
          approvedAt: '',
          reviewHistory: '',
          deletionStatus: '',
          deletionRequestedBy: '',
          deletionRequestedAt: '',
          deletionReason: '',
          deletionApprovedBy: '',
          deletionApprovedAt: '',
          canResubmit: '',
          resubmissionCount: '',
          lastResubmittedAt: '',
          isEdit: '',
          originalEventId: '',
          editReason: '',
          registrations: '',
          registrationMethod: ''
        }
      }
    );
    console.log(`✅ Migrated ${rejectedResult.modifiedCount} rejected events → removed`);

    // Migration 4: Events with no status field at all → active
    const noStatusResult = await eventsCollection.updateMany(
      { status: { $exists: false } },
      { $set: { status: 'active' } }
    );
    console.log(`✅ Set status for ${noStatusResult.modifiedCount} events without status`);

    // Migration 5: Initialize clickTracking for events without it
    const clickTrackingResult = await eventsCollection.updateMany(
      { clickTracking: { $exists: false } },
      { 
        $set: { 
          clickTracking: { 
            totalClicks: 0, 
            registrationClicks: 0 
          } 
        } 
      }
    );
    console.log(`✅ Initialized clickTracking for ${clickTrackingResult.modifiedCount} events`);

    // Summary
    console.log('\n========================================');
    console.log('Migration complete!');
    console.log('========================================');
    
    const activeCount = await eventsCollection.countDocuments({ status: 'active' });
    const suspendedCount = await eventsCollection.countDocuments({ status: 'suspended' });
    const removedCount = await eventsCollection.countDocuments({ status: 'removed' });
    
    console.log(`\nCurrent event counts:`);
    console.log(`  Active: ${activeCount}`);
    console.log(`  Suspended: ${suspendedCount}`);
    console.log(`  Removed: ${removedCount}`);

  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('\nDisconnected from MongoDB');
  }
}

migrate();
