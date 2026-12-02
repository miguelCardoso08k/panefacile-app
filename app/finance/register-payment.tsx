import { router, useLocalSearchParams } from "expo-router";
import {
  Banknote,
  Calendar,
  Check,
  ChevronDown,
  CreditCard,
  Ellipsis,
  FileText,
  Info,
  Landmark,
  ScanLine,
  UserRound,
} from "lucide-react-native";
import { useRef, useState } from "react";
import { Alert, Pressable, View } from "react-native";

import {
  AppScreen,
  AppText,
  Badge,
  Button,
  Card,
  Header,
  PageScroll,
} from "@/src/components/ui";
import { Input } from "@/src/components/ui/input";
import { SelectionDialog } from "@/src/components/ui/selection-dialog";
import { billingStatements, formatDate, parseDate } from "@/src/data/billing";
import {
  money,
  parseMoney,
  type Order,
  useMockData,
} from "@/src/data/mock-store";
import { colors } from "@/src/theme";

const methods = [
  { label: "Pix", icon: ScanLine },
  { label: "Dinheiro", icon: Banknote },
  { label: "Transferência", icon: Landmark },
  { label: "Crédito", icon: CreditCard },
  { label: "Outro", icon: Ellipsis },
];
const brand = colors.brand.primary;
const cents = (value: number) => Math.round(value * 100);
const formatAmount = (value: number) =>
  (value / 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
type Target = {
  id: string;
  orders: Order[];
  description: string;
  status: string;
  balance: number;
  amount: number;
  due: number;
  statement: boolean;
};

export default function RegisterPaymentScreen() {
  const params = useLocalSearchParams<{
    customerId?: string;
    statementId?: string;
    orderId?: string;
  }>();
  const { customers, orders, orderTotal, orderPaid, savePayment } =
    useMockData();
  const statements = billingStatements(
    customers,
    orders,
    orderTotal,
    orderPaid,
  );
  const fixedStatement = statements.find(
    (entry) => entry.id === params.statementId,
  );
  const fixedOrder = orders.find((entry) => entry.id === params.orderId);
  const fixedId = params.statementId ?? params.orderId;
  const [customerId, setCustomerId] = useState(
    fixedStatement?.customer.id ??
      fixedOrder?.customerId ??
      params.customerId ??
      "",
  );
  const [targetIds, setTargetIds] = useState(fixedId ? [fixedId] : []);
  const [dialog, setDialog] = useState<"customer" | "targets">();
  const [amount, setAmount] = useState<string>();
  const [method, setMethod] = useState("Pix");
  const [date, setDate] = useState(formatDate(new Date()));
  const [notes, setNotes] = useState("");
  const [manual, setManual] = useState<Record<string, string>>();
  const [accepted, setAccepted] = useState(false);
  const submitted = useRef(false);
  const customer = customers.find((entry) => entry.id === customerId);

  const customerStatements = statements.filter(
    (entry) => entry.customer.id === customerId,
  );
  const orderBalance = (order: Order) =>
    Math.max(0, cents(orderTotal(order)) - cents(orderPaid(order.id)));
  const groupedOrders = new Set(
    customerStatements.flatMap((entry) =>
      entry.orders.map((order) => order.id),
    ),
  );
  const targets: Target[] = [
    ...customerStatements
      .filter((entry) => !params.orderId && entry.balance > 0.005)
      .map((entry) => ({
        id: entry.id,
        orders: entry.orders,
        amount: entry.orders.reduce(
          (sum, order) => sum + cents(orderTotal(order)),
          0,
        ),
        balance: entry.orders.reduce(
          (sum, order) => sum + orderBalance(order),
          0,
        ),
        status: entry.status,
        description: `${formatDate(entry.period.start)} a ${formatDate(entry.period.end)}`,
        due: entry.period.due.getTime(),
        statement: true,
      })),
    ...orders
      .filter(
        (order) =>
          order.customerId === customerId &&
          !["Cancelado", "Rascunho"].includes(order.status) &&
          (params.orderId
            ? params.orderId === order.id
            : !groupedOrders.has(order.id)),
      )
      .map((order) => ({
        id: order.id,
        orders: [order],
        amount: cents(orderTotal(order)),
        balance: orderBalance(order),
        status: "Em aberto",
        description: order.dueDate ? `Vencimento: ${order.dueDate}` : "",
        due: parseDate(order.dueDate).getTime(),
        statement: false,
      }))
      .filter((target) => target.balance > 0),
  ].sort((left, right) => (left.due || 0) - (right.due || 0));
  const selected = targets.filter((target) => targetIds.includes(target.id));
  const balance = selected.reduce((sum, item) => sum + item.balance, 0);
  const total = selected.reduce((sum, item) => sum + item.amount, 0);
  const value = cents(parseMoney(amount ?? formatAmount(balance)));
  let pending = Math.max(0, value);
  const distribution: (Target & { allocated: number })[] = [];
  for (const target of selected) {
    const allocated = manual
      ? cents(parseMoney(manual[target.id] ?? ""))
      : Math.min(pending, target.balance);
    pending -= allocated;
    distribution.push({ ...target, allocated });
  }
  const remaining =
    value - distribution.reduce((sum, target) => sum + target.allocated, 0);
  const multiple =
    distribution.filter((target) => target.statement && target.allocated > 0)
      .length > 1;
  const invalidDistribution = distribution.some(
    (target) => target.allocated < 0 || target.allocated > target.balance,
  );
  const canSubmit =
    !!customer &&
    value > 0 &&
    value <= balance &&
    remaining === 0 &&
    !invalidDistribution &&
    (!multiple || accepted);

  function resetSelection(next: string[]) {
    setTargetIds(next);
    setAmount(undefined);
    setManual(undefined);
    setAccepted(false);
    setDialog(undefined);
  }

  function submit() {
    if (!customer || !canSubmit || submitted.current) return;
    if (
      !Number.isFinite(parseDate(date).getTime()) ||
      formatDate(parseDate(date)) !== date
    )
      return Alert.alert("Data inválida", "Use DD/MM/AAAA.");
    const allocations: Record<string, number> = {};
    for (const target of distribution) {
      let unallocated = target.allocated;
      const ordered = [...target.orders].sort(
        (left, right) =>
          parseDate(left.dueDate).getTime() -
          parseDate(right.dueDate).getTime(),
      );
      for (const order of ordered) {
        if (!unallocated) break;
        const assigned = Math.min(unallocated, orderBalance(order));
        if (assigned > 0) allocations[order.id] = assigned / 100;
        unallocated -= assigned;
      }
      if (unallocated)
        return Alert.alert(
          "Saldo alterado",
          "Revise a distribuição antes de confirmar.",
        );
    }
    submitted.current = true;
    const id = savePayment({
      customerId: customer.id,
      amount: value / 100,
      method,
      paidAt: date,
      notes: notes.trim(),
      orderIds: Object.keys(allocations),
      allocations,
    });
    router.replace({ pathname: "/finance/payment-receipt", params: { id } });
  }

  const targetTitle = (target: Target) =>
    target.statement ? target.id : target.orders[0].number;
  const single = selected.length === 1 ? selected[0] : undefined;
  const initials = customer?.tradeName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <AppScreen>
      <Header title="Registrar pagamento" back />
      <PageScroll className="gap-3 bg-white pt-3">
        <Card className="gap-2 !rounded-input !p-3">
          {single && (
            <View className="flex-row flex-wrap items-center justify-between gap-2">
              <AppText variant="cardTitle">{targetTitle(single)}</AppText>
              <Badge
                variant={single.status === "Atrasado" ? "danger" : "warning"}
              >
                {single.status}
              </Badge>
            </View>
          )}
          <View className="flex-row items-center gap-2">
            <View className="h-10 w-10 items-center justify-center rounded-full bg-danger-light">
              {initials ? (
                <AppText variant="cardTitle" tone="danger">
                  {initials}
                </AppText>
              ) : (
                <UserRound size={19} color={brand} />
              )}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Selecionar cliente"
              disabled={!!fixedId}
              onPress={() => setDialog("customer")}
              className="min-w-0 flex-1 flex-row items-center gap-1"
            >
              <View className="min-w-0 flex-1">
                <AppText variant="label">
                  {customer?.tradeName ?? "Selecione um cliente"}
                </AppText>
                {customer?.phone && (
                  <AppText variant="caption" tone="secondary">
                    {customer.phone}
                  </AppText>
                )}
              </View>
              {!fixedId && <ChevronDown size={15} color={brand} />}
            </Pressable>
            {single && fixedId && (
              <View className="w-[43%] flex-row items-center gap-1 border-l border-border pl-2">
                <Calendar size={16} color={colors.text.secondary} />
                <AppText variant="caption" tone="secondary" className="shrink">
                  {single.description}
                </AppText>
              </View>
            )}
          </View>
          {customer && !fixedId && (
            <Button
              size="sm"
              variant="outline"
              rightIcon={<ChevronDown size={15} color={brand} />}
              onPress={() => setDialog("targets")}
            >
              {selected.length
                ? `${selected.length} selecionado(s)`
                : "Selecionar fechamentos ou pedidos"}
            </Button>
          )}
          {fixedId && !selected.length && (
            <AppText variant="caption" tone="secondary">
              Nenhum saldo em aberto para este registro.
            </AppText>
          )}
        </Card>
        <Card className="flex-row !rounded-input !p-2">
          {[
            { label: "Total selecionado", value: total, tone: "" },
            {
              label: "Já recebido",
              value: total - balance,
              tone: "!text-brand",
            },
            { label: "Saldo restante", value: balance, tone: "!text-danger" },
          ].map((item, index) => (
            <View
              key={item.label}
              className={`min-w-0 flex-1 gap-1 px-2 ${index ? "border-l border-border" : ""}`}
            >
              <AppText variant="caption" tone="secondary">
                {item.label}
              </AppText>
              <AppText variant="label" className={item.tone}>
                {money(item.value / 100)}
              </AppText>
            </View>
          ))}
        </Card>
        <Input
          label="Valor recebido"
          required
          value={amount ?? formatAmount(balance)}
          keyboardType="decimal-pad"
          leftElement={
            <AppText variant="label" tone="secondary">
              R$
            </AppText>
          }
          onChangeText={(next) => {
            setAmount(next);
            setAccepted(false);
          }}
        />
        <View className="gap-2">
          <AppText variant="label">Forma de pagamento *</AppText>
          <View className="flex-row flex-wrap gap-2">
            {methods.map(({ label, icon: Icon }) => {
              const checked = method === label;
              return (
                <Pressable
                  key={label}
                  accessibilityRole="radio"
                  accessibilityState={{ checked }}
                  onPress={() => setMethod(label)}
                  className={`min-h-12 w-[48%] flex-row items-center gap-2 rounded-input border px-2 ${checked ? "border-brand bg-brand" : "border-border bg-white"}`}
                >
                  <View
                    className={`rounded-full p-1.5 ${checked ? "bg-white/20" : "bg-brand-light"}`}
                  >
                    <Icon size={17} color={checked ? "white" : brand} />
                  </View>
                  <AppText
                    variant="caption"
                    className="flex-1"
                    tone={checked ? "inverse" : "primary"}
                  >
                    {label}
                  </AppText>
                  <View
                    className={`h-4 w-4 items-center justify-center rounded-full border ${checked ? "border-white bg-white" : "border-border"}`}
                  >
                    {checked && <Check size={11} color={brand} />}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
        <Input
          label="Data do pagamento"
          required
          value={date}
          onChangeText={setDate}
          rightElement={<Calendar size={17} color={colors.text.secondary} />}
        />
        <Input
          label="Observações"
          value={notes}
          onChangeText={setNotes}
          maxLength={120}
          multiline
          inputContainerClassName="min-h-16"
        />
        <AppText variant="caption" tone="secondary" className="text-right">
          {notes.length}/120
        </AppText>
        {selected.length > 1 && (
          <>
            <View className="flex-row flex-wrap items-center justify-between gap-2">
              <AppText variant="cardTitle" className="!text-brand">
                Distribuição do pagamento
              </AppText>
              <View className="flex-row rounded-lg bg-surface-muted">
                <Button
                  size="sm"
                  className="!px-2"
                  variant={manual ? "ghost" : "primary"}
                  onPress={() => {
                    setManual(undefined);
                    setAccepted(false);
                  }}
                >
                  Automática
                </Button>
                <Button
                  size="sm"
                  className="!px-2"
                  variant={manual ? "primary" : "ghost"}
                  onPress={() => {
                    if (!manual)
                      setManual(
                        Object.fromEntries(
                          distribution.map((item) => [
                            item.id,
                            formatAmount(item.allocated),
                          ]),
                        ),
                      );
                  }}
                >
                  Manual
                </Button>
              </View>
            </View>
            {distribution.map((target) => (
              <Card
                key={target.id}
                className="flex-row items-center gap-2 !rounded-input !p-2"
              >
                <View className="rounded-full bg-brand-light p-2">
                  <FileText size={17} color={brand} />
                </View>
                <View className="min-w-0 flex-1">
                  <AppText variant="label">{targetTitle(target)}</AppText>
                  <AppText variant="caption" tone="secondary">
                    {target.description}
                  </AppText>
                  <AppText variant="caption">
                    Saldo: {money(target.balance / 100)}
                  </AppText>
                </View>
                <View className="w-[40%] border-l border-border pl-2">
                  {manual ? (
                    <Input
                      label="Valor alocado"
                      accessibilityLabel={`Valor alocado para ${targetTitle(target)}`}
                      value={manual[target.id] ?? ""}
                      keyboardType="decimal-pad"
                      onChangeText={(next) => {
                        setManual({ ...manual, [target.id]: next });
                        setAccepted(false);
                      }}
                    />
                  ) : (
                    <>
                      <AppText variant="caption" tone="secondary">
                        Valor alocado
                      </AppText>
                      <AppText variant="label" className="!text-brand">
                        {money(target.allocated / 100)}
                      </AppText>
                    </>
                  )}
                </View>
              </Card>
            ))}
            <Card className="flex-row justify-between gap-2 !bg-brand-light !p-2">
              <AppText variant="label">Restante a distribuir</AppText>
              <AppText
                variant="label"
                className={remaining ? "!text-danger" : "!text-brand"}
              >
                {money(remaining / 100)}
              </AppText>
            </Card>
          </>
        )}
        {(multiple || (value > 0 && value === balance)) && (
          <Card className="flex-row items-center gap-2 !border-brand-gold !bg-brand-gold-light !p-2">
            <Info size={18} color={colors.brand.gold} />
            <AppText variant="caption" className="flex-1">
              {multiple
                ? "Este pagamento abrange mais de um período de fechamento."
                : "Este pagamento quitará integralmente o saldo selecionado."}
            </AppText>
          </Card>
        )}
        {multiple && (
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: accepted }}
            className="flex-row items-center gap-2"
            onPress={() => setAccepted(!accepted)}
          >
            <View
              className={`h-6 w-6 items-center justify-center rounded border ${accepted ? "border-brand bg-brand" : "border-border"}`}
            >
              {accepted && <Check size={16} color="white" />}
            </View>
            <AppText variant="caption" className="flex-1">
              Estou ciente de que este pagamento abrange mais de um fechamento.
            </AppText>
          </Pressable>
        )}
        <Button size="md" disabled={!canSubmit} onPress={submit}>
          Confirmar pagamento
        </Button>
      </PageScroll>
      {dialog === "customer" && (
        <SelectionDialog
          title="Selecionar cliente"
          initial={customer ? [customer.id] : []}
          options={customers.map((entry) => ({
            id: entry.id,
            title: entry.tradeName,
            subtitle: entry.phone,
            search: entry.document,
            marker: entry.tradeName
              .trim()
              .split(/\s+/)
              .slice(0, 2)
              .map((part) => part[0])
              .join("")
              .toUpperCase(),
          }))}
          onCancel={() => setDialog(undefined)}
          onConfirm={([id]) => {
            if (id !== customerId) resetSelection([]);
            else setDialog(undefined);
            setCustomerId(id);
          }}
        />
      )}
      {dialog === "targets" && (
        <SelectionDialog
          title="Selecionar fechamentos e pedidos"
          initial={targetIds}
          multiple
          searchable={false}
          options={targets.map((target) => ({
            id: target.id,
            title: targetTitle(target),
            subtitle: `${target.status} · ${target.description}`,
            value: money(target.balance / 100),
          }))}
          onCancel={() => setDialog(undefined)}
          onConfirm={resetSelection}
        />
      )}
    </AppScreen>
  );
}
