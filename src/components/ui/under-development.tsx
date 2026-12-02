import { spacing } from "@/src/theme";
import { Image } from "expo-image";
import { Link, useRouter } from "expo-router";
import { View } from "react-native";
import { AppText } from "./app-text";

export function UnderDevelopment() {
  const router = useRouter();
  return (
    <View
      className="flex-1 items-center justify-center"
      style={{
        paddingHorizontal: spacing[6],
        gap: spacing[3],
      }}
    >
      <AppText className="text-center" variant="screenTitle">
        Aguardando implementação...
      </AppText>

      <AppText variant="body" tone="secondary" style={{ textAlign: "center" }}>
        {`Por favor aguarde!!!\nNosso dev ainda está trabalhando nesta funcionalidade!`}
      </AppText>

      <Image
        source={require("@/assets/images/animations/orange-cat-coding.gif")}
        style={{
          width: 260,
          height: 260,
        }}
        contentFit="contain"
        autoplay
        accessible
        accessibilityLabel="Gato laranja digitando em um computador"
      />

      <AppText variant="caption" tone="muted">
        {`Em breve novidades no Pane Facile`}
      </AppText>
      <Link href={`/dashboard`}>voltar</Link>
    </View>
  );
}
