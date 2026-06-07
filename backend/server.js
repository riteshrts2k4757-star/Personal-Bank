import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;
const DATABASE_URL = process.env.DATABASE_URL;

// ─── Schema ───────────────────────────────────────────────
const userSchema = new mongoose.Schema({
  owner: { type: String, required: true },
  username: { type: String, required: true, unique: true },
  pin: { type: Number, required: true },
  movements: { type: [Number], default: [] },
  interestRate: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now },
});

const User = mongoose.model('User', userSchema);

// ─── Connect & Seed ──────────────────────────────────────
mongoose.connect(DATABASE_URL)
  .then(async () => {
    console.log('✅ Connected to MongoDB Atlas');
    await seedDatabase();
  })
  .catch(err => {
    console.error('❌ Database connection error:', err);
  });

async function seedDatabase() {
  try {
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      console.log('📦 Database empty — seeding initial accounts…');
      const initialAccounts = [
        {
          owner: 'Sneha Kumari',
          movements: [200, 450, -400, 3000, -650, -130, 70, 1300],
          interestRate: 1.2,
          pin: 1111,
          username: 'sk',
        },
        {
          owner: 'Santu Yadav',
          movements: [5000, 3400, -150, -790, -3210, -1000, 8500, -30],
          interestRate: 1.5,
          pin: 2222,
          username: 'sy',
        },
        {
          owner: 'Katyayani Mishra',
          movements: [200, -200, 340, -300, -20, 50, 400, -460],
          interestRate: 0.7,
          pin: 3333,
          username: 'km',
        },
        {
          owner: 'Sonal Verma',
          movements: [430, 1000, 700, 50, 90],
          interestRate: 1,
          pin: 4444,
          username: 'sv',
        },
      ];
      await User.insertMany(initialAccounts);
      console.log('✅ Seeded 4 users successfully.');
    } else {
      console.log(`ℹ️  Database already has ${userCount} users — skipping seed.`);
    }
  } catch (err) {
    console.error('❌ Seed error:', err);
  }
}

// ─── Helper: generate unique username ─────────────────────
async function generateUsername(fullName) {
  const base = fullName
    .toLowerCase()
    .split(' ')
    .map(w => w[0])
    .join('');

  // Try the base first, then base2, base3, etc.
  let candidate = base;
  let suffix = 2;
  while (await User.findOne({ username: candidate })) {
    candidate = base + suffix;
    suffix++;
  }
  return candidate;
}

// ═══════════════════════════════════════════════════════════
//  API ROUTES
// ═══════════════════════════════════════════════════════════

