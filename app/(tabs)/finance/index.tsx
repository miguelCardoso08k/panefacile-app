import { router } from "expo-router";
import {
  CircleAlert,
  CircleCheck,
  Clock,
  EllipsisVertical,
  ListFilter,
  Plus,
  Wallet,
} from "lucide-react-native";
import { useState } from "react";
import { Alert, Image, Pressable, ScrollView, View } from "react-native";
import Svg, { G, Line, Rect, Text as SvgText } from "react-native-svg";

import {
  AppScreen,
  AppText,
  Badge,
  Button,
  Card,
  PageScroll,
} from "@/src/components/ui";
import { Choice } from "@/src/components/ui/catalog-controls";
import { SearchInput } from "@/src/components/ui/search-input";
import { billingStatements, formatDate, parseDate } from "@/src/data/billing";
import { money, useMockData } from "@/src/data/mock-store";
import { searchText } from "@/src/data/product-catalog";
import { colors } from "@/src/theme";

const tabs = [
  "Todos",
  "Recebimentos",
  "A receber",
  "Atrasados",
  "Despesas",
] as const;
const brand = colors.brand.primary;
const monthKey = (value: string) =>
  value.split("/").slice(1).reverse().join("-");
const monthLabel = (date: Date) =>
  date.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
const byDate = (left: { date: string }, right: { date: string }) =>
  parseDate(right.date).getTime() - parseDate(left.date).getTime();

