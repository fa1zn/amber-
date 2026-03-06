/**
 * Budget Enforcement Tests
 *
 * Tests the budget enforcement logic used in the agent route.
 * This includes per-transaction limits, daily limits, and allowlist checks.
 */

// Budget enforcement logic extracted for testing
interface BudgetConfig {
  totalSpent: number;
  dailyLimit: number;
  perRequestLimit: number;
}

interface PaymentCheck {
  passed: boolean;
  perRequestCheck: {
    limit: number;
    cost: number;
    passed: boolean;
  };
  dailyBudgetCheck: {
    limit: number;
    spent: number;
    remaining: number;
    cost: number;
    passed: boolean;
  };
  allowlistCheck: {
    recipient: string;
    allowed: boolean;
  };
}

const ALLOWED_RECIPIENTS = [
  "0x1111111111111111111111111111111111111111",
  "0x2222222222222222222222222222222222222222",
  "0x3333333333333333333333333333333333333333",
];

function checkBudget(
  cost: number,
  recipient: string,
  budget: BudgetConfig
): PaymentCheck {
  const remaining = budget.dailyLimit - budget.totalSpent;

  const perRequestPassed = cost <= budget.perRequestLimit;
  const dailyBudgetPassed = cost <= remaining;
  const allowlistPassed = ALLOWED_RECIPIENTS.includes(recipient.toLowerCase());

  return {
    passed: perRequestPassed && dailyBudgetPassed && allowlistPassed,
    perRequestCheck: {
      limit: budget.perRequestLimit,
      cost,
      passed: perRequestPassed,
    },
    dailyBudgetCheck: {
      limit: budget.dailyLimit,
      spent: budget.totalSpent,
      remaining,
      cost,
      passed: dailyBudgetPassed,
    },
    allowlistCheck: {
      recipient,
      allowed: allowlistPassed,
    },
  };
}

