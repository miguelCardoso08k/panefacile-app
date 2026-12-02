import { router, useLocalSearchParams } from "expo-router";
import {
  CalendarDays,
  ChevronRight,
  CreditCard,
  EllipsisVertical,
  FileText,
  Hourglass,
} from "lucide-react-native";
import { useRef, type ComponentRef } from "react";
import { Alert, Pressable, ScrollView, View } from "react-native";
import {
  AppScreen,
  AppText,
  Badge,
  Button,
  Card,
  Header,
  PageScroll,
} from "@/src/components/ui";
import { billingStatements, formatDate } from "@/src/data/billing";
import { money, useMockData } from "@/src/data/mock-store";
import { colors } from "@/src/theme";

export default function BillingStatementScreen() {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const ordersOffset = useRef(0);
  const { id } = useLocalSearchParams<{ id: string }>();
  const { customers, orders, payments, orderTotal, orderPaid } = useMockData();
  const statement = billingStatements(
    customers,
    orders,
    orderTotal,
    orderPaid,
  ).find((item) => item.id === id);
  const brand = colors.brand.primary;
  if (!statement)
    return (
      <AppScreen>
        <Header title="Detalhes do fechamento" back />
        <PageScroll>
          <AppText tone="secondary">Fechamento não encontrado.</AppText>
        </PageScroll>
      </AppScreen>
    );
  const { customer, period, status, amount, balance, received } = statement;
  const related = payments.filter(
    (payment) =>
      !payment.canceled &&
      payment.orderIds.some((orderId) =>
        statement.orders.some((order) => order.id === orderId),
      ),
  );
  const openReceipt = (receiptId: string) =>
    router.push({
      pathname: "/finance/payment-receipt",
      params: { id: receiptId },
    });
  const openCustomer = () =>
    router.push(
      {
        pathname: "/customers/details",
        params: { id: customer.id },
      },
      { withAnchor: true },
    );
  const openPolicy = () =>
    router.push(
      {
        pathname: "/customers/billing-policy",
        params: { id: customer.id },
      },
      { withAnchor: true },
    );
  return (
    <AppScreen>
      <Header
        title="Detalhes do fechamento"
        back
        action={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Opções do fechamento"
            hitSlop={10}
            onPress={() =>
              Alert.alert("Fechamento", undefined, [
                { text: "Política de fechamento", onPress: openPolicy },
                { text: "Fechar", style: "cancel" },
              ])
            }
          >
            <EllipsisVertical size={19} color={brand} />
          </Pressable>
        }
      />
      <PageScroll scrollRef={scroll} className="gap-3 bg-white pt-3">
        <View className="flex-row flex-wrap items-center justify-between gap-2">
          <AppText variant="sectionTitle">{id}</AppText>
          <Badge
            variant={
              status === "Pago"
                ? "success"
                : status === "Atrasado"
                  ? "danger"
                  : "warning"
            }
          >
            {status}
          </Badge>
        </View>
        <View className="flex-row gap-2">
          {[
            {
              label: "Emitido em",
              value: formatDate(period.issued),
              icon: CalendarDays,
            },
            {
              label: "Período",
              value: `${formatDate(period.start)} a ${formatDate(period.end)}`,
              icon: CalendarDays,
            },
            {
              label: "Tolerância até",
              value: formatDate(period.due),
              icon: Hourglass,
            },
          ].map(({ label, value, icon: Icon }, index) => (
            <View
              key={label}
              className={`min-w-0 flex-1 gap-1 ${index ? "border-l border-border pl-2" : ""}`}
            >
              <Icon size={15} color={colors.text.secondary} />
              <AppText variant="caption" tone="secondary">
                {label}
              </AppText>
              <AppText variant="caption">{value}</AppText>
            </View>
          ))}
        </View>
        <Card
          className="flex-row items-center gap-3 !rounded-input !p-3"
          accessibilityRole="button"
          onPress={openCustomer}
        >
          <View className="h-11 w-11 items-center justify-center rounded-full bg-brand-light">
            <AppText variant="cardTitle" className="!text-brand">
              {customer.tradeName
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((part) => part[0])
                .join("")
                .toUpperCase()}
            </AppText>
          </View>
          <View className="flex-1">
            <AppText variant="cardTitle">{customer.tradeName}</AppText>
            <AppText variant="caption" tone="secondary">
              {customer.phone}
            </AppText>
          </View>
          <ChevronRight size={17} color={brand} />
        </Card>
        <Card className="flex-row !rounded-input !p-2">
          {[
            { label: "Total do fechamento", value: amount, tone: "" },
            { label: "Recebido", value: received, tone: "!text-brand" },
            { label: "Saldo restante", value: balance, tone: "!text-danger" },
          ].map(({ label, value, tone }, index) => (
            <View
              key={label}
              className={`min-w-0 flex-1 gap-1 px-2 ${index ? "border-l border-border" : ""}`}
            >
              <AppText variant="caption" tone="secondary">
                {label}
              </AppText>
              <AppText variant="label" className={tone}>
                {money(value)}
              </AppText>
            </View>
          ))}
        </Card>
        <View
          className="flex-row justify-between"
          onLayout={(event) => {
            ordersOffset.current = event.nativeEvent.layout.y;
          }}
        >
          <AppText variant="cardTitle">Pedidos incluídos</AppText>
          <AppText variant="caption" className="!text-brand">
            {statement.orders.length} pedido(s)
          </AppText>
        </View>
        <Card className="!rounded-input !px-3 !py-0">
          {statement.orders.map((order, index) => (
            <Pressable
              key={order.id}
              accessibilityRole="button"
              className={`flex-row items-center gap-2 py-3 ${index ? "border-t-hairline border-border" : ""}`}
              onPress={() =>
                router.push(
                  {
                    pathname: "/orders/details",
                    params: { id: order.id },
                  },
                  { withAnchor: true },
                )
              }
            >
              <View className="rounded-full bg-brand-light p-2">
                <FileText size={17} color={brand} />
              </View>
              <View className="min-w-0 flex-1">
                <AppText variant="label">{order.number}</AppText>
                <AppText variant="caption" tone="secondary">
                  Entrega: {order.deliveryDate}
                </AppText>
              </View>
              <AppText variant="label">{money(orderTotal(order))}</AppText>
              <ChevronRight size={14} color={brand} />
            </Pressable>
          ))}
        </Card>
        <View className="flex-row justify-between">
          <AppText variant="cardTitle">Pagamentos</AppText>
          <AppText variant="caption" className="!text-brand">
            {related.length} pagamento(s)
          </AppText>
        </View>
        <Card className="!rounded-input !px-3 !py-0">
          {!related.length && (
            <AppText variant="caption" tone="secondary" className="py-3">
              Nenhum pagamento recebido.
            </AppText>
          )}
          {related.map((payment, index) => {
            const value = statement.orders.reduce(
              (sum, order) =>
                sum +
                (payment.orderIds.includes(order.id)
                  ? (payment.allocations?.[order.id] ??
                    payment.amount / payment.orderIds.length)
                  : 0),
              0,
            );
            return (
              <Pressable
                key={payment.id}
                accessibilityRole="button"
                onPress={() => openReceipt(payment.id)}
                className={`flex-row items-center gap-2 py-3 ${index ? "border-t-hairline border-border" : ""}`}
              >
                <View className="rounded-lg bg-brand-light p-2">
                  <CreditCard size={17} color={brand} />
                </View>
                <View className="min-w-0 flex-1">
                  <AppText variant="label">
                    Recebido em {payment.paidAt}
                  </AppText>
                  <AppText variant="caption" tone="secondary">
                    {payment.method}
                  </AppText>
                </View>
                <AppText variant="label">{money(value)}</AppText>
                <ChevronRight size={14} color={brand} />
              </Pressable>
            );
          })}
        </Card>
        <AppText variant="label">Observações</AppText>
        <Card variant="muted" className="!rounded-input !p-3">
          <AppText variant="caption" tone="secondary">
            {balance > 0
              ? `Restam ${money(balance)} para quitar este fechamento.`
              : "Fechamento quitado."}
          </AppText>
        </Card>
        <View className="flex-row flex-wrap gap-2">
          <Button
            size="sm"
            className="grow !px-2"
            variant="outline"
            onPress={() =>
              scroll.current?.scrollTo({
                y: ordersOffset.current,
                animated: true,
              })
            }
          >
            Pedidos
          </Button>
          <Button
            size="sm"
            className="grow !px-2"
            disabled={balance <= 0}
            onPress={() =>
              router.push({
                pathname: "/finance/register-payment",
                params: { customerId: customer.id, statementId: statement.id },
              })
            }
          >
            Pagamento
          </Button>
          <Button
            size="sm"
            className="grow !px-2"
            variant="outline"
            disabled={!related.length}
            onPress={() => openReceipt(related[0].id)}
          >
            Recibo
          </Button>
          <Button
            size="sm"
            className="grow !px-2"
            variant="outline"
            onPress={openPolicy}
          >
            Mais
          </Button>
        </View>
      </PageScroll>
    </AppScreen>
  );
}