export default function FinanceScreen() {
  const {
    customers,
    orders,
    payments,
    expenses,
    orderTotal,
    orderPaid,
    cancelPayment,
  } = useMockData();
  const [tab, setTab] = useState<(typeof tabs)[number]>("Todos");
  const [query, setQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [month, setMonth] = useState("Todos os meses");
  const [status, setStatus] = useState("Todos");
  const [client, setClient] = useState("Todos");
  const [chartPeriod, setChartPeriod] = useState("Últimos 6 meses");
  const now = new Date();
  const statements = billingStatements(
    customers,
    orders,
    orderTotal,
    orderPaid,
  );
  const posted = payments.filter((payment) => !payment.canceled);
  const currentMonth = monthKey(formatDate(now));
  const received = posted.filter(
    (payment) => monthKey(payment.paidAt) === currentMonth,
  );
  const receivable = statements.filter((entry) => entry.balance > 0.005);
  const overdue = receivable.filter((entry) => entry.status === "Atrasado");
  const soon = receivable.filter(
    (entry) =>
      entry.status !== "Atrasado" &&
      entry.period.due.getTime() <=
        new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate() + 7,
        ).getTime(),
  );
  const nameFor = (id?: string) =>
    customers.find((customer) => customer.id === id)?.tradeName ?? "—";
  const entries = [
    ...statements.map((entry) => ({
      id: entry.id,
      date: formatDate(entry.period.issued),
      title: "Fechamento",
      description: entry.id,
      customer: entry.customer.tradeName,
      amount: entry.status === "Pago" ? entry.amount : entry.balance,
      kind: "A receber",
      status: entry.status,
      cancel: undefined,
      onPress: () =>
        router.push({
          pathname: "/finance/statement",
          params: { id: entry.id },
        }),
    })),
    ...payments.map((entry) => ({
      id: entry.id,
      date: entry.paidAt,
      title: "Pagamento",
      description: entry.number,
      customer: nameFor(entry.customerId),
      amount: entry.amount,
      kind: "Recebimento",
      status: entry.canceled ? "Cancelado" : "Concluído",
      onPress: () =>
        router.push({
          pathname: "/finance/payment-receipt",
          params: { id: entry.id },
        }),
      cancel: entry.canceled
        ? undefined
        : () =>
            Alert.alert("Cancelar pagamento", entry.number, [
              { text: "Voltar", style: "cancel" },
              {
                text: "Cancelar pagamento",
                style: "destructive",
                onPress: () => cancelPayment(entry.id),
              },
            ]),
    })),
    ...expenses.map((entry) => ({
      id: entry.id,
      date: entry.date,
      title: "Despesa",
      description: entry.description,
      customer: nameFor(entry.customerId),
      amount: entry.amount,
      kind: "Despesa",
      status: "Concluído",
      onPress: undefined,
      cancel: undefined,
    })),
  ].sort(byDate);
  const months = [
    ...new Set(
      entries
        .map((entry) => parseDate(entry.date))
        .filter((date) => Number.isFinite(date.getTime()))
        .map(monthLabel),
    ),
  ];
  const matches = entries.filter((entry) => {
    if (tab === "Recebimentos" && entry.kind !== "Recebimento") return false;
    if (
      tab === "A receber" &&
      (entry.kind !== "A receber" || entry.status === "Pago")
    )
      return false;
    if (tab === "Atrasados" && entry.status !== "Atrasado") return false;
    if (tab === "Despesas" && entry.kind !== "Despesa") return false;
    return (
      (month === "Todos os meses" ||
        monthLabel(parseDate(entry.date)) === month) &&
      (status === "Todos" || entry.status === status) &&
      (client === "Todos" || entry.customer === client) &&
      searchText(
        `${entry.customer} ${entry.title} ${entry.description}`,
      ).includes(searchText(query))
    );
  });
  const monthCount = chartPeriod === "Últimos 6 meses" ? 6 : 3;
  const chart = Array.from({ length: monthCount }, (_, index) => {
    const date = new Date(
      now.getFullYear(),
      now.getMonth() - monthCount + index + 1,
      1,
    );
    const key = monthKey(formatDate(date));
    return {
      label: date
        .toLocaleDateString("pt-BR", { month: "short" })
        .replace(".", ""),
      income: posted
        .filter((entry) => monthKey(entry.paidAt) === key)
        .reduce((sum, entry) => sum + entry.amount, 0),
      expense: expenses
        .filter((entry) => monthKey(entry.date) === key)
        .reduce((sum, entry) => sum + entry.amount, 0),
    };
  });
  const max = Math.max(
    1,
    ...chart.flatMap((entry) => [entry.income, entry.expense]),
  );
  const income = chart.reduce((sum, entry) => sum + entry.income, 0);
  const outgoings = chart.reduce((sum, entry) => sum + entry.expense, 0);
  const metrics = [
    {
      label: "A receber",
      amount: receivable.reduce((sum, item) => sum + item.balance, 0),
      detail: `${receivable.length} fechamentos`,
      icon: Wallet,
      background: "!bg-brand-light",
      ink: "!text-brand",
      color: brand,
    },
    {
      label: "Atrasados",
      amount: overdue.reduce((sum, item) => sum + item.balance, 0),
      detail: `${overdue.length} fechamentos`,
      icon: CircleAlert,
      background: "!bg-danger-light",
      ink: "!text-danger",
      color: colors.danger.default,
    },
    {
      label: "Vencem em breve",
      amount: soon.reduce((sum, item) => sum + item.balance, 0),
      detail: `${soon.length} fechamentos`,
      icon: Clock,
      background: "!bg-brand-gold-light",
      ink: "!text-brand-gold",
      color: colors.brand.gold,
    },
    {
      label: "Recebido no mês",
      amount: received.reduce((sum, item) => sum + item.amount, 0),
      detail: `${received.length} pagamentos`,
      icon: CircleCheck,
      background: "!bg-brand-light",
      ink: "!text-brand",
      color: brand,
    },
  ];

  return (
    <AppScreen>
      <PageScroll className="gap-3 bg-white pt-2">
        <View className="flex-row items-center gap-2">
          <Image
            source={require("@/assets/images/logo2.png")}
            resizeMode="contain"
            className="h-11 w-10"
          />
          <View className="items-center">
            <AppText
              variant="cardTitle"
              className="!text-brand tracking-widest"
            >
              PANE FACILE
            </AppText>
            <AppText
              variant="caption"
              className="!text-brand-gold tracking-widest"
            >
              PADARIA
            </AppText>
          </View>
        </View>
        <AppText variant="pageTitle" className="!text-brand">
          Financeiro
        </AppText>
        <AppText variant="caption" tone="secondary">
          Acompanhe os recebimentos, pendências e o fluxo financeiro do seu
          negócio.
        </AppText>
        <View className="flex-row flex-wrap gap-2">
          <Button
            size="sm"
            className="grow !border-brand-gold !px-2"
            variant="outline"
            leftIcon={<Plus size={15} color={colors.brand.gold} />}
            onPress={() => router.push("/finance/expense")}
          >
            <AppText variant="caption" className="!text-brand-gold">
              Registrar despesa
            </AppText>
          </Button>
          <Button
            size="sm"
            className="grow !px-2"
            leftIcon={<Plus size={15} color="white" />}
            onPress={() => router.push("/finance/register-payment")}
          >
            <AppText variant="caption" tone="inverse">
              Registrar pagamento
            </AppText>
          </Button>
        </View>
        <View className="flex-row flex-wrap gap-2">
          {metrics.map(
            ({ label, amount, detail, icon: Icon, background, ink, color }) => (
              <Card
                key={label}
                className={`min-w-[43%] flex-1 gap-1 !rounded-input !p-2 ${background}`}
              >
                <Icon size={19} color={color} />
                <AppText variant="caption">{label}</AppText>
                <AppText variant="cardTitle" className={ink}>
                  {money(amount)}
                </AppText>
                <AppText variant="caption" tone="secondary">
                  {detail}
                </AppText>
              </Card>
            ),
          )}
        </View>
        <Card className="gap-2 !rounded-input !p-3">
          <View className="flex-row items-start justify-between gap-2">
            <AppText variant="cardTitle" className="flex-1 !text-brand">
              Entradas e saídas
            </AppText>
            <Choice
              label="Período do gráfico"
              value={chartPeriod}
              options={["Últimos 6 meses", "Últimos 3 meses"]}
              onChange={setChartPeriod}
            />
          </View>
          <Svg
            width="100%"
            height={126}
            viewBox="0 0 300 126"
            accessibilityLabel="Gráfico de entradas e saídas por mês"
          >
            {[24, 48, 72, 96].map((y) => (
              <Line
                key={y}
                x1={0}
                y1={y}
                x2={300}
                y2={y}
                stroke={colors.border.default}
              />
            ))}
            {chart.map((item, index) => {
              const slot = 300 / monthCount;
              const x = index * slot + slot / 2;
              const incomingHeight = (82 * item.income) / max;
              const outgoingHeight = (82 * item.expense) / max;
              return (
                <G key={index}>
                  <Rect
                    x={x - 15}
                    y={96 - incomingHeight}
                    width={13}
                    height={incomingHeight}
                    fill={colors.success.default}
                  />
                  <Rect
                    x={x + 2}
                    y={96 - outgoingHeight}
                    width={13}
                    height={outgoingHeight}
                    fill={colors.danger.default}
                  />
                  <SvgText
                    x={x}
                    y={115}
                    textAnchor="middle"
                    fill={colors.text.secondary}
                    fontSize={11}
                  >
                    {item.label}
                  </SvgText>
                </G>
              );
            })}
          </Svg>
          <View className="flex-row flex-wrap justify-between gap-2 border-t-hairline border-border pt-2">
            <View>
              <AppText variant="caption" tone="success">
                Entradas
              </AppText>
              <AppText variant="label">{money(income)}</AppText>
            </View>
            <View>
              <AppText variant="caption" tone="danger">
                Saídas
              </AppText>
              <AppText variant="label">{money(outgoings)}</AppText>
            </View>
            <View className="rounded-lg bg-brand-light px-2">
              <AppText variant="caption" className="!text-brand">
                Saldo do período
              </AppText>
              <AppText variant="label" className="!text-brand">
                {money(income - outgoings)}
              </AppText>
            </View>
          </View>
        </Card>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="gap-1 rounded-lg bg-surface-muted"
        >
          {tabs.map((label) => (
            <Button
              key={label}
              size="sm"
              variant={tab === label ? "primary" : "ghost"}
              accessibilityState={{ selected: tab === label }}
              onPress={() => setTab(label)}
            >
              {label}
            </Button>
          ))}
        </ScrollView>
        <View className="flex-row items-center gap-2">
          <SearchInput
            className="min-w-0 flex-1"
            value={query}
            onChangeText={setQuery}
            placeholder="Cliente, descrição ou fechamento"
          />
          <Button
            size="sm"
            variant="outline"
            accessibilityState={{ expanded: showFilters }}
            leftIcon={<ListFilter size={15} color={brand} />}
            onPress={() => setShowFilters(!showFilters)}
          >
            Filtros
          </Button>
        </View>
        {showFilters && (
          <View className="flex-row items-start gap-2">
            <View className="min-w-0 flex-1">
              <Choice
                label="Mês"
                value={month}
                options={["Todos os meses", ...months]}
                onChange={setMonth}
              />
            </View>
            <View className="min-w-0 flex-1">
              <Choice
                label="Status"
                value={status}
                options={[
                  "Todos",
                  "Pago",
                  "Atrasado",
                  "Em aberto",
                  "Pagamento parcial",
                  "Concluído",
                  "Cancelado",
                ]}
                onChange={setStatus}
              />
            </View>
            <View className="min-w-0 flex-1">
              <Choice
                label="Cliente"
                value={client}
                options={[
                  "Todos",
                  ...new Set(customers.map((item) => item.tradeName)),
                ]}
                onChange={setClient}
              />
            </View>
          </View>
        )}
        <Card className="overflow-hidden !rounded-input !p-0">
          <ScrollView horizontal>
            <View className="min-w-[560px] flex-1">
              <View className="flex-row gap-2 bg-surface-muted px-2 py-2">
                {[
                  "DATA",
                  "DESCRIÇÃO",
                  "CLIENTE",
                  "VALOR",
                  "TIPO",
                  "STATUS",
                ].map((label) => (
                  <AppText
                    key={label}
                    variant="caption"
                    tone="secondary"
                    className="flex-1"
                  >
                    {label}
                  </AppText>
                ))}
                <View className="w-4" />
              </View>
              {matches.map((entry) => (
                <View
                  key={entry.id}
                  className="flex-row items-center gap-2 border-t-hairline border-border px-2 py-2"
                >
                  <Pressable
                    disabled={!entry.onPress}
                    accessibilityRole={entry.onPress ? "button" : undefined}
                    onPress={entry.onPress}
                    className="flex-1 flex-row items-center gap-2"
                  >
                    <AppText variant="caption" className="flex-1">
                      {entry.date}
                    </AppText>
                    <View className="min-w-0 flex-1">
                      <AppText variant="caption">{entry.title}</AppText>
                      <AppText
                        variant="caption"
                        tone="secondary"
                        numberOfLines={2}
                      >
                        {entry.description}
                      </AppText>
                    </View>
                    <AppText variant="caption" className="flex-1">
                      {entry.customer}
                    </AppText>
                    <AppText
                      variant="caption"
                      className={`flex-1 ${entry.kind === "Recebimento" ? "!text-brand" : "!text-danger"}`}
                    >
                      {money(entry.amount)}
                    </AppText>
                    <View className="min-w-0 flex-1">
                      <Badge
                        variant={
                          entry.kind === "Despesa"
                            ? "danger"
                            : entry.kind === "Recebimento"
                              ? "success"
                              : "neutral"
                        }
                      >
                        {entry.kind}
                      </Badge>
                    </View>
                    <View className="min-w-0 flex-1">
                      <Badge
                        variant={
                          ["Pago", "Concluído"].includes(entry.status)
                            ? "success"
                            : ["Atrasado", "Cancelado"].includes(entry.status)
                              ? "danger"
                              : "info"
                        }
                      >
                        {entry.status}
                      </Badge>
                    </View>
                  </Pressable>
                  <View className="w-4">
                    {"cancel" in entry && entry.cancel && (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Opções de ${entry.description}`}
                        hitSlop={8}
                        onPress={entry.cancel}
                      >
                        <EllipsisVertical size={16} color={brand} />
                      </Pressable>
                    )}
                  </View>
                </View>
              ))}
              {!matches.length && (
                <AppText variant="caption" tone="secondary" className="p-3">
                  Nenhum lançamento encontrado.
                </AppText>
              )}
            </View>
          </ScrollView>
        </Card>
        <Button
          variant="ghost"
          size="sm"
          onPress={() => router.push("/finance/reports")}
        >
          Relatórios financeiros
        </Button>
      </PageScroll>
    </AppScreen>
  );
}
