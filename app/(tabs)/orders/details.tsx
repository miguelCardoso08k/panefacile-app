import { router, useLocalSearchParams } from "expo-router";
import {
  Calendar,
  FileText,
  Pencil,
  Truck,
  UserRound,
} from "lucide-react-native";
import { type ReactNode } from "react";
import { Alert, View } from "react-native";

import {
  AppScreen,
  AppText,
  Badge,
  Button,
  Card,
  Header,
  PageScroll,
} from "@/src/components/ui";
import { money, useMockData } from "@/src/data/mock-store";
import { colors } from "@/src/theme";

const statuses = [
  "Rascunho",
  "Confirmado",
  "Em produção",
  "Pronto",
  "Em separação",
  "Carregado",
  "Em entrega",
  "Entregue",
  "Cancelado",
];

const deliveryActions: Record<
  string,
  { label: string; path: "/orders/loading" | "/orders/delivery" }
> = {
  "Em separação": { label: "Carregar", path: "/orders/loading" },
  Carregado: { label: "Iniciar entrega", path: "/orders/delivery" },
  "Em entrega": { label: "Entrega", path: "/orders/delivery" },
  "Em rota": { label: "Entrega", path: "/orders/delivery" },
};

function DetailRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <View className="flex-row items-center justify-between gap-3">
      <AppText tone="secondary" className="shrink">
        {label}
      </AppText>
      {children}
    </View>
  );
}

