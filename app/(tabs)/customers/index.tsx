import { router } from "expo-router";
import { ChevronLeft, ChevronRight, ListFilter, Plus } from "lucide-react-native";
import { useState } from "react";
import { Image, ScrollView, View } from "react-native";

import { AppScreen, AppText, Badge, Button, Card, PageScroll } from "@/src/components/ui";
import { SearchInput } from "@/src/components/ui/search-input";
import { money, useMockData } from "@/src/data/mock-store";
import { colors, statusColors } from "@/src/theme";

const pagesize = 8;
const filters = ["Todos", "Ativos", "Inativos", "Com saldo", "Sem saldo"] as const;
const avatarColors = [statusColors.success, statusColors.danger, statusColors.info, statusColors.warning];

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export default function CustomerList() {
  const { customers, customerBalance } = useMockData();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]>("Todos");
  const [showFilters, setShowFilters] = useState(true);
  const [page, setPage] = useState(1);
  const search = normalize(query.trim());
  const numericSearch = /^[\d.()/\s-]+$/.test(search) ? search.replace(/\D/g, "") : "";
  const brand = colors.brand.primary;

  const matches = customers.map((customer) => ({
    customer,
    balance: customerBalance(customer.id),
  })).filter(({ customer, balance }) => {
    const matchesSearch = [customer.tradeName, customer.legalName, customer.document, customer.phone]
      .some((value) => normalize(value).includes(search))
      || Boolean(numericSearch && [customer.document, customer.phone]
        .some((value) => value.replace(/\D/g, "").includes(numericSearch)));
    if (!matchesSearch) return false;
    switch (filter) {
      case "Ativos": return customer.active;
      case "Inativos": return !customer.active;
      case "Com saldo": return balance > 0;
      case "Sem saldo": return balance <= 0;
      default: return true;
    }
  });
  const pageCount = Math.max(1, Math.ceil(matches.length / pagesize));
  const current = Math.min(page, pageCount);
  const start = (current - 1) * pagesize;

  return (
    <AppScreen>
      <View className="flex-1 bg-white">
        <PageScroll className="gap-3 pt-2">
          <View className="flex-row items-center gap-2">
            <Image source={require("@/assets/images/logo2.png")} resizeMode="contain" style={{ width: 38, height: 44 }} />
            <View className="items-center">
              <AppText variant="cardTitle" style={{ color: brand, letterSpacing: 1 }}>PANE FACILE</AppText>
              <AppText variant="caption" style={{ color: colors.brand.gold, letterSpacing: 2 }}>PADARIA</AppText>
            </View>
          </View>
          <View className="flex-row flex-wrap items-center justify-between gap-2">
            <AppText variant="pageTitle" accessibilityRole="header" style={{ color: brand }}>Clientes</AppText>
            <Button size="sm" leftIcon={<Plus size={17} color={colors.text.inverse} />} onPress={() => router.push("/customers/form")}>Novo cliente</Button>
          </View>
          <AppText tone="secondary">Acompanhe e gerencie todos os clientes do seu negócio.</AppText>
          <View className="flex-row items-center gap-2">
            <SearchInput className="min-w-0 flex-1" value={query} placeholder="Nome, CNPJ ou telefone"
              onChangeText={(value) => { setQuery(value); setPage(1); }} />
            <Button size="sm" variant="outline" accessibilityState={{ expanded: showFilters }}
              leftIcon={<ListFilter size={16} color={brand} />} onPress={() => setShowFilters(!showFilters)}>Filtros</Button>
          </View>
          {showFilters && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
              {filters.map((label) => (
                <Button key={label} size="sm" variant={filter === label ? "primary" : "ghost"}
                  style={filter === label ? undefined : { backgroundColor: colors.surface.muted }}
                  accessibilityState={{ selected: filter === label }}
                  onPress={() => { setFilter(label); setPage(1); }}>{label}</Button>
              ))}
            </ScrollView>
          )}
          {matches.slice(start, start + pagesize).map(({ customer, balance }, index) => {
            const initials = customer.tradeName.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
            const avatar = avatarColors[(start + index) % avatarColors.length];
            return (
              <Card key={customer.id} accessibilityRole="button" className="flex-row items-center gap-3"
                onPress={() => router.push({ pathname: "/customers/details", params: { id: customer.id } })}>
                <View className="h-11 w-11 items-center justify-center rounded-full" style={{ backgroundColor: avatar.background }}>
                  <AppText variant="cardTitle" style={{ color: avatar.foreground }}>{initials}</AppText>
                </View>
                <View className="min-w-0 flex-1 gap-1">
                  <AppText variant="label">{customer.tradeName}</AppText>
                  <AppText variant="caption" tone="secondary">{customer.phone || "Sem telefone"}</AppText>
                </View>
                <View className="gap-1 border-l pl-3" style={{ borderColor: colors.border.default }}>
                  <Badge variant={!customer.active ? "danger" : balance > 0 ? "warning" : "success"}>
                    {!customer.active ? "Inativo" : balance > 0 ? "Em aberto" : "Sem saldo"}
                  </Badge>
                  <AppText variant="label" style={{ color: customer.active ? brand : colors.danger.default }}>{money(balance)}</AppText>
                </View>
                <ChevronRight size={16} color={colors.text.secondary} />
              </Card>
            );
          })}
          {matches.length ? (
            <View className="items-center gap-2 pt-2">
              <View className="flex-row items-center gap-2">
                <Button size="sm" variant="outline" disabled={current === 1} accessibilityLabel="Página anterior"
                  onPress={() => setPage(current - 1)}><ChevronLeft size={16} color={brand} /></Button>
                <AppText variant="label">{current} / {pageCount}</AppText>
                <Button size="sm" variant="outline" disabled={current === pageCount} accessibilityLabel="Próxima página"
                  onPress={() => setPage(current + 1)}><ChevronRight size={16} color={brand} /></Button>
              </View>
              <AppText variant="caption" tone="secondary">Mostrando {start + 1} a {Math.min(start + pagesize, matches.length)} de {matches.length} clientes</AppText>
            </View>
          ) : <Card><AppText tone="secondary">Nenhum cliente encontrado.</AppText></Card>}
        </PageScroll>
      </View>
    </AppScreen>
  );
}
