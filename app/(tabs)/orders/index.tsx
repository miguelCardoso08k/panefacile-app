import { router } from "expo-router";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  ListFilter,
  Package,
  Plus,
} from "lucide-react-native";
import { useState } from "react";
import { Image, ScrollView, View } from "react-native";

import {
  AppScreen,
  AppText,
  Badge,
  Button,
  Card,
  PageScroll,
} from "@/src/components/ui";
import { SearchInput } from "@/src/components/ui/search-input";
import { money, useMockData } from "@/src/data/mock-store";
import { colors, statusColors } from "@/src/theme";

const pageSize = 8;
const filters = [
  { label: "Todos", statuses: [] },
  {
    label: "A produzir",
    statuses: ["Confirmado", "A produzir", "Em produção"],
  },
  { label: "Em separação", statuses: ["Pronto", "Em separação", "Carregado"] },
  { label: "Em entrega", statuses: ["Em entrega", "Em rota"] },
  { label: "Entregues", statuses: ["Entregue"] },
  { label: "Cancelados", statuses: ["Cancelado"] },
];
const avatarColors = [
  statusColors.danger,
  statusColors.success,
  statusColors.info,
  statusColors.warning,
];

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export default function OrdersScreen() {
  const { orders, customers, orderTotal, orderPaid } = useMockData();
  const [query, setQuery] = useState("");
  const [filterIndex, setFilterIndex] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  const [todayOnly, setTodayOnly] = useState(false);
  const [openOnly, setOpenOnly] = useState(false);
  const [page, setPage] = useState(1);
  const today = new Date().toLocaleDateString("pt-BR");
  const search = normalize(query.trim().replace(/^#/, ""));
  const statuses = filters[filterIndex].statuses;
  const matches = orders
    .map((order) => ({
      order,
      name:
        customers.find((customer) => customer.id === order.customerId)
          ?.tradeName || "Cliente não encontrado",
    }))
    .filter(
      ({ order, name }) =>
        (statuses.length === 0 || statuses.includes(order.status)) &&
        (!todayOnly || order.deliveryDate === today) &&
        (!openOnly ||
          (order.status !== "Cancelado" &&
            orderTotal(order) > orderPaid(order.id))) &&
        normalize(
          [
            name,
            order.number,
            ...order.items.map((item) => item.productName),
          ].join(" "),
        ).includes(search),
    );
  const pageCount = Math.max(1, Math.ceil(matches.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const start = (currentPage - 1) * pageSize;
  const brand = colors.brand.primary;

  return (
    <AppScreen>
      <PageScroll className="gap-3 pt-2">
        <View className="flex-row items-center gap-2">
          <Image
            source={require("@/assets/images/logo2.png")}
            resizeMode="contain"
            style={{ width: 38, height: 44 }}
          />
          <View className="items-center">
            <AppText
              variant="cardTitle"
              style={{ color: brand, letterSpacing: 1 }}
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
        <View className="flex-row flex-wrap items-center justify-between gap-2">
          <AppText
            variant="pageTitle"
            accessibilityRole="header"
            style={{ color: brand }}
          >
            Pedidos
          </AppText>
          <Button
            size="sm"
            leftIcon={<Plus size={17} color={colors.text.inverse} />}
            onPress={() => router.push("/orders/register-order")}
          >
            Novo pedido
          </Button>
        </View>
        <AppText tone="secondary">
          Acompanhe e gerencie todos os pedidos do seu negócio.
        </AppText>
        <View className="flex-row items-center gap-2">
          <SearchInput
            className="min-w-0 flex-1"
            value={query}
            onChangeText={(value) => {
              setQuery(value);
              setPage(1);
            }}
            placeholder="Cliente, número ou produto"
          />
          <Button
            size="sm"
            variant={todayOnly || openOnly ? "primary" : "outline"}
            accessibilityState={{ expanded: showFilters }}
            leftIcon={
              <ListFilter
                size={16}
                color={todayOnly || openOnly ? colors.text.inverse : brand}
              />
            }
            onPress={() => setShowFilters(!showFilters)}
          >
            Filtros
          </Button>
        </View>
        {showFilters && (
          <Card className="flex-row flex-wrap gap-2">
            <Button
              size="sm"
              variant={todayOnly ? "primary" : "outline"}
              accessibilityState={{ selected: todayOnly }}
              onPress={() => {
                setTodayOnly(!todayOnly);
                setPage(1);
              }}
            >
              Entrega hoje
            </Button>
            <Button
              size="sm"
              variant={openOnly ? "primary" : "outline"}
              accessibilityState={{ selected: openOnly }}
              onPress={() => {
                setOpenOnly(!openOnly);
                setPage(1);
              }}
            >
              Saldo em aberto
            </Button>
          </Card>
        )}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="gap-2"
        >
          {filters.map(({ label }, index) => (
            <Button
              key={label}
              size="sm"
              variant={index === filterIndex ? "primary" : "ghost"}
              style={
                index === filterIndex
                  ? undefined
                  : { backgroundColor: colors.surface.muted }
              }
              accessibilityState={{ selected: index === filterIndex }}
              onPress={() => {
                setFilterIndex(index);
                setPage(1);
              }}
            >
              {label}
            </Button>
          ))}
        </ScrollView>
        {matches
          .slice(start, start + pageSize)
          .map(({ order, name }, index) => {
            const initials = name
              .trim()
              .split(/\s+/)
              .slice(0, 2)
              .map((word) => word[0])
              .join("")
              .toUpperCase();
            const avatar = avatarColors[(start + index) % avatarColors.length];
            const variant =
              order.status === "Entregue"
                ? "success"
                : order.status === "Cancelado"
                  ? "danger"
                  : order.status === "Em entrega" || order.status === "Em rota"
                    ? "info"
                    : order.status === "Rascunho"
                      ? "neutral"
                      : "warning";
            return (
              <Card
                key={order.id}
                accessibilityRole="button"
                className={`flex-row items-center gap-2 border border-surface-muted rounded-lg p-2`}
                onPress={() =>
                  router.push({
                    pathname: "/orders/details",
                    params: { id: order.id },
                  })
                }
              >
                <View
                  className="h-9 w-9 items-center justify-center rounded-full"
                  style={{ backgroundColor: avatar.background }}
                >
                  <AppText variant="label" style={{ color: avatar.foreground }}>
                    {initials}
                  </AppText>
                </View>
                <View className="flex-1 gap-1">
                  <AppText variant="label">{name}</AppText>
                  <AppText variant="caption" tone="secondary">
                    #{order.number}
                  </AppText>
                  <View className="flex-row flex-wrap items-center gap-1">
                    <Calendar size={12} color={colors.text.secondary} />
                    <AppText variant="caption" tone="secondary">
                      {order.createdAt}
                    </AppText>
                    <Package size={12} color={colors.text.secondary} />
                    <AppText variant="caption" tone="secondary">
                      {order.items.length}{" "}
                      {order.items.length === 1 ? "item" : "itens"}
                    </AppText>
                  </View>
                </View>
                <View
                  className="max-w-[42%] gap-1 border-l pl-2"
                  style={{ borderColor: colors.border.default }}
                >
                  <Badge variant={variant}>{order.status}</Badge>
                  <AppText variant="label" style={{ color: brand }}>
                    {money(orderTotal(order))}
                  </AppText>
                  {order.status !== "Cancelado" && order.deliveryDate ? (
                    <AppText variant="caption" tone="secondary">
                      Entrega: {order.deliveryDate}
                    </AppText>
                  ) : null}
                </View>
                <ChevronRight size={15} color={colors.text.secondary} />
              </Card>
            );
          })}
        {matches.length === 0 ? (
          <AppText tone="secondary">Nenhum pedido encontrado.</AppText>
        ) : (
          <View className="items-center gap-2">
            <View className="flex-row items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                accessibilityLabel="Página anterior"
                disabled={currentPage === 1}
                onPress={() => setPage(currentPage - 1)}
              >
                <ChevronLeft size={16} color={brand} />
              </Button>
              <AppText variant="label">
                {currentPage} / {pageCount}
              </AppText>
              <Button
                size="sm"
                variant="outline"
                accessibilityLabel="Próxima página"
                disabled={currentPage === pageCount}
                onPress={() => setPage(currentPage + 1)}
              >
                <ChevronRight size={16} color={brand} />
              </Button>
            </View>
            <AppText variant="caption" tone="secondary">
              Mostrando {start + 1} a{" "}
              {Math.min(start + pageSize, matches.length)} de {matches.length}{" "}
              pedidos
            </AppText>
          </View>
        )}
      </PageScroll>
    </AppScreen>
  );
}
