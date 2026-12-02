import { router, useLocalSearchParams } from "expo-router";
import {
  Calendar,
  CircleCheck,
  FileText,
  Pencil,
  Truck,
  UserRound,
} from "lucide-react-native";
import { type ReactNode } from "react";
import { Pressable, View } from "react-native";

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
import { billingStatements, formatDate } from "@/src/data/billing";
import { colors, statusColors } from "@/src/theme";

const brand = colors.brand.primary;
const deliveryActions: Record<
  string,
  { label: string; path: "/orders/loading" | "/orders/delivery" }
> = {
  "Em separação": { label: "Carregar", path: "/orders/loading" },
  Carregado: { label: "Iniciar entrega", path: "/orders/delivery" },
  "Em entrega": { label: "Entrega", path: "/orders/delivery" },
  "Em rota": { label: "Entrega", path: "/orders/delivery" },
};

function InfoRow({
  label,
  children,
  aligned = false,
}: {
  label: string;
  children: ReactNode;
  aligned?: boolean;
}) {
  return (
    <View
      className={`flex-row items-center gap-2 ${aligned ? "" : "justify-between"}`}
    >
      <AppText
        variant="caption"
        tone="secondary"
        className={aligned ? "w-[78px]" : undefined}
      >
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
  const statement =
    customer &&
    billingStatements([customer], orders, orderTotal, orderPaid).find((entry) =>
      entry.orders.some((item) => item.id === id),
    );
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
  const canceled = order.status === "Cancelado";
  const delivered = order.status === "Entregue";
  const settled = paid >= total;
  const statusVariant = canceled
    ? "danger"
    : delivered
      ? "success"
      : order.status === "Rascunho"
        ? "neutral"
        : "warning";
  const StatusIcon = delivered ? CircleCheck : Truck;
  const incompleteLoad =
    order.load &&
    order.items.some(
      (item) => (order.load?.quantities[item.id] ?? 0) < item.quantity,
    );
  const action =
    order.status === "Carregado" && incompleteLoad
      ? { label: "Completar carga", path: "/orders/loading" as const }
      : deliveryActions[order.status];
  const nextStatus =
    order.status === "Rascunho"
      ? "Confirmado"
      : order.status === "Confirmado"
        ? "Em produção"
        : ["Em produção", "Pronto"].includes(order.status)
          ? "Em separação"
          : undefined;

  return (
    <AppScreen>
      <Header title="Detalhes do pedido" back />
      <PageScroll className="gap-2 pt-3">
        <View className="gap-2 px-1">
          <AppText variant="pageTitle" accessibilityRole="header">
            {order.number}
          </AppText>
          <View className="flex-row items-center gap-2">
            <Badge variant={statusVariant} label={order.status}>
              <StatusIcon
                size={14}
                color={statusColors[statusVariant].foreground}
              />
            </Badge>
            <Badge label="Manual">
              <FileText size={14} color={colors.text.secondary} />
            </Badge>
            {customer?.contactName ? (
              <Badge variant="success" label={customer.contactName}>
                <UserRound size={14} color={brand} />
              </Badge>
            ) : null}
          </View>
        </View>

        <Card className="flex-row items-center !rounded-input !px-3 !py-2">
          <View className="min-w-0 flex-1 flex-row items-center gap-2 pr-2">
            <View className="h-10 w-10 items-center justify-center rounded-full bg-brand-light">
              <AppText variant="cardTitle" className="!text-brand">
                {initials}
              </AppText>
            </View>
            <View className="min-w-0 flex-1">
              <AppText variant="label">{name}</AppText>
              <AppText variant="caption" tone="secondary">
                {customer?.phone || "Sem telefone"}
              </AppText>
            </View>
          </View>
          <View className="w-[44%] gap-1.5 border-l border-border pl-2">
            <View className="flex-row items-center gap-1.5">
              <Calendar size={14} color={colors.text.secondary} />
              <AppText variant="caption" tone="secondary" className="shrink">
                Entrega:{" "}
                <AppText variant="caption">
                  {order.deliveryDate || "A definir"}
                </AppText>
              </AppText>
            </View>
            <View className="flex-row items-center gap-1.5">
              <Truck size={14} color={colors.text.secondary} />
              <AppText variant="caption" tone="secondary" className="shrink">
                Veículo: <AppText variant="caption">—</AppText>
              </AppText>
            </View>
          </View>
        </Card>

        <Card className="!rounded-input !px-3 !py-2">
          <AppText variant="label" accessibilityRole="header">
            Itens do pedido
          </AppText>
          {order.items.length === 0 && (
            <AppText variant="caption" tone="secondary" className="mt-2">
              Nenhum item neste pedido.
            </AppText>
          )}
          {order.items.map((item, index) => {
            const product = products.find(
              (entry) => entry.id === item.productId,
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
                className={`flex-row items-center gap-2 py-1.5 ${index > 0 ? "border-t-hairline border-border" : ""}`}
              >
                <View className="w-8 items-center">
                  {product?.icon ? (
                    <AppText className="!text-[23px] !leading-[27px]">
                      {product.icon}
                    </AppText>
                  ) : null}
                </View>
                <AppText variant="label" className="min-w-0 flex-1">
                  {item.productName}
                </AppText>
                <AppText
                  variant="caption"
                  tone="secondary"
                  className="w-[52px]"
                >
                  {item.quantity}
                  {unit ? ` ${unit}` : ""}
                </AppText>
                <AppText variant="caption" className="min-w-[68px] text-right">
                  {money(item.quantity * item.unitPrice)}
                </AppText>
              </View>
            );
          })}
        </Card>

        <Card className="gap-1.5 !rounded-input !px-3 !py-2">
          <AppText variant="label" accessibilityRole="header">
            Resumo financeiro
          </AppText>
          <InfoRow label="Subtotal">
            <AppText variant="caption">{money(total)}</AppText>
          </InfoRow>
          <InfoRow label="Desconto">
            <AppText variant="caption">{money(0)}</AppText>
          </InfoRow>
          <View className="mt-1 flex-row items-center justify-between border-t-hairline border-border pt-1.5">
            <AppText variant="cardTitle">Total</AppText>
            <AppText variant="sectionTitle" className="!text-brand">
              {money(total)}
            </AppText>
          </View>
        </Card>

        <Card className="gap-1.5 !rounded-input !px-3 !py-2">
          <AppText variant="label" accessibilityRole="header">
            Fechamento
          </AppText>
          <InfoRow label="Período:" aligned>
            {statement ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Abrir fechamento"
                onPress={() =>
                  router.push(
                    {
                      pathname: "/finance/statement",
                      params: { id: statement.id },
                    },
                    { withAnchor: true },
                  )
                }
              >
                <AppText variant="caption" className="!text-brand">
                  {formatDate(statement.period.start)} a{" "}
                  {formatDate(statement.period.end)}
                </AppText>
              </Pressable>
            ) : (
              <AppText variant="caption">Não informado</AppText>
            )}
          </InfoRow>
          <InfoRow label="Situação:" aligned>
            <Badge
              variant={
                canceled
                  ? "danger"
                  : paid > 0 && !settled
                    ? "warning"
                    : "success"
              }
              className="!rounded-lg"
            >
              {canceled
                ? "Cancelado"
                : settled
                  ? "Quitado"
                  : paid > 0
                    ? "Parcial"
                    : "Em aberto"}
            </Badge>
          </InfoRow>
          <InfoRow label="Pagamento:" aligned>
            <AppText variant="caption">
              {paid > 0 ? `${money(paid)} recebido` : "Ainda não recebido"}
            </AppText>
          </InfoRow>
        </Card>

        <Card className="gap-1.5 !rounded-input !px-3 !py-2">
          <AppText variant="label" accessibilityRole="header">
            Observações
          </AppText>
          <AppText variant="caption" tone="secondary">
            {order.notes.trim() || "Sem observações."}
          </AppText>
        </Card>

        <View className="flex-row gap-2">
          <Button
            variant="outline"
            size="md"
            className="min-w-0 flex-1 !px-1"
            leftIcon={<Pencil size={16} color={brand} />}
            onPress={() =>
              router.push({
                pathname: "/orders/register-order",
                params: { id },
              })
            }
          >
            <AppText variant="caption" className="!text-brand">
              Editar
            </AppText>
          </Button>
          {(action || nextStatus) && (
            <Button
              variant="outline"
              size="md"
              className="min-w-0 flex-1 !px-1"
              leftIcon={<Truck size={16} color={brand} />}
              onPress={() => {
                if (action)
                  router.push({ pathname: action.path, params: { id } });
                else if (nextStatus) updateOrderStatus(id, nextStatus);
              }}
            >
              <AppText
                variant="caption"
                className="shrink text-center !text-brand"
              >
                {action?.label ??
                  (nextStatus === "Confirmado"
                    ? "Confirmar"
                    : nextStatus === "Em produção"
                      ? "Produzir"
                      : "Separar")}
              </AppText>
            </Button>
          )}
          <Button
            size="md"
            className="min-w-0 flex-1 !px-1"
            leftIcon={<FileText size={16} color={colors.text.inverse} />}
            onPress={() =>
              router.push({ pathname: "/orders/receipt", params: { id } })
            }
          >
            <AppText variant="caption" tone="inverse">
              Comprovante
            </AppText>
          </Button>
        </View>
      </PageScroll>
    </AppScreen>
  );
}