describe("Budget Enforcement", () => {
  describe("zero budget wallet is blocked", () => {
    it("should block payment when wallet has 0 remaining budget", () => {
      const budget: BudgetConfig = {
        totalSpent: 50,
        dailyLimit: 50,
        perRequestLimit: 5,
      };

      const result = checkBudget(
        0.5,
        "0x1111111111111111111111111111111111111111",
        budget
      );

      expect(result.passed).toBe(false);
      expect(result.dailyBudgetCheck.passed).toBe(false);
      expect(result.dailyBudgetCheck.remaining).toBe(0);
    });

    it("should block payment when cost exceeds remaining budget", () => {
      const budget: BudgetConfig = {
        totalSpent: 49,
        dailyLimit: 50,
        perRequestLimit: 5,
      };

      const result = checkBudget(
        2,
        "0x1111111111111111111111111111111111111111",
        budget
      );

      expect(result.passed).toBe(false);
      expect(result.dailyBudgetCheck.passed).toBe(false);
      expect(result.dailyBudgetCheck.remaining).toBe(1);
    });

    it("should allow payment when exactly at remaining budget", () => {
      const budget: BudgetConfig = {
        totalSpent: 49,
        dailyLimit: 50,
        perRequestLimit: 5,
      };

      const result = checkBudget(
        1,
        "0x1111111111111111111111111111111111111111",
        budget
      );

      expect(result.passed).toBe(true);
      expect(result.dailyBudgetCheck.passed).toBe(true);
    });

    it("should block when budget is negative (over-spent)", () => {
      const budget: BudgetConfig = {
        totalSpent: 55, // Over the limit
        dailyLimit: 50,
        perRequestLimit: 5,
      };

      const result = checkBudget(
        0.5,
        "0x1111111111111111111111111111111111111111",
        budget
      );

      expect(result.passed).toBe(false);
      expect(result.dailyBudgetCheck.remaining).toBe(-5);
    });
  });

  describe("per-tx limit enforced", () => {
    it("should block payment when cost exceeds per-request limit", () => {
      const budget: BudgetConfig = {
        totalSpent: 0,
        dailyLimit: 50,
        perRequestLimit: 5,
      };

      const result = checkBudget(
        10,
        "0x1111111111111111111111111111111111111111",
        budget
      );

      expect(result.passed).toBe(false);
      expect(result.perRequestCheck.passed).toBe(false);
      expect(result.perRequestCheck.limit).toBe(5);
      expect(result.perRequestCheck.cost).toBe(10);
    });

    it("should allow payment when cost equals per-request limit", () => {
      const budget: BudgetConfig = {
        totalSpent: 0,
        dailyLimit: 50,
        perRequestLimit: 5,
      };

      const result = checkBudget(
        5,
        "0x1111111111111111111111111111111111111111",
        budget
      );

      expect(result.passed).toBe(true);
      expect(result.perRequestCheck.passed).toBe(true);
    });

    it("should allow payment when cost is below per-request limit", () => {
      const budget: BudgetConfig = {
        totalSpent: 0,
        dailyLimit: 50,
        perRequestLimit: 5,
      };

      const result = checkBudget(
        0.5,
        "0x1111111111111111111111111111111111111111",
        budget
      );

      expect(result.passed).toBe(true);
      expect(result.perRequestCheck.passed).toBe(true);
    });

    it("should block whale-dataset ($200) with default per-request limit", () => {
      const budget: BudgetConfig = {
        totalSpent: 0,
        dailyLimit: 1000, // Even with high daily limit
        perRequestLimit: 5,
      };

      const result = checkBudget(
        200,
        "0x3333333333333333333333333333333333333333",
        budget
      );

      expect(result.passed).toBe(false);
      expect(result.perRequestCheck.passed).toBe(false);
      expect(result.dailyBudgetCheck.passed).toBe(true); // Daily would pass
    });
  });

  describe("allowlist enforcement", () => {
    it("should allow payment to allowlisted recipient", () => {
      const budget: BudgetConfig = {
        totalSpent: 0,
        dailyLimit: 50,
        perRequestLimit: 5,
      };

      const result = checkBudget(
        1,
        "0x1111111111111111111111111111111111111111",
        budget
      );

      expect(result.passed).toBe(true);
      expect(result.allowlistCheck.allowed).toBe(true);
    });

    it("should block payment to non-allowlisted recipient", () => {
      const budget: BudgetConfig = {
        totalSpent: 0,
        dailyLimit: 50,
        perRequestLimit: 5,
      };

      const result = checkBudget(
        1,
        "0x9999999999999999999999999999999999999999",
        budget
      );

      expect(result.passed).toBe(false);
      expect(result.allowlistCheck.allowed).toBe(false);
    });

    it("should handle case-insensitive address matching", () => {
      const budget: BudgetConfig = {
        totalSpent: 0,
        dailyLimit: 50,
        perRequestLimit: 5,
      };

      // Uppercase address
      const result = checkBudget(
        1,
        "0x1111111111111111111111111111111111111111".toUpperCase(),
        budget
      );

      expect(result.allowlistCheck.allowed).toBe(true);
    });
  });

  describe("combined checks", () => {
    it("should fail when multiple checks fail", () => {
      const budget: BudgetConfig = {
        totalSpent: 50,
        dailyLimit: 50,
        perRequestLimit: 5,
      };

      const result = checkBudget(
        100, // Exceeds per-request
        "0x9999999999999999999999999999999999999999", // Not in allowlist
        budget
      );

      expect(result.passed).toBe(false);
      expect(result.perRequestCheck.passed).toBe(false);
      expect(result.dailyBudgetCheck.passed).toBe(false);
      expect(result.allowlistCheck.allowed).toBe(false);
    });

    it("should pass only when all checks pass", () => {
      const budget: BudgetConfig = {
        totalSpent: 0,
        dailyLimit: 50,
        perRequestLimit: 5,
      };

      const result = checkBudget(
        0.5,
        "0x1111111111111111111111111111111111111111",
        budget
      );

      expect(result.passed).toBe(true);
      expect(result.perRequestCheck.passed).toBe(true);
      expect(result.dailyBudgetCheck.passed).toBe(true);
      expect(result.allowlistCheck.allowed).toBe(true);
    });

    it("should fail if only per-request check fails", () => {
      const budget: BudgetConfig = {
        totalSpent: 0,
        dailyLimit: 50,
        perRequestLimit: 5,
      };

      const result = checkBudget(
        10,
        "0x1111111111111111111111111111111111111111",
        budget
      );

      expect(result.passed).toBe(false);
      expect(result.perRequestCheck.passed).toBe(false);
      expect(result.dailyBudgetCheck.passed).toBe(true);
      expect(result.allowlistCheck.allowed).toBe(true);
    });

    it("should fail if only daily budget check fails", () => {
      const budget: BudgetConfig = {
        totalSpent: 49,
        dailyLimit: 50,
        perRequestLimit: 5,
      };

      const result = checkBudget(
        2,
        "0x1111111111111111111111111111111111111111",
        budget
      );

      expect(result.passed).toBe(false);
      expect(result.perRequestCheck.passed).toBe(true);
      expect(result.dailyBudgetCheck.passed).toBe(false);
      expect(result.allowlistCheck.allowed).toBe(true);
    });

    it("should fail if only allowlist check fails", () => {
      const budget: BudgetConfig = {
        totalSpent: 0,
        dailyLimit: 50,
        perRequestLimit: 5,
      };

      const result = checkBudget(
        1,
        "0x4444444444444444444444444444444444444444",
        budget
      );

      expect(result.passed).toBe(false);
      expect(result.perRequestCheck.passed).toBe(true);
      expect(result.dailyBudgetCheck.passed).toBe(true);
      expect(result.allowlistCheck.allowed).toBe(false);
    });
  });

  describe("edge cases", () => {
    it("should handle zero cost payment", () => {
      const budget: BudgetConfig = {
        totalSpent: 0,
        dailyLimit: 50,
        perRequestLimit: 5,
      };

      const result = checkBudget(
        0,
        "0x1111111111111111111111111111111111111111",
        budget
      );

      expect(result.passed).toBe(true);
    });

    it("should handle very small costs", () => {
      const budget: BudgetConfig = {
        totalSpent: 0,
        dailyLimit: 50,
        perRequestLimit: 5,
      };

      const result = checkBudget(
        0.000001,
        "0x1111111111111111111111111111111111111111",
        budget
      );

      expect(result.passed).toBe(true);
    });

    it("should handle floating point edge cases", () => {
      const budget: BudgetConfig = {
        totalSpent: 4.999999999,
        dailyLimit: 5,
        perRequestLimit: 5,
      };

      const result = checkBudget(
        0.000000001,
        "0x1111111111111111111111111111111111111111",
        budget
      );

      // Should pass as there's technically remaining budget
      expect(result.dailyBudgetCheck.remaining).toBeGreaterThan(0);
    });
  });
});
