import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { buildDocuments, buildMilestones } from "../src/lib/templates";
import type { LoanProgram, LoanStage, LoanType } from "../src/generated/prisma/enums";

/**
 * Demo data so the app has something to show on a fresh database.
 * Safe to re-run: it clears the tables it owns first.
 */

const connectionString =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not set — copy .env.example to .env first.");
}

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

/** Days from today, as a Date. */
function days(offset: number) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + offset);
  return date;
}

/** How far through the checklists a loan at this stage should be. */
const STAGE_PROGRESS: Record<LoanStage, number> = {
  LEAD: 0.04,
  PRE_APPROVAL: 0.18,
  APPLICATION: 0.32,
  PROCESSING: 0.5,
  UNDERWRITING: 0.68,
  CONDITIONAL_APPROVAL: 0.8,
  CLEAR_TO_CLOSE: 0.9,
  CLOSING: 0.95,
  FUNDED: 1,
};

const STAGE_ORDER: LoanStage[] = [
  "LEAD",
  "PRE_APPROVAL",
  "APPLICATION",
  "PROCESSING",
  "UNDERWRITING",
  "CONDITIONAL_APPROVAL",
  "CLEAR_TO_CLOSE",
  "CLOSING",
  "FUNDED",
];

async function main() {
  console.log("Clearing existing data…");
  await db.activity.deleteMany();
  await db.note.deleteMany();
  await db.task.deleteMany();
  await db.loanDocument.deleteMany();
  await db.loanMilestone.deleteMany();
  await db.loan.deleteMany();
  await db.client.deleteMany();
  await db.referralPartner.deleteMany();
  await db.user.deleteMany();

  console.log("Seeding loan officers…");
  const [dana, marcus] = await Promise.all([
    db.user.create({
      data: {
        name: "Dana Whitfield",
        email: "dana@brightpathmortgage.com",
        phone: "5035550142",
        title: "Senior Loan Officer",
        nmlsId: "1184920",
      },
    }),
    db.user.create({
      data: {
        name: "Marcus Ellery",
        email: "marcus@brightpathmortgage.com",
        phone: "5035550188",
        title: "Loan Officer",
        nmlsId: "1420773",
      },
    }),
  ]);

  console.log("Seeding referral partners…");
  const [rivera, kaplan, chen, webLeads] = await Promise.all([
    db.referralPartner.create({
      data: {
        name: "Sofia Rivera",
        company: "Cedar & Oak Realty",
        type: "REALTOR",
        email: "sofia@cedaroak.com",
        phone: "5035550110",
        notes: "Sends 2-3 buyers a month. Expects same-day pre-approval turnaround.",
      },
    }),
    db.referralPartner.create({
      data: {
        name: "Ben Kaplan",
        company: "Kaplan Tax Group",
        type: "CPA",
        email: "ben@kaplantax.com",
        phone: "5035550123",
        notes: "Good source for self-employed borrowers.",
      },
    }),
    db.referralPartner.create({
      data: {
        name: "Grace Chen",
        company: "Northline Realty",
        type: "REALTOR",
        email: "grace@northline.com",
        phone: "5035550164",
      },
    }),
    db.referralPartner.create({
      data: {
        name: "Home Loan Search Ads",
        type: "ONLINE",
        notes: "Paid search leads. Lower conversion, steady volume.",
      },
    }),
  ]);

  console.log("Seeding clients…");
  const alicia = await db.client.create({
    data: {
      firstName: "Alicia",
      lastName: "Nguyen",
      email: "alicia.nguyen@example.com",
      phone: "5035550101",
      status: "ACTIVE",
      dateOfBirth: new Date("1989-04-17T12:00:00Z"),
      ssnLast4: "4417",
      maritalStatus: "Married",
      street: "82 Larkspur Ln",
      city: "Portland",
      state: "OR",
      zip: "97214",
      employer: "Vestige Health",
      jobTitle: "Nurse Practitioner",
      yearsEmployed: 6.5,
      annualIncome: 148000,
      monthlyDebts: 1240,
      creditScore: 764,
      preferredContact: "Text",
      background:
        "Upsizing from a condo. Wants to stay under $4,200/mo all-in. Flexible on close date.",
      referralPartnerId: rivera.id,
    },
  });

  const daniel = await db.client.create({
    data: {
      firstName: "Daniel",
      lastName: "Nguyen",
      email: "dan.nguyen@example.com",
      phone: "5035550102",
      status: "ACTIVE",
      maritalStatus: "Married",
      employer: "Ridgeline Software",
      jobTitle: "Engineering Manager",
      yearsEmployed: 4,
      annualIncome: 172000,
      creditScore: 781,
      referralPartnerId: rivera.id,
    },
  });

  const marcusO = await db.client.create({
    data: {
      firstName: "Marcus",
      lastName: "Okonkwo",
      email: "m.okonkwo@example.com",
      phone: "2535550103",
      status: "ACTIVE",
      street: "1140 Harbor View Dr",
      city: "Tacoma",
      state: "WA",
      zip: "98402",
      employer: "Self-employed — Okonkwo Design Studio",
      jobTitle: "Owner",
      yearsEmployed: 8,
      annualIncome: 210000,
      monthlyDebts: 2100,
      creditScore: 728,
      background:
        "Self-employed: needs 2 years of business returns and a YTD P&L. Cash-out to fund a studio expansion.",
      referralPartnerId: kaplan.id,
    },
  });

  const priya = await db.client.create({
    data: {
      firstName: "Priya",
      lastName: "Raman",
      email: "priya.raman@example.com",
      phone: "5035550104",
      status: "ACTIVE",
      employer: "Cascade Public Schools",
      jobTitle: "Teacher",
      yearsEmployed: 11,
      annualIncome: 82000,
      monthlyDebts: 640,
      creditScore: 712,
      firstTimeBuyer: true,
      preferredContact: "Email",
      background: "First-time buyer on FHA. Gift funds coming from her parents.",
      referralPartnerId: chen.id,
    },
  });

  const ray = await db.client.create({
    data: {
      firstName: "Ray",
      lastName: "Delgado",
      email: "ray.delgado@example.com",
      phone: "3605550105",
      status: "ACTIVE",
      employer: "US Army (Retired)",
      jobTitle: "Veteran",
      annualIncome: 96000,
      monthlyDebts: 810,
      creditScore: 745,
      firstTimeBuyer: true,
      background: "VA loan, zero down. COE already on file.",
      referralPartnerId: chen.id,
    },
  });

  const hannah = await db.client.create({
    data: {
      firstName: "Hannah",
      lastName: "Brooks",
      email: "hannah.brooks@example.com",
      phone: "5415550106",
      status: "PAST_CLIENT",
      employer: "Meridian Logistics",
      jobTitle: "Operations Director",
      annualIncome: 134000,
      creditScore: 791,
      referralPartnerId: rivera.id,
    },
  });

  const tomas = await db.client.create({
    data: {
      firstName: "Tomas",
      lastName: "Bergeron",
      email: "tomas.b@example.com",
      phone: "5035550107",
      status: "LEAD",
      annualIncome: 68000,
      creditScore: 668,
      firstTimeBuyer: true,
      background: "Web form lead. Needs to pay down a card before he qualifies.",
      referralPartnerId: webLeads.id,
    },
  });

  const wen = await db.client.create({
    data: {
      firstName: "Wen",
      lastName: "Li",
      email: "wen.li@example.com",
      phone: "2065550108",
      status: "PROSPECT",
      employer: "Harbor Biotech",
      jobTitle: "Research Scientist",
      annualIncome: 158000,
      creditScore: 802,
      background: "Rate shopping a refi. Will move if we can beat 6.25%.",
    },
  });

  console.log("Seeding loans…");

  type LoanSeed = {
    clientId: string;
    coBorrowerId?: string;
    stage: LoanStage;
    loanType: LoanType;
    loanProgram: LoanProgram;
    officerId: string;
    partnerId?: string;
    selfEmployed?: boolean;
    data: Record<string, unknown>;
  };

  const loanSeeds: LoanSeed[] = [
    {
      clientId: alicia.id,
      coBorrowerId: daniel.id,
      stage: "UNDERWRITING",
      loanType: "PURCHASE",
      loanProgram: "CONVENTIONAL",
      officerId: dana.id,
      partnerId: rivera.id,
      data: {
        propertyStreet: "1427 Alder Crest Rd",
        propertyCity: "Portland",
        propertyState: "OR",
        propertyZip: "97229",
        propertyType: "SINGLE_FAMILY",
        purchasePrice: 725000,
        appraisedValue: 731000,
        loanAmount: 580000,
        downPayment: 145000,
        interestRate: 6.375,
        apr: 6.492,
        estimatedClosingCosts: 12400,
        points: 0.5,
        rateLocked: true,
        rateLockedAt: days(-12),
        rateLockExpiresAt: days(18),
        lenderName: "Summit Wholesale",
        lenderContact: "Erin Vasquez — erin@summitwholesale.com",
        lenderLoanId: "SW-884120",
        titleCompany: "Cascade Title",
        escrowNumber: "ESC-55219",
        appraiserName: "Nolan Reyes",
        applicationDate: days(-24),
        targetCloseDate: days(21),
        priority: "HIGH",
      },
    },
    {
      clientId: marcusO.id,
      stage: "PROCESSING",
      loanType: "REFINANCE_CASH_OUT",
      loanProgram: "NON_QM",
      officerId: dana.id,
      partnerId: kaplan.id,
      selfEmployed: true,
      data: {
        propertyStreet: "1140 Harbor View Dr",
        propertyCity: "Tacoma",
        propertyState: "WA",
        propertyZip: "98402",
        propertyType: "SINGLE_FAMILY",
        appraisedValue: 890000,
        loanAmount: 615000,
        interestRate: 7.125,
        apr: 7.288,
        estimatedClosingCosts: 9800,
        rateLocked: false,
        lenderName: "Anchor Portfolio Lending",
        lenderContact: "Priya Shah",
        titleCompany: "Puget Title & Escrow",
        applicationDate: days(-15),
        targetCloseDate: days(34),
      },
    },
    {
      clientId: priya.id,
      stage: "CONDITIONAL_APPROVAL",
      loanType: "PURCHASE",
      loanProgram: "FHA",
      officerId: marcus.id,
      partnerId: chen.id,
      data: {
        propertyStreet: "2208 Winslow Ave",
        propertyCity: "Salem",
        propertyState: "OR",
        propertyZip: "97302",
        propertyType: "TOWNHOUSE",
        purchasePrice: 342000,
        appraisedValue: 342000,
        loanAmount: 330030,
        downPayment: 11970,
        interestRate: 6.125,
        apr: 6.874,
        estimatedClosingCosts: 8200,
        rateLocked: true,
        rateLockedAt: days(-20),
        rateLockExpiresAt: days(9),
        lenderName: "Evergreen Direct",
        lenderContact: "Tom Ridley",
        lenderLoanId: "EG-40218",
        titleCompany: "Willamette Title",
        applicationDate: days(-31),
        targetCloseDate: days(11),
        priority: "URGENT",
      },
    },
    {
      clientId: ray.id,
      stage: "CLEAR_TO_CLOSE",
      loanType: "PURCHASE",
      loanProgram: "VA",
      officerId: marcus.id,
      partnerId: chen.id,
      data: {
        propertyStreet: "77 Sagebrook Ct",
        propertyCity: "Vancouver",
        propertyState: "WA",
        propertyZip: "98663",
        propertyType: "SINGLE_FAMILY",
        purchasePrice: 468000,
        appraisedValue: 470000,
        loanAmount: 468000,
        downPayment: 0,
        interestRate: 5.875,
        apr: 6.031,
        estimatedClosingCosts: 7400,
        rateLocked: true,
        rateLockedAt: days(-28),
        rateLockExpiresAt: days(6),
        lenderName: "Patriot Home Lending",
        lenderContact: "Dee Alvarez",
        lenderLoanId: "PHL-77341",
        titleCompany: "Columbia Title",
        escrowNumber: "ESC-90114",
        applicationDate: days(-40),
        targetCloseDate: days(5),
        priority: "HIGH",
      },
    },
    {
      clientId: wen.id,
      stage: "PRE_APPROVAL",
      loanType: "REFINANCE_RATE_TERM",
      loanProgram: "CONVENTIONAL",
      officerId: dana.id,
      data: {
        propertyStreet: "915 Fernwood St",
        propertyCity: "Seattle",
        propertyState: "WA",
        propertyZip: "98115",
        propertyType: "SINGLE_FAMILY",
        appraisedValue: 810000,
        loanAmount: 520000,
        interestRate: 6.25,
        rateLocked: false,
        applicationDate: days(-4),
        targetCloseDate: days(52),
      },
    },
    {
      clientId: tomas.id,
      stage: "LEAD",
      loanType: "PURCHASE",
      loanProgram: "FHA",
      officerId: marcus.id,
      partnerId: webLeads.id,
      data: {
        propertyCity: "Beaverton",
        propertyState: "OR",
        propertyType: "CONDO",
        purchasePrice: 295000,
        loanAmount: 285000,
        priority: "LOW",
      },
    },
    {
      clientId: hannah.id,
      stage: "FUNDED",
      loanType: "PURCHASE",
      loanProgram: "JUMBO",
      officerId: dana.id,
      partnerId: rivera.id,
      data: {
        propertyStreet: "3301 Kestrel Ridge",
        propertyCity: "Bend",
        propertyState: "OR",
        propertyZip: "97703",
        propertyType: "SINGLE_FAMILY",
        purchasePrice: 1150000,
        appraisedValue: 1160000,
        loanAmount: 862500,
        downPayment: 287500,
        interestRate: 6.75,
        apr: 6.883,
        estimatedClosingCosts: 16200,
        rateLocked: true,
        rateLockedAt: days(-70),
        rateLockExpiresAt: days(-12),
        lenderName: "Summit Wholesale",
        lenderContact: "Erin Vasquez",
        lenderLoanId: "SW-871004",
        titleCompany: "Deschutes Title",
        applicationDate: days(-82),
        targetCloseDate: days(-14),
        actualCloseDate: days(-14),
        fundedDate: days(-13),
        status: "FUNDED",
      },
    },
  ];

  const year = new Date().getFullYear();
  const createdLoans: { id: string }[] = [];
  let sequence = 1;

  for (const seed of loanSeeds) {
    const loanNumber = `LN-${year}-${String(sequence++).padStart(4, "0")}`;

    const milestones = buildMilestones(seed.loanType, seed.loanProgram);
    const documents = buildDocuments(seed.loanType, seed.loanProgram, {
      selfEmployed: seed.selfEmployed,
    });

    const stageIndex = STAGE_ORDER.indexOf(seed.stage);
    const milestoneCutoff = Math.floor(milestones.length * STAGE_PROGRESS[seed.stage]);
    const docCutoff = Math.floor(documents.length * STAGE_PROGRESS[seed.stage]);

    const loan = await db.loan.create({
      data: {
        loanNumber,
        clientId: seed.clientId,
        coBorrowerId: seed.coBorrowerId,
        loanOfficerId: seed.officerId,
        referralPartnerId: seed.partnerId,
        stage: seed.stage,
        loanType: seed.loanType,
        loanProgram: seed.loanProgram,
        ...seed.data,
        milestones: {
          create: milestones.map((milestone, index) => ({
            name: milestone.name,
            description: milestone.description ?? null,
            stage: milestone.stage,
            position: milestone.position,
            required: milestone.required ?? true,
            status:
              index < milestoneCutoff
                ? "COMPLETE"
                : index === milestoneCutoff
                  ? "IN_PROGRESS"
                  : "PENDING",
            completedAt: index < milestoneCutoff ? days(-stageIndex * 2 - 1) : null,
          })),
        },
        documents: {
          create: documents.map((doc, index) => ({
            name: doc.name,
            description: doc.description ?? null,
            category: doc.category,
            source: doc.source ?? "BORROWER",
            required: doc.required ?? true,
            status:
              index < docCutoff
                ? "APPROVED"
                : index === docCutoff
                  ? "IN_REVIEW"
                  : index === docCutoff + 1
                    ? "REQUESTED"
                    : "NEEDED",
            receivedAt: index < docCutoff ? days(-stageIndex * 2 - 2) : null,
          })),
        },
        activities: {
          create: {
            type: "LOAN_CREATED",
            message: `Loan ${loanNumber} created`,
            createdAt: days(-stageIndex * 5 - 3),
          },
        },
      },
      select: { id: true },
    });

    createdLoans.push(loan);
  }

  const [aliciaLoan, marcusLoan, priyaLoan, rayLoan, wenLoan, tomasLoan] = createdLoans;

  console.log("Seeding notes and tasks…");

  await db.note.createMany({
    data: [
      {
        loanId: aliciaLoan.id,
        body: "Submitted to underwriting Tuesday. UW is quoting a 48-hour turn. Appraisal came in $6k over contract, so no value issue.",
        author: "Dana Whitfield",
        createdAt: days(-3),
      },
      {
        loanId: aliciaLoan.id,
        body: "Borrowers are travelling the week of the 14th — schedule signing before then if we can.",
        author: "Dana Whitfield",
        pinned: true,
        createdAt: days(-6),
      },
      {
        loanId: marcusLoan.id,
        body: "Ben Kaplan sending the 2024 business return and YTD P&L by Friday. Waiting on that before we can submit.",
        author: "Dana Whitfield",
        createdAt: days(-2),
      },
      {
        loanId: priyaLoan.id,
        body: "Conditions received: gift letter with donor bank statement, plus an LOE for the two recent inquiries. Requested both from Priya.",
        author: "Marcus Ellery",
        pinned: true,
        createdAt: days(-2),
      },
      {
        loanId: rayLoan.id,
        body: "CTC issued. CD goes out today, signing scheduled for Thursday at the Vancouver title office.",
        author: "Marcus Ellery",
        createdAt: days(-1),
      },
      {
        clientId: tomas.id,
        body: "Card balance is at 88% utilization. Paying it under 30% should pick up 25-30 points. Follow up in 30 days.",
        author: "Marcus Ellery",
        createdAt: days(-9),
      },
      {
        clientId: wen.id,
        body: "Quoted 6.25% with no points. She's comparing against a credit union offer — call back Monday.",
        author: "Dana Whitfield",
        createdAt: days(-4),
      },
    ],
  });

  await db.task.createMany({
    data: [
      {
        title: "Chase underwriting for a decision",
        description: "48-hour turn was quoted on Tuesday.",
        loanId: aliciaLoan.id,
        clientId: alicia.id,
        assigneeId: dana.id,
        priority: "HIGH",
        dueDate: days(-1),
      },
      {
        title: "Collect 2024 business tax return + YTD P&L",
        loanId: marcusLoan.id,
        clientId: marcusO.id,
        assigneeId: dana.id,
        priority: "HIGH",
        dueDate: days(-2),
      },
      {
        title: "Send gift letter template to Priya",
        loanId: priyaLoan.id,
        clientId: priya.id,
        assigneeId: marcus.id,
        priority: "URGENT",
        dueDate: days(0),
      },
      {
        title: "Confirm signing appointment with Columbia Title",
        loanId: rayLoan.id,
        clientId: ray.id,
        assigneeId: marcus.id,
        priority: "HIGH",
        dueDate: days(1),
      },
      {
        title: "Rate lock expires soon — decide on an extension",
        loanId: priyaLoan.id,
        assigneeId: marcus.id,
        priority: "HIGH",
        dueDate: days(4),
      },
      {
        title: "Call Wen Li back with a final rate quote",
        loanId: wenLoan.id,
        clientId: wen.id,
        assigneeId: dana.id,
        priority: "NORMAL",
        dueDate: days(2),
      },
      {
        title: "Follow up with Tomas on credit paydown",
        loanId: tomasLoan.id,
        clientId: tomas.id,
        assigneeId: marcus.id,
        priority: "LOW",
        dueDate: days(21),
      },
      {
        title: "Send closing gift to Hannah Brooks",
        clientId: hannah.id,
        assigneeId: dana.id,
        priority: "LOW",
        status: "DONE",
        completedAt: days(-10),
        dueDate: days(-11),
      },
      {
        title: "Quarterly check-in with Sofia Rivera",
        assigneeId: dana.id,
        priority: "NORMAL",
        dueDate: days(6),
      },
    ],
  });

  const [clientCount, loanCount, stepCount, docCount, taskCount, noteCount, partnerCount] =
    await Promise.all([
      db.client.count(),
      db.loan.count(),
      db.loanMilestone.count(),
      db.loanDocument.count(),
      db.task.count(),
      db.note.count(),
      db.referralPartner.count(),
    ]);

  console.log(
    `Seeded ${clientCount} clients, ${loanCount} loans, ${stepCount} steps, ` +
      `${docCount} documents, ${taskCount} tasks, ${noteCount} notes, ${partnerCount} partners.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
