import {
  getAPIs,
  getPaymentRequirements,
  getDataResponse,
  APIInfo,
  PaymentRequirements,
} from "@/lib/x402";

// Mock the market API
jest.mock("@/lib/apis/market", () => ({
  getMarketData: jest.fn().mockResolvedValue({
    btcPrice: "$100,000",
    ethPrice: "$4,000",
    sentiment: "Bullish",
    topMover: "SOL +10%",
    keyEvent: "BTC +5% (24h)",
    outlook: "Strong momentum across major assets.",
  }),
}));

describe("lib/x402.ts", () => {
  describe("getAPIs", () => {
    it("should return list of available APIs", () => {
      const apis = getAPIs();

      expect(apis).toBeInstanceOf(Array);
      expect(apis.length).toBeGreaterThan(0);

      // Each API should have required fields
      apis.forEach((api: APIInfo) => {
        expect(api).toHaveProperty("name");
        expect(api).toHaveProperty("description");
        expect(api).toHaveProperty("priceUSDC");
        expect(typeof api.name).toBe("string");
        expect(typeof api.description).toBe("string");
        expect(typeof api.priceUSDC).toBe("number");
      });
    });

    it("should include funding-data API", () => {
      const apis = getAPIs();
      const fundingApi = apis.find((api) => api.name === "funding-data");

      expect(fundingApi).toBeDefined();
      expect(fundingApi?.priceUSDC).toBe(0.5);
    });

    it("should include market-analysis API", () => {
      const apis = getAPIs();
      const marketApi = apis.find((api) => api.name === "market-analysis");

      expect(marketApi).toBeDefined();
      expect(marketApi?.priceUSDC).toBe(2.0);
    });

    it("should include whale-dataset API", () => {
      const apis = getAPIs();
      const whaleApi = apis.find((api) => api.name === "whale-dataset");

      expect(whaleApi).toBeDefined();
      expect(whaleApi?.priceUSDC).toBe(200.0);
    });
  });

  describe("getPaymentRequirements", () => {
    describe("payment request formatted correctly", () => {
      it("should return correctly formatted payment requirements for funding-data", () => {
        const paymentReqs = getPaymentRequirements("funding-data");

        expect(paymentReqs).not.toBeNull();
        expect(paymentReqs?.status).toBe(402);
        expect(paymentReqs?.api).toBe("funding-data");

        // Check paymentRequired structure
        const pr = paymentReqs?.paymentRequired;
        expect(pr).toHaveProperty("amount");
        expect(pr).toHaveProperty("amountRaw");
        expect(pr).toHaveProperty("asset");
        expect(pr).toHaveProperty("recipient");
        expect(pr).toHaveProperty("network");
        expect(pr).toHaveProperty("chainId");
        expect(pr).toHaveProperty("expiry");
        expect(pr).toHaveProperty("description");

        // Verify values
        expect(pr?.amount).toBe(0.5);
        expect(pr?.asset).toBe("USDC");
        expect(pr?.network).toBe("base-sepolia");
        expect(pr?.chainId).toBe(84532);
      });

      it("should return correctly formatted payment requirements for market-analysis", () => {
        const paymentReqs = getPaymentRequirements("market-analysis");

        expect(paymentReqs).not.toBeNull();
        expect(paymentReqs?.paymentRequired.amount).toBe(2.0);
        expect(paymentReqs?.paymentRequired.amountRaw).toBe("2000000"); // USDC has 6 decimals
      });

      it("should include valid recipient address", () => {
        const paymentReqs = getPaymentRequirements("funding-data");
        const recipient = paymentReqs?.paymentRequired.recipient;

        expect(recipient).toBeDefined();
        expect(recipient).toMatch(/^0x[a-fA-F0-9]{40}$/); // Valid Ethereum address
      });

      it("should include valid expiry timestamp", () => {
        const paymentReqs = getPaymentRequirements("funding-data");
        const expiry = paymentReqs?.paymentRequired.expiry;

        expect(expiry).toBeDefined();
        const expiryDate = new Date(expiry!);
        expect(expiryDate.getTime()).toBeGreaterThan(Date.now()); // Expiry should be in future
      });
    });

    describe("failure returns proper error shape", () => {
      it("should return null for unknown API", () => {
        const paymentReqs = getPaymentRequirements("unknown-api");

        expect(paymentReqs).toBeNull();
      });

      it("should return null for empty API name", () => {
        const paymentReqs = getPaymentRequirements("");

        expect(paymentReqs).toBeNull();
      });

      it("should return null for API name with typo", () => {
        const paymentReqs = getPaymentRequirements("funding-dta"); // Typo

        expect(paymentReqs).toBeNull();
      });
    });
  });

  describe("getDataResponse", () => {
    it("should return funding data for funding-data API", async () => {
      const response = await getDataResponse("funding-data");

      expect(response).not.toBeNull();
      expect(response?.source).toBe("funding-data");
      expect(response).toHaveProperty("timestamp");
      expect(response).toHaveProperty("data");

      // Data should be an array of funding rounds
      if (response?.source === "funding-data") {
        expect(Array.isArray(response.data)).toBe(true);
        expect(response.data.length).toBeGreaterThan(0);

        // Each funding round should have required fields
        response.data.forEach((round) => {
          expect(round).toHaveProperty("company");
          expect(round).toHaveProperty("amount");
          expect(round).toHaveProperty("stage");
          expect(round).toHaveProperty("lead");
          expect(round).toHaveProperty("date");
        });
      }
    });

    it("should return market data for market-analysis API", async () => {
      const response = await getDataResponse("market-analysis");

      expect(response).not.toBeNull();
      expect(response?.source).toBe("market-analysis");

      if (response?.source === "market-analysis") {
        expect(response.data).toHaveProperty("btcPrice");
        expect(response.data).toHaveProperty("ethPrice");
        expect(response.data).toHaveProperty("sentiment");
        expect(response.data).toHaveProperty("topMover");
        expect(response.data).toHaveProperty("keyEvent");
        expect(response.data).toHaveProperty("outlook");
      }
    });

    it("should return whale data for whale-dataset API", async () => {
      const response = await getDataResponse("whale-dataset");

      expect(response).not.toBeNull();
      expect(response?.source).toBe("whale-dataset");
    });

    it("should return null for unknown API", async () => {
      const response = await getDataResponse("unknown-api");

      expect(response).toBeNull();
    });

    it("should include valid ISO timestamp", async () => {
      const response = await getDataResponse("funding-data");

      expect(response?.timestamp).toBeDefined();
      const timestamp = new Date(response!.timestamp);
      expect(timestamp.toISOString()).toBe(response!.timestamp);
    });
  });
});