export default function OrderDetailsScreen() {
  const { id = "" } = useLocalSearchParams<{ id?: string }>();
  const {
    orders,
    customers,
    products,
    orderTotal,
    orderPaid,
    deleteOrder,
    updateOrderStatus,
  } = useMockData();
  const order = orders.find((item) => item.id === id);

  if (!order) {
    return (
      <AppScreen>
        <Header title="Detalhes do pedido" back />
        <View className="flex-1 items-center justify-center">
          <AppText tone="secondary">Pedido não encontrado.</AppText>
        </View>
      </AppScreen>
    );
  }

  const customer = customers.find((item) => item.id === order.customerId);
  const name = customer?.tradeName || "Cliente não encontrado";
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  const total = orderTotal(order);
  const paid = orderPaid(id);
  const balance = Math.max(total - paid, 0);
  const canceled = order.status === "Cancelado";
  const incompleteLoad =
    order.load &&
    order.items.some(
      (item) => (order.load?.quantities[item.id] ?? 0) < item.quantity,
    );
  const action =
    order.status === "Carregado" && incompleteLoad
      ? { label: "Completar carga", path: "/orders/loading" as const }
      : deliveryActions[order.status];
  const paymentStatus = canceled
    ? "Cancelado"
    : balance === 0
      ? "Quitado"
      : paid > 0
        ? "Parcial"
        : "Em aberto";
  const brand = colors.brand.primary;

  function changeStatus(next: string) {
    Alert.alert(
      "Alterar status",
      `Alterar o status para ${next.toLowerCase()}?`,
      [
        { text: "Voltar", style: "cancel" },
        { text: "Confirmar", onPress: () => updateOrderStatus(id, next) },
      ],
    );
  }

  function remove() {
    Alert.alert("Excluir pedido", "O pedido será removido desta sessão.", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Excluir",
        style: "destructive",
        onPress: () => {
          deleteOrder(id);
          router.replace("/orders");
        },
      },
    ]);
  }

  return (
    <AppScreen>
      <Header title="Detalhes do pedido" back />
      <PageScroll className="gap-3 pt-3">
        <View className="gap-2">
          <AppText variant="pageTitle" accessibilityRole="header">
            {order.number}
          </AppText>
          <View className="flex-row flex-wrap gap-2">
            <Badge
              variant={
                canceled
                  ? "danger"
                  : order.status === "Entregue"
                    ? "success"
                    : order.status === "Rascunho"
                      ? "neutral"
                      : "warning"
              }
            >
              {order.status}
            </Badge>
            {customer?.contactName ? (
              <Badge variant="success">
                <UserRound size={12} color={brand} /> {customer.contactName}
              </Badge>
            ) : null}
            <Badge>Criado em {order.createdAt}</Badge>
          </View>
        </View>

        <Card className="flex-row flex-wrap items-center justify-between gap-3">
          <View className="min-w-36 flex-1 flex-row items-center gap-2">
            <View
              className="h-11 w-11 items-center justify-center rounded-full"
              style={{ backgroundColor: colors.brand.light }}
            >
              <AppText variant="cardTitle" style={{ color: brand }}>
                {initials}
              </AppText>
            </View>
            <View className="flex-1">
              <AppText variant="label">{name}</AppText>
              {customer?.phone ? (
                <AppText variant="caption" tone="secondary">
                  {customer.phone}
                </AppText>
              ) : null}
            </View>
          </View>
          <View className="flex-row items-center gap-2">
            <Calendar size={16} color={colors.text.secondary} />
            <AppText variant="caption" tone="secondary">
              Entrega: {order.deliveryDate || "A definir"}
            </AppText>
          </View>
        </Card>

        <Card>
          <AppText variant="cardTitle">Itens do pedido</AppText>
          {order.items.length === 0 && (
            <AppText tone="secondary" className="mt-2">
              Nenhum item neste pedido.
            </AppText>
          )}
          {order.items.map((item, index) => {
            const product = products.find(
              ({ id: productId }) => productId === item.productId,
            );
            const unit =
              product?.unit === "Unidade"
                ? "un"
                : product?.unit.startsWith("Pacote")
                  ? "pct"
                  : product?.unit;
            return (
              <View
                key={item.id}
                className="flex-row items-center gap-2 py-2"
                style={
                  index > 0
                    ? {
                        borderTopWidth: 1,
                        borderTopColor: colors.border.default,
                      }
                    : undefined
                }
              >
                <View className="w-8 items-center">
                  {product?.icon ? (
                    <AppText style={{ fontSize: 22 }}>{product.icon}</AppText>
                  ) : null}
                </View>
                <AppText variant="label" className="flex-1">
                  {item.productName}
                </AppText>
                <AppText variant="caption" tone="secondary">
                  {item.quantity}
                  {unit ? ` ${unit}` : ""}
                </AppText>
                <AppText variant="label" className="min-w-20 text-right">
                  {money(item.quantity * item.unitPrice)}
                </AppText>
              </View>
            );
          })}
        </Card>

        <Card className="gap-2">
          <AppText variant="cardTitle">Resumo financeiro</AppText>
          <DetailRow label="Subtotal">
            <AppText>{money(total)}</AppText>
          </DetailRow>
          <View
            className="mt-1 flex-row justify-between border-t pt-2"
            style={{ borderColor: colors.border.default }}
          >
            <AppText variant="cardTitle">Total</AppText>
            <AppText variant="sectionTitle" style={{ color: brand }}>
              {money(total)}
            </AppText>
          </View>
        </Card>

        <Card className="gap-2">
          <AppText variant="cardTitle">Pagamento do pedido</AppText>
          <DetailRow label="Vencimento">
            <AppText>{order.dueDate || "A definir"}</AppText>
          </DetailRow>
          <DetailRow label="Situação">
            <Badge
              variant={
                canceled ? "danger" : balance === 0 ? "success" : "warning"
              }
            >
              {paymentStatus}
            </Badge>
          </DetailRow>
          <DetailRow label="Recebido">
            <AppText>{money(paid)}</AppText>
          </DetailRow>
          {!canceled && (
            <DetailRow label="Saldo">
              <AppText>{money(balance)}</AppText>
            </DetailRow>
          )}
        </Card>

        <Card className="gap-2">
          <AppText variant="cardTitle">Observações</AppText>
          <AppText tone="secondary">
            {order.notes.trim() || "Sem observações."}
          </AppText>
        </Card>

        <View className="flex-row flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            className="grow"
            leftIcon={<Pencil size={16} color={brand} />}
            onPress={() =>
              router.push({ pathname: "/orders/form", params: { id } })
            }
          >
            Editar
          </Button>
          {action && (
            <Button
              variant="outline"
              size="sm"
              className="grow"
              leftIcon={<Truck size={16} color={brand} />}
              onPress={() =>
                router.push({ pathname: action.path, params: { id } })
              }
            >
              {action.label}
            </Button>
          )}
          <Button
            size="sm"
            className="grow"
            leftIcon={<FileText size={16} color={colors.text.inverse} />}
            onPress={() =>
              router.push({ pathname: "/orders/receipt", params: { id } })
            }
          >
            Comprovante
          </Button>
        </View>
      </PageScroll>
    </AppScreen>
  );
}
