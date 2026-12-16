/**
 * Safe math expression evaluator and natural-language quick-add parser
 * for Cashew-style math inputs (e.g. "1200/3", "450+120") and single-line entry.
 */

const CATEGORY_KEYWORDS = [
  { pattern: /\b(coffee|chai|tea|cafe|starbucks|breakfast|lunch|dinner|food|pizza|burger|biryani|swiggy|zomato|restaurant|snack|ice cream)\b/i, category: "Food & Dining" },
  { pattern: /\b(uber|ola|rapido|metro|bus|train|irctc|flight|petrol|diesel|fuel|parking|toll|auto|cab|taxi)\b/i, category: "Travel" },
  { pattern: /\b(grocery|groceries|milk|bread|veggies|fruits|blinkit|zepto|instamart|bigbasket|supermarket)\b/i, category: "Groceries" },
  { pattern: /\b(netflix|spotify|prime|hotstar|movie|cinema|concert|game|steam|youtube)\b/i, category: "Entertainment" },
  { pattern: /\b(rent|electricity|water|wifi|internet|broadband|jio|airtel|recharge|bill|gas)\b/i, category: "Bills & Utilities" },
  { pattern: /\b(amazon|flipkart|myntra|shopping|clothes|shoes|mall|ikea)\b/i, category: "Shopping" },
  { pattern: /\b(pharmacy|medicine|doctor|hospital|clinic|gym|health|fitness)\b/i, category: "Health" },
  { pattern: /\b(sip|mutual fund|stock|invest|nps|ppf)\b/i, category: "Investment" },
  { pattern: /\b(salary|paycheck|stipend|freelance|bonus|dividend|refund|cashback)\b/i, category: "Salary", type: "income" },
];

export function evaluateMathExpression(raw) {
  const expr = String(raw ?? "").replace(/,/g, "").replace(/\s+/g, "");
  if (!expr || !/^[0-9+\-*/().]+$/.test(expr)) return null;

  // Tokenize numbers and operators
  const tokens = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/[0-9.]/.test(ch)) {
      let numStr = "";
      let dotCount = 0;
      while (i < expr.length && /[0-9.]/.test(expr[i])) {
        if (expr[i] === ".") dotCount += 1;
        if (dotCount > 1) return null;
        numStr += expr[i];
        i += 1;
      }
      const n = Number(numStr);
      if (!Number.isFinite(n)) return null;
      tokens.push({ type: "num", value: n });
    } else if ("+-*/()".includes(ch)) {
      // Handle unary + or - at start or after '(' or operator
      const prev = tokens[tokens.length - 1];
      if ((ch === "-" || ch === "+") && (!prev || (prev.type === "op" && prev.value !== ")"))) {
        tokens.push({ type: "num", value: 0 });
      }
      tokens.push({ type: "op", value: ch });
      i += 1;
    } else {
      return null;
    }
  }

  // Recursive descent parser: parseExpr -> parseTerm -> parseFactor
  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseFactor() {
    const t = peek();
    if (!t) return NaN;
    if (t.type === "num") {
      consume();
      return t.value;
    }
    if (t.type === "op" && t.value === "(") {
      consume();
      const val = parseExpr();
      const close = consume();
      if (!close || close.value !== ")") return NaN;
      return val;
    }
    return NaN;
  }

  function parseTerm() {
    let left = parseFactor();
    while (peek()?.type === "op" && (peek().value === "*" || peek().value === "/")) {
      const op = consume().value;
      const right = parseFactor();
      if (op === "/" && right === 0) return NaN;
      left = op === "*" ? left * right : left / right;
    }
    return left;
  }

  function parseExpr() {
    let left = parseTerm();
    while (peek()?.type === "op" && (peek().value === "+" || peek().value === "-")) {
      const op = consume().value;
      const right = parseTerm();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  const result = parseExpr();
  if (pos !== tokens.length || !Number.isFinite(result)) return null;
  return Math.round(result * 100) / 100;
}

function titleCase(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/(?:^|\s)\S/g, (c) => c.toUpperCase())
    .replace(/\s+/g, " ")
    .trim();
}

