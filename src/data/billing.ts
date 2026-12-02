import type { BillingPolicy, Customer, Order } from "./mock-store";

export const defaultBillingPolicy: BillingPolicy = {
  frequency: "Semanal",
  closingDay: 6,
  tolerance: 3,
};
export const frequencies = [
  "Diário",
  "Semanal",
  "Quinzenal",
  "Mensal",
] as const;
export const weekdays = [
  "Domingo",
  "Segunda-feira",
  "Terça-feira",
  "Quarta-feira",
  "Quinta-feira",
  "Sexta-feira",
  "Sábado",
];
export const formatDate = (date: Date) => date.toLocaleDateString("pt-BR");
export function parseDate(value: string) {
  const [day, month, year] = value.split("/").map(Number);
  const date = new Date(year, month - 1, day);
  return date.getDate() === day &&
    date.getMonth() === month - 1 &&
    date.getFullYear() === year
    ? date
    : new Date(NaN);
}
export function shiftDate(date: Date, days: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function billingPeriod(date: Date, policy: BillingPolicy) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const day = date.getDate();
  const today = new Date(year, month, day);
  let end = today;
  let start = today;
  if (policy.frequency === "Semanal") {
    end = shiftDate(today, (policy.closingDay - today.getDay() + 7) % 7);
    start = shiftDate(end, -6);
  } else if (policy.frequency === "Quinzenal") {
    start = new Date(year, month, day <= 15 ? 1 : 16);
    end = day <= 15 ? new Date(year, month, 15) : new Date(year, month + 1, 0);
  } else if (policy.frequency === "Mensal") {
    start = new Date(year, month, 1);
    end = new Date(year, month + 1, 0);
  }
  const issued = shiftDate(end, 1);
  return { start, end, issued, due: shiftDate(issued, policy.tolerance) };
}

export function policyAt(customer: Customer, date: Date) {
  const history = customer.billingPolicyHistory;
  if (!history?.length) return customer.billingPolicy ?? defaultBillingPolicy;
  return (
    [...history].reverse().find((entry) => parseDate(entry.from) <= date)
      ?.policy ?? history[0].policy
  );
}

export function changeBillingPolicy(
  customer: Customer,
  policy: BillingPolicy,
  date = new Date(),
) {
  const current = policyAt(customer, date);
  const configured = customer.billingPolicy ?? defaultBillingPolicy;
  if (
    configured.frequency === policy.frequency &&
    configured.closingDay === policy.closingDay &&
    configured.tolerance === policy.tolerance
  )
    return {};
  const from = billingPeriod(date, current).issued;
  const history = (
    customer.billingPolicyHistory ?? [{ from: "01/01/1900", policy: current }]
  ).filter((entry) => parseDate(entry.from) < from);
  return {
    billingPolicy: policy,
    billingPolicyHistory: [...history, { from: formatDate(from), policy }],
  };
}

export function billingStatements(
  customers: Customer[],
  orders: Order[],
  total: (order: Order) => number,
  paid: (id: string) => number,
) {
  const today = parseDate(formatDate(new Date()));
  return customers
    .flatMap((customer) => {
      const grouped = new Map<
        string,
        { period: ReturnType<typeof billingPeriod>; orders: Order[] }
      >();
      for (const order of orders) {
        if (order.customerId !== customer.id || order.status !== "Entregue")
          continue;
        const deliveryDate = parseDate(order.deliveryDate);
        if (!Number.isFinite(deliveryDate.getTime())) continue;
        const period = billingPeriod(
          deliveryDate,
          policyAt(customer, deliveryDate),
        );
        const effective = [...(customer.billingPolicyHistory ?? [])]
          .reverse()
          .find((entry) => parseDate(entry.from) <= deliveryDate);
        if (effective && parseDate(effective.from) > period.start)
          period.start = parseDate(effective.from);
        const periodKey = formatDate(period.start)
          .split("/")
          .reverse()
          .join("");
        const previous = grouped.get(periodKey);
        if (previous) previous.orders.push(order);
        else grouped.set(periodKey, { period, orders: [order] });
      }
      return [...grouped.entries()].map(([key, group]) => {
        const amount = group.orders.reduce(
          (sum, order) => sum + total(order),
          0,
        );
        const received = group.orders.reduce(
          (sum, order) => sum + Math.min(total(order), paid(order.id)),
          0,
        );
        const balance = Math.max(0, amount - received);
        const status =
          balance <= 0.005
            ? "Pago"
            : group.period.due < today
              ? "Atrasado"
              : received > 0
                ? "Pagamento parcial"
                : "Em aberto";
        return {
          id: `FEC-${key}-${customer.id.toUpperCase()}`,
          customer,
          ...group,
          amount,
          received,
          balance,
          status,
        };
      });
    })
    .sort(
      (left, right) =>
        right.period.issued.getTime() - left.period.issued.getTime(),
    );
}