// ─── 1. LOGIN ─────────────────────────────────────────────
app.post('/api/login', async (req, res) => {
  const { username, pin } = req.body;
  try {
    const user = await User.findOne({ username });
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.pin !== Number(pin)) return res.status(401).json({ message: 'Incorrect PIN' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ─── 2. REGISTER ──────────────────────────────────────────
app.post('/api/register', async (req, res) => {
  const { owner, pin, initialDeposit } = req.body;

  if (!owner || !pin) {
    return res.status(400).json({ message: 'Full name and PIN are required.' });
  }

  const pinNum = Number(pin);
  if (isNaN(pinNum) || pinNum < 1000 || pinNum > 9999) {
    return res.status(400).json({ message: 'PIN must be a 4-digit number.' });
  }

  try {
    const username = await generateUsername(owner);
    const deposit = Number(initialDeposit) > 0 ? Number(initialDeposit) : 0;
    const movements = deposit > 0 ? [deposit] : [];

    const newUser = await User.create({
      owner,
      username,
      pin: pinNum,
      movements,
      interestRate: 1.0,
    });

    console.log(`🆕 New account created: ${owner} → @${username}`);
    res.status(201).json(newUser);
  } catch (err) {
    res.status(500).json({ message: 'Registration failed', error: err.message });
  }
});

// ─── 3. TRANSFER (ACID Transaction) ──────────────────────
app.post('/api/transfer', async (req, res) => {
  const { fromUsername, toUsername, amount } = req.body;
  const transferAmt = Number(amount);

  if (!fromUsername || !toUsername || isNaN(transferAmt) || transferAmt <= 0) {
    return res.status(400).json({ message: 'Invalid transfer parameters.' });
  }
  if (fromUsername === toUsername) {
    return res.status(400).json({ message: 'Cannot transfer to yourself.' });
  }

  // Start a MongoDB session for ACID guarantees
  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const sender = await User.findOne({ username: fromUsername }).session(session);
    const receiver = await User.findOne({ username: toUsername }).session(session);

    if (!sender) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({ message: 'Sender not found.' });
    }
    if (!receiver) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({ message: 'Receiver not found.' });
    }

    const senderBalance = sender.movements.reduce((s, m) => s + m, 0);
    if (senderBalance < transferAmt) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ message: 'Insufficient funds.' });
    }

    // Atomically update both documents
    sender.movements.push(-transferAmt);
    receiver.movements.push(transferAmt);

    await sender.save({ session });
    await receiver.save({ session });

    await session.commitTransaction();
    session.endSession();

    console.log(`💸 Transfer: @${fromUsername} → @${toUsername} ₹${transferAmt} (ACID committed)`);
    res.json(sender);
  } catch (err) {
    await session.abortTransaction();
    session.endSession();
    console.error('❌ Transfer ACID rollback:', err.message);
    res.status(500).json({ message: 'Transfer failed — transaction rolled back.', error: err.message });
  }
});

// ─── 4. LOAN ──────────────────────────────────────────────
app.post('/api/loan', async (req, res) => {
  const { username, amount } = req.body;
  const loanAmt = Number(amount);

  if (!username || isNaN(loanAmt) || loanAmt <= 0) {
    return res.status(400).json({ message: 'Invalid loan parameters.' });
  }

  try {
    const user = await User.findOne({ username });
    if (!user) return res.status(404).json({ message: 'User not found.' });

    const eligible = user.movements.some(mov => mov >= loanAmt * 0.1);
    if (!eligible) {
      return res.status(400).json({ message: 'Loan rejected — need a deposit ≥ 10% of the loan amount.' });
    }

    user.movements.push(loanAmt);
    await user.save();
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: 'Loan failed', error: err.message });
  }
});

// ─── 5. CLOSE ACCOUNT ────────────────────────────────────
app.post('/api/close', async (req, res) => {
  const { username, pin } = req.body;
  try {
    const user = await User.findOne({ username });
    if (!user) return res.status(404).json({ message: 'User not found.' });
    if (user.pin !== Number(pin)) return res.status(401).json({ message: 'Incorrect PIN.' });

    await User.deleteOne({ username });
    res.json({ message: 'Account closed.' });
  } catch (err) {
    res.status(500).json({ message: 'Close failed', error: err.message });
  }
});