export function parseQuickAddInput(
  rawText,
  { wallets = [], categories = [], defaultWallet = "Cash" } = {}
) {
  let text = String(rawText || "").trim();
  if (!text) return null;

  // 1. Extract #tags
  const tags = [];
  text = text
    .replace(/#([a-zA-Z0-9_-]+)/g, (_, tag) => {
      tags.push(tag.toLowerCase());
      return "";
    })
    .replace(/\s+/g, " ")
    .trim();

  // 2. Detect explicit + prefix for income
  let explicitType = null;
  if (text.startsWith("+")) {
    explicitType = "income";
    text = text.slice(1).trim();
  }

  // 3. Extract leading or first math/number expression
  const amountMatch = text.match(/(?:^|\s)([0-9]+(?:[.,][0-9]+)?(?:\s*[+\-*/]\s*[0-9]+(?:[.,][0-9]+)?)*)/);
  if (!amountMatch) return null;

  const amount = evaluateMathExpression(amountMatch[1]);
  if (!amount || amount <= 0) return null;

  let remaining = text.replace(amountMatch[0], " ").replace(/\s+/g, " ").trim();

  // 4. Check for transfer: "transfer <from> to <to>"
  let wallet = defaultWallet || wallets[0]?.name || "Cash";
  let toWallet = "";
  const transferMatch = remaining.match(/\btransfer\s+(.+?)\s+to\s+(.+)$/i);
  if (transferMatch) {
    const fromCandidate = transferMatch[1].trim().toLowerCase();
    const toCandidate = transferMatch[2].trim().toLowerCase();
    const matchedFrom = wallets.find((w) => w.name.toLowerCase().includes(fromCandidate));
    const matchedTo = wallets.find((w) => w.name.toLowerCase().includes(toCandidate));
    wallet = matchedFrom ? matchedFrom.name : titleCase(transferMatch[1]);
    toWallet = matchedTo ? matchedTo.name : titleCase(transferMatch[2]);
    return {
      amount,
      type: "transfer",
      wallet,
      to_wallet: toWallet,
      note: `${wallet} → ${toWallet}`,
      category: "Transfer",
      tags,
      is_split: false,
      split_person: null,
      split_type: null,
    };
  }

  // 5. Check for wallet hint ("via <wallet>" or "@<wallet>")
  const viaMatch = remaining.match(/(?:\bvia\s+|@)([a-zA-Z0-9 _-]+?)(?=\s+(?:split|with|#|$)|$)/i);
  if (viaMatch) {
    const candidate = viaMatch[1].trim().toLowerCase();
    const matchedWallet = wallets.find((w) => w.name.toLowerCase().includes(candidate));
    if (matchedWallet) {
      wallet = matchedWallet.name;
      remaining = remaining.replace(viaMatch[0], " ").replace(/\s+/g, " ").trim();
    }
  }

  // 6. Check for friend split ("split <person>" or "split with <person>")
  let isSplit = false;
  let splitPerson = null;
  let splitType = null;
  const splitMatch = remaining.match(/\bsplit(?:\s+with)?\s+([a-zA-Z0-9 ._-]+)$/i);
  if (splitMatch) {
    isSplit = true;
    splitPerson = titleCase(splitMatch[1]);
    splitType = "lent";
    remaining = remaining.slice(0, splitMatch.index).trim();
  }

  // 7. Detect explicit income/expense keywords
  if (!explicitType && /\b(income|salary|received|refund|cashback|freelance)\b/i.test(remaining)) {
    explicitType = "income";
  }
  const type = explicitType || "expense";

  // 8. Guess category
  let guessedCategory = type === "income" ? "Salary" : "Uncategorized";
  for (const rule of CATEGORY_KEYWORDS) {
    if (rule.pattern.test(remaining)) {
      const matchedCat = categories.find(
        (c) => c.name.toLowerCase() === rule.category.toLowerCase()
      );
      guessedCategory = matchedCat ? matchedCat.name : rule.category;
      break;
    }
  }

  const cleanNote = titleCase(remaining) || (type === "income" ? "Income" : "Expense");

  return {
    amount,
    type,
    note: cleanNote,
    payee: cleanNote,
    category: guessedCategory,
    wallet,
    tags,
    is_split: isSplit,
    split_person: splitPerson,
    split_type: splitType,
  };
}
