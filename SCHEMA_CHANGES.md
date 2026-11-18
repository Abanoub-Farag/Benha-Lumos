# Required Schema Changes for Campaigns

## 1. Add Missing Campaign Fields

Update the `Campaign` model in `backend/prisma/schema.prisma`:

```prisma
model Campaign {
  id           Int            @id @default(autoincrement())
  title        String         @db.VarChar(255)
  region       String         @db.VarChar(100)
  description  String
  goalAmount   Decimal        @default(0) @map("goal_amount") @db.Decimal(12, 2)
  raisedAmount Decimal        @default(0) @map("raised_amount") @db.Decimal(12, 2)
  status       CampaignStatus @default(draft)
  createdBy    Int?           @map("created_by")
  startDate    DateTime?      @map("start_date") @db.Date
  endDate      DateTime?      @map("end_date") @db.Date

  // NEW FIELDS (add these)
  category         String?   @db.VarChar(100)
  summary          String?   @db.VarChar(200)
  coverImage       String?   @map("cover_image") @db.VarChar(500)
  rejectionReason  String?   @map("rejection_reason") @db.Text
  publishedAt      DateTime? @map("published_at") @db.Timestamptz(6)
  beneficiaries    String?   @db.VarChar(100)

  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  creator   User?      @relation(fields: [createdBy], references: [id], onDelete: SetNull)
  donations Donation[]

  @@index([createdBy], map: "idx_campaigns_created_by")
  @@index([status], map: "idx_campaigns_status")
  @@map("campaigns")
}
```

### Field Descriptions:
- **category** - Campaign category (Education, Healthcare, Food Assistance, etc.)
- **summary** - Short description for campaign cards (150-200 chars)
- **coverImage** - URL or file path to uploaded cover image (recommend storing path to uploaded file, not base64)
- **rejectionReason** - Admin's reason for rejecting a campaign (shown in admin panel)
- **publishedAt** - Timestamp when campaign was first published (set when status changes to `active`)
- **beneficiaries** - Friendly description like "200 families" or "50 children"

## 2. Add RevokedToken Model

Add this new model to handle JWT token revocation (required by `auth.middleware.js`):

```prisma
model RevokedToken {
  id        Int      @id @default(autoincrement())
  token     String   @unique @db.VarChar(500)
  revokedAt DateTime @default(now()) @map("revoked_at") @db.Timestamptz(6)

  @@index([token], map: "idx_revoked_tokens_token")
  @@map("revoked_tokens")
}
```

## 3. Optional: Add Campaign Audit Log

For tracking all changes to campaigns (shown in admin "Audit History" timeline):

```prisma
model CampaignAudit {
  id         Int      @id @default(autoincrement())
  campaignId Int      @map("campaign_id")
  action     String   @db.VarChar(50)  // "created", "status_changed", "edited", "deleted"
  oldValue   String?  @map("old_value") @db.Text  // JSON snapshot of old state
  newValue   String?  @map("new_value") @db.Text  // JSON snapshot of new state
  userId     Int?     @map("user_id")              // Who performed the action
  createdAt  DateTime @default(now()) @map("created_at") @db.Timestamptz(6)

  campaign Campaign @relation(fields: [campaignId], references: [id], onDelete: Cascade)
  user     User?    @relation(fields: [userId], references: [id], onDelete: SetNull)

  @@index([campaignId], map: "idx_campaign_audit_campaign_id")
  @@map("campaign_audits")
}
```

**Then update Campaign model to include:**
```prisma
model Campaign {
  // ... existing fields ...
  auditLogs CampaignAudit[]  // Add this relation
}
```

**And update User model to include:**
```prisma
model User {
  // ... existing relations ...
  campaignAudits CampaignAudit[]  // Add this relation
}
```

## 4. Migration Steps

After making the schema changes:

```bash
# Generate migration
cd backend
npx prisma migrate dev --name add_campaign_fields

# Or for production
npx prisma migrate deploy

# Regenerate Prisma Client
npx prisma generate
```

## 5. Backward Compatibility Notes

All new fields are **nullable** (optional), so:
- Existing campaigns will have `NULL` for new fields
- The backend will handle nulls gracefully (return `null` in DTOs)
- The frontend should check for null before displaying

## 6. Service Code Updates After Schema Changes

Once the schema is updated, you can enhance the service to use the new fields:

### In `campaigns.service.js`, update `validateCampaignData`:

```javascript
const createCampaignSchema = z.object({
  title: z.string().trim().min(5).max(100),
  region: z.string().trim().min(1).max(100),
  description: z.string().trim().min(30).max(2000),
  goalAmount: z.union([z.number(), z.string()]).pipe(z.coerce.number().min(100).finite()),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  currency: z.string().optional(),
  status: z.enum(['draft', 'pending_review']).optional(),
  // NEW FIELDS
  category: z.string().trim().min(1).max(100).optional(),
  summary: z.string().trim().max(200).optional(),
  coverImage: z.string().trim().max(500).optional(),
  beneficiaries: z.string().trim().max(100).optional()
});
```

### Update `toCampaignDto` to include new fields:

```javascript
const dto = {
  id: campaign.id,
  code,
  title: campaign.title,
  description: campaign.description,
  region: campaign.region,
  category: campaign.category,          // NEW
  summary: campaign.summary,            // NEW
  coverImage: campaign.coverImage,      // NEW
  beneficiaries: campaign.beneficiaries, // NEW
  goalAmount,
  raisedAmount,
  percentFunded,
  status: campaign.status,
  displayStatus,
  startDate: campaign.startDate ? campaign.startDate.toISOString().split('T')[0] : null,
  endDate: campaign.endDate ? campaign.endDate.toISOString().split('T')[0] : null,
  daysLeft,
  publishedAt: campaign.publishedAt ? campaign.publishedAt.toISOString() : null,  // NEW
  rejectionReason: campaign.rejectionReason,  // NEW (consider admin-only)
  createdBy: campaign.createdBy,
  createdAt: campaign.createdAt.toISOString(),
  updatedAt: campaign.updatedAt.toISOString()
};
```

### Update `createCampaign` to save new fields:

```javascript
const campaign = await prisma.campaign.create({
  data: {
    title: validated.title,
    region: validated.region,
    description: validated.description,
    goalAmount: new Prisma.Decimal(validated.goalAmount),
    startDate: new Date(validated.startDate),
    endDate: new Date(validated.endDate),
    status,
    createdBy: actor.id,
    // NEW FIELDS
    category: validated.category || null,
    summary: validated.summary || null,
    coverImage: validated.coverImage || null,
    beneficiaries: validated.beneficiaries || null
  },
  include: {
    creator: {
      select: { id: true, name: true, email: true }
    }
  }
});
```

### Update `changeCampaignStatus` to set `publishedAt`:

```javascript
// In the approve/publish actions:
const updateData = { status: transition.to };

// Set publishedAt when first publishing
if (['approve', 'publish'].includes(action) && campaign.status !== 'active') {
  updateData.publishedAt = new Date();
}

// Set rejectionReason when rejecting
if (action === 'reject') {
  updateData.rejectionReason = reason;
}

const result = await tx.campaign.update({
  where: { id: campaignId },
  data: updateData,
  include: {
    creator: {
      select: { id: true, name: true, email: true }
    }
  }
});
```

## 7. Complete Schema File Example

Here's what the relevant section should look like after all changes:

```prisma
model Campaign {
  id               Int            @id @default(autoincrement())
  title            String         @db.VarChar(255)
  region           String         @db.VarChar(100)
  description      String
  goalAmount       Decimal        @default(0) @map("goal_amount") @db.Decimal(12, 2)
  raisedAmount     Decimal        @default(0) @map("raised_amount") @db.Decimal(12, 2)
  status           CampaignStatus @default(draft)
  createdBy        Int?           @map("created_by")
  startDate        DateTime?      @map("start_date") @db.Date
  endDate          DateTime?      @map("end_date") @db.Date
  category         String?        @db.VarChar(100)
  summary          String?        @db.VarChar(200)
  coverImage       String?        @map("cover_image") @db.VarChar(500)
  rejectionReason  String?        @map("rejection_reason") @db.Text
  publishedAt      DateTime?      @map("published_at") @db.Timestamptz(6)
  beneficiaries    String?        @db.VarChar(100)

  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  creator   User?           @relation(fields: [createdBy], references: [id], onDelete: SetNull)
  donations Donation[]
  auditLogs CampaignAudit[]

  @@index([createdBy], map: "idx_campaigns_created_by")
  @@index([status], map: "idx_campaigns_status")
  @@map("campaigns")
}

model RevokedToken {
  id        Int      @id @default(autoincrement())
  token     String   @unique @db.VarChar(500)
  revokedAt DateTime @default(now()) @map("revoked_at") @db.Timestamptz(6)

  @@index([token], map: "idx_revoked_tokens_token")
  @@map("revoked_tokens")
}

model CampaignAudit {
  id         Int      @id @default(autoincrement())
  campaignId Int      @map("campaign_id")
  action     String   @db.VarChar(50)
  oldValue   String?  @map("old_value") @db.Text
  newValue   String?  @map("new_value") @db.Text
  userId     Int?     @map("user_id")
  createdAt  DateTime @default(now()) @map("created_at") @db.Timestamptz(6)

  campaign Campaign @relation(fields: [campaignId], references: [id], onDelete: Cascade)
  user     User?    @relation(fields: [userId], references: [id], onDelete: SetNull)

  @@index([campaignId], map: "idx_campaign_audit_campaign_id")
  @@map("campaign_audits")
}

model User {
  // ... existing fields ...
  campaigns              Campaign[]
  campaignAudits         CampaignAudit[]  // ADD THIS
  // ... rest of relations ...
}
```

## 8. Testing After Migration

After running the migration, verify:
1. Existing campaigns still load (with new fields as NULL)
2. New campaigns can be created with all fields
3. The API returns the new fields in responses
4. Old frontend code still works (ignores unknown fields)

---

**Important:** These schema changes are **required** for full frontend compatibility but **not required** for the current backend implementation to work. The backend gracefully handles missing columns by accepting-and-ignoring them on input and returning `null` on output.
