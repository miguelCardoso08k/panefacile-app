import { router, useLocalSearchParams } from "expo-router";
import { ChevronRight, ListFilter, Pencil, Plus } from "lucide-react-native";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import { ProductImage } from "@/src/components/product-image";
import {
  AppScreen,
  AppText,
  Badge,
  Button,
  Card,
  Header,
  PageScroll,
} from "@/src/components/ui";
import { Pagination } from "@/src/components/ui/catalog-controls";
import { SearchInput } from "@/src/components/ui/search-input";
import { money, useMockData } from "@/src/data/mock-store";
import {
  productCategory,
  productCode,
  searchText,
} from "@/src/data/product-catalog";
import { colors } from "@/src/theme";

const filters = [
  "Todos",
  "Com preço personalizado",
  "Sem preço personalizado",
] as const;

export default function CustomizePriceCustomerList() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { products, customers, prices } = useMockData();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState(0);
  const [activeOnly, setActiveOnly] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);
  const product = products.find((item) => item.id === id);
  const rows = customers.map((customer) => ({
    customer,
    price: prices.find(
      (item) => item.customerId === customer.id && item.productId === id,
    ),
  }));
  const customCount = rows.filter((row) => row.price).length;
  const counts = [rows.length, customCount, rows.length - customCount];
  const search = searchText(query);
  const digits = /^[\d\s./()-]+$/.test(search) ? search.replace(/\D/g, "") : "";
  const matches = rows.filter(
    ({ customer, price }) =>
      (!activeOnly || customer.active) &&
      (filter === 0 || (filter === 1 ? !!price : !price)) &&
      (searchText(
        `${customer.tradeName} ${customer.legalName} ${customer.document} ${customer.phone}`,
      ).includes(search) ||
        (!!digits &&
          [customer.document, customer.phone].some((value) =>
            value.replace(/\D/g, "").includes(digits),
          ))),
  );
  const current = Math.min(page, Math.max(1, Math.ceil(matches.length / 8)));

  return (
    <AppScreen>
      <Header title="Preços por cliente" back />
      <PageScroll className="gap-3 bg-white pt-3">
        {!product ? (
          <AppText tone="secondary">Produto não encontrado.</AppText>
        ) : (
          <>
            <AppText variant="pageTitle" className="!text-brand">
              Preços por cliente
            </AppText>
            <AppText variant="caption" tone="secondary">
              Gerencie os preços deste produto para clientes específicos.
            </AppText>
            <Card className="flex-row items-center gap-2 !p-3">
              <ProductImage product={product} />
              <View className="min-w-0 flex-1 gap-1">
                <AppText variant="label">{product.name}</AppText>
                <AppText variant="caption" tone="secondary">
                  {productCode(product)} · {product.unit}
                </AppText>
                <Badge variant="success">{productCategory(product)}</Badge>
              </View>
              <View className="max-w-[45%] border-l border-border pl-2">
                <AppText variant="caption" tone="secondary">
                  Preço padrão
                </AppText>
                <AppText variant="label" className="!text-brand">
                  {money(product.defaultPrice)}
                </AppText>
                <AppText variant="caption" tone="secondary">
                  Mínimo: {money(product.minimumPrice)}
                </AppText>
              </View>
            </Card>
            <View className="flex-row items-center gap-2">
              <SearchInput
                className="min-w-0 flex-1"
                value={query}
                placeholder="Nome, CNPJ ou telefone"
                onChangeText={(value) => {
                  setQuery(value);
                  setPage(1);
                }}
              />
              <Button
                size="sm"
                variant="outline"
                accessibilityState={{ expanded: showFilters }}
                leftIcon={<ListFilter size={15} color={colors.brand.primary} />}
                onPress={() => setShowFilters(!showFilters)}
              >
                Filtros
              </Button>
            </View>
            {showFilters && (
              <Button
                size="sm"
                variant={activeOnly ? "primary" : "outline"}
                accessibilityState={{ selected: activeOnly }}
                onPress={() => {
                  setActiveOnly(!activeOnly);
                  setPage(1);
                }}
              >
                Somente clientes ativos
              </Button>
            )}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerClassName="gap-2"
            >
              {filters.map((label, index) => (
                <Button
                  key={label}
                  size="sm"
                  variant={index === filter ? "primary" : "ghost"}
                  className={index === filter ? "" : "bg-surface-muted"}
                  accessibilityState={{ selected: index === filter }}
                  onPress={() => {
                    setFilter(index);
                    setPage(1);
                  }}
                >
                  {label} ({counts[index]})
                </Button>
              ))}
            </ScrollView>
            {matches
              .slice((current - 1) * 8, current * 8)
              .map(({ customer, price }) => {
                const initials = customer.tradeName
                  .trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((part) => part[0])
                  .join("")
                  .toUpperCase();
                const difference =
                  price && product.defaultPrice > 0
                    ? Math.round(100 * (price.price / product.defaultPrice - 1))
                    : null;
                return (
                  <Card
                    key={customer.id}
                    className="flex-row items-center gap-2 !p-2"
                  >
                    <View className="h-9 w-9 items-center justify-center rounded-full bg-brand-light">
                      <AppText variant="label" className="!text-brand">
                        {initials}
                      </AppText>
                    </View>
                    <View className="min-w-0 flex-1 gap-1">
                      <AppText variant="label">{customer.tradeName}</AppText>
                      <AppText variant="caption" tone="secondary">
                        {customer.document || "Sem documento"}
                      </AppText>
                      <Badge variant={customer.active ? "success" : "neutral"}>
                        {customer.active ? "Ativo" : "Inativo"}
                      </Badge>
                    </View>
                    <View className="w-[30%] border-l border-border pl-2">
                      <AppText variant="caption" tone="secondary">
                        {price ? "Preço do cliente" : "Preço padrão"}
                      </AppText>
                      <AppText variant="label" className="!text-brand">
                        {money(price?.price ?? product.defaultPrice)}
                      </AppText>
                      {difference !== null && (
                        <AppText variant="caption" tone="secondary">
                          {difference === 0
                            ? "Igual ao padrão"
                            : `${Math.abs(difference)}% ${difference < 0 ? "abaixo" : "acima"} do padrão`}
                        </AppText>
                      )}
                    </View>
                    <Button
                      size="sm"
                      variant="outline"
                      className="!px-1.5"
                      accessibilityLabel={`${price ? "Editar" : "Definir"} preço de ${customer.tradeName}`}
                      leftIcon={
                        price ? (
                          <Pencil size={13} color={colors.brand.primary} />
                        ) : (
                          <Plus size={13} color={colors.brand.primary} />
                        )
                      }
                      onPress={() =>
                        router.push({
                          pathname: "/customers/pricing",
                          params: {
                            customerId: customer.id,
                            productId: product.id,
                          },
                        })
                      }
                    >
                      <AppText variant="caption">
                        {price ? "Editar" : "Definir"}
                      </AppText>
                    </Button>
                    <ChevronRight size={12} color={colors.text.secondary} />
                  </Card>
                );
              })}
            {!matches.length && (
              <Card>
                <AppText tone="secondary">Nenhum cliente encontrado.</AppText>
              </Card>
            )}
            <Pagination
              page={current}
              total={matches.length}
              onChange={setPage}
              label="clientes"
            />
          </>
        )}
      </PageScroll>
    </AppScreen>
  );
}
