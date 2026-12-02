import { router } from "expo-router";
import { ChevronRight, ListFilter, Package, Plus } from "lucide-react-native";
import { useState } from "react";
import { Image, Pressable, ScrollView, Switch, View } from "react-native";

import { ProductImage } from "@/src/components/product-image";
import {
  AppScreen,
  AppText,
  Badge,
  Button,
  Card,
  PageScroll,
} from "@/src/components/ui";
import { Pagination } from "@/src/components/ui/catalog-controls";
import { SearchInput } from "@/src/components/ui/search-input";
import { money, useMockData } from "@/src/data/mock-store";
import {
  productCategories,
  productCategory,
  productCode,
  searchText,
} from "@/src/data/product-catalog";
import { colors } from "@/src/theme";

export default function ProductList() {
  const { products, saveProduct } = useMockData();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Todos");
  const [state, setState] = useState("Todos");
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);
  const matches = products.filter(
    (product) =>
      (category === "Todos" || category === productCategory(product)) &&
      (state === "Todos" || product.active === (state === "Ativos")) &&
      searchText(
        `${product.name} ${productCode(product)} ${product.unit}`,
      ).includes(searchText(query)),
  );
  const current = Math.min(page, Math.max(1, Math.ceil(matches.length / 8)));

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
        <View className="flex-row items-center justify-between gap-2">
          <AppText variant="pageTitle" className="!text-brand">
            Produtos
          </AppText>
          <Button
            size="sm"
            leftIcon={<Plus size={16} color="white" />}
            onPress={() => router.push("/products/form")}
          >
            Novo produto
          </Button>
        </View>
        <AppText variant="caption" tone="secondary">
          Cadastre e gerencie os produtos da sua padaria.
        </AppText>
        <View className="flex-row items-center gap-2">
          <SearchInput
            className="min-w-0 flex-1"
            value={query}
            placeholder="Nome, código ou unidade"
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
          <View className="flex-row gap-2">
            {["Todos", "Ativos", "Inativos"].map((label) => (
              <Button
                key={label}
                size="sm"
                variant={state === label ? "primary" : "outline"}
                accessibilityState={{ selected: state === label }}
                onPress={() => {
                  setState(label);
                  setPage(1);
                }}
              >
                {label}
              </Button>
            ))}
          </View>
        )}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="gap-2"
        >
          {["Todos", ...productCategories].map((label) => (
            <Button
              key={label}
              size="sm"
              variant={category === label ? "primary" : "ghost"}
              className={category === label ? "" : "bg-surface-muted"}
              accessibilityState={{ selected: category === label }}
              onPress={() => {
                setCategory(label);
                setPage(1);
              }}
            >
              {label}
            </Button>
          ))}
        </ScrollView>
        {matches.slice((current - 1) * 8, current * 8).map((product) => (
          <Card key={product.id} className="flex-row items-center gap-2 !p-2">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Editar ${product.name}`}
              className="min-w-0 flex-1 flex-row items-center gap-2"
              onPress={() =>
                router.push({
                  pathname: "/products/form",
                  params: { id: product.id },
                })
              }
            >
              <ProductImage product={product} />
              <View className="min-w-0 flex-1 gap-1">
                <AppText variant="label">{product.name}</AppText>
                <AppText variant="caption" tone="secondary">
                  {productCode(product)} · {product.unit}
                </AppText>
                <Badge
                  variant={
                    productCategory(product) === "Pães" ? "success" : "info"
                  }
                >
                  {productCategory(product)}
                </Badge>
              </View>
              <View className="w-[35%] gap-1 border-l border-border pl-2">
                <AppText variant="label" className="!text-brand">
                  {money(product.defaultPrice)}
                </AppText>
                <AppText variant="caption" tone="secondary">
                  Mín.: {money(product.minimumPrice)}
                </AppText>
                <View className="flex-row items-center gap-1">
                  <Package size={12} color={colors.text.secondary} />
                  <AppText
                    variant="caption"
                    tone="secondary"
                    className="shrink"
                  >
                    {product.production === "Estoque"
                      ? `Estoque: ${product.stock ?? 0}`
                      : "Sob demanda"}
                  </AppText>
                </View>
              </View>
            </Pressable>
            <View className="items-center">
              <Switch
                value={product.active}
                accessibilityLabel={`Ativar ${product.name}`}
                trackColor={{ true: colors.brand.primary }}
                onValueChange={(active) => {
                  saveProduct({ ...product, active });
                }}
              />
              <Badge variant={product.active ? "success" : "neutral"}>
                {product.active ? "Ativo" : "Inativo"}
              </Badge>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Abrir ${product.name}`}
              hitSlop={6}
              onPress={() =>
                router.push({
                  pathname: "/products/form",
                  params: { id: product.id },
                })
              }
            >
              <ChevronRight size={15} color={colors.text.secondary} />
            </Pressable>
          </Card>
        ))}
        {!matches.length && (
          <Card>
            <AppText tone="secondary">Nenhum produto encontrado.</AppText>
          </Card>
        )}
        <Pagination
          page={current}
          total={matches.length}
          onChange={setPage}
          label="produtos"
        />
      </PageScroll>
    </AppScreen>
  );
}