// ─── 6. GET ACCOUNT (refresh from DB) ────────────────────
app.get('/api/account/:username', async (req, res) => {
  try {
    const user = await User.findOne({ username: req.params.username });
    if (!user) return res.status(404).json({ message: 'User not found.' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ─── 7. AI FINANCE SUMMARY ────────────────────────────────
app.post('/api/summarize', async (req, res) => {
  const { username } = req.body;
  
  if (!username) {
    return res.status(400).json({ message: 'Username is required.' });
  }

  try {
    const user = await User.findOne({ username });
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    // Generate intelligent financial summary
    const summary = generateFinancialSummary(user);
    res.json({ summary, user: { owner: user.owner, username: user.username } });
  } catch (err) {
    res.status(500).json({ message: 'Summary generation failed', error: err.message });
  }
});

// ─── Helper: Generate Financial Summary ────────────────
function generateFinancialSummary(user) {
  const movements = user.movements;
  const balance = movements.reduce((s, m) => s + m, 0);
  const incomes = movements.filter(m => m > 0).reduce((a, b) => a + b, 0);
  const expenses = Math.abs(movements.filter(m => m < 0).reduce((a, b) => a + b, 0));
  const interest = movements
    .filter(m => m > 0)
    .map(d => (d * user.interestRate) / 100)
    .filter(i => i >= 1)
    .reduce((a, b) => a + b, 0);

  const accountAge = Math.floor((Date.now() - new Date(user.createdAt)) / (1000 * 60 * 60 * 24));
  const avgTransaction = movements.length > 0 ? (incomes + expenses) / movements.length : 0;
  const transactionCount = movements.length;
  const incomeRatio = incomes > 0 ? ((incomes / (incomes + expenses)) * 100).toFixed(1) : 0;

  let insights = [];

  // Financial Health Insights
  if (balance > 0) {
    if (balance > 5000) {
      insights.push(`💎 Excellent financial position! With a balance of ₹${balance.toFixed(0)}, you're in the top tier.`);
    } else if (balance > 2000) {
      insights.push(`👍 Good balance of ₹${balance.toFixed(0)}. Keep maintaining this healthy status!`);
    } else {
      insights.push(`📈 Current balance: ₹${balance.toFixed(0)}. Consider building your savings further.`);
    }
  } else {
    insights.push(`⚠️ Negative balance of ₹${balance.toFixed(0)}. Focus on increasing income.`);
  }

  // Income vs Expense Analysis
  if (incomeRatio > 70) {
    insights.push(`✅ Excellent spending discipline! ${incomeRatio}% of transactions are income.`);
  } else if (incomeRatio > 50) {
    insights.push(`📊 Balanced finances with ${incomeRatio}% income ratio.`);
  } else {
    insights.push(`🔔 Expenses exceed income (${100 - incomeRatio}% expenses). Review your spending.`);
  }

  // Transaction Pattern
  if (transactionCount > 10) {
    insights.push(`📊 Active account with ${transactionCount} transactions. Average per transaction: ₹${avgTransaction.toFixed(0)}.`);
  } else if (transactionCount > 5) {
    insights.push(`📋 Moderate activity with ${transactionCount} transactions recorded.`);
  } else {
    insights.push(`🟢 ${transactionCount} transactions recorded. Your account is relatively new.`);
  }

  // Interest Earnings
  if (interest > 0) {
    insights.push(`💰 Interest earned so far: ₹${interest.toFixed(2)} at ${user.interestRate}% rate.`);
  }

  // Account Age
  if (accountAge > 365) {
    insights.push(`🎂 Account age: ${(accountAge / 365).toFixed(1)} years. Loyal customer!`);
  } else if (accountAge > 30) {
    insights.push(`📅 Account active for ${accountAge} days.`);
  } else if (accountAge > 0) {
    insights.push(`🆕 New account created ${accountAge} day(s) ago.`);
  }

  // Recommendation
  let recommendation = "";
  if (expenses > incomes && incomes > 0) {
    recommendation = "Consider reducing expenses or requesting a loan to improve your position.";
  } else if (balance > 0 && incomes > 0) {
    recommendation = "Maintain your current spending habits and continue building savings!";
  } else if (balance < 0) {
    recommendation = "Prioritize increasing income through transfers or loans to stabilize your account.";
  } else {
    recommendation = "Start by making a deposit to activate your account and earn interest.";
  }

  return {
    header: `📊 Financial Report for ${user.owner}`,
    balance: `₹${balance.toFixed(2)}`,
    income: `₹${incomes.toFixed(2)}`,
    expenses: `₹${expenses.toFixed(2)}`,
    interest: `₹${interest.toFixed(2)}`,
    totalTransactions: transactionCount,
    insights,
    recommendation,
    generatedAt: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
  };
}

// ─── Start ────────────────────────────────────────────────
// Check if running directly (not imported)
const isDirectRun = import.meta.url === `file://${process.argv[1]}`;

if (isDirectRun || !process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
  });
}

// Export for Vercel serverless
export default app;
