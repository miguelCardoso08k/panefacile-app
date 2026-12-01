import { useRouter } from "expo-router";
import {
  ArrowRight,
  Bell,
  ChefHat,
  ChevronRight,
  CircleAlert,
  CircleDollarSign,
  DollarSign,
  FileText,
  Package,
  Plus,
  Truck,
} from "lucide-react-native";
import { Image, Pressable, View } from "react-native";

import {
  AppScreen,
  AppText,
  Badge,
  Button,
  Card,
  PageScroll,
} from "@/src/components/ui";
import { money, useMockData } from "@/src/data/mock-store";
import { colors, spacing } from "@/src/theme";

function dateKey(value: string) {
  const [day, month, year] = value.split("/").map(Number);
  return year * 10000 + month * 100 + day;
}

function DashboardHeading({
  title,
  action,
  onPress,
}: {
  title: string;
  action?: string;
  onPress?: () => void;
}) {
  return (
    <View className="mb-3 mt-5 flex-row items-center gap-2">
      <AppText
        variant="cardTitle"
        className="flex-1"
        style={{ color: colors.brand.dark }}
      >
        {title}
      </AppText>
      {action && onPress && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${action}: ${title}`}
          hitSlop={8}
          onPress={onPress}
          className="flex-row items-center gap-1"
        >
          <AppText variant="caption" style={{ color: colors.brand.dark }}>
            {action}
          </AppText>
          <ArrowRight size={14} color={colors.brand.dark} />
        </Pressable>
      )}
    </View>
  );
}

function CustomerAvatar({ name }: { name: string }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  return (
    <View
      className="h-9 w-9 items-center justify-center rounded-full"
      style={{ backgroundColor: colors.brand.light }}
    >
      <AppText variant="label" style={{ color: colors.brand.dark }}>
        {initials}
      </AppText>
    </View>
  );
}

export default function NewDashboard() {
  const router = useRouter();
  const { customers, orders, payments, orderPaid, orderTotal } = useMockData();
  const now = new Date();
  const today = dateKey(now.toLocaleDateString("pt-BR"));
  const date = now.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const activeOrders = orders.filter(
    ({ status }) => !["Cancelado", "Entregue", "Rascunho"].includes(status),
  );
  const onRoute = activeOrders.filter(
    ({ status }) => status === "Em rota" || status === "Em entrega",
  );
  const todaysPayments = payments.filter(
    (payment) => !payment.canceled && dateKey(payment.paidAt) === today,
  );
  const openOrders = orders
    .filter(({ status }) => status !== "Cancelado" && status !== "Rascunho")
    .map((order) => {
      const paid = orderPaid(order.id);
      return {
        order,
        paid,
        balance: Math.max(orderTotal(order) - paid, 0),
        due: dateKey(order.dueDate),
      };
    })
    .filter(({ balance }) => balance > 0);
  const overdue = openOrders.filter(({ due }) => due < today);
  const attention = openOrders
    .filter(({ due, paid }) => due <= today || paid > 0)
    .sort((left, right) => left.due - right.due);

  const showOrders = () => router.push("/orders");
  const showFinance = () => router.push("/finance");
  const showLogin = () => router.push("/");
  const openOrder = (id: string) =>
    router.push({ pathname: "/orders/details", params: { id } });
  const customerName = (id: string) =>
    customers.find((customer) => customer.id === id)?.tradeName ?? "Cliente";

  const operations = [
    { label: "Pedidos para entregar", value: activeOrders.length, icon: Truck },
    {
      label: "Em produção",
      value: activeOrders.filter(({ status }) => status === "Em produção")
        .length,
      icon: ChefHat,
    },
    {
      label: "Prontos",
      value: activeOrders.filter(({ status }) => status === "Pronto").length,
      icon: Package,
    },
  ];
  const finances = [
    {
      label: "Recebido hoje",
      value: todaysPayments.reduce((sum, item) => sum + item.amount, 0),
      count: todaysPayments.length,
      singular: "pagamento",
      plural: "pagamentos",
      icon: CircleDollarSign,
      color: colors.brand.primary,
      background: colors.brand.light,
    },
    {
      label: "A receber",
      value: openOrders.reduce((sum, item) => sum + item.balance, 0),
      count: openOrders.length,
      singular: "pedido",
      plural: "pedidos",
      icon: FileText,
      color: colors.warning.default,
      background: colors.warning.light,
    },
    {
      label: "Vencido",
      value: overdue.reduce((sum, item) => sum + item.balance, 0),
      count: overdue.length,
      singular: "pedido",
      plural: "pedidos",
      icon: CircleAlert,
      color: colors.danger.default,
      background: colors.danger.light,
    },
  ];

  return (
    <AppScreen>
      <View
        className="flex-1"
        style={{ backgroundColor: colors.background.default }}
      >
        <PageScroll className="pt-2">
          <View className="mb-4 flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <Image
                source={require("@/assets/images/logo2.png")}
                resizeMode="contain"
                style={{ width: 46, height: 48 }}
              />
              <View className="items-center">
                <AppText
                  variant="sectionTitle"
                  style={{ color: colors.brand.dark, letterSpacing: 1 }}
                >
                  PANE FACILE
                </AppText>
                <AppText
                  variant="caption"
                  style={{ color: colors.brand.gold, letterSpacing: 2 }}
                >
                  PADARIA
                </AppText>
              </View>
            </View>
            <Button
              variant="ghost"
              size="sm"
              accessibilityLabel={`Pendências financeiras: ${attention.length}`}
              onPress={showLogin}
            >
              <View>
                <Bell size={24} color={colors.text.primary} />
                {attention.length > 0 && (
                  <View
                    className="absolute -right-2 -top-1 min-w-4 items-center rounded-full px-1"
                    style={{ backgroundColor: colors.danger.default }}
                  >
                    <AppText variant="caption" tone="inverse">
                      {attention.length}
                    </AppText>
                  </View>
                )}
              </View>
            </Button>
          </View>

          <AppText variant="screenTitle" style={{ color: colors.brand.dark }}>
            Olá, Admin! 👋
          </AppText>
          <AppText tone="secondary" className="mb-4">
            {date.charAt(0).toUpperCase() + date.slice(1)}
          </AppText>

          <Card
            className="flex-row"
            style={{
              backgroundColor: colors.brand.dark,
              borderColor: colors.brand.dark,
              paddingHorizontal: spacing[1],
            }}
          >
            {operations.map(({ label, value, icon: Icon }, index) => (
              <Pressable
                key={label}
                accessibilityRole="button"
                accessibilityLabel={`${label}: ${value}. Ver todos os pedidos`}
                onPress={showOrders}
                className="flex-1 items-center justify-between gap-2 px-1"
                style={
                  index > 0
                    ? {
                        borderLeftWidth: 1,
                        borderLeftColor: colors.brand.primary,
                      }
                    : undefined
                }
              >
                <Icon size={24} color={colors.text.inverse} />
                <AppText
                  variant="caption"
                  tone="inverse"
                  className="text-center"
                >
                  {label}
                </AppText>
                <AppText variant="screenTitle" tone="inverse">
                  {value}
                </AppText>
                <View className="flex-row items-center gap-1">
                  <AppText variant="caption" tone="inverse">
                    Ver todos
                  </AppText>
                  <ArrowRight size={13} color={colors.text.inverse} />
                </View>
              </Pressable>
            ))}
          </Card>

          <DashboardHeading
            title="Resumo financeiro"
            action="Ver detalhes"
            onPress={showFinance}
          />
          <View className="flex-row gap-2">
            {finances.map(
              ({
                label,
                value,
                count,
                singular,
                plural,
                icon: Icon,
                color,
                background,
              }) => (
                <Card
                  key={label}
                  className="min-w-0 flex-1 gap-1"
                  style={{ backgroundColor: background, padding: spacing[2] }}
                >
                  <Icon size={22} color={color} />
                  <AppText variant="caption">{label}</AppText>
                  <AppText variant="label" style={{ color }}>
                    {money(value)}
                  </AppText>
                  <AppText variant="caption" tone="secondary">
                    {count} {count === 1 ? singular : plural}
                  </AppText>
                </Card>
              ),
            )}
          </View>

          <DashboardHeading
            title="Fechamentos que exigem atenção"
            action="Ver todos"
            onPress={showFinance}
          />
          <Card style={{ paddingVertical: 0, paddingHorizontal: spacing[3] }}>
            {attention.length === 0 && (
              <AppText tone="secondary" className="py-3">
                Nenhuma pendência exige atenção.
              </AppText>
            )}
            {attention
              .slice(0, 3)
              .map(({ order, balance, paid, due }, index) => {
                const name = customerName(order.customerId);
                const late = due < today;
                return (
                  <Pressable
                    key={order.id}
                    accessibilityRole="button"
                    onPress={() => openOrder(order.id)}
                    className="flex-row items-center gap-2 py-3"
                    style={
                      index > 0
                        ? {
                            borderTopWidth: 1,
                            borderTopColor: colors.border.default,
                          }
                        : undefined
                    }
                  >
                    <CustomerAvatar name={name} />
                    <View className="flex-1">
                      <AppText variant="label">{name}</AppText>
                      <AppText variant="caption" tone="secondary">
                        Vencimento: {order.dueDate}
                      </AppText>
                    </View>
                    <View className="items-end gap-1">
                      <AppText variant="label">{money(balance)}</AppText>
                      <Badge variant={late ? "danger" : "warning"}>
                        {late
                          ? "Vencido"
                          : paid > 0
                            ? "Pagamento parcial"
                            : "Vence hoje"}
                      </Badge>
                    </View>
                    <ChevronRight size={16} color={colors.text.secondary} />
                  </Pressable>
                );
              })}
          </Card>

          <DashboardHeading
            title="Em rota de entrega"
            action="Ver todos"
            onPress={showOrders}
          />
          <Card style={{ paddingVertical: 0, paddingHorizontal: spacing[3] }}>
            {onRoute.length === 0 && (
              <AppText tone="secondary" className="py-3">
                Nenhum pedido em rota de entrega.
              </AppText>
            )}
            {onRoute.slice(0, 3).map((order, index) => {
              const name = customerName(order.customerId);
              return (
                <Pressable
                  key={order.id}
                  accessibilityRole="button"
                  onPress={() => openOrder(order.id)}
                  className="flex-row items-center gap-2 py-3"
                  style={
                    index > 0
                      ? {
                          borderTopWidth: 1,
                          borderTopColor: colors.border.default,
                        }
                      : undefined
                  }
                >
                  <CustomerAvatar name={name} />
                  <View className="flex-1">
                    <AppText variant="label">{name}</AppText>
                    <AppText variant="caption" tone="secondary">
                      {order.number}
                    </AppText>
                    <AppText
                      variant="caption"
                      tone="secondary"
                      numberOfLines={1}
                    >
                      {order.items
                        .map((item) => `${item.quantity}× ${item.productName}`)
                        .join(", ")}
                    </AppText>
                  </View>
                  <Badge variant="success">Em rota</Badge>
                  <ChevronRight size={16} color={colors.text.secondary} />
                </Pressable>
              );
            })}
          </Card>

          <DashboardHeading title="Ações rápidas" />
          <View className="flex-row flex-wrap gap-2">
            <Button
              size="md"
              className="grow"
              leftIcon={<Plus size={18} color={colors.text.inverse} />}
              onPress={() => router.push("/orders/form")}
            >
              Novo pedido
            </Button>
            <Button
              size="md"
              variant="outline"
              className="grow"
              leftIcon={<DollarSign size={18} color={colors.brand.primary} />}
              onPress={() => router.push("/finance/payment-general")}
            >
              Registrar pagamento
            </Button>
          </View>
        </PageScroll>
      </View>
    </AppScreen>
  );
}
