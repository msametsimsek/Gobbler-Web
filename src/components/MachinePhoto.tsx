import asset0 from "../../assets/gobbler-c320.jpg";
import asset1 from "../../assets/gobbler-c420.jpg";
import asset2 from "../../assets/gobbler-c430.jpg";
import asset3 from "../../assets/gobbler-c435.jpg";
import asset4 from "../../assets/gobbler-rt160.jpg";
import asset5 from "../../assets/gobbler-s160.jpg";
import React from "react";
import {
  Image,
  View,
  useWindowDimensions,
  type ImageSourcePropType,
} from "../web/layout";
import { Forklift } from "lucide-react";
import { C, R } from "../theme";
import { matchCatalog, type CatalogModel } from "../domain/machinePresentation";
import { T } from "./ui";

const photos: Record<
  CatalogModel["name"],
  { source: ImageSourcePropType; ratio: number }
> = {
  "CONVECTA 320": { source: { uri: asset0 }, ratio: 1200 / 466 },
  "CONVECTA 420": { source: { uri: asset1 }, ratio: 1200 / 466 },
  "CONVECTA 430": { source: { uri: asset2 }, ratio: 1200 / 466 },
  "CONVECTA 435": { source: { uri: asset3 }, ratio: 1200 / 466 },
  "CONVECTA RT-160": { source: { uri: asset4 }, ratio: 1200 / 554 },
  "CONVECTA S-160": { source: { uri: asset5 }, ratio: 1200 / 466 },
};

export function MachineThumbnail({
  model,
  serial,
}: {
  model?: string | null;
  serial?: string | null;
}) {
  const item = matchCatalog(model, serial);
  if (!item)
    return (
      <View
        style={{
          width: 82,
          height: 60,
          borderRadius: R.small,
          backgroundColor: C.blueBg,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Forklift size={28} strokeWidth={1.7} color={C.blue} />
      </View>
    );
  const photo = photos[item.name];
  // Original banner has a dark left area. Clip the right side in the thumbnail,
  // keeping the underlying original image and the pictured model intact.
  const height = 60;
  return (
    <View
      style={{
        width: 82,
        height,
        backgroundColor: "#101419",
        borderRadius: R.small,
        overflow: "hidden",
      }}
    >
      <Image
        source={photo.source}
        accessibilityElementsHidden
        importantForAccessibility="no"
        resizeMode="cover"
        style={{
          width: "100%",
          height: "100%",
          objectPosition: "80% center",
        }}
      />
    </View>
  );
}

export function MachineHeroPhoto({
  model,
  serial,
}: {
  model?: string | null;
  serial?: string | null;
}) {
  const { fontScale, width } = useWindowDimensions();
  const item = matchCatalog(model, serial);
  if (!item) return null;
  const overlay = fontScale <= 1.25 && width >= 350;
  const photo = photos[item.name];
  return (
    <View style={{ gap: 5 }}>
      <View
        style={{
          borderRadius: R.card,
          overflow: "hidden",
          backgroundColor: "#101419",
          position: "relative",
          aspectRatio: photo.ratio,
        }}
      >
        <Image
          source={photo.source}
          accessibilityLabel={item.name + " resmi katalog fotoğrafı"}
          resizeMode="contain"
          style={{ width: "100%", height: "100%" }}
        />
        {overlay ? (
          <View
            style={{
              position: "absolute",
              left: 13,
              top: 15,
              bottom: 10,
              maxWidth: "43%",
              justifyContent: "center",
              gap: 2,
            }}
          >
            <T variant="caption" color="#D2DAE2" lines={2}>
              {item.category}
            </T>
            <T variant="title" color="white" style={{ fontSize: 21 }} lines={1}>
              {item.capacity.toLocaleString("tr-TR")} kg
            </T>
            <T variant="caption" color="#D2DAE2">
              Nominal katalog kapasitesi
            </T>
          </View>
        ) : null}
      </View>
      {!overlay ? (
        <View style={{ gap: 3, paddingHorizontal: 2 }}>
          <T variant="small">{item.category}</T>
          <T variant="h3">
            {item.capacity.toLocaleString("tr-TR")} kg nominal kapasite
          </T>
        </View>
      ) : null}
      <T variant="caption" color={C.muted}>
        Katalog görseli · gerçek araç fotoğrafı değildir
      </T>
    </View>
  );
}
