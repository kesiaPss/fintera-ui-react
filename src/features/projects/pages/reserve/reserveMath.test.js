import { describe, expect, it } from "vitest";
import { buildPaymentPlan, buildPreviewPlan } from "./reserveMath";

const previewFixture = {
  payments: [
    {
      payment_type: "reservation",
      amount: 5000,
      due_date: "2026-12-10",
      description: "Pago de Reserva",
    },
    {
      payment_type: "down_payment",
      amount: 107500,
      due_date: "2026-12-31",
      description: "Pago Inicial",
    },
    {
      payment_type: "installment",
      amount: 53125,
      due_date: "2027-01-10",
      description: "Cuota 1 de 12",
    },
    {
      payment_type: "installment",
      amount: 53125,
      due_date: "2027-02-10",
      description: "Cuota 2 de 12",
    },
    {
      payment_type: "installment",
      amount: 53125,
      due_date: "2027-03-10",
      description: "Cuota 3 de 12",
    },
  ],
  summary: {
    payment_count: 5,
    financed: 637500,
    monthly: 53125,
    due_day: 10,
    prima_balance: 107500,
    reserve: 5000,
    down_payment: 112500,
    term: 3,
    price: 750000,
  },
};

describe("buildPaymentPlan", () => {
  it("keeps the local plan shape aligned with the preview plan", () => {
    const plan = buildPaymentPlan({
      price: 750000,
      prima: 112500,
      reserve: 5000,
      term: 3,
      downPaymentDueDays: 21,
    });

    expect(plan.source).toBe("local");
    expect(plan.reserveAmount).toBe(5000);
    expect(plan.reserveDate).toBeNull();
    expect(plan.firstAmount).toBe(plan.monthly);
    expect(plan.secondAmount).toBe(plan.monthly);
    expect(plan.paymentCount).toBe(5);
  });
});

describe("buildPreviewPlan", () => {
  it("maps preview rows and dates into the local plan shape", () => {
    const plan = buildPreviewPlan(previewFixture);

    expect(plan).toMatchObject({
      source: "preview",
      term: 3,
      financed: 637500,
      monthly: 53125,
      primaBalance: 107500,
      reserveAmount: 5000,
      reserveDate: "2026-12-10",
      primaDate: "2026-12-31",
      firstDate: "2027-01-10",
      secondDate: "2027-02-10",
      firstAmount: 53125,
      secondAmount: 53125,
      dueDay: 10,
      remainingCount: 1,
      remainingAmount: 53125,
      paymentCount: 5,
    });
  });

  it("derives the prima balance from the summary when there is no down payment row", () => {
    const plan = buildPreviewPlan({
      payments: previewFixture.payments.filter(
        (payment) => payment.payment_type !== "down_payment"
      ),
      summary: { ...previewFixture.summary, prima_balance: 100000 },
    });

    expect(plan.primaBalance).toBe(100000);
    expect(plan.primaDate).toBeNull();
  });

  it("falls back to the payments list when the summary is missing", () => {
    const plan = buildPreviewPlan({ payments: previewFixture.payments });

    expect(plan.term).toBe(3);
    expect(plan.monthly).toBe(53125);
    expect(plan.dueDay).toBe(10);
    expect(plan.paymentCount).toBe(previewFixture.payments.length);
  });

  it("returns null for anything that is not a usable preview", () => {
    expect(buildPreviewPlan(null)).toBeNull();
    expect(buildPreviewPlan(undefined)).toBeNull();
    expect(buildPreviewPlan({})).toBeNull();
    expect(buildPreviewPlan({ payments: [] })).toBeNull();
  });
});
